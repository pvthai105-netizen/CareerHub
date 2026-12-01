import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from app import config

logger = logging.getLogger(__name__)


def _get_email_config():
    """Get current email config values at runtime"""
    return {
        "EMAIL_ENABLED": config.EMAIL_ENABLED,
        "SMTP_HOST": config.SMTP_HOST,
        "SMTP_PORT": config.SMTP_PORT,
        "SMTP_USERNAME": config.SMTP_USERNAME,
        "SMTP_PASSWORD": config.SMTP_PASSWORD,
        "SMTP_FROM_EMAIL": config.SMTP_FROM_EMAIL,
        "SMTP_USE_TLS": config.SMTP_USE_TLS,
    }


def _build_status_email(
    student_email: str,
    student_name: str,
    job_title: str,
    previous_status: str,
    new_status: str,
) -> MIMEMultipart:
    subject = f"Cập nhật trạng thái đơn ứng tuyển: {job_title}"

    status_labels = {
        "pending": "Chờ duyệt",
        "reviewed": "Đã xem",
        "interview": "Mời phỏng vấn",
        "accepted": "Đã nhận",
        "rejected": "Từ chối",
        "withdrawn": "Đã rút",
    }

    prev_label = status_labels.get(previous_status, previous_status)
    new_label = status_labels.get(new_status, new_status)

    html_body = f"""
    <html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2563eb;">Cập nhật trạng thái đơn ứng tuyển</h2>
            <p>Xin chào <strong>{student_name}</strong>,</p>
            <p>Trạng thái đơn ứng tuyển của bạn cho vị trí <strong>{job_title}</strong> đã được cập nhật.</p>
            
            <div style="background-color: #f3f4f6; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <p style="margin: 8px 0;"><strong>Trạng thái trước:</strong> <span style="color: #6b7280;">{prev_label}</span></p>
                <p style="margin: 8px 0;"><strong>Trạng thái mới:</strong> <span style="color: #2563eb; font-weight: bold;">{new_label}</span></p>
            </div>

            <p>Vui lòng đăng nhập vào CareerHub để xem chi tiết và các bước tiếp theo (nếu có).</p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">
            <p style="font-size: 12px; color: #9ca3af;">Đây là email tự động từ CareerHub. Vui lòng không trả lời email này.</p>
        </div>
    </body>
    </html>
    """

    text_body = f"""
    Cập nhật trạng thái đơn ứng tuyển: {job_title}

    Xin chào {student_name},

    Trạng thái đơn ứng tuyển của bạn cho vị trí {job_title} đã được cập nhật.

    Trạng thái trước: {prev_label}
    Trạng thái mới: {new_label}

    Vui lòng đăng nhập vào CareerHub để xem chi tiết và các bước tiếp theo (nếu có).

    ---
    Đây là email tự động từ CareerHub. Vui lòng không trả lời email này.
    """

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    cfg = _get_email_config()
    msg["From"] = cfg["SMTP_FROM_EMAIL"]
    msg["To"] = student_email

    msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    return msg


def send_status_change_email(
    student_email: str,
    student_name: str,
    job_title: str,
    previous_status: str,
    new_status: str,
) -> bool:
    cfg = _get_email_config()
    
    if not cfg["EMAIL_ENABLED"]:
        logger.info("Email notifications disabled, skipping email send")
        return True

    if not all([cfg["SMTP_HOST"], cfg["SMTP_PORT"], cfg["SMTP_USERNAME"], cfg["SMTP_PASSWORD"], cfg["SMTP_FROM_EMAIL"]]):
        logger.warning("SMTP configuration incomplete, skipping email send")
        return False

    try:
        msg = _build_status_email(
            student_email, student_name, job_title, previous_status, new_status
        )

        with smtplib.SMTP(cfg["SMTP_HOST"], cfg["SMTP_PORT"], timeout=10) as server:
            if cfg["SMTP_USE_TLS"]:
                server.starttls()
            server.login(cfg["SMTP_USERNAME"], cfg["SMTP_PASSWORD"])
            server.send_message(msg)

        logger.info(f"Status change email sent to {student_email} for job {job_title}")
        return True

    except Exception as e:
        logger.error(f"Failed to send status change email to {student_email}: {e}")
        return False