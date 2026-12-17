
import { Bell, Search } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"

export function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-background px-6">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Search className="h-4 w-4" />
        <span>Recruitment workspace</span>
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle />

        <button
          type="button"
          aria-label="Notifications"
          className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
        >
          <Bell className="h-5 w-5" />
        </button>

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
          F
        </div>
      </div>
    </header>
  )
}

