import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { Badge } from "@/components/ui/badge"
import { BriefcaseBusiness, MapPin } from "lucide-react"

const jobs = [
  { title: "Cloud Engineer", department: "Engineering", applicants: 86, location: "Bangalore" },
  { title: "Frontend Developer", department: "Product", applicants: 64, location: "Remote" },
  { title: "Data Analyst", department: "Analytics", applicants: 42, location: "Gurugram" },
  { title: "Backend Developer", department: "Engineering", applicants: 35, location: "Noida" },
]

export function RecentJobs() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Job Openings</CardTitle>
        <CardDescription>
          Overview of your active recruitment positions
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="space-y-5">
          {jobs.map((job) => (
            <div
              key={job.title}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-muted p-2">
                  <BriefcaseBusiness className="h-4 w-4" />
                </div>

                <div>
                  <p className="text-sm font-medium">{job.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {job.department}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {job.location}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-sm font-semibold">{job.applicants}</p>
                <Badge variant="secondary">Active</Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
