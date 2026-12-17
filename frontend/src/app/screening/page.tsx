"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  FileText,
  Upload,
  Search,
  Play,
  Users,
  CheckCircle2,
  AlertCircle,
  ArrowUpDown,
} from "lucide-react"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type Candidate = {
  id: number
  name: string
  email: string
  role: string
  score: number
  matchedSkills: string[]
  missingSkills: string[]
  status: string
}

const demoCandidates: Candidate[] = [
  {
    id: 1,
    name: "Aarav Sharma",
    email: "aarav@example.com",
    role: "Cloud Engineer",
    score: 94,
    matchedSkills: ["AWS", "Docker", "Linux", "Terraform", "Python"],
    missingSkills: ["Kubernetes"],
    status: "Shortlisted",
  },
  {
    id: 5,
    name: "Kabir Malhotra",
    email: "kabir@example.com",
    role: "Cloud Engineer",
    score: 89,
    matchedSkills: ["AWS", "Linux", "Docker", "Python"],
    missingSkills: ["Terraform", "Kubernetes"],
    status: "Shortlisted",
  },
  {
    id: 3,
    name: "Rohan Mehta",
    email: "rohan@example.com",
    role: "Data Analyst",
    score: 76,
    matchedSkills: ["SQL", "Python", "Excel"],
    missingSkills: ["Power BI", "Tableau"],
    status: "Under Review",
  },
  {
    id: 4,
    name: "Ananya Singh",
    email: "ananya@example.com",
    role: "Backend Developer",
    score: 68,
    matchedSkills: ["Python", "SQL", "Git"],
    missingSkills: ["Docker", "AWS", "Redis"],
    status: "Pending",
  },
]

const jobs = [
  "Cloud Engineer",
  "Frontend Developer",
  "Data Analyst",
  "Backend Developer",
]

