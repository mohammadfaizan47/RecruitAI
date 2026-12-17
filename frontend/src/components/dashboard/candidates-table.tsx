
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const candidates = [
  {
    id: 1,
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    role: "Cloud Engineer",
    score: 94,
    status: "Shortlisted",
    location: "Jaipur",
  },
  {
    id: 2,
    name: "Priya Verma",
    email: "priya.verma@example.com",
    role: "Frontend Developer",
    score: 89,
    status: "Shortlisted",
    location: "Delhi",
  },
  {
    id: 3,
    name: "Rohan Mehta",
    email: "rohan.mehta@example.com",
    role: "Data Analyst",
    score: 76,
    status: "Under Review",
    location: "Gurugram",
  },
  {
    id: 4,
    name: "Ananya Singh",
    email: "ananya.singh@example.com",
    role: "Backend Developer",
    score: 68,
    status: "Pending",
    location: "Noida",
  },
]

function getStatusVariant(status: string) {
  switch (status) {
    case "Shortlisted":
      return "default"
    case "Under Review":
      return "secondary"
    default:
      return "outline"
  }
}

export function CandidatesTable() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>All Candidates</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Recently evaluated candidates and their ATS scores.
          </p>
        </div>

        <Link
          href="/candidates"
          className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          View All
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidate</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>ATS Score</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Location</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {candidates.map((candidate) => (
                <TableRow key={candidate.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Link
                        href={`/candidates/${candidate.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {candidate.name}
                      </Link>

                      <span className="text-xs text-muted-foreground">
                        {candidate.email}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>{candidate.role}</TableCell>

                  <TableCell>
                    <span
                      className={`font-semibold ${
                        candidate.score >= 85
                          ? "text-green-600"
                          : candidate.score >= 70
                            ? "text-yellow-600"
                            : "text-red-600"
                      }`}
                    >
                      {candidate.score}%
                    </span>
                  </TableCell>

                  <TableCell>
                    <Badge variant={getStatusVariant(candidate.status)}>
                      {candidate.status}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-muted-foreground">
                    {candidate.location}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
