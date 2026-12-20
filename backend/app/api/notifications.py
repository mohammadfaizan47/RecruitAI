import logging

logger = logging.getLogger(__name__)
from fastapi import APIRouter, HTTPException, Query

from app.services.s3_service import (
    list_notifications,
    mark_notification_as_read,
    mark_all_notifications_as_read,
    clear_all_notifications,
)

router = APIRouter(
    prefix="/api/notifications",
    tags=["Notifications"],
)


@router.get("/")
def get_notifications(limit: int = Query(default=50, ge=1, le=100)):
    """Get recent notifications and unread count."""

    try:
        return list_notifications(limit=limit)

    except Exception as exc:
        logger.exception("Notification retrieval failed")

        raise HTTPException(
            status_code=502,
            detail="Failed to retrieve notifications.",
        ) from exc

@router.patch("/{notification_id}/read")
def read_notification(notification_id: str):
    """Mark one notification as read."""

    try:
        notification = mark_notification_as_read(notification_id)

        if notification is None:
            raise HTTPException(
                status_code=404,
                detail="Notification not found.",
            )

        return {
            "message": "Notification marked as read.",
            "notification": notification,
        }

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Failed to update notification.",
        )


@router.patch("/read-all")
def read_all_notifications():
    """Mark all notifications as read."""

    try:
        updated_count = mark_all_notifications_as_read()

        return {
            "message": "All notifications marked as read.",
            "updated_count": updated_count,
        }

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Failed to update notifications.",
        )


@router.delete("/")
def delete_all_notifications():
    """Permanently clear all notifications."""

    try:
        deleted_count = clear_all_notifications()

        return {
            "message": "All notifications cleared successfully.",
            "deleted_count": deleted_count,
        }

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Failed to clear notifications.",
        )