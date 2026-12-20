from typing import Literal

from pydantic import BaseModel, Field
from uuid import UUID

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=12000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=30)


class ChatResponse(BaseModel):
    reply: str

class ConversationSaveRequest(BaseModel):
    title: str = Field(default="New conversation", min_length=1, max_length=100)
    messages: list[ChatMessage] = Field(max_length=500)


class ConversationSummary(BaseModel):
    conversation_id: str
    title: str
    created_at: str | None = None
    updated_at: str | None = None


class ConversationResponse(BaseModel):
    conversation_id: str
    title: str
    messages: list[ChatMessage]
    created_at: str
    updated_at: str