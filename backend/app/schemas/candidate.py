from pydantic import BaseModel, EmailStr, Field

class Experience(BaseModel):
    job_title: str | None = None
    company: str | None = None
    duration: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    experience_type: str | None = None
    description: str | None = None

class Education(BaseModel):
    degree: str | None = None
    institution: str | None = None
    graduation_year: str | None = None


class Project(BaseModel):
    name: str | None = None
    description: str | None = None
    technologies: list[str] = Field(default_factory=list)


class Certification(BaseModel):
    name: str
    issuer: str | None = None
    year: str | None = None


class CandidateProfile(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None

    professional_summary: str | None = None
    total_experience_years: float | None = None

    technical_skills: list[str] = Field(default_factory=list)
    soft_skills: list[str] = Field(default_factory=list)

    experience: list[Experience] = Field(default_factory=list)
    education: list[Education] = Field(default_factory=list)
    projects: list[Project] = Field(default_factory=list)
    certifications: list[Certification] = Field(default_factory=list)
