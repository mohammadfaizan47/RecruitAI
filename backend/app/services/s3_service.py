from uuid import uuid4
import json
import boto3

from collections import defaultdict
from datetime import datetime, timezone
from botocore.exceptions import ClientError
from concurrent.futures import ThreadPoolExecutor
from time import perf_counter

BUCKET_NAME = "recruitai-candidate-data-254167748536"
AWS_REGION = "ap-south-1"


s3_client = boto3.client(
    "s3",
    region_name=AWS_REGION,
)


# ============================================================
# JSON STORAGE
# ============================================================

def upload_json(data: dict, object_key: str) -> str:
    """Upload JSON data to private S3 storage."""
    try:
        s3_client.put_object(
            Bucket=BUCKET_NAME,
            Key=object_key,
            Body=json.dumps(data, indent=2, default=str),
            ContentType="application/json",
            ServerSideEncryption="AES256",
        )
        return object_key

    except ClientError as error:
        raise RuntimeError(
            f"Failed to upload JSON to S3: {error}"
        ) from error


def download_json(object_key: str) -> dict:
    """Download and parse JSON from S3."""
    try:
        response = s3_client.get_object(
            Bucket=BUCKET_NAME,
            Key=object_key,
        )
        return json.loads(response["Body"].read())

    except ClientError as error:
        raise RuntimeError(
            f"Failed to download JSON from S3: {error}"
        ) from error


# ============================================================
# CANDIDATE MANAGEMENT
# ============================================================

def list_candidates() -> list[dict]:
    """Retrieve all stored candidate profiles from S3."""

    prefix = "parsed-candidates/"

    try:
        paginator = s3_client.get_paginator("list_objects_v2")
        candidates = []

        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix=prefix,
        ):
            for obj in page.get("Contents", []):
                object_key = obj["Key"]

                if not object_key.endswith("/profile.json"):
                    continue

                candidate_id = object_key.split("/")[1]
                profile = download_json(object_key)

                candidates.append({
                    "candidate_id": candidate_id,
                    "full_name": profile.get("full_name"),
                    "email": profile.get("email"),
                    "phone": profile.get("phone"),
                    "technical_skills": profile.get(
                        "technical_skills", []
                    ),
                    "total_experience_years": profile.get(
                        "total_experience_years"
                    ),
                    "profile_storage_key": object_key,
                })

        return candidates

    except ClientError as error:
        raise RuntimeError(
            f"Failed to retrieve candidates from S3: {error}"
        ) from error


def download_latest_evaluation(candidate_id: str):
    """Download the most recently modified ATS evaluation."""

    prefix = f"ats-results/{candidate_id}/"

    try:
        paginator = s3_client.get_paginator("list_objects_v2")
        latest_object = None

        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix=prefix,
        ):
            for obj in page.get("Contents", []):
                if (
                    latest_object is None
                    or obj["LastModified"] > latest_object["LastModified"]
                ):
                    latest_object = obj

        if latest_object is None:
            return None

        object_key = latest_object["Key"]

        return {
            "evaluation": download_json(object_key),
            "storage_key": object_key,
        }

    except ClientError as error:
        raise RuntimeError(
            f"Failed to retrieve latest ATS evaluation: {error}"
        ) from error


# ============================================================
# DASHBOARD ANALYTICS
# ============================================================

