from sentence_transformers import SentenceTransformer

from app.schemas.candidate import CandidateProfile
from app.schemas.job import JobDescription


# --------------------------------------------------
# 1. ATS SCORING WEIGHTS
# --------------------------------------------------

WEIGHTS = {
    "required_skills": 30,
    "semantic_similarity": 25,
    "experience": 15,
    "projects": 15,
    "education": 5,
    "preferred_skills": 10,
}


# --------------------------------------------------
# 2. LOAD SEMANTIC EMBEDDING MODEL
# --------------------------------------------------

embedding_model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2",
    device="cpu",
)


# --------------------------------------------------
# 3. SKILL ALIASES AND MULTI-CONCEPT MAPPING
# --------------------------------------------------

SKILL_ALIASES = {
    "amazon web services": ["aws"],
    "aws": ["aws"],

    "aws s3": ["aws", "s3"],
    "amazon s3": ["aws", "s3"],

    "aws iam": ["aws", "iam"],
    "amazon iam": ["aws", "iam"],

    "aws ec2": ["aws", "ec2"],
    "amazon ec2": ["aws", "ec2"],

    "aws glue": ["aws", "glue"],
    "aws athena": ["aws", "athena"],
    "aws lambda": ["aws", "lambda"],
    "aws redshift": ["aws", "redshift"],
    "aws cloudwatch": ["aws", "cloudwatch"],
    "aws route 53": ["aws", "route 53"],

    "linux shell scripting": ["linux"],
    "linux command line": ["linux"],

    "git/github": ["git"],
    "github": ["git"],

    "apache spark": ["spark"],
    "apache kafka": ["kafka"],
    "confluent kafka": ["kafka"],

    "pyspark": ["pyspark"],
}


# --------------------------------------------------
# 4. TEXT NORMALIZATION
# --------------------------------------------------

def normalize(value: str) -> str:
    """Normalize text for consistent comparison."""

    return " ".join(
        value.lower().strip().split()
    )


# --------------------------------------------------
# 5. MULTI-CONCEPT SKILL EXTRACTION
# --------------------------------------------------

def get_skill_concepts(skill: str) -> set[str]:
    """
    Convert a skill into one or more canonical concepts.

    Examples:
        AWS S3 -> {aws, s3}
        AWS Glue -> {aws, glue}
        Linux Shell Scripting -> {linux}
        Apache Kafka -> {kafka}
        PySpark -> {pyspark}
    """

    normalized = normalize(skill)

    if normalized in SKILL_ALIASES:
        return set(SKILL_ALIASES[normalized])

    # Recognize AWS services written with an AWS prefix.
    if normalized.startswith("aws "):
        service = normalized[4:].strip()

        if service:
            return {"aws", service}

    return {normalized}


# --------------------------------------------------
# 6. SKILL MATCHING
# --------------------------------------------------

def calculate_skill_score(
    candidate_skills,
    target_skills,
):
    """
    Compare candidate skills with job requirements.

    Supports multi-concept skill recognition.

    Returns:
        score
        matched skills
        missing skills
    """

    if not target_skills:
        return 100.0, [], []

    candidate_concepts = set()

    for skill in candidate_skills:
        candidate_concepts.update(
            get_skill_concepts(skill)
        )

    matched = []
    missing = []

    for target in target_skills:
        target_concepts = get_skill_concepts(target)

        # A requirement matches when all its concepts
        # are represented in the candidate profile.
        if target_concepts.issubset(candidate_concepts):
            matched.append(target)
        else:
            missing.append(target)

    score = (
        len(matched) / len(target_skills)
    ) * 100

    return (
        round(score, 2),
        matched,
        missing,
    )


# --------------------------------------------------
# 7. SEMANTIC SIMILARITY
# --------------------------------------------------

def calculate_semantic_similarity(
    candidate: CandidateProfile,
    job: JobDescription,
):
    """Calculate semantic similarity between candidate and job."""

    candidate_text = " ".join(filter(None, [
        candidate.professional_summary or "",
        " ".join(candidate.technical_skills),
        " ".join(
            project.description or ""
            for project in candidate.projects
        ),
    ]))

    job_text = job.job_description

    if not candidate_text.strip() or not job_text.strip():
        return 0.0

    embeddings = embedding_model.encode(
        [candidate_text, job_text],
        normalize_embeddings=True,
    )

    similarity = float(
        embeddings[0] @ embeddings[1]
    )

    return round(
        max(0.0, min(1.0, similarity)) * 100,
        2,
    )


