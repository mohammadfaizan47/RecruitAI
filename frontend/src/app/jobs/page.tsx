"use client"

import { useMemo, useState } from "react"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  BriefcaseBusiness,
  MapPin,
  Users,
  Plus,
  Search,
  X,
  CalendarDays,
  Clock,
  Pencil,
} from "lucide-react"

type Job = {
  id: number
  title: string
  department: string
  location: string
  type: string
  experience: string
  applicants: number
  status: "Active" | "Draft" | "Closed"
  skills: string[]
  description: string
  posted: string
}

const initialJobs: Job[] = [
  {
    id: 1,
    title: "Cloud Engineer",
    department: "Engineering",
    location: "Jaipur",
    type: "Full-time",
    experience: "1–3 years",
    applicants: 86,
    status: "Active",
    skills: ["AWS", "Docker", "Terraform", "Linux"],
    description: "Build, deploy and maintain cloud infrastructure.",
    posted: "Dec 10, 2026",
  },
  {
    id: 2,
    title: "Frontend Developer",
    department: "Product",
    location: "Remote",
    type: "Full-time",
    experience: "1–2 years",
    applicants: 64,
    status: "Active",
    skills: ["React", "Next.js", "TypeScript"],
    description: "Develop responsive web applications and interfaces.",
    posted: "Dec 08, 2026",
  },
  {
    id: 3,
    title: "Data Analyst",
    department: "Analytics",
    location: "Gurugram",
    type: "Internship",
    experience: "Fresher",
    applicants: 42,
    status: "Draft",
    skills: ["Python", "SQL", "Power BI"],
    description: "Analyze business data and generate useful insights.",
    posted: "Dec 05, 2026",
  },
  {
    id: 4,
    title: "Backend Developer",
    department: "Engineering",
    location: "Noida",
    type: "Full-time",
    experience: "2–4 years",
    applicants: 35,
    status: "Closed",
    skills: ["Python", "FastAPI", "PostgreSQL"],
    description: "Build scalable APIs and backend services.",
    posted: "Nov 28, 2026",
  },
]

const emptyForm = {
  title: "",
  department: "",
  location: "",
  type: "Full-time",
  experience: "",
  skills: "",
  description: "",
  status: "Draft" as Job["status"],
}

function statusStyle(status: Job["status"]) {
  switch (status) {
    case "Active":
      return "bg-green-500/10 text-green-600 border-green-500/20"
    case "Draft":
      return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20"
    default:
      return "bg-muted text-muted-foreground"
  }
}