def get_dashboard_analytics() -> dict:
    """Build dashboard metrics from actual S3 records."""

    try:
        paginator = s3_client.get_paginator("list_objects_v2")

        monthly_uploads = defaultdict(int)
        monthly_evaluations = defaultdict(int)

        candidate_ids = set()
        evaluated_candidate_ids = set()
        job_titles = set()

        total_evaluations = 0

        # Candidate uploads
        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix="parsed-candidates/",
        ):
            for obj in page.get("Contents", []):
                key = obj["Key"]

                if not key.endswith("/profile.json"):
                    continue

                candidate_id = key.split("/")[1]
                candidate_ids.add(candidate_id)

                month = obj["LastModified"].astimezone(
                    timezone.utc
                ).strftime("%Y-%m")

                monthly_uploads[month] += 1

        # ATS evaluations
        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix="ats-results/",
        ):
            for obj in page.get("Contents", []):
                key = obj["Key"]

                if not key.endswith(".json"):
                    continue

                parts = key.split("/")

                if len(parts) < 3:
                    continue

                candidate_id = parts[1]
                evaluation = download_json(key)

                total_evaluations += 1
                evaluated_candidate_ids.add(candidate_id)

                month = obj["LastModified"].astimezone(
                    timezone.utc
                ).strftime("%Y-%m")

                monthly_evaluations[month] += 1

                job_title = (
                    evaluation.get(
                        "job_description", {}
                    ).get("job_title")
                    or evaluation.get(
                        "ats_result", {}
                    ).get("job_title")
                )

                if job_title:
                    job_titles.add(job_title.strip())

        # Latest seven calendar months
        now = datetime.now(timezone.utc)
        chart_data = []

        for offset in range(6, -1, -1):
            year = now.year
            month = now.month - offset

            while month <= 0:
                month += 12
                year -= 1

            month_key = f"{year:04d}-{month:02d}"

            chart_data.append({
                "month": datetime(
                    year, month, 1
                ).strftime("%b %Y"),
                "applications": monthly_uploads.get(
                    month_key, 0
                ),
                "evaluations": monthly_evaluations.get(
                    month_key, 0
                ),
            })

        return {
            "total_candidates": len(candidate_ids),
            "total_evaluations": total_evaluations,
            "evaluated_candidates": len(
                evaluated_candidate_ids
            ),
            "job_roles_evaluated": len(job_titles),
            "job_titles": sorted(job_titles),
            "monthly_activity": chart_data,
            "last_updated": datetime.now(
                timezone.utc
            ).isoformat(),
        }

    except ClientError as error:
        raise RuntimeError(
            f"Failed to calculate dashboard analytics: {error}"
        ) from error


# ============================================================
# ORIGINAL RESUME STORAGE
# ============================================================

def upload_resume(
    file_bytes: bytes,
    object_key: str,
    content_type: str,
) -> str:
    """Upload original PDF or DOCX resume to private S3 storage."""

    try:
        s3_client.put_object(
            Bucket=BUCKET_NAME,
            Key=object_key,
            Body=file_bytes,
            ContentType=content_type,
            ServerSideEncryption="AES256",
        )

        return object_key

    except ClientError as error:
        raise RuntimeError(
            f"Failed to upload resume to S3: {error}"
        ) from error


# ============================================================
# NOTIFICATION MANAGEMENT
# ============================================================

def create_notification(
    event_type: str,
    title: str,
    message: str,
    link: str,
) -> dict:
    """Create a persistent notification in S3."""

    notification_id = str(uuid4())

    notification = {
        "notification_id": notification_id,
        "event_type": event_type,
        "title": title,
        "message": message,
        "link": link,
        "created_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "is_read": False,
    }

    object_key = f"notifications/{notification_id}.json"

    upload_json(
        data=notification,
        object_key=object_key,
    )

    return notification


def list_notifications(limit: int = 50) -> dict:
    """Retrieve recent notifications and unread count."""

    try:
        paginator = s3_client.get_paginator("list_objects_v2")
        notifications = []

        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix="notifications/",
        ):
            for obj in page.get("Contents", []):
                if not obj["Key"].endswith(".json"):
                    continue

                notification = download_json(obj["Key"])
                notifications.append(notification)

        notifications.sort(
            key=lambda item: item.get("created_at", ""),
            reverse=True,
        )

        unread_count = sum(
            1
            for item in notifications
            if not item.get("is_read", False)
        )

        return {
            "total": len(notifications),
            "unread_count": unread_count,
            "notifications": notifications[:limit],
        }

    except ClientError as error:
        raise RuntimeError(
            f"Failed to retrieve notifications: {error}"
        ) from error


def mark_notification_as_read(
    notification_id: str,
) -> dict | None:
    """Mark one notification as read."""

    object_key = f"notifications/{notification_id}.json"

    try:
        notification = download_json(object_key)
        notification["is_read"] = True

        upload_json(
            data=notification,
            object_key=object_key,
        )

        return notification

    except RuntimeError as error:
        original_error = error.__cause__

        if isinstance(original_error, ClientError):
            error_code = original_error.response.get(
                "Error", {}
            ).get("Code")

            status_code = original_error.response.get(
                "ResponseMetadata", {}
            ).get("HTTPStatusCode")

            if error_code in ("NoSuchKey", "404", "NotFound") or status_code == 404:
                return None

        raise


