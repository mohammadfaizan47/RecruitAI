import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

const candidates = [
  {
    name: "Aarav Sharma",
    role: "Cloud Engineer",
    score: 94,
    status: "Shortlisted",
    initials: "AS",
  },
  {
    name: "Priya Verma",
    role: "Frontend Developer",
    score: 89,
    status: "Shortlisted",
    initials: "PV",
  },
  {
    name: "Rohan Mehta",
    role: "Data Analyst",
    score: 76,
    status: "Under Review",
    initials: "RM",
  },
  {
    name: "Ananya Singh",
    role: "Backend Developer",
    score: 68,
    status: "Pending",
    initials: "AS",
  },
]

export function RecentCandidates() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Candidates</CardTitle>
        <CardDescription>
          Latest candidates evaluated by RecruitAI
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="space-y-5">
          {candidates.map((candidate) => (
            <div
              key={candidate.name}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback>
                    {candidate.initials}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <p className="text-sm font-medium">
                    {candidate.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {candidate.role}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold">
                  {candidate.score}%
                </span>

                <Badge
                  variant={
                    candidate.status === "Shortlisted"
                      ? "default"
                      : "secondary"
                  }
                >
                  {candidate.status}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
