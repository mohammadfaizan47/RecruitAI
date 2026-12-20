"use client"

import dynamic from "next/dynamic"

const RecruitAIRobot = dynamic(
  () => import("@/components/dashboard/recruitai-robot"),
  { ssr: false }
)

export default function RobotTestPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090b]">
      <div className="h-[450px] w-[450px] overflow-hidden rounded-2xl border border-white/10 bg-[#111116]">
        <RecruitAIRobot />
      </div>
    </main>
  )
}
