from pydantic import BaseModel, Field

class JobDescription(BaseModel):
    job_title: str
    job_description: str

    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)

    minimum_experience_years: float = 0
    preferred_education: list[str] = Field(default_factory=list)

    role_category: str | None = None
