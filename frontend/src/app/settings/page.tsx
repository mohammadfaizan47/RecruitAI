
"use client"

import { useState } from "react"
import {
  UserRound,
  Building2,
  Users,
  Brain,
  ShieldCheck,
  ChevronRight,
  Settings2,
} from "lucide-react"

const settingsSections = [
  {
    id: "account",
    label: "Account & Profile",
    description: "Manage your personal details and account preferences.",
    icon: UserRound,
  },
  {
    id: "organization",
    label: "Organization",
    description: "Manage company information and workspace details.",
    icon: Building2,
  },
  {
    id: "users",
    label: "User & Access Management",
    description: "Manage team members, roles and access permissions.",
    icon: Users,
  },
  {
    id: "ats",
    label: "AI & ATS Configuration",
    description: "Configure AI models and candidate evaluation criteria.",
    icon: Brain,
  },
  {
    id: "security",
    label: "Security & Privacy",
    description: "Manage authentication, account security and data privacy.",
    icon: ShieldCheck,
  },
]

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("account")

  const activeItem = settingsSections.find(
    (section) => section.id === activeSection
  )!

  const ActiveIcon = activeItem.icon

  return (
    <div className="w-full min-w-0 max-w-full space-y-7 overflow-x-hidden px-3 sm:px-5 lg:px-7">

      {/* Page heading */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Settings
          </h1>

          <span className="rounded-full border border-border bg-card px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Administration
          </span>
        </div>

        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          Configure your organization, manage team access and customize
          RecruitAI's recruitment intelligence settings.
        </p>
      </div>

      {/* Settings layout */}
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)]">

        {/* Settings navigation */}
        <aside className="h-fit min-w-0 rounded-xl border bg-card p-3">
          <div className="mb-3 flex items-center gap-2 px-3 pt-2">
            <Settings2 className="h-3.5 w-3.5 text-muted-foreground" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Configuration
            </p>
          </div>

          <nav className="space-y-1">
            {settingsSections.map((section) => {
              const Icon = section.icon
              const active = activeSection === section.id

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex w-full min-w-0 items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />

                  <span className="min-w-0 flex-1 leading-5">
                    {section.label}
                  </span>

                  <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                </button>
              )
            })}
          </nav>
        </aside>

        {/* Main settings panel */}
        <section className="min-h-[480px] min-w-0 overflow-hidden rounded-xl border bg-card">

          {/* Panel heading */}
          <div className="flex min-w-0 items-start gap-4 border-b p-5 sm:p-7">
            <div className="shrink-0 rounded-xl border bg-muted/50 p-3">
              <ActiveIcon className="h-5 w-5 text-foreground" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Workspace configuration
              </p>

              <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
                {activeItem.label}
              </h2>

              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {activeItem.description}
              </p>
            </div>
          </div>

          {/* Section content */}
          <div className="flex min-h-[350px] flex-col items-center justify-center px-5 py-12 text-center sm:px-8">
            <div className="rounded-2xl border bg-muted/40 p-4">
              <ActiveIcon className="h-7 w-7 text-muted-foreground" />
            </div>

            <h3 className="mt-5 text-base font-semibold">
              {activeItem.label}
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              Configuration options for this section will be available here.
              You will be able to manage these settings directly from your
              RecruitAI workspace.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}