def mark_all_notifications_as_read() -> int:
    """Mark all stored notifications as read."""

    result = list_notifications(limit=10000)
    updated_count = 0

    for notification in result["notifications"]:
        if notification.get("is_read", False):
            continue

        updated = mark_notification_as_read(
            notification["notification_id"]
        )

        if updated is not None:
            updated_count += 1

    return updated_count


# ============================================================
# DELETE CANDIDATE AND ASSOCIATED S3 DATA
# ============================================================

def delete_candidate_data(
    candidate_id: str,
) -> dict | None:
    """
    Permanently delete a candidate's profile, original resumes,
    and ATS evaluation records from S3.

    Notifications are intentionally retained as activity history.
    """

    profile_key = (
        f"parsed-candidates/{candidate_id}/profile.json"
    )

    print("DELETE REQUEST CANDIDATE ID:", candidate_id)
    print("EXPECTED S3 PROFILE KEY:", profile_key)

    # Step 1: Verify that the profile exists.
    try:
        s3_client.head_object(
            Bucket=BUCKET_NAME,
            Key=profile_key,
        )

    except ClientError as error:
        error_code = error.response.get(
            "Error", {}
        ).get("Code")

        status_code = error.response.get(
            "ResponseMetadata", {}
        ).get("HTTPStatusCode")

        print("S3 PROFILE CHECK ERROR:", error_code)
        print("S3 HTTP STATUS:", status_code)

        if (
            error_code in ("404", "NoSuchKey", "NotFound")
            or status_code == 404
        ):
            return None

        raise RuntimeError(
            f"Could not verify candidate profile: {error}"
        ) from error

    # Step 2: Define candidate-specific storage prefixes.
    prefixes = {
        "profile": f"parsed-candidates/{candidate_id}/",
        "resume": f"resumes/{candidate_id}/",
        "evaluations": f"ats-results/{candidate_id}/",
    }

    paginator = s3_client.get_paginator("list_objects_v2")

    objects_to_delete = []

    deleted_counts = {
        "profile": 0,
        "resume": 0,
        "evaluations": 0,
    }

    # Step 3: Collect objects belonging to this candidate.
    for category, prefix in prefixes.items():
        print(f"Checking S3 prefix: {prefix}")

        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix=prefix,
        ):
            for obj in page.get("Contents", []):
                objects_to_delete.append({
                    "Key": obj["Key"],
                    "Category": category,
                })

    if not objects_to_delete:
        print("No candidate objects found.")
        return None

    print(
        "TOTAL S3 OBJECTS TO DELETE:",
        len(objects_to_delete),
    )

    # Step 4: Delete objects in batches of 1000.
    for start in range(
        0,
        len(objects_to_delete),
        1000,
    ):
        batch = objects_to_delete[start:start + 1000]

        response = s3_client.delete_objects(
            Bucket=BUCKET_NAME,
            Delete={
                "Objects": [
                    {"Key": item["Key"]}
                    for item in batch
                ],
                "Quiet": False,
            },
        )

        errors = response.get("Errors", [])

        if errors:
            raise RuntimeError(
                f"S3 could not delete all candidate records: {errors}"
            )

        deleted_keys = {
            item["Key"]
            for item in response.get("Deleted", [])
        }

        for item in batch:
            if item["Key"] in deleted_keys:
                deleted_counts[item["Category"]] += 1

    total_deleted = sum(deleted_counts.values())

    print("CANDIDATE DELETION COMPLETED")
    print("DELETED OBJECT COUNTS:", deleted_counts)

    return {
        "candidate_id": candidate_id,
        "deleted": True,
        "deleted_counts": deleted_counts,
        "total_objects_deleted": total_deleted,
    }
