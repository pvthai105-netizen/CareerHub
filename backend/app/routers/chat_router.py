from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.deps import get_db, require_roles
from app.models.user import Role, User
from app.schemas.chat import ChatHistoryItem, ChatReply, ChatRequest, ChatSessionItem
from app.services.chat_service import (
    delete_chat_session,
    get_chat_history,
    get_chat_sessions,
    send_chat_message,
)

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatReply, summary="Chat tư vấn nghề nghiệp")
def api_send_chat_message(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(Role.student)),
):
    """Gửi câu hỏi cho trợ lý AI và lưu lượt chat vào lịch sử sinh viên."""
    reply, session_id = send_chat_message(
        db, current_user, payload.message, payload.session_id
    )
    return ChatReply(reply=reply, session_id=session_id)


@router.get("/sessions", response_model=list[ChatSessionItem], summary="Danh sách đoạn chat")
def api_get_chat_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(Role.student)),
):
    """Trả danh sách các phiên trò chuyện của sinh viên đang đăng nhập."""
    return get_chat_sessions(db, current_user)


@router.get("/history", response_model=list[ChatHistoryItem], summary="Xem lịch sử chat")
def api_get_chat_history(
    session_id: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(Role.student)),
):
    """Trả tối đa 100 tin nhắn mới nhất thuộc sinh viên đang đăng nhập (lọc theo session_id nếu có)."""
    return get_chat_history(db, current_user, session_id=session_id)


@router.delete("/sessions/{session_id}", summary="Xóa đoạn chat")
def api_delete_chat_session(
    session_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(Role.student)),
):
    """Xóa một phiên trò chuyện khỏi lịch sử của sinh viên."""
    deleted = delete_chat_session(db, current_user, session_id)
    return {"deleted": deleted}
