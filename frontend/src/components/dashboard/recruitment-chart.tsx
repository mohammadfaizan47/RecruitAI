"use client"

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const data = [
  { month: "Jan", applications: 120, shortlisted: 42 },
  { month: "Feb", applications: 180, shortlisted: 65 },
  { month: "Mar", applications: 150, shortlisted: 58 },
  { month: "Apr", applications: 240, shortlisted: 95 },
  { month: "May", applications: 210, shortlisted: 82 },
  { month: "Jun", applications: 300, shortlisted: 120 },
  { month: "Jul", applications: 270, shortlisted: 108 },
]

export function RecruitmentChart() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recruitment Overview</CardTitle>
        <CardDescription>
          Applications and shortlisted candidates over time
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="applications" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="shortlisted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />

              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12 }}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12 }}
              />

              <Tooltip />

              <Area
                type="monotone"
                dataKey="applications"
                stroke="#6366f1"
                fill="url(#applications)"
                strokeWidth={2}
              />

              <Area
                type="monotone"
                dataKey="shortlisted"
                stroke="#10b981"
                fill="url(#shortlisted)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 flex flex-wrap gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            Applications
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Shortlisted
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
