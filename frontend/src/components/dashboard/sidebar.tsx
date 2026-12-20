
"use client"

import Link from "next/link"
import Image from "next/image"
import dynamic from "next/dynamic"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  BriefcaseBusiness,
  FileSearch,
  Bot,
  Menu,
  X,
} from "lucide-react"
import { useState } from "react"

const RecruitAIRobot = dynamic(
  () => import("@/components/dashboard/recruitai-robot"),
  { ssr: false }
)

const navigation = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { name: "Candidates", href: "/candidates", icon: Users },
  { name: "Job Descriptions", href: "/jobs", icon: BriefcaseBusiness },
  { name: "Resume Screening", href: "/screening", icon: FileSearch },
]

export function Sidebar() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
        className="fixed left-4 top-4 z-50 rounded-lg border bg-background p-2 shadow-sm md:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col border-r bg-background transition-transform duration-200 md:sticky md:top-0 md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Branding */}
        <div className="flex h-16 items-center justify-between border-b px-6">
          <div className="flex items-center gap-3">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-black">
              <Image
                src="/recruitai-sidebar-logo.webp"
                alt="RecruitAI Logo"
                fill
                priority
                sizes="44px"
                className="object-cover"
              />
            </div>

            <div>
              <h1 className="font-semibold tracking-tight">RecruitAI</h1>
              <p className="text-xs text-muted-foreground">
                AI-Powered Recruitment
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-2 hover:bg-muted md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const active = pathname === item.href

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Robot Assistant */}
        <div className="mt-auto px-4 pb-4">
          <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="h-40 w-full overflow-hidden bg-gradient-to-b from-muted/40 to-background">
              <RecruitAIRobot />
            </div>

            <div className="border-t p-3">
              <Link
                href="/assistant"
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Bot className="h-4 w-4" />
                Open AI Assistant
              </Link>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}