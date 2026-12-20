"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Upload,
  Play,
  Users,
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowUpDown,
  Loader2,
  X,
  Target,
  BrainCircuit,
  BriefcaseBusiness,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface JobDescription {
  job_title: string;
  job_description: string;
  required_skills: string[];
  preferred_skills: string[];
  minimum_experience_years: number;
  preferred_education: string[];
  role_category: string | null;
}

interface CandidateProfile {
  full_name: string | null;
  email: string | null;
  phone?: string | null;
  technical_skills: string[];
  total_experience_years: number | null;
}

interface ATSResult {
  candidate_name: string;
  job_title: string;
  overall_score: number;
  score_breakdown: {
    required_skills: number;
    semantic_similarity: number;
    experience: number;
    projects: number;
    education: number;
    preferred_skills: number;
  };
  matched_required_skills: string[];
  missing_required_skills: string[];
  matched_preferred_skills: string[];
  missing_preferred_skills: string[];
  scoring_coverage: number;
}

interface ScreeningResult {
  candidateId: string;
  evaluationId: string;
  profile: CandidateProfile;
  ats: ATSResult;
  fileName: string;
}

interface FileStatus {
  fileName: string;
  status: "Pending" | "Processing" | "Completed" | "Failed";
  message?: string;
}

function parseSkills(value: string): string[] {
  return value
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
}

function ScoreBar({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">
          {Number(value ?? 0).toFixed(1)}%
        </span>
      </div>
      <Progress value={Math.min(100, Math.max(0, value ?? 0))} />
    </div>
  );
}

