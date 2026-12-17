"use client"

import { useMemo, useState } from "react"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Users,
  UserCheck,
  Clock,
  Search,
  Download,
} from "lucide-react"

const candidates = [
  {
    id: 1,
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    role: "Cloud Engineer",
    experience: "2 years",
    location: "Jaipur",
    score: 94,
    status: "Shortlisted",
    skills: ["AWS", "Docker", "Terraform"],
  },
  {
    id: 2,
    name: "Priya Verma",
    email: "priya.verma@example.com",
    role: "Frontend Developer",
    experience: "1.5 years",
    location: "Delhi",
    score: 89,
    status: "Shortlisted",
    skills: ["React", "Next.js", "TypeScript"],
  },
  {
    id: 3,
    name: "Rohan Mehta",
    email: "rohan.mehta@example.com",
    role: "Data Analyst",
    experience: "3 years",
    location: "Gurugram",
    score: 76,
    status: "Under Review",
    skills: ["Python", "SQL", "Power BI"],
  },
  {
    id: 4,
    name: "Ananya Singh",
    email: "ananya.singh@example.com",
    role: "Backend Developer",
    experience: "2 years",
    location: "Noida",
    score: 68,
    status: "Pending",
    skills: ["Python", "FastAPI", "PostgreSQL"],
  },
  {
    id: 5,
    name: "Kabir Malhotra",
    email: "kabir.m@example.com",
    role: "Cloud Engineer",
    experience: "4 years",
    location: "Bangalore",
    score: 91,
    status: "Shortlisted",
    skills: ["AWS", "Kubernetes", "Terraform"],
  },
  {
    id: 6,
    name: "Meera Kapoor",
    email: "meera.k@example.com",
    role: "UI/UX Designer",
    experience: "2.5 years",
    location: "Remote",
    score: 72,
    status: "Under Review",
    skills: ["Figma", "UI Design", "Prototyping"],
  },
]

const filters = ["All", "Shortlisted", "Under Review", "Pending"]

function getStatusStyle(status: string) {
  switch (status) {
    case "Shortlisted":
      return "bg-green-500/10 text-green-600 border-green-500/20"
    case "Under Review":
      return "bg-blue-500/10 text-blue-600 border-blue-500/20"
    default:
      return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20"
  }
}

export default function CandidatesPage() {
  const [search, setSearch] = useState("")
  const [activeFilter, setActiveFilter] = useState("All")

  const filteredCandidates = useMemo(() => {
    return candidates.filter((candidate) => {
      const matchesSearch = [
        candidate.name,
        candidate.email,
        candidate.role,
        candidate.location,
        ...candidate.skills,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase())

      const matchesStatus =
        activeFilter === "All" || candidate.status === activeFilter

      return matchesSearch && matchesStatus
    })
  }, [search, activeFilter])

  const shortlisted = candidates.filter(
    (candidate) => candidate.status === "Shortlisted"
  ).length

  const underReview = candidates.filter(
    (candidate) => candidate.status === "Under Review"
  ).length

  return (
    <DashboardShell>
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Candidates
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Manage, search, and evaluate your recruitment candidates.
            </p>
          </div>

          <Badge variant="outline" className="w-fit px-3 py-1">
            Demo data
          </Badge>
        </div>

        {/* Candidate metrics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Candidates
              </CardTitle>
              <Users className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{candidates.length}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Candidates in your workspace
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Shortlisted
              </CardTitle>
              <UserCheck className="h-5 w-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{shortlisted}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Candidates selected for next stage
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Under Review
              </CardTitle>
              <Clock className="h-5 w-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{underReview}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Candidates awaiting evaluation
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Search and filters */}
        <Card>
          <CardHeader>
            <CardTitle>Candidate Directory</CardTitle>
            <p className="text-sm text-muted-foreground">
              Search candidates by name, role, location, email, or skills.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search candidates..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-9"
              />
            </div>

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

            {/* Candidate table */}
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Experience</TableHead>
                    <TableHead>ATS Score</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Location</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredCandidates.length > 0 ? (
                    filteredCandidates.map((candidate) => (
                      <TableRow key={candidate.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarFallback>
                                {candidate.name
                                  .split(" ")
                                  .map((part) => part[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>

                            <div className="min-w-0">
                              <p className="font-medium">{candidate.name}</p>
                              <p className="max-w-[180px] truncate text-xs text-muted-foreground">
                                {candidate.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="whitespace-nowrap">
                          {candidate.role}
                        </TableCell>

                        <TableCell className="whitespace-nowrap">
                          {candidate.experience}
                        </TableCell>

                        <TableCell>
                          <span className="font-semibold tabular-nums">
                            {candidate.score}%
                          </span>
                        </TableCell>

                        <TableCell>
                          <Badge
                            variant="outline"
                            className={getStatusStyle(candidate.status)}
                          >
                            {candidate.status}
                          </Badge>
                        </TableCell>

                        <TableCell className="whitespace-nowrap">
                          {candidate.location}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="h-24 text-center text-muted-foreground"
                      >
                        No candidates found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <p className="text-xs text-muted-foreground">
              Showing {filteredCandidates.length} of {candidates.length} candidates
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  )
}
