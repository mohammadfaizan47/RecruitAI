
import logging
from pathlib import Path
from uuid import UUID, uuid4

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.schemas.candidate import CandidateProfile
from app.schemas.job import JobDescription

from app.services.resume_parser import (
    ResumeParserError,
    extract_resume_text,
)
from app.services.gemini_service import extract_candidate_profile
from app.services.ats_engine import calculate_ats_score

from app.services.s3_service import (
    create_notification,
    delete_candidate_data,
    download_json,
    download_latest_evaluation,
    get_dashboard_analytics,
    list_candidates,
    upload_json,
    upload_resume,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/candidates",
    tags=["Candidates"],
)

MAX_FILE_SIZE = 5 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".docx"}


@router.get("/")
def get_all_candidates():
    """Retrieve all stored candidate profiles."""
    try:
        candidates = list_candidates()
        return {
            "total_candidates": len(candidates),
            "candidates": candidates,
        }
    except Exception:
        logger.exception("Failed to retrieve candidates from S3.")
        raise HTTPException(
            status_code=502,
            detail="Failed to retrieve candidates from S3.",
        )


@router.get("/dashboard/overview")
def get_dashboard_overview():
    """Retrieve real dashboard analytics from S3."""
    try:
        return get_dashboard_analytics()
    except Exception:
        logger.exception("Failed to retrieve dashboard analytics.")
        raise HTTPException(
            status_code=502,
            detail="Failed to retrieve dashboard analytics.",
        )


