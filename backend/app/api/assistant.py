
import logging
import re
from time import perf_counter

from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user
from app.schemas.assistant import (
    ChatRequest,
    ChatResponse,
    ConversationSaveRequest,
    ConversationSummary,
    ConversationResponse,
)
from app.services.gemini_service import generate_assistant_response
from app.services.s3_service import (
    get_assistant_candidate_context,
    save_assistant_conversation,
    get_assistant_conversation,
    list_assistant_conversations,
    delete_assistant_conversation,
)
from uuid import UUID

router = APIRouter(
    prefix="/api/assistant",
    tags=["AI Assistant"],
)

logger = logging.getLogger(__name__)


COUNT_QUERY_PATTERN = re.compile(
    r"\b(how many|total number|count|number of)\b.*\b(candidates|applicants|profiles)\b"
    r"|\b(total candidates|candidate count|applicant count)\b",
    re.IGNORECASE,
)

CANDIDATE_DATA_PATTERN = re.compile(
    r"\b(candidate|candidates|applicant|applicants|shortlist|shortlisted)\b"
    r"|\b(find|search|show|list|rank|compare|top|best)\b.*"
    r"\b(people|profiles|applicants)\b"
    r"|\b(ats score|ats scores|ats evaluation|ats evaluations)\b"
    r"|\b(skill gap|skills match|matched skills|missing skills)\b"
    r"|\b(candidate profile|candidate profiles)\b",
    re.IGNORECASE,
)


def needs_candidate_data(question: str) -> bool:
    """Determine whether a question needs live candidate records."""
    return bool(CANDIDATE_DATA_PATTERN.search(question))


def is_count_query(question: str) -> bool:
    """Identify candidate-count questions."""
    return bool(COUNT_QUERY_PATTERN.search(question))


@router.post("/chat", response_model=ChatResponse)
def chat_with_assistant(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
):
    request_start = perf_counter()

    # Identity comes exclusively from the verified Cognito token.
    user_id = current_user["sub"]

    try:
        latest_question = request.messages[-1].content.strip()

        candidate_context = None
        retrieval_time = 0.0

        if needs_candidate_data(latest_question):
            retrieval_start = perf_counter()

            candidate_context = get_assistant_candidate_context(
                count_only=is_count_query(latest_question)
            )

            retrieval_time = perf_counter() - retrieval_start

        gemini_start = perf_counter()

        reply = generate_assistant_response(
            messages=request.messages,
            candidate_context=candidate_context,
        )

        gemini_time = perf_counter() - gemini_start
        total_time = perf_counter() - request_start

        logger.info(
            "Assistant request completed | User: %s | "
            "S3: %.2fs | Gemini: %.2fs | Total: %.2fs",
            user_id,
            retrieval_time,
            gemini_time,
            total_time,
        )

        return ChatResponse(reply=reply)

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        logger.exception(
            "RecruitAI Assistant error | User: %s",
            user_id,
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "The assistant could not retrieve RecruitAI data "
                "or generate a response. Check backend logs."
            ),
        ) from exc

# ============================================================
# ASSISTANT CONVERSATION HISTORY
# ============================================================


@router.get(
    "/conversations",
    response_model=list[ConversationSummary],
)
def get_conversations(
    current_user: dict = Depends(get_current_user),
):
    """List conversations belonging to the authenticated user."""

    user_id = current_user["sub"]

    try:
        return list_assistant_conversations(user_id)

    except Exception as exc:
        logger.exception(
            "Failed to list conversations | User: %s",
            user_id,
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to load conversation history.",
        ) from exc


@router.get(
    "/conversations/{conversation_id}",
    response_model=ConversationResponse,
)
def get_conversation(
    conversation_id: UUID,
    current_user: dict = Depends(get_current_user),
):
    """Retrieve one conversation belonging to the authenticated user."""

    user_id = current_user["sub"]

    try:
        conversation = get_assistant_conversation(
            user_id=user_id,
            conversation_id=str(conversation_id),
        )

        if conversation is None:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found.",
            )

        return conversation

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception(
            "Failed to retrieve conversation | User: %s",
            user_id,
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve conversation.",
        ) from exc


@router.put(
    "/conversations/{conversation_id}",
    response_model=ConversationResponse,
)
def save_conversation(
    conversation_id: UUID,
    request: ConversationSaveRequest,
    current_user: dict = Depends(get_current_user),
):
    """Create or update a conversation in the user's S3 folder."""

    user_id = current_user["sub"]

    try:
        conversation = save_assistant_conversation(
            user_id=user_id,
            conversation={
                "conversation_id": str(conversation_id),
                "title": request.title,
                "messages": [
                    message.model_dump()
                    for message in request.messages
                ],
            },
        )

        return conversation

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        logger.exception(
            "Failed to save conversation | User: %s",
            user_id,
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to save conversation.",
        ) from exc


@router.delete(
    "/conversations/{conversation_id}",
)
def remove_conversation(
    conversation_id: UUID,
    current_user: dict = Depends(get_current_user),
):
    """Delete one conversation from the authenticated user's S3 folder."""

    user_id = current_user["sub"]

    try:
        deleted = delete_assistant_conversation(
            user_id=user_id,
            conversation_id=str(conversation_id),
        )

        if not deleted:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found.",
            )

        return {
            "message": "Conversation deleted successfully."
        }

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception(
            "Failed to delete conversation | User: %s",
            user_id,
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to delete conversation.",
        ) from exc