# --------------------------------------------------
# 8. EXPERIENCE SCORE
# --------------------------------------------------

def calculate_experience_score(
    candidate: CandidateProfile,
    job: JobDescription,
):
    """Calculate experience score based on job requirements."""

    required_years = job.minimum_experience_years
    candidate_years = candidate.total_experience_years

    if required_years <= 0:
        return 100.0

    if candidate_years is None:
        return None

    if candidate_years >= required_years:
        return 100.0

    return round(
        (candidate_years / required_years) * 100,
        2,
    )


# --------------------------------------------------
# 9. PROJECT RELEVANCE SCORE
# --------------------------------------------------

def calculate_project_score(
    candidate: CandidateProfile,
    job: JobDescription,
):
    """Evaluate project relevance using skills and descriptions."""

    if not candidate.projects:
        return 0.0

    target_skills = (
        job.required_skills
        + job.preferred_skills
    )

    project_technologies = [
        technology
        for project in candidate.projects
        for technology in project.technologies
    ]

    technology_score, _, _ = calculate_skill_score(
        project_technologies,
        target_skills,
    )

    project_texts = []

    for project in candidate.projects:
        project_text = " ".join(filter(None, [
            project.name or "",
            project.description or "",
            " ".join(project.technologies),
        ]))

        if project_text.strip():
            project_texts.append(project_text)

    if not project_texts:
        return round(technology_score, 2)

    embeddings = embedding_model.encode(
        project_texts + [job.job_description],
        normalize_embeddings=True,
    )

    job_embedding = embeddings[-1]

    similarities = [
        max(
            0.0,
            min(1.0, float(embedding @ job_embedding)),
        ) * 100
        for embedding in embeddings[:-1]
    ]

    top_scores = sorted(
        similarities,
        reverse=True,
    )[:3]

    description_score = (
        sum(top_scores) / len(top_scores)
        if top_scores
        else 0.0
    )

    final_project_score = (
        technology_score * 0.50
        + description_score * 0.50
    )

    return round(final_project_score, 2)


# --------------------------------------------------
# 10. EDUCATION SCORE
# --------------------------------------------------

def calculate_education_score(
    candidate: CandidateProfile,
    job: JobDescription,
):
    """Compare candidate education with preferred education."""

    if not job.preferred_education:
        return 100.0

    candidate_education = " ".join(
        education.degree or ""
        for education in candidate.education
    )

    if not candidate_education:
        return 0.0

    candidate_text = normalize(candidate_education)

    matches = any(
        normalize(degree) in candidate_text
        for degree in job.preferred_education
    )

    return 100.0 if matches else 0.0


# --------------------------------------------------
# 11. FINAL ATS EVALUATION
# --------------------------------------------------

def calculate_ats_score(
    candidate: CandidateProfile,
    job: JobDescription,
):
    """Calculate overall ATS score and detailed breakdown."""

    # Required skills
    (
        required_score,
        matched_required,
        missing_required,
    ) = calculate_skill_score(
        candidate.technical_skills,
        job.required_skills,
    )

    # Preferred skills
    (
        preferred_score,
        matched_preferred,
        missing_preferred,
    ) = calculate_skill_score(
        candidate.technical_skills,
        job.preferred_skills,
    )

    # Individual evaluation components
    semantic_score = calculate_semantic_similarity(
        candidate,
        job,
    )

    experience_score = calculate_experience_score(
        candidate,
        job,
    )

    project_score = calculate_project_score(
        candidate,
        job,
    )

    education_score = calculate_education_score(
        candidate,
        job,
    )

    # Score breakdown
    scores = {
        "required_skills": required_score,
        "semantic_similarity": semantic_score,
        "experience": experience_score,
        "projects": project_score,
        "education": education_score,
        "preferred_skills": preferred_score,
    }

    # Exclude unavailable components and redistribute their weights.
    available_scores = {
        name: score
        for name, score in scores.items()
        if score is not None
    }

    available_weight = sum(
        WEIGHTS[name]
        for name in available_scores
    )

    final_score = (
        sum(
            score * WEIGHTS[name]
            for name, score in available_scores.items()
        )
        / available_weight
        if available_weight
        else 0.0
    )

    return {
        "candidate_name": candidate.full_name,
        "job_title": job.job_title,

        "overall_score": round(final_score, 2),

        "score_breakdown": scores,

        "matched_required_skills": matched_required,
        "missing_required_skills": missing_required,

        "matched_preferred_skills": matched_preferred,
        "missing_preferred_skills": missing_preferred,

        "scoring_coverage": round(
            available_weight,
            2,
        ),
    }
