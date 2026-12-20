import json
import logging
import os
import time
from typing import Any

from google import genai
from google.genai import types

from app.core.config import GEMINI_API_KEY, GEMINI_MODEL
from app.schemas.candidate import CandidateProfile


logger = logging.getLogger(__name__)

client = genai.Client(api_key=GEMINI_API_KEY)

# Optional fallback model. Set GEMINI_FALLBACK_MODEL in backend/.env if needed.
# The default is a lighter Gemini model intended for fallback when the primary
# model is temporarily unavailable.
GEMINI_FALLBACK_MODEL = os.getenv(
    "GEMINI_FALLBACK_MODEL", "gemini-2.5-flash-lite"
).strip()

# Retry only transient provider/rate-limit errors. Do not retry invalid keys,
# malformed requests, or other permanent 4xx errors.
_RETRYABLE_STATUS_CODES = {408, 429, 500, 502, 503, 504}
_PRIMARY_RETRIES = 3
_FALLBACK_RETRIES = 2
_INITIAL_RETRY_DELAY_SECONDS = 1.0


def _get_status_code(error: Exception) -> int | None:
    """Read the HTTP status from Google GenAI SDK errors when available."""
    status_code = getattr(error, "status_code", None)
    if status_code is None:
        status_code = getattr(error, "code", None)

    try:
        return int(status_code) if status_code is not None else None
    except (TypeError, ValueError):
        return None


def _generate_with_retries(
    *,
    model: str,
    contents: Any,
    config: types.GenerateContentConfig,
    retries: int,
):
    """Call Gemini with bounded exponential-backoff retries."""
    for attempt in range(retries):
        try:
            return client.models.generate_content(
                model=model,
                contents=contents,
                config=config,
            )
        except Exception as error:
            status_code = _get_status_code(error)
            is_retryable = (
                status_code in _RETRYABLE_STATUS_CODES
                or (status_code is not None and 500 <= status_code <= 599)
            )

            if not is_retryable or attempt == retries - 1:
                raise

            delay = _INITIAL_RETRY_DELAY_SECONDS * (2 ** attempt)
            logger.warning(
                "Gemini model %s returned HTTP %s. Retrying in %.1f seconds "
                "(attempt %s/%s).",
                model,
                status_code,
                delay,
                attempt + 1,
                retries,
            )
            time.sleep(delay)

    raise RuntimeError("Gemini request failed after all retry attempts.")


def _generate_content(
    *,
    contents: Any,
    config: types.GenerateContentConfig,
):
    """Try the configured model, then an optional fallback model."""
    try:
        return _generate_with_retries(
            model=GEMINI_MODEL,
            contents=contents,
            config=config,
            retries=_PRIMARY_RETRIES,
        )
    except Exception as error:
        status_code = _get_status_code(error)
        is_transient = (
            status_code in _RETRYABLE_STATUS_CODES
            or (status_code is not None and 500 <= status_code <= 599)
        )

        if not is_transient:
            raise

        if not GEMINI_FALLBACK_MODEL or GEMINI_FALLBACK_MODEL == GEMINI_MODEL:
            raise

        logger.warning(
            "Primary Gemini model %s remains unavailable (HTTP %s). "
            "Trying fallback model %s.",
            GEMINI_MODEL,
            status_code,
            GEMINI_FALLBACK_MODEL,
        )

    try:
        return _generate_with_retries(
            model=GEMINI_FALLBACK_MODEL,
            contents=contents,
            config=config,
            retries=_FALLBACK_RETRIES,
        )
    except Exception:
        logger.exception(
            "Both primary Gemini model %s and fallback model %s failed.",
            GEMINI_MODEL,
            GEMINI_FALLBACK_MODEL,
        )
        # Preserve the fallback exception because it is the most recent and
        # directly explains why the final attempt failed.
        raise


def extract_candidate_profile(resume_text: str) -> CandidateProfile:
    if not resume_text.strip():
        raise ValueError("Resume text cannot be empty.")

    prompt = f"""
You are a resume information extraction system for RecruitAI.

Extract candidate information from the resume and return structured JSON
matching the provided CandidateProfile schema.

Rules:
1. Extract only information explicitly supported by the resume.
2. Never invent skills, experience, qualifications, dates, or certifications.
3. Use null for missing individual fields and empty arrays for missing lists.
4. Preserve the original meaning of the candidate's information.
5. Do not evaluate or rank the candidate.

Experience extraction:
1. Extract job title, company, duration, start date, and end date when available.
2. Identify experience_type where supported, such as full-time, internship,
   contract, or freelance.
3. Distinguish employment and internships from academic projects,
   personal projects, and volunteer activities.
4. Do not classify projects as employment experience.
5. Calculate total_experience_years only when the available dates support
   a reasonable calculation.
6. Do not double-count overlapping employment periods.
7. If dates are insufficient to calculate total experience reliably,
   return null for total_experience_years.
8. For ongoing roles, use the current date only when the resume clearly
   identifies the role as ongoing.

Resume text:

{resume_text}
"""

    response = _generate_content(
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=CandidateProfile,
            temperature=0.1,
        ),
    )

    if not response.text:
        raise ValueError("Gemini returned an empty response.")

    candidate_data = json.loads(response.text)
    return CandidateProfile.model_validate(candidate_data)


RECRUITAI_ASSISTANT_INSTRUCTIONS = """
You are RecruitAI, an intelligent AI recruitment assistant.

You help HR professionals search, understand, compare, and evaluate
candidates using actual RecruitAI records.

DATA RULES:
1. Use supplied RecruitAI records as the source of truth.
2. Never invent candidate names, skills, experience, or ATS scores.
3. Distinguish missing information from a confirmed absence of a skill.
4. Never assume a candidate has been evaluated if no evaluation exists.
5. Disclose when the supplied records contain only a subset of candidates.
6. An ATS score is not a probability of being hired.
7. Use only job-related evidence when comparing candidates.
8. Never make decisions based on protected personal characteristics.
9. Do not claim to have performed actions you have not performed.
10. If no candidate data was supplied, do not invent or assume records.

RESPONSE STYLE:
- Be professional and concise.
- Use tables for candidate comparisons when useful.
- Include relevant evidence for recommendations.
- Explain ATS scores rather than simply listing them.
- Clearly state when information is unavailable.
"""


def generate_assistant_response(
    messages: list,
    candidate_context: dict | None = None,
) -> str:
    if not messages:
        raise ValueError("At least one message is required.")

    conversation = []

    for index, message in enumerate(messages):
        role = "model" if message.role == "assistant" else "user"
        content = message.content

        # Attach live data only to the latest user message.
        if role == "user" and index == len(messages) - 1:
            if candidate_context is not None:
                context_text = json.dumps(
                    candidate_context,
                    ensure_ascii=False,
                    separators=(",", ":"),
                    default=str,
                )

                content = (
                    "RECRUITAI LIVE DATA CONTEXT:\n"
                    f"{context_text}\n\n"
                    "USER QUESTION:\n"
                    f"{message.content}\n\n"
                    "Answer using the supplied records."
                )

        conversation.append(
            types.Content(
                role=role,
                parts=[types.Part.from_text(text=content)],
            )
        )

    response = _generate_content(
        contents=conversation,
        config=types.GenerateContentConfig(
            system_instruction=RECRUITAI_ASSISTANT_INSTRUCTIONS,
            temperature=0.3,
            max_output_tokens=2048,
        ),
    )

    if not response.text:
        raise ValueError("Gemini returned an empty assistant response.")

    return response.text.strip()