export default function ScreeningPage() {
  const [selectedJob, setSelectedJob] = useState("Cloud Engineer")
  const [files, setFiles] = useState<File[]>([])
  const [screeningStarted, setScreeningStarted] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [sortOrder, setSortOrder] = useState("highest")
  const [selectedCandidates, setSelectedCandidates] = useState<number[]>([])

  const filteredCandidates = useMemo(() => {
    let results = demoCandidates.filter((candidate) => {
      const matchesSearch =
        candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        candidate.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        candidate.role.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesJob =
        candidate.role.toLowerCase() === selectedJob.toLowerCase()

      return matchesSearch && matchesJob
    })

    results = [...results].sort((a, b) =>
      sortOrder === "highest"
        ? b.score - a.score
        : a.score - b.score
    )

    return results
  }, [searchQuery, selectedJob, sortOrder])

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = Array.from(event.target.files ?? [])
    setFiles((previous) => [...previous, ...uploadedFiles])
    setScreeningStarted(false)
  }

  const toggleCandidate = (id: number) => {
    setSelectedCandidates((previous) =>
      previous.includes(id)
        ? previous.filter((candidateId) => candidateId !== id)
        : [...previous, id]
    )
  }

  const toggleAllCandidates = () => {
    if (selectedCandidates.length === filteredCandidates.length) {
      setSelectedCandidates([])
    } else {
      setSelectedCandidates(filteredCandidates.map((candidate) => candidate.id))
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-green-600"
    if (score >= 70) return "text-yellow-600"
    return "text-red-600"
  }

  const getStatusVariant = (status: string) => {
    if (status === "Shortlisted") return "default"
    if (status === "Under Review") return "secondary"
    return "outline"
  }

  return (
    <DashboardShell>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Resume Screening
          </h1>
          <p className="mt-2 text-muted-foreground">
            Upload resumes and evaluate candidates against your job requirements.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-primary/10 p-3">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Uploaded Resumes</p>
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
                <p className="text-sm text-muted-foreground">Demo Candidates</p>
                <p className="text-2xl font-bold">{demoCandidates.length}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-green-500/10 p-3">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Shortlisted</p>
                <p className="text-2xl font-bold">
                  {demoCandidates.filter(
                    (candidate) => candidate.status === "Shortlisted"
                  ).length}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Upload Resumes</CardTitle>
            <p className="text-sm text-muted-foreground">
              Select PDF or DOCX resumes to prepare a screening session.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Select Job Description
                </label>
                <Select value={selectedJob} onValueChange={setSelectedJob}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a job" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobs.map((job) => (
                      <SelectItem key={job} value={job}>
                        {job}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Upload Resume Files
                </label>
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  multiple
                  onChange={handleFileChange}
                />
              </div>
            </div>

            {files.length > 0 && (
              <div className="rounded-lg border p-4">
                <p className="mb-3 text-sm font-medium">
                  Selected files ({files.length})
                </p>
                <div className="space-y-2">
                  {files.map((file, index) => (
                    <div
                      key={`${file.name}-${index}`}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <FileText className="h-4 w-4" />
                      <span className="truncate">{file.name}</span>
                      <button
                        type="button"
                        className="ml-auto text-destructive"
                        onClick={() =>
                          setFiles((previous) =>
                            previous.filter((_, fileIndex) => fileIndex !== index)
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => setScreeningStarted(true)}>
                <Play className="mr-2 h-4 w-4" />
                Start Resume Screening
              </Button>

              <p className="text-xs text-muted-foreground">
                Demo mode: uploaded files are not parsed yet.
              </p>
            </div>
          </CardContent>
        </Card>

        {screeningStarted && (
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-semibold">Screening Results</h2>
                <p className="text-sm text-muted-foreground">
                  Sample results for {selectedJob}
                </p>
              </div>

              <Badge variant="secondary">
                {filteredCandidates.length} candidates found
              </Badge>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search candidates..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>

              <Select value={sortOrder} onValueChange={setSortOrder}>
                <SelectTrigger className="w-full sm:w-[190px]">
                  <ArrowUpDown className="mr-2 h-4 w-4" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="highest">Highest score first</SelectItem>
                  <SelectItem value="lowest">Lowest score first</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="flex items-center gap-3 border-b p-4">
                  <Checkbox
                    checked={
                      filteredCandidates.length > 0 &&
                      selectedCandidates.length === filteredCandidates.length
                    }
                    onCheckedChange={toggleAllCandidates}
                  />
                  <span className="text-sm text-muted-foreground">
                    Select all candidates
                  </span>
                  {selectedCandidates.length > 0 && (
                    <Badge variant="secondary">
                      {selectedCandidates.length} selected
                    </Badge>
                  )}
                </div>

                <div className="divide-y">
                  {filteredCandidates.map((candidate) => (
                    <div key={candidate.id} className="space-y-4 p-5">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={selectedCandidates.includes(candidate.id)}
                            onCheckedChange={() => toggleCandidate(candidate.id)}
                          />

                          <div>
                            <Link
                              href={`/candidates/${candidate.id}`}
                              className="inline-block cursor-pointer text-base font-semibold text-primary hover:underline"
                            >
                              {candidate.name}
                            </Link>

                            <p className="text-sm text-muted-foreground">
                              {candidate.email}
                            </p>
                            <p className="mt-1 text-sm">{candidate.role}</p>
                          </div>
                        </div>

                        <div className="sm:text-right">
                          <p className={`text-2xl font-bold ${getScoreColor(candidate.score)}`}>
                            {candidate.score}%
                          </p>
                          <Badge variant={getStatusVariant(candidate.status)}>
                            {candidate.status}
                          </Badge>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            ATS Match Score
                          </span>
                          <span className="font-medium">{candidate.score}%</span>
                        </div>
                        <Progress value={candidate.score} />
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                            Matched Skills
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {candidate.matchedSkills.map((skill) => (
                              <Badge key={skill} variant="secondary">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                            <AlertCircle className="h-4 w-4 text-yellow-600" />
                            Missing Skills
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {candidate.missingSkills.map((skill) => (
                              <Badge key={skill} variant="outline">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {filteredCandidates.length === 0 && (
                    <div className="p-10 text-center">
                      <Upload className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                      <p className="font-medium">No candidates found</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Try changing the selected job or search term.
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