@router.post("/parse")
def parse_candidate_resume(file: UploadFile = File(...)):
    """Parse a resume, extract candidate information, and save it to S3."""
    try:
        extension = Path(file.filename or "").suffix.lower()

        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail="Only PDF and DOCX files are supported.",
            )

        file_bytes = file.file.read(MAX_FILE_SIZE + 1)

        if not file_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty.",
            )

        if len(file_bytes) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Resume exceeds the 5 MB file size limit.",
            )

        # Stage 1: Resume parsing
        try:
            resume_text = extract_resume_text(
                file_bytes,
                file.filename or "",
            )
        except ResumeParserError as exc:
            logger.exception("Resume parsing failed.")
            raise HTTPException(
                status_code=422,
                detail=str(exc),
            ) from exc

        # Stage 2: Candidate profile extraction
        try:
            candidate = extract_candidate_profile(resume_text)
        except Exception as exc:
            logger.exception("Candidate extraction failed.")
            raise HTTPException(
                status_code=502,
                detail="Candidate profile extraction failed. Check the backend terminal for details.",
            ) from exc

        candidate_id = str(uuid4())

        resume_key = (
            f"resumes/{candidate_id}/resume{extension}"
        )

        content_type = (
            "application/pdf"
            if extension == ".pdf"
            else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        )

        # Stage 3: Original resume upload to S3
        try:
            upload_resume(
                file_bytes=file_bytes,
                object_key=resume_key,
                content_type=content_type,
            )
        except Exception as exc:
            logger.exception("Original resume S3 upload failed.")
            raise HTTPException(
                status_code=502,
                detail="Failed to upload the original resume to S3.",
            ) from exc

        profile_key = (
            f"parsed-candidates/{candidate_id}/profile.json"
        )

        # Stage 4: Extracted profile upload to S3
        try:
            upload_json(
                data=candidate.model_dump(mode="json"),
                object_key=profile_key,
            )
        except Exception as exc:
            logger.exception("Candidate profile S3 upload failed.")
            raise HTTPException(
                status_code=502,
                detail="Failed to save the extracted candidate profile to S3.",
            ) from exc

        # Stage 5: Create notification
        try:
            create_notification(
                event_type="candidate_uploaded",
                title="New candidate added",
                message=(
                    f"{candidate.full_name} has been added to RecruitAI."
                ),
                link=f"/candidates/{candidate_id}",
            )
        except Exception:
            logger.warning(
                "Failed to create candidate upload notification.",
                exc_info=True,
            )

        logger.info(
            "Candidate successfully processed. Candidate ID: %s",
            candidate_id,
        )

        return {
            "candidate_id": candidate_id,
            "resume_storage_key": resume_key,
            "profile_storage_key": profile_key,
            "profile": candidate,
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Unexpected resume processing failure.")
        raise HTTPException(
            status_code=500,
            detail="Unexpected resume processing failure. Check backend logs.",
        )

    finally:
        file.file.close()


@router.delete("/{candidate_id}")
def delete_candidate(candidate_id: str):
    """Permanently delete a candidate and associated S3 records."""

    try:
        UUID(candidate_id)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid candidate ID.",
        )

    try:
        # Read the candidate name before deleting the profile.
        profile_key = f"parsed-candidates/{candidate_id}/profile.json"

        try:
            candidate_data = download_json(profile_key)
            candidate_name = (
                candidate_data.get("full_name") or "A candidate"
            )
        except Exception:
            candidate_name = "A candidate"

        result = delete_candidate_data(candidate_id)

        if result is None:
            raise HTTPException(
                status_code=404,
                detail="Candidate not found.",
            )

        # Create a persistent notification after successful deletion.
        try:
            create_notification(
                event_type="candidate_deleted",
                title="Candidate deleted",
                message=(
                    f"{candidate_name} was permanently deleted from RecruitAI."
                ),
                link="/candidates",
            )
        except Exception:
            logger.warning(
                "Candidate was deleted, but notification creation failed. "
                "Candidate ID: %s",
                candidate_id,
                exc_info=True,
            )

        logger.info(
            "Candidate %s permanently deleted. Objects deleted: %s",
            candidate_id,
            result["total_objects_deleted"],
        )

        return {
            "message": "Candidate and associated records deleted successfully.",
            **result,
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception(
            "Failed to delete candidate. Candidate ID: %s",
            candidate_id,
        )
        raise HTTPException(
            status_code=502,
            detail="Failed to delete candidate data from S3. Check backend logs.",
        )


@router.post("/{candidate_id}/evaluate")
def evaluate_candidate(
    candidate_id: str,
    job: JobDescription,
):
    """Evaluate a stored candidate against a job and save the ATS result."""
    try:
        profile_key = (
            f"parsed-candidates/{candidate_id}/profile.json"
        )

        candidate_data = download_json(profile_key)

        candidate = CandidateProfile.model_validate(
            candidate_data
        )

        result = calculate_ats_score(
            candidate,
            job,
        )

        evaluation_id = str(uuid4())

        evaluation_key = (
            f"ats-results/{candidate_id}/{evaluation_id}.json"
        )

        evaluation_data = {
            "candidate_id": candidate_id,
            "evaluation_id": evaluation_id,
            "job_description": job.model_dump(mode="json"),
            "ats_result": result,
        }

        upload_json(
            data=evaluation_data,
            object_key=evaluation_key,
        )

        # Create notification after successful ATS evaluation.
        try:
            create_notification(
                event_type="ats_evaluation_completed",
                title="ATS evaluation completed",
                message=(
                    f"ATS evaluation completed for "
                    f"{candidate.full_name} "
                    f"for the {job.job_title} position."
                ),
                link=f"/candidates/{candidate_id}",
            )
        except Exception:
            logger.warning(
                "Failed to create ATS evaluation notification.",
                exc_info=True,
            )

        return {
            **evaluation_data,
            "storage_key": evaluation_key,
        }

    except Exception:
        logger.exception(
            "Candidate evaluation or S3 storage failed. Candidate ID: %s",
            candidate_id,
        )

        raise HTTPException(
            status_code=502,
            detail="Candidate evaluation or S3 storage failed. Check backend logs.",
        )


@router.get("/{candidate_id}/latest-evaluation")
def get_latest_candidate_evaluation(candidate_id: str):
    """Retrieve the latest ATS evaluation for a candidate."""
    try:
        result = download_latest_evaluation(candidate_id)

        if result is None:
            raise HTTPException(
                status_code=404,
                detail="No ATS evaluation found for this candidate.",
            )

        return result

    except HTTPException:
        raise

    except Exception:
        logger.exception(
            "Failed to retrieve latest evaluation. Candidate ID: %s",
            candidate_id,
        )

        raise HTTPException(
            status_code=502,
            detail="Failed to retrieve the latest ATS evaluation.",
        )