from io import BytesIO
from pathlib import Path

import pymupdf
from docx import Document


class ResumeParserError(Exception):
    """Raised when a resume cannot be parsed."""


def extract_pdf_text(file_bytes: bytes) -> str:
    """Extract text from a PDF resume."""

    try:
        text_parts = []

        with pymupdf.open(stream=file_bytes, filetype="pdf") as pdf:
            for page in pdf:
                page_text = page.get_text("text")
                if page_text.strip():
                    text_parts.append(page_text)

        return "\n".join(text_parts).strip()

    except Exception as exc:
        raise ResumeParserError(
            "Unable to read the PDF resume."
        ) from exc


def extract_docx_text(file_bytes: bytes) -> str:
    """Extract text from a DOCX resume."""

    try:
        document = Document(BytesIO(file_bytes))

        text_parts = []

        for paragraph in document.paragraphs:
            if paragraph.text.strip():
                text_parts.append(paragraph.text)

        # Extract text from tables as well.
        for table in document.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text.strip():
                        text_parts.append(cell.text)

        return "\n".join(text_parts).strip()

    except Exception as exc:
        raise ResumeParserError(
            "Unable to read the DOCX resume."
        ) from exc


def extract_resume_text(
    file_bytes: bytes,
    filename: str,
) -> str:
    """Extract text from a supported resume file."""

    if not file_bytes:
        raise ResumeParserError("The uploaded resume is empty.")

    extension = Path(filename).suffix.lower()

    if extension == ".pdf":
        extracted_text = extract_pdf_text(file_bytes)

    elif extension == ".docx":
        extracted_text = extract_docx_text(file_bytes)

    else:
        raise ResumeParserError(
            "Unsupported file format. Upload PDF or DOCX."
        )

    if not extracted_text:
        raise ResumeParserError(
            "No readable text found in the resume."
        )

    return extracted_text
