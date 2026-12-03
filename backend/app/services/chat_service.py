import logging
import uuid
from typing import Optional
from fastapi import HTTPException, status
from google import genai
from google.genai import errors, types
from sqlalchemy.orm import Session

from app.config import GEMINI_API_KEY, GEMINI_MODEL
from app.models.chat_messages import ChatMessage
from app.models.user import User

logger = logging.getLogger(__name__)

# Giới hạn số tin gần nhất gửi cho AI để giữ câu trả lời bám sát hội thoại.
HISTORY_CONTEXT_LIMIT = 20

# Vai trò và giới hạn tư vấn của trợ lý CareerHub.
CAREER_COUNSELOR_SYSTEM_PROMPT = """
Bạn là trợ lý tư vấn nghề nghiệp của CareerHub dành cho sinh viên.
Hãy trả lời bằng tiếng Việt, thân thiện, thực tế và có cấu trúc rõ ràng.
Ưu tiên hỗ trợ khám phá nghề nghiệp, kỹ năng, CV, phỏng vấn, thực tập và kế hoạch tìm việc.
Dựa trên thông tin sinh viên đã chia sẻ; nếu thiếu dữ kiện quan trọng, hãy hỏi thêm thay vì tự suy đoán.
Đưa ra các bước tiếp theo cụ thể và phù hợp với hoàn cảnh sinh viên.
Không cam kết việc làm, không bịa thông tin tuyển dụng hoặc mức lương; hãy nói rõ khi thông tin chỉ mang tính tham khảo.
""".strip()


def _session_filter(session_id: str):
    if session_id == "legacy":
        return ChatMessage.session_id.is_(None)
    return ChatMessage.session_id == session_id


def get_chat_sessions(db: Session, user: User) -> list[dict]:
    """Lấy danh sách các đoạn chat của sinh viên, sắp xếp mới nhất lên đầu."""
    rows = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == user.id)
        .order_by(ChatMessage.created_at.asc(), ChatMessage.id.asc())
        .all()
    )

    sessions: dict[str, dict] = {}
    for row in rows:
        sid = row.session_id or "legacy"
        if sid not in sessions:
            sessions[sid] = {
                "session_id": sid,
                "title": "Đoạn chat mới",
                "updated_at": row.created_at,
                "message_count": 0,
                "_has_title": False,
            }
        entry = sessions[sid]
        entry["message_count"] += 1
        entry["updated_at"] = row.created_at
        if not entry["_has_title"] and row.sender == "user" and row.message.strip():
            raw = " ".join(row.message.strip().split())
            entry["title"] = raw[:50] + ("…" if len(raw) > 50 else "")
            entry["_has_title"] = True

    result = list(sessions.values())
    for item in result:
        item.pop("_has_title", None)
    result.sort(key=lambda x: x["updated_at"], reverse=True)
    return result


def get_chat_history(
    db: Session, user: User, session_id: Optional[str] = None
) -> list[ChatMessage]:
    """Chỉ trả lịch sử thuộc tài khoản đang đăng nhập (lọc theo phiên nếu có)."""
    query = db.query(ChatMessage).filter(ChatMessage.user_id == user.id)
    if session_id:
        query = query.filter(_session_filter(session_id))
    return (
        query.order_by(ChatMessage.created_at.desc(), ChatMessage.id.desc())
        .limit(100)
        .all()[::-1]
    )


def delete_chat_session(db: Session, user: User, session_id: str) -> int:
    """Xóa toàn bộ tin nhắn thuộc một phiên chat của sinh viên hiện tại."""
    deleted = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == user.id, _session_filter(session_id))
        .delete(synchronize_session=False)
    )
    db.commit()
    return deleted


def send_chat_message(
    db: Session, user: User, message: str, session_id: Optional[str] = None
) -> tuple[str, str]:
    """Gọi mô hình tư vấn và lưu hai phía của lượt chat theo user_id & session_id."""
    if not GEMINI_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Dịch vụ tư vấn Gemini chưa được cấu hình.",
        )

    active_session_id = (session_id or "").strip() or str(uuid.uuid4())
    stored_session_id = None if active_session_id == "legacy" else active_session_id

    # Lấy hội thoại cũ trong đúng phiên này theo thứ tự thời gian để mô hình hiểu ngữ cảnh.
    previous_messages = (
        db.query(ChatMessage)
        .filter(
            ChatMessage.user_id == user.id,
            _session_filter(active_session_id),
        )
        .order_by(ChatMessage.created_at.desc(), ChatMessage.id.desc())
        .limit(HISTORY_CONTEXT_LIMIT)
        .all()[::-1]
    )
    contents = [
        types.Content(
            role="model" if item.sender in ("assistant", "bot") else "user",
            parts=[types.Part.from_text(text=item.message)],
        )
        for item in previous_messages
    ]
    contents.append(
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=message.strip())],
        )
    )

    try:
        # Gửi lịch sử hội thoại và chỉ dẫn vai trò đến Gemini.
        with genai.Client(api_key=GEMINI_API_KEY) as client:
            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=CAREER_COUNSELOR_SYSTEM_PROMPT,
                ),
            )
        reply = response.text
        if not reply or not reply.strip():
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="AI chưa tạo được câu trả lời. Vui lòng thử lại.",
            )
    except errors.APIError as exc:
        logger.error("Gemini APIError in chat_service (model=%s): %s", GEMINI_MODEL, exc)
        # Không đưa thông tin lỗi từ nhà cung cấp ra ngoài API.
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Không thể kết nối dịch vụ Gemini. Vui lòng thử lại sau.",
        ) from exc

    # Chỉ ghi lịch sử khi đã nhận được câu trả lời hợp lệ từ AI.
    db.add_all(
        [
            ChatMessage(
                user_id=user.id,
                session_id=stored_session_id,
                sender="user",
                message=message.strip(),
            ),
            ChatMessage(
                user_id=user.id,
                session_id=stored_session_id,
                sender="bot",
                message=reply.strip(),
            ),
        ]
    )
    db.commit()
    return reply.strip(), active_session_id