def clear_all_notifications() -> int:
    """Permanently delete all notification records from S3."""

    try:
        paginator = s3_client.get_paginator("list_objects_v2")
        deleted_count = 0

        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix="notifications/",
        ):
            objects = [
                {"Key": obj["Key"]}
                for obj in page.get("Contents", [])
                if obj["Key"].endswith(".json")
            ]

            for start in range(0, len(objects), 1000):
                batch = objects[start:start + 1000]

                response = s3_client.delete_objects(
                    Bucket=BUCKET_NAME,
                    Delete={
                        "Objects": batch,
                        "Quiet": False,
                    },
                )

                if response.get("Errors"):
                    raise RuntimeError(
                        f"Failed to delete notifications: {response['Errors']}"
                    )

                deleted_count += len(response.get("Deleted", []))

        return deleted_count

    except ClientError as error:
        raise RuntimeError(
            f"Failed to clear notifications: {error}"
        ) from error

def get_assistant_candidate_context(
    max_candidates: int = 40,
    count_only: bool = False,
) -> dict:
    """
    Retrieve candidate profiles and their latest ATS evaluations.

    Improvements:
    - Lists ATS records only once.
    - Downloads profiles and evaluations concurrently.
    - Supports count-only queries without downloading profile contents.
    """

    start_time = perf_counter()

    try:
        paginator = s3_client.get_paginator("list_objects_v2")

        # 1. List candidate profiles.
        profile_objects = []

        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix="parsed-candidates/",
        ):
            for obj in page.get("Contents", []):
                if obj["Key"].endswith("/profile.json"):
                    profile_objects.append(obj)

        profile_objects.sort(
            key=lambda item: item["LastModified"],
            reverse=True,
        )

        total_candidates = len(profile_objects)

        # Count questions need no profile or evaluation downloads.
        if count_only:
            return {
                "total_candidates_in_s3": total_candidates,
                "candidates_in_context": 0,
                "candidate_data": [],
                "count_only": True,
            }

        selected_profiles = profile_objects[:max_candidates]

        candidate_ids = [
            obj["Key"].split("/")[1]
            for obj in selected_profiles
            if len(obj["Key"].split("/")) >= 3
        ]

        # 2. List all ATS records once and identify each candidate's
        # latest JSON evaluation.
        latest_evaluations = {}

        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix="ats-results/",
        ):
            for obj in page.get("Contents", []):
                key = obj["Key"]

                if not key.endswith(".json"):
                    continue

                parts = key.split("/")

                if len(parts) < 3:
                    continue

                candidate_id = parts[1]

                if candidate_id not in candidate_ids:
                    continue

                current = latest_evaluations.get(candidate_id)

                if (
                    current is None
                    or obj["LastModified"] > current["LastModified"]
                ):
                    latest_evaluations[candidate_id] = obj

        # 3. Download a profile and its latest evaluation together.
        def fetch_candidate(profile_obj):
            profile_key = profile_obj["Key"]
            parts = profile_key.split("/")

            if len(parts) < 3:
                return None

            candidate_id = parts[1]

            profile = download_json(profile_key)

            evaluation_obj = latest_evaluations.get(candidate_id)

            evaluation = None

            if evaluation_obj:
                evaluation = download_json(evaluation_obj["Key"])

            # Avoid sending contact information to Gemini.
            profile.pop("email", None)
            profile.pop("phone", None)

            return {
                "candidate_id": candidate_id,
                "profile": profile,
                "latest_ats_evaluation": evaluation,
            }

        # executor.map preserves the original candidate ordering.
        with ThreadPoolExecutor(max_workers=10) as executor:
            results = list(
                executor.map(fetch_candidate, selected_profiles)
            )

        candidates = [
            result for result in results if result is not None
        ]

        elapsed = perf_counter() - start_time

        print(
            f"Assistant S3 retrieval completed in {elapsed:.2f}s "
            f"({len(candidates)} candidates)"
        )

        return {
            "total_candidates_in_s3": total_candidates,
            "candidates_in_context": len(candidates),
            "candidate_data": candidates,
            "count_only": False,
            "note": (
                "Only the most recently modified candidate profiles "
                "are included when the total exceeds the context limit."
            ),
        }

    except Exception as error:
        raise RuntimeError(
            f"Unable to retrieve RecruitAI candidate context: {error}"
        ) from error


# ============================================================
# ASSISTANT CONVERSATION STORAGE
# ============================================================

def _conversation_prefix(user_id: str) -> str:
    """Build the private S3 prefix for one authenticated user."""

    if not user_id or "/" in user_id or "\\" in user_id:
        raise ValueError("Invalid user identity.")

    return f"assistant-conversations/{user_id}/"


