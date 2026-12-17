"use client"

import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  ArrowLeft,
  Mail,
  MapPin,
  Phone,
  BriefcaseBusiness,
  GraduationCap,
  CalendarDays,
  Download,
  CheckCircle2,
  AlertCircle,
  FileText,
  UserCheck,
  XCircle,
  Clock,
} from "lucide-react"

const candidates = [
  {
    id: "1",
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "+91 98765 43210",
    location: "Jaipur, Rajasthan",
    role: "Cloud Engineer",
    experience: "2 years",
    score: 94,
    status: "Shortlisted",
    summary:
      "Cloud Engineer with experience in AWS infrastructure, containerization and infrastructure automation. Interested in building scalable and secure cloud solutions.",
    skills: ["AWS", "Docker", "Linux", "Terraform", "Python", "Git"],
    missingSkills: ["Kubernetes"],
    education: {
      degree: "Bachelor of Computer Applications",
      institution: "University of Rajasthan",
      year: "2023 – 2026",
    },
    work: [
      {
        title: "Junior Cloud Engineer",
        company: "CloudTech Solutions",
        duration: "Jan 2025 – Present",
        description:
          "Worked on AWS infrastructure, deployment automation and cloud monitoring.",
      },
      {
        title: "Cloud Intern",
        company: "TechNova Systems",
        duration: "Jun 2024 – Dec 2024",
        description:
          "Assisted with EC2, S3, IAM and basic infrastructure management.",
      },
    ],
    fileName: "aarav_sharma_resume.pdf",
  },
  {
    id: "2",
    name: "Priya Verma",
    email: "priya.verma@example.com",
    phone: "+91 98765 12345",
    location: "Delhi, India",
    role: "Frontend Developer",
    experience: "1.5 years",
    score: 89,
    status: "Shortlisted",
    summary:
      "Frontend Developer specializing in React, Next.js and modern responsive web application development.",
    skills: ["React", "Next.js", "TypeScript", "JavaScript", "Tailwind CSS"],
    missingSkills: ["GraphQL"],
    education: {
      degree: "Bachelor of Technology",
      institution: "Delhi Technical University",
      year: "2021 – 2025",
    },
    work: [
      {
        title: "Frontend Developer",
        company: "PixelWorks",
        duration: "Jul 2025 – Present",
        description:
          "Developed responsive interfaces and reusable frontend components.",
      },
    ],
    fileName: "priya_verma_resume.pdf",
  },
  {
    id: "3",
    name: "Rohan Mehta",
    email: "rohan.mehta@example.com",
    phone: "+91 98765 67890",
    location: "Gurugram, India",
    role: "Data Analyst",
    experience: "3 years",
    score: 76,
    status: "Under Review",
    summary:
      "Data Analyst experienced in SQL, Python, reporting and business intelligence.",
    skills: ["Python", "SQL", "Power BI", "Excel", "Pandas"],
    missingSkills: ["Tableau", "Spark"],
    education: {
      degree: "Bachelor of Commerce",
      institution: "Gurugram University",
      year: "2020 – 2023",
    },
    work: [
      {
        title: "Data Analyst",
        company: "AnalyticsHub",
        duration: "Aug 2023 – Present",
        description:
          "Created dashboards, analysed datasets and prepared business reports.",
      },
    ],
    fileName: "rohan_mehta_resume.pdf",
  },
  {
    id: "4",
    name: "Ananya Singh",
    email: "ananya.singh@example.com",
    phone: "+91 98765 11111",
    location: "Noida, India",
    role: "Backend Developer",
    experience: "2 years",
    score: 68,
    status: "Pending",
    summary:
      "Backend Developer working with Python, API development and relational databases.",
    skills: ["Python", "FastAPI", "PostgreSQL", "Git"],
    missingSkills: ["Docker", "Redis"],
    education: {
      degree: "Bachelor of Technology",
      institution: "Noida Institute of Engineering",
      year: "2021 – 2025",
    },
    work: [
      {
        title: "Python Developer",
        company: "DevStack",
        duration: "Jan 2025 – Present",
        description:
          "Developed backend APIs and integrated relational databases.",
      },
    ],
    fileName: "ananya_singh_resume.pdf",
  },
]

