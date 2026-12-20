"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Users,
  UserCheck,
  Clock,
  Search,
  Loader2,
  RefreshCw,
  AlertCircle,
  FileSearch,
  Trash2,
  CheckCircle2,
  X,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Candidate {
  candidate_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  technical_skills: string[];
  total_experience_years: number | null;
  profile_storage_key: string;
}

interface CandidatesResponse {
  total_candidates: number;
  candidates: Candidate[];
}

interface LatestEvaluationResponse {
  evaluation: {
    candidate_id: string;
    evaluation_id: string;
    job_description: {
      job_title: string;
    };
    ats_result: {
      overall_score: number;
      job_title?: string;
    };
  };
  storage_key: string;
}

interface CandidateWithEvaluation extends Candidate {
  evaluation: LatestEvaluationResponse["evaluation"] | null;
  evaluationLoading: boolean;
}

type CandidateFilter = "All" | "Evaluated" | "Not evaluated";

const filters: CandidateFilter[] = [
  "All",
  "Evaluated",
  "Not evaluated",
];

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getScoreStyle(score: number) {
  if (score >= 85) return "text-green-600";
  if (score >= 70) return "text-yellow-600";
  return "text-red-600";
}

function getStatusStyle(evaluated: boolean) {
  return evaluated
    ? "border-green-500/20 bg-green-500/10 text-green-600"
    : "border-yellow-500/20 bg-yellow-500/10 text-yellow-600";
}