def save_assistant_conversation(
    user_id: str,
    conversation: dict,
) -> dict:
    """Create or update one user's conversation in S3."""

    conversation_id = conversation.get("conversation_id")

    if not conversation_id or "/" in conversation_id or "\\" in conversation_id:
        raise ValueError("Invalid conversation ID.")

    prefix = _conversation_prefix(user_id)
    object_key = f"{prefix}{conversation_id}.json"

    now = datetime.now(timezone.utc).isoformat()

    # Preserve the original creation timestamp when updating.
    existing = None

    try:
        existing = download_json(object_key)
    except RuntimeError as error:
        original_error = error.__cause__

        if not isinstance(original_error, ClientError):
            raise

        error_code = original_error.response.get(
            "Error", {}
        ).get("Code")

        status_code = original_error.response.get(
            "ResponseMetadata", {}
        ).get("HTTPStatusCode")

        if error_code not in ("NoSuchKey", "404", "NotFound") and status_code != 404:
            raise

    stored_conversation = {
        "conversation_id": conversation_id,
        "title": conversation.get("title", "New conversation"),
        "messages": conversation.get("messages", []),
        "created_at": (
            existing.get("created_at")
            if existing
            else conversation.get("created_at", now)
        ),
        "updated_at": now,
    }

    upload_json(
        data=stored_conversation,
        object_key=object_key,
    )

    return stored_conversation


def get_assistant_conversation(
    user_id: str,
    conversation_id: str,
) -> dict | None:
    """Retrieve a conversation belonging to one user."""

    if not conversation_id or "/" in conversation_id or "\\" in conversation_id:
        raise ValueError("Invalid conversation ID.")

    object_key = (
        f"{_conversation_prefix(user_id)}{conversation_id}.json"
    )

    try:
        return download_json(object_key)

    except RuntimeError as error:
        original_error = error.__cause__

        if isinstance(original_error, ClientError):
            error_code = original_error.response.get(
                "Error", {}
            ).get("Code")

            status_code = original_error.response.get(
                "ResponseMetadata", {}
            ).get("HTTPStatusCode")

            if error_code in ("NoSuchKey", "404", "NotFound") or status_code == 404:
                return None

        raise


def list_assistant_conversations(
    user_id: str,
) -> list[dict]:
    """List conversations belonging only to one user."""

    prefix = _conversation_prefix(user_id)
    paginator = s3_client.get_paginator("list_objects_v2")

    conversations = []

    try:
        for page in paginator.paginate(
            Bucket=BUCKET_NAME,
            Prefix=prefix,
        ):
            for obj in page.get("Contents", []):
                if not obj["Key"].endswith(".json"):
                    continue

                conversation = download_json(obj["Key"])

                conversations.append({
                    "conversation_id": conversation.get("conversation_id"),
                    "title": conversation.get("title", "New conversation"),
                    "created_at": conversation.get("created_at"),
                    "updated_at": conversation.get("updated_at"),
                })

        conversations.sort(
            key=lambda item: item.get("updated_at") or "",
            reverse=True,
        )

        return conversations

    except ClientError as error:
        raise RuntimeError(
            f"Failed to list assistant conversations: {error}"
        ) from error


def delete_assistant_conversation(
    user_id: str,
    conversation_id: str,
) -> bool:
    """Delete one conversation belonging to the authenticated user."""

    if not conversation_id or "/" in conversation_id or "\\" in conversation_id:
        raise ValueError("Invalid conversation ID.")

    object_key = (
        f"{_conversation_prefix(user_id)}{conversation_id}.json"
    )

    try:
        # Confirm that the conversation exists before deleting it.
        s3_client.head_object(
            Bucket=BUCKET_NAME,
            Key=object_key,
        )

        s3_client.delete_object(
            Bucket=BUCKET_NAME,
            Key=object_key,
        )

        return True

    except ClientError as error:
        error_code = error.response.get(
            "Error", {}
        ).get("Code")

        status_code = error.response.get(
            "ResponseMetadata", {}
        ).get("HTTPStatusCode")

        if error_code in ("404", "NoSuchKey", "NotFound") or status_code == 404:
            return False

        raise RuntimeError(
            f"Failed to delete assistant conversation: {error}"
        ) from error