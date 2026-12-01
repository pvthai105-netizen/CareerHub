import base64
from datetime import date
from unittest.mock import patch, MagicMock

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models.applications import Application, ApplicationStatus
from app.models.job import Job, JobStatus
from app.models.notifications import Notification
from app.models.user import Role, User
from app.models.student_profiles import StudentProfile
from app.services import application_services
from app import config


@pytest.fixture
def email_context(tmp_path, monkeypatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    db_factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    db = db_factory()

    employer = User(email="employer@example.com", hashed_password="x", role=Role.employer)
    student = User(email="student@example.com", hashed_password="x", role=Role.student)
    db.add_all([employer, student])
    db.commit()
    for user in (employer, student):
        db.refresh(user)

    # Create student profile with full_name
    student_profile = StudentProfile(user_id=student.id, full_name="Nguyễn Văn A")
    db.add(student_profile)
    db.commit()

    job = Job(
        title="Backend Intern",
        description="Python/FastAPI internship",
        industry="Tech",
        location="Hanoi",
        job_type="INTERNSHIP",
        deadline=date.today(),
        status=JobStatus.ACTIVE.value,
        employer_id=employer.id,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    monkeypatch.setattr(application_services, "APPLICATION_UPLOAD_DIR", tmp_path)

    yield db, student, employer, job, tmp_path

    db.close()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def valid_docx_bytes():
    from io import BytesIO
    from zipfile import ZIP_DEFLATED, ZipFile
    stream = BytesIO()
    with ZipFile(stream, "w", ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", "<Types />")
        archive.writestr("word/document.xml", "<document />")
    return stream.getvalue()


def submit(db, student, job_id, filename="resume.pdf", mime="application/pdf", content=b"%PDF-1.7 test", cover_letter=" Tôi quan tâm "):
    return application_services.apply_to_job(
        db, student, job_id, filename, mime, content, cover_letter
    )


def _setup_email_config(monkeypatch, enabled=True, host="smtp.test.com", port=587, username="test@test.com", password="password", from_email="CareerHub <noreply@careerhub.com>", use_tls=True):
    """Helper to set up email config for tests by patching app.config"""
    monkeypatch.setattr(config, "EMAIL_ENABLED", enabled)
    monkeypatch.setattr(config, "SMTP_HOST", host)
    monkeypatch.setattr(config, "SMTP_PORT", port)
    monkeypatch.setattr(config, "SMTP_USERNAME", username)
    monkeypatch.setattr(config, "SMTP_PASSWORD", password)
    monkeypatch.setattr(config, "SMTP_FROM_EMAIL", from_email)
    monkeypatch.setattr(config, "SMTP_USE_TLS", use_tls)


def _decode_mime_payload(payload):
    """Decode MIME payload, handling base64 encoding"""
    content = payload.get_payload()
    encoding = payload.get("Content-Transfer-Encoding", "")
    if encoding == "base64":
        return base64.b64decode(content).decode("utf-8")
    return content


class TestEmailNotification:
    """Test email notification for application status changes"""

    def test_email_sent_when_enabled_and_status_changes(self, email_context, monkeypatch):
        """Test 1: Email is sent when EMAIL_ENABLED=true and status changes"""
        db, student, employer, job, _ = email_context
        
        _setup_email_config(monkeypatch)
        
        # Mock SMTP
        mock_smtp = MagicMock()
        mock_smtp.__enter__ = MagicMock(return_value=mock_smtp)
        mock_smtp.__exit__ = MagicMock(return_value=None)
        
        with patch("smtplib.SMTP", return_value=mock_smtp) as mock_smtp_class:
            application = submit(db, student, job.job_id)
            application_services.update_application_status(
                db, employer, job.job_id, application.id, ApplicationStatus.interview
            )
            
            # Verify SMTP was called
            mock_smtp_class.assert_called_once_with("smtp.test.com", 587, timeout=10)
            mock_smtp.starttls.assert_called_once()
            mock_smtp.login.assert_called_once_with("test@test.com", "password")
            mock_smtp.send_message.assert_called_once()

    def test_no_email_when_disabled(self, email_context, monkeypatch):
        """Test 2: No email sent when EMAIL_ENABLED=false"""
        db, student, employer, job, _ = email_context
        
        _setup_email_config(monkeypatch, enabled=False)
        
        with patch("smtplib.SMTP") as mock_smtp_class:
            application = submit(db, student, job.job_id)
            application_services.update_application_status(
                db, employer, job.job_id, application.id, ApplicationStatus.interview
            )
            
            # Verify SMTP was NOT called
            mock_smtp_class.assert_not_called()

    def test_no_email_when_status_unchanged(self, email_context, monkeypatch):
        """Test 3: No email sent when status doesn't actually change (same status passed)"""
        db, student, employer, job, _ = email_context
        
        _setup_email_config(monkeypatch)
        
        with patch("smtplib.SMTP") as mock_smtp_class:
            application = submit(db, student, job.job_id)
            # Try to set same status (should be no-op and return early)
            result = application_services.update_application_status(
                db, employer, job.job_id, application.id, ApplicationStatus.pending
            )
            
            # Verify SMTP was NOT called
            mock_smtp_class.assert_not_called()
            # Status should remain unchanged
            assert result.status == ApplicationStatus.pending

    def test_status_update_succeeds_even_when_smtp_fails(self, email_context, monkeypatch):
        """Test 4: Status update succeeds even when SMTP fails"""
        db, student, employer, job, _ = email_context
        
        _setup_email_config(monkeypatch)
        
        with patch("smtplib.SMTP", side_effect=Exception("SMTP connection failed")):
            application = submit(db, student, job.job_id)
            result = application_services.update_application_status(
                db, employer, job.job_id, application.id, ApplicationStatus.interview
            )
            
            # Status should still be updated despite SMTP failure
            assert result.status == ApplicationStatus.interview
            
            # Notification should still be created
            notification = db.query(Notification).filter_by(user_id=student.id).first()
            assert notification is not None
            assert "pending sang interview" in notification.message

    def test_email_contains_correct_information(self, email_context, monkeypatch):
        """Test 5: Email contains job title, old status, new status"""
        db, student, employer, job, _ = email_context
        
        _setup_email_config(monkeypatch)
        
        mock_smtp = MagicMock()
        mock_smtp.__enter__ = MagicMock(return_value=mock_smtp)
        mock_smtp.__exit__ = MagicMock(return_value=None)
        
        with patch("smtplib.SMTP", return_value=mock_smtp):
            application = submit(db, student, job.job_id)
            # First move to interview, then to accepted
            application_services.update_application_status(
                db, employer, job.job_id, application.id, ApplicationStatus.interview
            )
            db.commit()
            application_services.update_application_status(
                db, employer, job.job_id, application.id, ApplicationStatus.accepted
            )
            
            # Get the message that was sent (second call for accepted)
            sent_msg = mock_smtp.send_message.call_args[0][0]
            
            # Verify email content
            assert "Backend Intern" in sent_msg["Subject"]
            assert sent_msg["To"] == "student@example.com"
            assert sent_msg["From"] == "CareerHub <noreply@careerhub.com>"
            
            # Check both text and html parts (decode base64 if needed)
            payload = sent_msg.get_payload()
            text_part = _decode_mime_payload(payload[0])
            html_part = _decode_mime_payload(payload[1])
            
            assert "Backend Intern" in text_part
            assert "Mời phỏng vấn" in text_part  # previous status label
            assert "Đã nhận" in text_part    # new status label
            assert "Nguyễn Văn A" in text_part
            
            assert "Backend Intern" in html_part
            assert "Mời phỏng vấn" in html_part
            assert "Đã nhận" in html_part
            assert "Nguyễn Văn A" in html_part

    def test_email_service_handles_missing_smtp_config(self, email_context, monkeypatch):
        """Test 6: Email service handles incomplete SMTP config gracefully"""
        db, student, employer, job, _ = email_context
        
        _setup_email_config(monkeypatch, host="", username="", password="", from_email="")
        
        with patch("smtplib.SMTP") as mock_smtp_class:
            application = submit(db, student, job.job_id)
            application_services.update_application_status(
                db, employer, job.job_id, application.id, ApplicationStatus.interview
            )
            
            # SMTP should not be called due to incomplete config
            mock_smtp_class.assert_not_called()
            
            # Status should still be updated
            assert application.status == ApplicationStatus.interview