function formatExperience(years: number | null) {
  if (years === null || years === undefined) {
    return "Not specified";
  }

  return `${years} ${years === 1 ? "year" : "years"}`;
}

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<CandidateWithEvaluation[]>([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] =
    useState<CandidateFilter>("All");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [deletingCandidateId, setDeletingCandidateId] =
    useState<string | null>(null);

  const [candidateToDelete, setCandidateToDelete] =
    useState<CandidateWithEvaluation | null>(null);

  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteSuccess, setDeleteSuccess] = useState("");

  const fetchCandidates = useCallback(async (showRefresh = false) => {
    const controller = new AbortController();

    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setError(null);

      const response = await fetch(`${API_URL}/api/candidates/`, {
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(
          `Unable to retrieve candidates (${response.status}).`
        );
      }

      const data: CandidatesResponse = await response.json();

      const candidateRecords: CandidateWithEvaluation[] =
        await Promise.all(
          (data.candidates || []).map(async (candidate) => {
            try {
              const evaluationResponse = await fetch(
                `${API_URL}/api/candidates/${encodeURIComponent(
                  candidate.candidate_id
                )}/latest-evaluation`,
                {
                  cache: "no-store",
                  signal: controller.signal,
                }
              );

              if (evaluationResponse.status === 404) {
                return {
                  ...candidate,
                  evaluation: null,
                  evaluationLoading: false,
                };
              }

              if (!evaluationResponse.ok) {
                throw new Error("Evaluation lookup failed.");
              }

              const evaluationData: LatestEvaluationResponse =
                await evaluationResponse.json();

              return {
                ...candidate,
                evaluation: evaluationData.evaluation,
                evaluationLoading: false,
              };
            } catch (evaluationError) {
              if (
                evaluationError instanceof Error &&
                evaluationError.name === "AbortError"
              ) {
                throw evaluationError;
              }

              console.error(
                `Could not retrieve evaluation for ${candidate.candidate_id}:`,
                evaluationError
              );

              return {
                ...candidate,
                evaluation: null,
                evaluationLoading: false,
              };
            }
          })
        );

      setCandidates(candidateRecords);
    } catch (fetchError) {
      if (
        fetchError instanceof Error &&
        fetchError.name === "AbortError"
      ) {
        return;
      }

      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to load candidates."
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }

    return () => controller.abort();
  }, []);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  const handleDeleteCandidate = async () => {
    if (!candidateToDelete) return;

    const candidate = candidateToDelete;

    try {
      setDeletingCandidateId(candidate.candidate_id);
      setDeleteError(null);
      setDeleteSuccess("");

      const response = await fetch(
        `${API_URL}/api/candidates/${encodeURIComponent(
          candidate.candidate_id
        )}`,
        {
          method: "DELETE",
          cache: "no-store",
        }
      );

      if (!response.ok) {
        let message = `Candidate deletion failed (${response.status}).`;

        try {
          const errorData = await response.json();
          message = errorData.detail || message;
        } catch {
          // Keep the default error message.
        }

        throw new Error(message);
      }

      setCandidates((currentCandidates) =>
        currentCandidates.filter(
          (item) => item.candidate_id !== candidate.candidate_id
        )
      );

      setCandidateToDelete(null);

      setDeleteSuccess(
        `${candidate.full_name || "Candidate"} was deleted successfully.`
      );

      window.setTimeout(() => {
        setDeleteSuccess("");
      }, 5000);
    } catch (deleteError) {
      console.error("Candidate deletion failed:", deleteError);

      setDeleteError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete candidate. Please try again."
      );
    } finally {
      setDeletingCandidateId(null);
    }
  };

  const evaluatedCount = candidates.filter(
    (candidate) => candidate.evaluation !== null
  ).length;

  const notEvaluatedCount = candidates.length - evaluatedCount;

  const filteredCandidates = useMemo(() => {
    return candidates.filter((candidate) => {
      const name = candidate.full_name || "";
      const email = candidate.email || "";
      const skills = candidate.technical_skills || [];

      const jobTitle =
        candidate.evaluation?.job_description?.job_title || "";

      const matchesSearch = [
        name,
        email,
        jobTitle,
        ...skills,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const isEvaluated = candidate.evaluation !== null;

      const matchesFilter =
        activeFilter === "All" ||
        (activeFilter === "Evaluated" && isEvaluated) ||
        (activeFilter === "Not evaluated" && !isEvaluated);

      return matchesSearch && matchesFilter;
    });
  }, [candidates, search, activeFilter]);

  return (
    <DashboardShell>
      <div className="space-y-8">
        {/* Page heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Candidates
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Manage, search, and evaluate your recruitment candidates.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchCandidates(true)}
            disabled={refreshing || isLoading}
            className="inline-flex w-fit items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>
        </div>

        {/* Success message */}
        {deleteSuccess && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-600"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {deleteSuccess}
            <button
              type="button"
              onClick={() => setDeleteSuccess("")}
              className="ml-auto rounded p-1 hover:bg-green-500/10"
              aria-label="Dismiss success message"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Real candidate metrics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Candidates
              </CardTitle>
              <Users className="h-5 w-5 text-muted-foreground" />
            </CardHeader>

            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? "—" : candidates.length}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Actual stored candidate profiles
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Evaluated
              </CardTitle>
              <UserCheck className="h-5 w-5 text-green-600" />
            </CardHeader>

            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? "—" : evaluatedCount}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Candidates with saved ATS evaluations
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Not Evaluated
              </CardTitle>
              <Clock className="h-5 w-5 text-blue-600" />
            </CardHeader>

            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? "—" : notEvaluatedCount}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Awaiting ATS evaluation
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Candidate directory */}
        <Card>
          <CardHeader>
            <CardTitle>Candidate Directory</CardTitle>
            <p className="text-sm text-muted-foreground">
              Browse candidates whose resumes have been uploaded to RecruitAI.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, job title, or skills..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-9"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                    activeFilter === filter
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            {/* Delete error */}
            {deleteError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                {deleteError}
              </div>
            )}

            {/* Loading */}
            {isLoading && (
              <div className="flex flex-col items-center justify-center gap-3 py-16">
                <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Loading real candidate records...
                </p>
              </div>
            )}

            {/* Error */}
            {!isLoading && error && (
              <div className="flex flex-col items-center gap-3 rounded-lg border border-destructive/20 px-6 py-12 text-center">
                <AlertCircle className="h-8 w-8 text-destructive" />
                <p className="text-sm font-medium">
                  Could not load candidates
                </p>
                <p className="text-sm text-muted-foreground">{error}</p>
                <button
                  type="button"
                  onClick={() => fetchCandidates(true)}
                  className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
                >
                  Try again
                </button>
              </div>
            )}

            {/* Empty state */}
            {!isLoading && !error && candidates.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                  <FileSearch className="h-7 w-7 text-muted-foreground" />
                </div>

                <div>
                  <h3 className="font-semibold">No candidates yet</h3>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Uploaded resumes will appear here after RecruitAI
                    successfully processes and saves their profiles.
                  </p>
                </div>

                <Link
                  href="/screening"
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  Go to Resume Screening
                </Link>
              </div>
            )}

            {/* Candidate table */}
            {!isLoading && !error && candidates.length > 0 && (
              <>
                <div className="overflow-x-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Candidate</TableHead>
                        <TableHead>Skills</TableHead>
                        <TableHead>Experience</TableHead>
                        <TableHead>Position</TableHead>
                        <TableHead>ATS Score</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-[65px] text-center">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {filteredCandidates.length > 0 ? (
                        filteredCandidates.map((candidate) => {
                          const name =
                            candidate.full_name || "Unnamed Candidate";

                          const evaluation = candidate.evaluation;
                          const score =
                            evaluation?.ats_result?.overall_score;

                          const jobTitle =
                            evaluation?.job_description?.job_title;

                          const isEvaluated = evaluation !== null;
                          const isDeleting =
                            deletingCandidateId === candidate.candidate_id;

                          return (
                            <TableRow key={candidate.candidate_id}>
                              <TableCell>
                                <Link
                                  href={`/candidates/${candidate.candidate_id}`}
                                  className="flex items-center gap-3"
                                >
                                  <Avatar>
                                    <AvatarFallback>
                                      {getInitials(name) || "?"}
                                    </AvatarFallback>
                                  </Avatar>

                                  <div className="min-w-0">
                                    <p className="font-medium hover:underline">
                                      {name}
                                    </p>
                                    <p className="max-w-[180px] truncate text-xs text-muted-foreground">
                                      {candidate.email || "Email not provided"}
                                    </p>
                                  </div>
                                </Link>
                              </TableCell>

                              <TableCell>
                                <div className="flex max-w-[230px] flex-wrap gap-1.5">
                                  {candidate.technical_skills?.length ? (
                                    <>
                                      {candidate.technical_skills
                                        .slice(0, 3)
                                        .map((skill) => (
                                          <Badge
                                            key={skill}
                                            variant="secondary"
                                            className="text-xs"
                                          >
                                            {skill}
                                          </Badge>
                                        ))}

                                      {candidate.technical_skills.length > 3 && (
                                        <Badge
                                          variant="outline"
                                          className="text-xs"
                                        >
                                          +{candidate.technical_skills.length - 3}
                                        </Badge>
                                      )}
                                    </>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">
                                      Not specified
                                    </span>
                                  )}
                                </div>
                              </TableCell>

                              <TableCell className="whitespace-nowrap">
                                {formatExperience(
                                  candidate.total_experience_years
                                )}
                              </TableCell>

                              <TableCell>
                                {jobTitle || (
                                  <span className="text-muted-foreground">
                                    —
                                  </span>
                                )}
                              </TableCell>

                              <TableCell>
                                {typeof score === "number" ? (
                                  <span
                                    className={`font-semibold tabular-nums ${getScoreStyle(
                                      score
                                    )}`}
                                  >
                                    {score.toFixed(1)}%
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">
                                    —
                                  </span>
                                )}
                              </TableCell>

                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className={getStatusStyle(isEvaluated)}
                                >
                                  {isEvaluated
                                    ? "Evaluated"
                                    : "Not evaluated"}
                                </Badge>
                              </TableCell>

                              <TableCell className="text-center">
                                <button
                                  type="button"
                                  title={`Delete ${name}`}
                                  aria-label={`Delete ${name}`}
                                  disabled={
                                    isDeleting ||
                                    deletingCandidateId !== null
                                  }
                                  onClick={() => {
                                    setDeleteError(null);
                                    setCandidateToDelete(candidate);
                                  }}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {isDeleting ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-4 w-4" />
                                  )}
                                </button>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="h-24 text-center text-muted-foreground"
                          >
                            No candidates match your search or filter.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                <p className="text-xs text-muted-foreground">
                  Showing {filteredCandidates.length} of {candidates.length} actual candidates
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Custom confirmation dialog */}
      {candidateToDelete && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                <Trash2 className="h-5 w-5 text-destructive" />
              </div>

              <h2
                id="delete-dialog-title"
                className="text-lg font-semibold"
              >
                Delete candidate?
              </h2>
            </div>

            <p className="mt-4 text-sm text-muted-foreground">
              Are you sure you want to permanently delete{" "}
              <strong className="text-foreground">
                {candidateToDelete.full_name || "this candidate"}
              </strong>
              ?
            </p>

            <p className="mt-2 text-sm text-muted-foreground">
              This will delete the candidate profile, original resume and
              associated ATS evaluations. This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deletingCandidateId !== null}
                onClick={() => setCandidateToDelete(null)}
                className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deletingCandidateId !== null}
                onClick={handleDeleteCandidate}
                className="inline-flex items-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:opacity-90 disabled:opacity-50"
              >
                {deletingCandidateId ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {deletingCandidateId ? "Deleting..." : "Delete candidate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}