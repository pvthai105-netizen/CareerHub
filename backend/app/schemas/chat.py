from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    # Nội dung sinh viên gửi; giới hạn độ dài để tránh request quá lớn.
    message: str = Field(min_length=1, max_length=4000)
    session_id: Optional[str] = Field(default=None, max_length=64)


class ChatReply(BaseModel):
    # Phần trả lời do trợ lý AI tạo ra kèm mã phiên trò chuyện.
    reply: str
    session_id: str


class ChatHistoryItem(BaseModel):
    # Các trường lịch sử chat trả về cho giao diện.
    id: int
    session_id: Optional[str] = None
    sender: str
    message: str
    created_at: datetime

    class Config:
        from_attributes = True


class ChatSessionItem(BaseModel):
    session_id: str
    title: str
    updated_at: datetime
    message_count: int