export default function JobsPage() {
  const [jobs, setJobs] = useState(initialJobs)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("All")
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState(emptyForm)

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const matchesSearch = [
        job.title,
        job.department,
        job.location,
        ...job.skills,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === "All" || job.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [jobs, search, statusFilter])

  const activeCount = jobs.filter((job) => job.status === "Active").length
  const draftCount = jobs.filter((job) => job.status === "Draft").length
  const applicantCount = jobs.reduce(
    (total, job) => total + job.applicants,
    0
  )

  function openCreateForm() {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function openEditForm(job: Job) {
    setEditingId(job.id)
    setForm({
      title: job.title,
      department: job.department,
      location: job.location,
      type: job.type,
      experience: job.experience,
      skills: job.skills.join(", "),
      description: job.description,
      status: job.status,
    })
    setShowForm(true)
  }

  function saveJob(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const jobData: Job = {
      id: editingId ?? Date.now(),
      title: form.title.trim(),
      department: form.department.trim(),
      location: form.location.trim(),
      type: form.type,
      experience: form.experience.trim(),
      applicants: editingId
        ? jobs.find((job) => job.id === editingId)?.applicants ?? 0
        : 0,
      status: form.status,
      skills: form.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean),
      description: form.description.trim(),
      posted: editingId
        ? jobs.find((job) => job.id === editingId)?.posted ?? "Just now"
        : "Just now",
    }

    if (editingId) {
      setJobs((previous) =>
        previous.map((job) => (job.id === editingId ? jobData : job))
      )
    } else {
      setJobs((previous) => [jobData, ...previous])
    }

    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  return (
    <DashboardShell>
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Job Descriptions
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Create, manage and track your recruitment openings.
            </p>
          </div>

          <Button onClick={openCreateForm} className="w-fit gap-2">
            <Plus className="h-4 w-4" />
            Add New Job
          </Button>
        </div>

        {/* Job metrics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Jobs
              </CardTitle>
              <BriefcaseBusiness className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{jobs.length}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                All recruitment openings
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Active Jobs
              </CardTitle>
              <BriefcaseBusiness className="h-5 w-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeCount}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Currently accepting applicants
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Draft Jobs
              </CardTitle>
              <Clock className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{draftCount}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Not yet published
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Applicants
              </CardTitle>
              <Users className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{applicantCount}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Across all listed jobs
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Create and edit form */}
        {showForm && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>
                  {editingId ? "Edit Job" : "Create New Job"}
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Enter the job details below.
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X className="h-5 w-5" />
              </Button>
            </CardHeader>

            <CardContent>
              <form onSubmit={saveJob} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Job Title</label>
                    <Input
                      required
                      value={form.title}
                      onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                      }
                      placeholder="e.g. Cloud Engineer"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Department</label>
                    <Input
                      required
                      value={form.department}
                      onChange={(e) =>
                        setForm({ ...form, department: e.target.value })
                      }
                      placeholder="e.g. Engineering"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Location</label>
                    <Input
                      required
                      value={form.location}
                      onChange={(e) =>
                        setForm({ ...form, location: e.target.value })
                      }
                      placeholder="e.g. Jaipur / Remote"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Job Type</label>
                    <Select
                      value={form.type}
                      onValueChange={(value) =>
                        setForm({ ...form, type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select job type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Full-time">Full-time</SelectItem>
                        <SelectItem value="Part-time">Part-time</SelectItem>
                        <SelectItem value="Internship">Internship</SelectItem>
                        <SelectItem value="Contract">Contract</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Experience Required
                    </label>
                    <Input
                      required
                      value={form.experience}
                      onChange={(e) =>
                        setForm({ ...form, experience: e.target.value })
                      }
                      placeholder="e.g. Fresher / 1–3 years"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Required Skills
                    </label>
                    <Input
                      value={form.skills}
                      onChange={(e) =>
                        setForm({ ...form, skills: e.target.value })
                      }
                      placeholder="AWS, Docker, Terraform"
                    />
                    <p className="text-xs text-muted-foreground">
                      Separate skills with commas.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Job Description</label>
                  <Textarea
                    required
                    rows={5}
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    placeholder="Describe the role, responsibilities and requirements..."
                  />
                </div>

                <div className="space-y-2 sm:max-w-xs">
                  <label className="text-sm font-medium">Job Status</label>
                  <Select
                    value={form.status}
                    onValueChange={(value: Job["status"]) =>
                      setForm({ ...form, status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Draft">Draft</SelectItem>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button type="submit">
                    {editingId ? "Save Changes" : "Create Job"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Job directory */}
        <Card>
          <CardHeader>
            <CardTitle>Job Directory</CardTitle>
            <p className="text-sm text-muted-foreground">
              Search and manage all your job openings.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by job title, department, location or skill..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {["All", "Active", "Draft", "Closed"].map((status) => (
                <Button
                  key={status}
                  type="button"
                  size="sm"
                  variant={statusFilter === status ? "default" : "outline"}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                </Button>
              ))}
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              {filteredJobs.map((job) => (
                <Card key={job.id} className="shadow-none">
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">{job.title}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {job.department}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={statusStyle(job.status)}
                      >
                        {job.status}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <BriefcaseBusiness className="h-3.5 w-3.5" />
                        {job.type}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {job.experience}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {job.skills.map((skill) => (
                        <Badge key={skill} variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                    </div>

                    <p className="text-sm text-muted-foreground">
                      {job.description}
                    </p>

                    <div className="flex items-center justify-between border-t pt-4">
                      <span className="text-sm text-muted-foreground">
                        {job.applicants} applicants
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2"
                        onClick={() => openEditForm(job)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit Job
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {filteredJobs.length === 0 && (
                <p className="col-span-full py-10 text-center text-sm text-muted-foreground">
                  No jobs found.
                </p>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              Showing {filteredJobs.length} of {jobs.length} jobs
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  )
}
