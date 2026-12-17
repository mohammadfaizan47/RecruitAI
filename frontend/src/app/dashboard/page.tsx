import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { RecruitmentChart } from "@/components/dashboard/recruitment-chart";
import { RecentCandidates } from "@/components/dashboard/recent-candidates";
import { RecentJobs } from "@/components/dashboard/recent-jobs";
import { CandidatesTable } from "@/components/dashboard/candidates-table";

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
} from "lucide-react";

const metrics = [
  {
    title: "Total Candidates",
    value: "1,284",
    change: "+12.5%",
    icon: Users,
  },
  {
    title: "Active Jobs",
    value: "24",
    change: "+4 this month",
    icon: BriefcaseBusiness,
  },
  {
    title: "Shortlisted",
    value: "186",
    change: "+8.2%",
    icon: UserCheck,
  },
  {
    title: "Interviews",
    value: "42",
    change: "12 upcoming",
    icon: CalendarDays,
  },
];

export default function Home() {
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

        {/* Analytics Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <Card key={metric.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {metric.title}
                </CardTitle>

                <metric.icon className="h-5 w-5 text-muted-foreground" />
              </CardHeader>

              <CardContent>
                <div className="text-2xl font-bold">
                  {metric.value}
                </div>

                <p className="mt-1 text-xs text-muted-foreground">
                  {metric.change}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recruitment Chart and AI Insights */}
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <RecruitmentChart />
          </div>

          <Card className="h-full">
            <CardHeader>
              <CardTitle>AI Insights</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4 text-sm">
              <p className="text-muted-foreground">
                Your recruitment intelligence panel will show candidate
                trends and hiring insights here.
              </p>

              <p className="font-medium">
                Upcoming capabilities
              </p>

              <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
                <li>Candidate match insights</li>
                <li>Skill gap detection</li>
                <li>Hiring pipeline analysis</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Recent Candidates and Jobs */}
        <div className="grid gap-6 xl:grid-cols-2">
          <RecentCandidates />
          <RecentJobs />
        </div>

        {/* Complete Candidates Table */}
        <CandidatesTable />

      </div>
    </DashboardShell>
  );
}