export default function ScreeningPage() {
  const [jobTitle, setJobTitle] = useState("Junior Cloud Engineer");
  const [jobDescription, setJobDescription] = useState("");
  const [requiredSkills, setRequiredSkills] = useState(
    "AWS, EC2, S3, IAM, VPC, Linux, Python, Networking"
  );
  const [preferredSkills, setPreferredSkills] = useState(
    "Docker, Terraform, Git, CloudWatch, Route 53, CI/CD"
  );
  const [minimumExperience, setMinimumExperience] = useState("0");
  const [preferredEducation, setPreferredEducation] = useState("");
  const [roleCategory, setRoleCategory] = useState("Cloud Engineering");

  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ScreeningResult[]>([]);
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);

  const [isScreening, setIsScreening] = useState(false);
  const [screeningError, setScreeningError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("highest");

  const filteredResults = useMemo(() => {
    const filtered = results.filter((result) => {
      const query = searchQuery.toLowerCase();

      return (
        (result.profile.full_name ?? "").toLowerCase().includes(query) ||
        (result.profile.email ?? "").toLowerCase().includes(query) ||
        result.fileName.toLowerCase().includes(query)
      );
    });

    return [...filtered].sort((a, b) =>
      sortOrder === "highest"
        ? b.ats.overall_score - a.ats.overall_score
        : a.ats.overall_score - b.ats.overall_score
    );
  }, [results, searchQuery, sortOrder]);

  const completedCount = fileStatuses.filter(
    (item) => item.status === "Completed"
  ).length;

  const failedCount = fileStatuses.filter(
    (item) => item.status === "Failed"
  ).length;

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFiles = Array.from(event.target.files ?? []);

    const validFiles = selectedFiles.filter((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase();
      return (
        (extension === "pdf" || extension === "docx") &&
        file.size <= 5 * 1024 * 1024
      );
    });

    setFiles((previous) => {
      const combined = [...previous, ...validFiles];
      return combined.filter(
        (file, index, array) =>
          array.findIndex(
            (item) =>
              item.name === file.name && item.size === file.size
          ) === index
      );
    });

    setScreeningError(
      selectedFiles.length !== validFiles.length
        ? "Only PDF and DOCX files up to 5 MB are supported. Invalid files were excluded."
        : null
    );

    event.target.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((previous) => previous.filter((_, i) => i !== index));
  };

  const updateFileStatus = (
    fileName: string,
    status: FileStatus["status"],
    message?: string
  ) => {
    setFileStatuses((previous) =>
      previous.map((item) =>
        item.fileName === fileName
          ? { ...item, status, message }
          : item
      )
    );
  };

  const startScreening = async () => {
    if (!files.length) {
      setScreeningError("Please upload at least one resume.");
      return;
    }

    if (!jobTitle.trim() || !jobDescription.trim()) {
      setScreeningError(
        "Please enter the job title and job description."
      );
      return;
    }

    const experience = Number(minimumExperience);

    if (!Number.isFinite(experience) || experience < 0) {
      setScreeningError("Enter a valid minimum experience.");
      return;
    }

    const job: JobDescription = {
      job_title: jobTitle.trim(),
      job_description: jobDescription.trim(),
      required_skills: parseSkills(requiredSkills),
      preferred_skills: parseSkills(preferredSkills),
      minimum_experience_years: experience,
      preferred_education: parseSkills(preferredEducation),
      role_category: roleCategory.trim() || null,
    };

    setIsScreening(true);
    setScreeningError(null);
    setResults([]);

    setFileStatuses(
      files.map((file) => ({
        fileName: file.name,
        status: "Pending",
      }))
    );

    const screeningResults: ScreeningResult[] = [];

    for (const file of files) {
      try {
        updateFileStatus(file.name, "Processing");

        // Step 1: Upload and parse the resume.
        const formData = new FormData();
        formData.append("file", file);

        const parseResponse = await fetch(
          `${API_URL}/api/candidates/parse`,
          {
            method: "POST",
            body: formData,
          }
        );

        if (!parseResponse.ok) {
          const errorData = await parseResponse.json().catch(() => null);
          throw new Error(
            errorData?.detail || `Resume parsing failed (${parseResponse.status})`
          );
        }

        const parseData = await parseResponse.json();

        const candidateId = parseData.candidate_id;
        const profile = parseData.profile as CandidateProfile;

        if (!candidateId || !profile) {
          throw new Error("The backend returned an invalid candidate profile.");
        }

        // Step 2: Evaluate the candidate against the selected job.
        const evaluationResponse = await fetch(
          `${API_URL}/api/candidates/${candidateId}/evaluate`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(job),
          }
        );

        if (!evaluationResponse.ok) {
          const errorData = await evaluationResponse.json().catch(() => null);
          throw new Error(
            errorData?.detail ||
              `ATS evaluation failed (${evaluationResponse.status})`
          );
        }

        const evaluationData = await evaluationResponse.json();

        const ats = evaluationData.ats_result as ATSResult;

        if (!ats || typeof ats.overall_score !== "number") {
          throw new Error("The backend returned an invalid ATS evaluation.");
        }

        screeningResults.push({
          candidateId,
          evaluationId: evaluationData.evaluation_id,
          profile,
          ats,
          fileName: file.name,
        });

        updateFileStatus(file.name, "Completed");
        setResults([...screeningResults]);
      } catch (error) {
        updateFileStatus(
          file.name,
          "Failed",
          error instanceof Error ? error.message : "Screening failed."
        );
      }
    }

    setIsScreening(false);
  };

  return (
    <DashboardShell>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Resume Screening
          </h1>
          <p className="mt-2 text-muted-foreground">
            Upload resumes and evaluate candidates using RecruitAI's ATS engine.
          </p>
        </div>

        {/* Screening Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-primary/10 p-3">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Uploaded Resumes
                </p>
                <p className="text-2xl font-bold">{files.length}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-blue-500/10 p-3">
                <Users className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Evaluated Candidates
                </p>
                <p className="text-2xl font-bold">{completedCount}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-emerald-500/10 p-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Failed Screenings
                </p>
                <p className="text-2xl font-bold">{failedCount}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Job Description */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BriefcaseBusiness className="h-5 w-5" />
              Job Requirements
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Define the role and requirements used by the ATS engine.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Job Title</label>
                <Input
                  value={jobTitle}
                  onChange={(event) => setJobTitle(event.target.value)}
                  placeholder="e.g. Junior Cloud Engineer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Role Category</label>
                <Input
                  value={roleCategory}
                  onChange={(event) => setRoleCategory(event.target.value)}
                  placeholder="e.g. Cloud Engineering"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Job Description</label>
              <Textarea
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                placeholder="Describe responsibilities, expectations, and qualifications..."
                rows={5}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Required Skills
                </label>
                <Textarea
                  value={requiredSkills}
                  onChange={(event) => setRequiredSkills(event.target.value)}
                  placeholder="AWS, EC2, S3, Linux, Python"
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  Separate skills with commas.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Preferred Skills
                </label>
                <Textarea
                  value={preferredSkills}
                  onChange={(event) => setPreferredSkills(event.target.value)}
                  placeholder="Docker, Terraform, Git"
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  Separate skills with commas.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Minimum Experience (Years)
                </label>
                <Input
                  type="number"
                  min="0"
                  step="0.5"
                  value={minimumExperience}
                  onChange={(event) =>
                    setMinimumExperience(event.target.value)
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Preferred Education
                </label>
                <Input
                  value={preferredEducation}
                  onChange={(event) =>
                    setPreferredEducation(event.target.value)
                  }
                  placeholder="BCA, B.Tech, MCA"
                />
                <p className="text-xs text-muted-foreground">
                  Separate qualifications with commas.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Resume Upload */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload Resumes
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Upload PDF or DOCX resumes. Each resume is parsed and evaluated
              individually using the backend ATS engine.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <Input
              type="file"
              accept=".pdf,.docx"
              multiple
              disabled={isScreening}
              onChange={handleFileChange}
            />

            <p className="text-xs text-muted-foreground">
              Supported formats: PDF and DOCX. Maximum file size: 5 MB each.
            </p>

            {files.length > 0 && (
              <div className="space-y-3 rounded-lg border p-4">
                <p className="text-sm font-medium">
                  Selected files ({files.length})
                </p>

                {files.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="flex items-center gap-3 text-sm"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">
                      {file.name}
                    </span>

                    {!isScreening && (
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Remove ${file.name}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {screeningError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {screeningError}
              </div>
            )}

            <Button
              onClick={startScreening}
              disabled={isScreening || files.length === 0}
            >
              {isScreening ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing Resumes...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Start ATS Screening
                </>
              )}
            </Button>

            {fileStatuses.length > 0 && (
              <div className="space-y-3 border-t pt-4">
                <h3 className="text-sm font-semibold">
                  Screening Progress
                </h3>

                {fileStatuses.map((item, index) => (
                  <div
                    key={`${item.fileName}-${index}`}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.fileName}</p>
                      {item.message && (
                        <p className="mt-1 text-xs text-destructive">
                          {item.message}
                        </p>
                      )}
                    </div>

                    <Badge
                      variant={
                        item.status === "Completed"
                          ? "default"
                          : item.status === "Failed"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actual ATS Results */}
        {results.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-semibold">
                  ATS Screening Results
                </h2>
                <p className="text-sm text-muted-foreground">
                  Actual results returned by your FastAPI ATS engine.
                </p>
              </div>

              <Badge variant="secondary">
                {results.length} evaluated candidates
              </Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Search candidates..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />

              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="highest">Highest score first</option>
                <option value="lowest">Lowest score first</option>
              </select>
            </div>

            {filteredResults.map((result) => (
              <Card key={result.evaluationId}>
                <CardHeader>
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <CardTitle className="text-lg">
                        <Link
                          href={`/candidates/${result.candidateId}`}
                          className="text-primary hover:underline"
                        >
                          {result.profile.full_name || "Unnamed Candidate"}
                        </Link>
                      </CardTitle>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {result.profile.email || "Email not available"}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {result.fileName}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {result.ats.job_title}
                      </p>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-3xl font-bold tabular-nums">
                        {result.ats.overall_score.toFixed(2)}%
                      </p>
                      <Badge variant="secondary">ATS Match Score</Badge>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">
                        Experience
                      </p>
                      <p className="mt-1 font-semibold">
                        {result.profile.total_experience_years ?? "Not specified"}
                        {result.profile.total_experience_years !== null &&
                          " years"}
                      </p>
                    </div>

                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">
                        Required Skills
                      </p>
                      <p className="mt-1 font-semibold">
                        {result.ats.matched_required_skills.length}/
                        {result.ats.matched_required_skills.length +
                          result.ats.missing_required_skills.length}
                      </p>
                    </div>

                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">
                        Scoring Coverage
                      </p>
                      <p className="mt-1 font-semibold">
                        {result.ats.scoring_coverage}%
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                      <Target className="h-4 w-4" />
                      ATS Score Breakdown
                    </h3>

                    <div className="grid gap-4 md:grid-cols-2">
                      <ScoreBar
                        label="Required Skills"
                        value={result.ats.score_breakdown.required_skills}
                      />
                      <ScoreBar
                        label="Semantic Similarity"
                        value={result.ats.score_breakdown.semantic_similarity}
                      />
                      <ScoreBar
                        label="Project Relevance"
                        value={result.ats.score_breakdown.projects}
                      />
                      <ScoreBar
                        label="Experience"
                        value={result.ats.score_breakdown.experience}
                      />
                      <ScoreBar
                        label="Education"
                        value={result.ats.score_breakdown.education}
                      />
                      <ScoreBar
                        label="Preferred Skills"
                        value={result.ats.score_breakdown.preferred_skills}
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="space-y-3">
                      <h3 className="flex items-center gap-2 text-sm font-semibold">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Matched Required Skills
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {result.ats.matched_required_skills.length > 0 ? (
                          result.ats.matched_required_skills.map((skill) => (
                            <Badge key={skill} variant="secondary">
                              {skill}
                            </Badge>
                          ))
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            No matched required skills identified.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="flex items-center gap-2 text-sm font-semibold">
                        <AlertCircle className="h-4 w-4 text-amber-600" />
                        Missing Required Skills
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {result.ats.missing_required_skills.length > 0 ? (
                          result.ats.missing_required_skills.map((skill) => (
                            <Badge key={skill} variant="outline">
                              {skill}
                            </Badge>
                          ))
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            No missing required skills identified.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold">
                        Matched Preferred Skills
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {result.ats.matched_preferred_skills.map((skill) => (
                          <Badge key={skill} variant="secondary">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold">
                        Missing Preferred Skills
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {result.ats.missing_preferred_skills.map((skill) => (
                          <Badge key={skill} variant="outline">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
                    <BrainCircuit className="mt-0.5 h-4 w-4 shrink-0" />
                    A missing skill means it was not identified in the available
                    resume evidence. It does not prove the candidate lacks that
                    skill. ATS scores are prototype matching scores, not hiring
                    probabilities.
                  </div>
                </CardContent>
              </Card>
            ))}

            {filteredResults.length === 0 && (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No candidates match your search.
                </CardContent>
              </Card>
            )}
          </section>
        )}
      </div>
    </DashboardShell>
  );
}