function getStatusStyle(status: string) {
  if (status === "Shortlisted") {
    return "bg-green-500/10 text-green-600 border-green-500/20"
  }
  if (status === "Under Review") {
    return "bg-blue-500/10 text-blue-600 border-blue-500/20"
  }
  return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20"
}

export default function CandidateProfilePage() {
  const params = useParams<{ id: string }>()
  const [decision, setDecision] = useState<string | null>(null)

  const candidate = candidates.find((item) => item.id === params.id)

  if (!candidate) {
    return (
      <DashboardShell>
        <div className="space-y-4 py-12 text-center">
          <h1 className="text-2xl font-semibold">Candidate Not Found</h1>
          <p className="text-sm text-muted-foreground">
            We could not find a candidate with this ID.
          </p>
          <Button asChild>
            <Link href="/candidates">Back to Candidates</Link>
          </Button>
        </div>
      </DashboardShell>
    )
  }

  const currentStatus = decision ?? candidate.status

  return (
    <DashboardShell>
      <div className="space-y-6">
        <Link
          href="/candidates"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Candidates
        </Link>

        {/* Candidate header */}
        <Card>
          <CardContent className="flex flex-col justify-between gap-6 p-6 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar className="h-20 w-20">
                <AvatarFallback className="text-xl font-semibold">
                  {candidate.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>

              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-semibold tracking-tight">
                    {candidate.name}
                  </h1>
                  <Badge
                    variant="outline"
                    className={getStatusStyle(currentStatus)}
                  >
                    {currentStatus}
                  </Badge>
                </div>

                <p className="mt-1 text-muted-foreground">{candidate.role}</p>

                <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-4 w-4" />
                    {candidate.email}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {candidate.location}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => window.alert("Resume preview will be connected later.")}
              >
                <FileText className="h-4 w-4" />
                View Resume
              </Button>
              <Button
                className="gap-2"
                onClick={() => setDecision("Shortlisted")}
              >
                <UserCheck className="h-4 w-4" />
                Shortlist
              </Button>
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => setDecision("Rejected")}
              >
                <XCircle className="h-4 w-4" />
                Reject
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Main profile content */}
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Professional Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-7 text-muted-foreground">
                  {candidate.summary}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Work Experience</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {candidate.work.map((item, index) => (
                  <div key={index} className="relative border-l pl-5">
                    <div className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-primary" />
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm">{item.company}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.duration}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Education</CardTitle>
              </CardHeader>
              <CardContent className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold">{candidate.education.degree}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {candidate.education.institution}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {candidate.education.year}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Technical Skills</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {candidate.skills.map((skill) => (
                  <Badge key={skill} variant="secondary">
                    {skill}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Evaluation sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>ATS Evaluation</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Demonstration score
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <p className="text-5xl font-bold tracking-tight text-green-600">
                    {candidate.score}%
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Overall Match Score
                  </p>
                </div>
                <Progress value={candidate.score} />
                <div className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                  This score is sample data and is not calculated from an uploaded resume.
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Skill Gap Analysis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="mb-2 flex items-center gap-2 text-sm font-medium text-green-600">
                    <CheckCircle2 className="h-4 w-4" />
                    Matching Skills
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {candidate.skills.map((skill) => (
                      <Badge key={skill} variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 flex items-center gap-2 text-sm font-medium text-orange-600">
                    <AlertCircle className="h-4 w-4" />
                    Missing Skills
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {candidate.missingSkills.map((skill) => (
                      <Badge key={skill} variant="outline">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="break-all">{candidate.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  {candidate.phone}
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  {candidate.location}
                </div>
                <div className="flex items-center gap-3">
                  <BriefcaseBusiness className="h-4 w-4 text-muted-foreground" />
                  {candidate.experience} experience
                </div>
                <div className="flex items-center gap-3">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  {candidate.role}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Resume Document</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3 rounded-lg border p-3">
                  <FileText className="h-8 w-8 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {candidate.fileName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Sample document record
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => window.alert("Resume download will be connected later.")}
                >
                  <Download className="h-4 w-4" />
                  Download Resume
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}
