
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  UserRound,
  Settings,
  LogOut,
  Loader2,
  RefreshCw,
  UserPlus,
  ClipboardCheck,
  AlertCircle,
  X,
  Trash2,
} from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/components/auth/auth-provider";

interface Notification {
  notification_id: string;
  event_type: string;
  title: string;
  message: string;
  link: string;
  created_at: string;
  is_read: boolean;
}

interface NotificationResponse {
  total: number;
  unread_count: number;
  notifications: Notification[];
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function Header() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationsError, setNotificationsError] = useState("");
  const [clearingNotifications, setClearingNotifications] = useState(false);

  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const { user, logout } = useAuth();
  const router = useRouter();

  const fetchNotifications = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setLoadingNotifications(true);
    }

    try {
      const response = await fetch(
        `${API_URL}/api/notifications/?limit=50`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch notifications.");
      }

      const data: NotificationResponse = await response.json();

      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
      setNotificationsError("");
    } catch (error) {
      console.error("Notification fetch failed:", error);
      setNotificationsError(
        "Unable to load notifications. Please try again."
      );
    } finally {
      if (showLoading) {
        setLoadingNotifications(false);
      }
    }
  }, []);

  // Check for new notifications every 5 seconds.
  useEffect(() => {
    fetchNotifications();

    const interval = window.setInterval(() => {
      fetchNotifications();
    }, 5000);

    return () => window.clearInterval(interval);
  }, [fetchNotifications]);

  // Close dropdowns when clicking outside.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;

      if (
        notificationRef.current &&
        !notificationRef.current.contains(target)
      ) {
        setNotificationsOpen(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(target)
      ) {
        setProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // Opening the bell marks all existing notifications as read.
  const handleNotificationToggle = async () => {
    if (notificationsOpen) {
      setNotificationsOpen(false);
      return;
    }

    setNotificationsOpen(true);
    setProfileOpen(false);
    setLoadingNotifications(true);

    try {
      const response = await fetch(
        `${API_URL}/api/notifications/read-all`,
        {
          method: "PATCH",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to mark notifications as read.");
      }

      // Refresh notification list and unread count.
      await fetchNotifications();
    } catch (error) {
      console.error("Opening notifications failed:", error);
      setNotificationsError("Unable to update notifications.");
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(
        `${API_URL}/api/notifications/${encodeURIComponent(
          notificationId
        )}/read`,
        {
          method: "PATCH",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to mark notification as read.");
      }

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.notification_id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));

      return true;
    } catch (error) {
      console.error("Mark notification as read failed:", error);
      setNotificationsError("Could not update notification.");
      return false;
    }
  };

  const handleNotificationClick = async (
    notification: Notification
  ) => {
    if (!notification.is_read) {
      const success = await handleMarkAsRead(
        notification.notification_id
      );

      if (!success) return;
    }

    setNotificationsOpen(false);

    const destination =
      notification.link?.startsWith("/") &&
      !notification.link.startsWith("//")
        ? notification.link
        : "/dashboard";

    router.push(destination);
  };

  // Permanently delete all notifications without confirmation.
  const handleClearNotifications = async () => {
    if (clearingNotifications || notifications.length === 0) return;

    setClearingNotifications(true);

    try {
      const response = await fetch(
        `${API_URL}/api/notifications/`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to clear notifications.");
      }

      setNotifications([]);
      setUnreadCount(0);
      setNotificationsError("");
    } catch (error) {
      console.error("Clear notifications failed:", error);
      setNotificationsError("Unable to clear notifications.");
    } finally {
      setClearingNotifications(false);
    }
  };

  const formatNotificationTime = (dateString: string) => {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  };

  const getNotificationIcon = (eventType: string) => {
    switch (eventType) {
      case "candidate_uploaded":
        return <UserPlus className="h-4 w-4" />;

      case "ats_evaluation_completed":
        return <ClipboardCheck className="h-4 w-4" />;

      case "candidate_deleted":
        return <Trash2 className="h-4 w-4 text-destructive" />;

      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const displayName =
    user?.name ||
    user?.displayUsername ||
    user?.username ||
    "HR Account";

  const initial = displayName.charAt(0).toUpperCase();

  return (
    <header className="flex h-16 items-center justify-end border-b bg-background px-6">
      <div className="flex items-center gap-3">
        <ThemeToggle />

        {/* Notifications */}
        <div className="relative" ref={notificationRef}>
          <button
            type="button"
            onClick={handleNotificationToggle}
            aria-label={`Notifications, ${unreadCount} unread`}
            aria-expanded={notificationsOpen}
            className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Bell className="h-5 w-5" />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 top-12 z-[100] w-[380px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border bg-background shadow-xl">
              {/* Dropdown header */}
              <div className="flex items-center justify-between border-b px-4 py-3">
                <div>
                  <h3 className="text-sm font-semibold">
                    Notifications
                  </h3>

                  <p className="text-xs text-muted-foreground">
                    {unreadCount > 0
                      ? `${unreadCount} unread notification${
                          unreadCount === 1 ? "" : "s"
                        }`
                      : "You're all caught up"}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {/* Clear all notifications */}
                  <button
                    type="button"
                    onClick={handleClearNotifications}
                    disabled={
                      clearingNotifications ||
                      notifications.length === 0
                    }
                    aria-label="Clear all notifications"
                    title="Clear all notifications"
                    className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                  >
                    {clearingNotifications ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>

                  {/* Refresh */}
                  <button
                    type="button"
                    onClick={() => fetchNotifications(true)}
                    disabled={loadingNotifications}
                    aria-label="Refresh notifications"
                    title="Refresh"
                    className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${
                        loadingNotifications ? "animate-spin" : ""
                      }`}
                    />
                  </button>

                  {/* Close */}
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    aria-label="Close notifications"
                    className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Notification list */}
              <div className="max-h-[420px] overflow-y-auto">
                {loadingNotifications && notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      Loading notifications...
                    </p>
                  </div>
                ) : notificationsError && notifications.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
                    <AlertCircle className="h-7 w-7 text-destructive" />
                    <p className="text-sm text-muted-foreground">
                      {notificationsError}
                    </p>
                    <button
                      type="button"
                      onClick={() => fetchNotifications(true)}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Try again
                    </button>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                      <Bell className="h-5 w-5 text-muted-foreground" />
                    </div>

                    <div>
                      <p className="text-sm font-medium">
                        No notifications yet
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        New candidate uploads, deletions and ATS evaluations
                        will appear here.
                      </p>
                    </div>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification.notification_id}
                      type="button"
                      onClick={() =>
                        handleNotificationClick(notification)
                      }
                      className={`flex w-full gap-3 border-b px-4 py-3 text-left transition-colors hover:bg-muted/60 ${
                        !notification.is_read ? "bg-primary/[0.04]" : ""
                      }`}
                    >
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        {getNotificationIcon(notification.event_type)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-5">
                            {notification.title}
                          </p>

                          {!notification.is_read && (
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          {notification.message}
                        </p>

                        <p className="mt-2 text-[11px] text-muted-foreground">
                          {formatNotificationTime(notification.created_at)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              {notifications.length > 0 && (
                <div className="border-t px-4 py-3 text-center">
                  <p className="text-xs text-muted-foreground">
                    Showing {notifications.length} recent notifications
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen(!profileOpen);
              setNotificationsOpen(false);
            }}
            aria-label="Open profile menu"
            aria-expanded={profileOpen}
            className="flex items-center rounded-full p-1 hover:bg-muted"
          >
            {user?.photoUrl ? (
              <img
                src={user.photoUrl}
                alt="Profile"
                className="h-9 w-9 rounded-full border object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {initial}
              </div>
            )}
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 z-50 w-56 rounded-xl border bg-background p-2 shadow-lg">
              <div className="border-b px-3 py-2">
                <p className="text-sm font-semibold">{displayName}</p>
                <p className="text-xs text-muted-foreground">
                  Signed in
                </p>
              </div>

              <Link
                href="/profile"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted"
              >
                <UserRound className="h-4 w-4" />
                My Profile
              </Link>

              <Link
                href="/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted"
              >
                <Settings className="h-4 w-4" />
                Settings
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-destructive hover:bg-muted"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}