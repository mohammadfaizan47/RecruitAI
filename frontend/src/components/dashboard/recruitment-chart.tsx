
"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface MonthlyActivity {
  month: string;
  applications: number;
  evaluations: number;
}

interface RecruitmentChartProps {
  data: MonthlyActivity[];
  loading?: boolean;
}

export function RecruitmentChart({
  data,
  loading = false,
}: RecruitmentChartProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recruitment Overview</CardTitle>
        <CardDescription>
          Actual resume uploads and ATS evaluations from S3
        </CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
            Loading recruitment activity...
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
            No recruitment activity available yet.
          </div>
        ) : (
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="applications" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>

                  <linearGradient id="evaluations" x1="0" y1="0" x2="0" y2="1">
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
                  allowDecimals={false}
                />

                <Tooltip />

                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Resume Uploads"
                  stroke="#6366f1"
                  fill="url(#applications)"
                  strokeWidth={2}
                />

                <Area
                  type="monotone"
                  dataKey="evaluations"
                  name="ATS Evaluations"
                  stroke="#10b981"
                  fill="url(#evaluations)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            Resume Uploads
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            ATS Evaluations
          </div>
        </div>
      </CardContent>
    </Card>
  );
}