
"use client";

import { useEffect, useState } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { RecruitmentChart } from "@/components/dashboard/recruitment-chart";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Users,
  BriefcaseBusiness,
  UserCheck,
  CalendarDays,
  BrainCircuit,
  Target,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  XCircle,
  Activity,
  FileSearch,
  ChartNoAxesCombined,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Candidate {
  candidate_id: string;
  full_name: string | null;
  technical_skills: string[];
  total_experience_years: number | null;
}

interface CandidatesResponse {
  total_candidates: number;
  candidates: Candidate[];
}

interface DashboardOverview {
  total_candidates: number;
  total_evaluations: number;
  evaluated_candidates: number;
  job_roles_evaluated: number;
  job_titles: string[];
  monthly_activity: {
    month: string;
    applications: number;
    evaluations: number;
  }[];
  last_updated: string;
}

interface EvaluationResponse {
  evaluation: {
    candidate_id: string;
    evaluation_id: string;
    job_description: {
      job_title: string;
    };
    ats_result: {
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
    };
  };
  storage_key: string;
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
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">
          {value.toFixed(2)}%
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{
            width: `${Math.min(100, Math.max(0, value))}%`,
          }}
        />
      </div>
    </div>
  );
}

function SkillList({
  title,
  skills,
  matched,
}: {
  title: string;
  skills: string[];
  matched: boolean;
}) {
  const Icon = matched ? CheckCircle2 : XCircle;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">{title}</h4>
        <span className="text-xs text-muted-foreground">
          {skills.length} skills
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {skills.length > 0 ? (
          skills.map((skill) => (
            <span
              key={skill}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                matched
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400"
              }`}
            >
              <Icon className="h-3 w-3" />
              {skill}
            </span>
          ))
        ) : (
          <p className="text-xs text-muted-foreground">
            No skills in this category.
          </p>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState("");

  const [isCandidatesLoading, setIsCandidatesLoading] = useState(true);
  const [candidatesError, setCandidatesError] = useState<string | null>(null);

  const [evaluationData, setEvaluationData] =
    useState<EvaluationResponse | null>(null);

  const [isEvaluationLoading, setIsEvaluationLoading] = useState(false);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);

  const [dashboardData, setDashboardData] =
    useState<DashboardOverview | null>(null);

  const [isDashboardLoading, setIsDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  // Fetch dashboard analytics.
  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboard = async () => {
      try {
        setIsDashboardLoading(true);
        setDashboardError(null);

        const response = await fetch(
          `${API_URL}/api/candidates/dashboard/overview`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(`Dashboard API failed (${response.status})`);
        }

        const data: DashboardOverview = await response.json();
        setDashboardData(data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setDashboardError(
          error instanceof Error
            ? error.message
            : "Unable to load dashboard analytics."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsDashboardLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => controller.abort();
  }, []);

  // Fetch all candidates.
  useEffect(() => {
    const controller = new AbortController();

    const fetchCandidates = async () => {
      try {
        setIsCandidatesLoading(true);
        setCandidatesError(null);

        const response = await fetch(`${API_URL}/api/candidates/`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch candidates (${response.status})`
          );
        }

        const data: CandidatesResponse = await response.json();

        setCandidates(data.candidates);

        if (data.candidates.length > 0) {
          setSelectedCandidateId(data.candidates[0].candidate_id);
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setCandidatesError(
          error instanceof Error
            ? error.message
            : "Unable to load candidates."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsCandidatesLoading(false);
        }
      }
    };

    fetchCandidates();

    return () => controller.abort();
  }, []);

  // Fetch latest ATS evaluation when candidate changes.
  useEffect(() => {
    if (!selectedCandidateId) {
      setEvaluationData(null);
      setEvaluationError(null);
      setIsEvaluationLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchEvaluation = async () => {
      try {
        setIsEvaluationLoading(true);
        setEvaluationError(null);
        setEvaluationData(null);

        const response = await fetch(
          `${API_URL}/api/candidates/${selectedCandidateId}/latest-evaluation`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (response.status === 404) {
          setEvaluationError(
            "This candidate has not been evaluated yet."
          );
          return;
        }

        if (!response.ok) {
          throw new Error(
            `Failed to fetch ATS evaluation (${response.status})`
          );
        }

        const data: EvaluationResponse = await response.json();
        setEvaluationData(data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setEvaluationError(
          error instanceof Error
            ? error.message
            : "Unable to load ATS evaluation."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsEvaluationLoading(false);
        }
      }
    };

    fetchEvaluation();

    return () => controller.abort();
  }, [selectedCandidateId]);

  const ats = evaluationData?.evaluation.ats_result;

  const latestEvaluation = ats
    ? {
        candidateName: ats.candidate_name,
        jobTitle: ats.job_title,
        score: ats.overall_score,
        requiredSkills: ats.score_breakdown.required_skills,
        preferredSkills: ats.score_breakdown.preferred_skills,
        semanticSimilarity: ats.score_breakdown.semantic_similarity,
        projectRelevance: ats.score_breakdown.projects,
        experience: ats.score_breakdown.experience,
        education: ats.score_breakdown.education,
        coverage: ats.scoring_coverage,
        matchedRequired: ats.matched_required_skills,
        missingRequired: ats.missing_required_skills,
        matchedPreferred: ats.matched_preferred_skills,
        missingPreferred: ats.missing_preferred_skills,
      }
    : null;

  const selectedCandidate = candidates.find(
    (candidate) => candidate.candidate_id === selectedCandidateId
  );

  const dashboardMetrics = [
    {
      title: "Total Candidates",
      value: dashboardData?.total_candidates,
      icon: Users,
      description: "Stored candidate profiles",
    },
    {
      title: "ATS Evaluations",
      value: dashboardData?.total_evaluations,
      icon: BriefcaseBusiness,
      description: "Total saved evaluations",
    },
    {
      title: "Evaluated Candidates",
      value: dashboardData?.evaluated_candidates,
      icon: UserCheck,
      description: "Unique evaluated profiles",
    },
    {
      title: "Job Roles Evaluated",
      value: dashboardData?.job_roles_evaluated,
      icon: CalendarDays,
      description: "Unique evaluated job titles",
    },
  ];

  return (
    <DashboardShell>
      <div className="space-y-8">
        {/* Dashboard Heading */}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Overview
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Monitor your hiring pipeline, evaluate candidates, and track
            recruitment performance.
          </p>
        </div>

        {/* Live Recruitment Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {dashboardMetrics.map((metric) => (
            <Card key={metric.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {metric.title}
                </CardTitle>

                <metric.icon className="h-5 w-5 text-muted-foreground" />
              </CardHeader>

              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {isDashboardLoading
                    ? "..."
                    : dashboardError
                      ? "—"
                      : metric.value ?? 0}
                </div>

                <p className="mt-1 text-xs text-muted-foreground">
                  {metric.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {dashboardError && (
          <p className="text-sm text-destructive">
            Unable to load live metrics: {dashboardError}
          </p>
        )}

        {/* ATS Engine Overview */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-primary" />

                <h2 className="text-xl font-semibold tracking-tight">
                  ATS Engine Overview
                </h2>
              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                AI-assisted candidate evaluation and explainable matching.
              </p>
            </div>

            <span className="w-fit rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Dynamic candidate evaluation
            </span>
          </div>

          {/* Candidate Selection */}
          <Card>
            <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold">Select Candidate</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Choose a candidate to view their latest ATS evaluation.
                </p>
              </div>

              <div className="w-full sm:max-w-sm">
                <select
                  value={selectedCandidateId}
                  onChange={(event) =>
                    setSelectedCandidateId(event.target.value)
                  }
                  disabled={
                    isCandidatesLoading || candidates.length === 0
                  }
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Select a candidate</option>

                  {candidates.map((candidate) => (
                    <option
                      key={candidate.candidate_id}
                      value={candidate.candidate_id}
                    >
                      {candidate.full_name || "Unnamed Candidate"} —{" "}
                      {candidate.candidate_id.slice(0, 8)}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          {isCandidatesLoading ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Loading candidates...
              </CardContent>
            </Card>
          ) : candidatesError ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="font-medium text-destructive">
                  Unable to load candidates
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {candidatesError}
                </p>
              </CardContent>
            </Card>
          ) : candidates.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No candidates found. Upload a resume to get started.
              </CardContent>
            </Card>
          ) : isEvaluationLoading ? (
            <Card>
              <CardContent className="flex items-center justify-center gap-3 py-12">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="text-sm text-muted-foreground">
                  Loading candidate ATS evaluation...
                </p>
              </CardContent>
            </Card>
          ) : evaluationError ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="font-medium text-muted-foreground">
                  {evaluationError}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {selectedCandidate?.full_name || "Selected candidate"}
                </p>
              </CardContent>
            </Card>
          ) : latestEvaluation ? (
            <>
              {/* ATS KPI Cards */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Latest ATS Score
                    </CardTitle>
                    <Target className="h-5 w-5 text-muted-foreground" />
                  </CardHeader>

                  <CardContent>
                    <div className="text-3xl font-bold tabular-nums">
                      {latestEvaluation.score.toFixed(2)}%
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {latestEvaluation.jobTitle}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Required Skills
                    </CardTitle>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  </CardHeader>

                  <CardContent>
                    <div className="text-3xl font-bold tabular-nums">
                      {latestEvaluation.matchedRequired.length}/
                      {latestEvaluation.matchedRequired.length +
                        latestEvaluation.missingRequired.length}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Required skills matched
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Semantic Similarity
                    </CardTitle>
                    <Activity className="h-5 w-5 text-muted-foreground" />
                  </CardHeader>

                  <CardContent>
                    <div className="text-3xl font-bold tabular-nums">
                      {latestEvaluation.semanticSimilarity.toFixed(2)}%
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Resume and job relevance
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Scoring Coverage
                    </CardTitle>
                    <ShieldCheck className="h-5 w-5 text-muted-foreground" />
                  </CardHeader>

                  <CardContent>
                    <div className="text-3xl font-bold tabular-nums">
                      {latestEvaluation.coverage}%
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Evaluation components available
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* ATS Score and Breakdown */}
              <div className="grid gap-6 xl:grid-cols-3">
                <Card className="xl:col-span-1">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ChartNoAxesCombined className="h-4 w-4" />
                      Candidate Match Score
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="flex flex-col items-center justify-center py-6">
                    <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-[12px] border-muted">
                      <div
                        className="absolute inset-[-12px] rounded-full"
                        style={{
                          background: `conic-gradient(hsl(var(--primary)) ${
                            latestEvaluation.score * 3.6
                          }deg, transparent 0deg)`,
                          mask: "radial-gradient(farthest-side, transparent calc(100% - 12px), black calc(100% - 11px))",
                          WebkitMask:
                            "radial-gradient(farthest-side, transparent calc(100% - 12px), black calc(100% - 11px))",
                        }}
                      />

                      <div className="text-center">
                        <div className="text-3xl font-bold tabular-nums">
                          {latestEvaluation.score.toFixed(1)}%
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Match score
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 text-center">
                      <p className="text-sm font-semibold">
                        {latestEvaluation.candidateName}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {latestEvaluation.jobTitle}
                      </p>
                    </div>

                    <div className="mt-5 w-full rounded-lg bg-muted/60 p-3 text-center text-xs text-muted-foreground">
                      Prototype score, not a hiring probability.
                    </div>
                  </CardContent>
                </Card>

                <Card className="xl:col-span-2">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Activity className="h-4 w-4" />
                      Evaluation Breakdown
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-5">
                    <ScoreBar
                      label="Required Skills"
                      value={latestEvaluation.requiredSkills}
                    />
                    <ScoreBar
                      label="Semantic Similarity"
                      value={latestEvaluation.semanticSimilarity}
                    />
                    <ScoreBar
                      label="Project Relevance"
                      value={latestEvaluation.projectRelevance}
                    />
                    <ScoreBar
                      label="Experience"
                      value={latestEvaluation.experience}
                    />
                    <ScoreBar
                      label="Education"
                      value={latestEvaluation.education}
                    />
                    <ScoreBar
                      label="Preferred Skills"
                      value={latestEvaluation.preferredSkills}
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Skill Gap Analysis */}
              <Card>
                <CardHeader>
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <FileSearch className="h-4 w-4" />
                        Skill Gap Analysis
                      </CardTitle>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Evidence-based skill comparison from the latest evaluation.
                      </p>
                    </div>

                    <span className="text-xs text-muted-foreground">
                      {latestEvaluation.matchedRequired.length} required skills matched
                    </span>
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="grid gap-6 md:grid-cols-2">
                    <SkillList
                      title="Matched Required Skills"
                      skills={latestEvaluation.matchedRequired}
                      matched={true}
                    />
                    <SkillList
                      title="Missing Required Skills"
                      skills={latestEvaluation.missingRequired}
                      matched={false}
                    />
                    <SkillList
                      title="Matched Preferred Skills"
                      skills={latestEvaluation.matchedPreferred}
                      matched={true}
                    />
                    <SkillList
                      title="Missing Preferred Skills"
                      skills={latestEvaluation.missingPreferred}
                      matched={false}
                    />
                  </div>

                  <div className="mt-6 rounded-lg border bg-muted/30 p-3">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      A missing skill means it was not identified in the available
                      resume evidence. It does not prove that the candidate lacks
                      that skill.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : null}
        </section>

        {/* Live Recruitment Chart and AI Insights */}
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <RecruitmentChart
              data={dashboardData?.monthly_activity ?? []}
              loading={isDashboardLoading}
            />
          </div>

          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                AI Insights
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4 text-sm">
              {latestEvaluation ? (
                <>
                  <p className="text-muted-foreground">
                    Latest evaluation observation based on stored candidate evidence.
                  </p>

                  <div className="rounded-lg border p-3">
                    <p className="font-medium">
                      Latest evaluation observation
                    </p>

                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      The evaluated profile demonstrates{" "}
                      {latestEvaluation.matchedRequired.join(", ") || "no identified"}{" "}
                      exposure. The following required skills were not identified
                      in the resume:{" "}
                      {latestEvaluation.missingRequired.length > 0
                        ? latestEvaluation.missingRequired.join(", ")
                        : "None"}.
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground">
                  Select an evaluated candidate to view evidence-based observations.
                </p>
              )}

              <p className="font-medium">Dashboard data</p>

              <ul className="space-y-2 text-muted-foreground">
                <li>
                  Candidate profiles:{" "}
                  {dashboardData?.total_candidates ?? "—"}
                </li>
                <li>
                  ATS evaluations:{" "}
                  {dashboardData?.total_evaluations ?? "—"}
                </li>
                <li>
                  Evaluated candidates:{" "}
                  {dashboardData?.evaluated_candidates ?? "—"}
                </li>
                <li>
                  Job roles evaluated:{" "}
                  {dashboardData?.job_roles_evaluated ?? "—"}
                </li>
              </ul>

              {dashboardData?.last_updated && (
                <p className="text-xs text-muted-foreground">
                  Last updated:{" "}
                  {new Date(dashboardData.last_updated).toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}