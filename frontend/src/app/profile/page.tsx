"use client";

import { useEffect, useRef, useState } from "react";
import {
  fetchUserAttributes,
  getCurrentUser,
  fetchAuthSession,
  updateUserAttributes,
} from "aws-amplify/auth";
import { useAuth } from "@/components/auth/auth-provider";
import { useRouter } from "next/navigation";
import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  AtSign,
  ArrowLeft,
  Loader2,
  Camera,
  Save,
} from "lucide-react";
import Link from "next/link";

type ProfileData = {
  username: string;
  displayUsername: string;
  name: string;
  email: string;
  phone: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  userId: string;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ProfilePage() {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    async function loadProfile() {
      try {
        const [currentUser, attributes] = await Promise.all([
          getCurrentUser(),
          fetchUserAttributes(),
        ]);

        setProfile({
          username: currentUser.username,
          displayUsername: attributes["custom:display_username"] || "",
          name: attributes.name || "",
          email: attributes.email || "",
          phone: attributes.phone_number || "",
          emailVerified: attributes.email_verified === "true",
          phoneVerified: attributes.phone_number_verified === "true",
          userId: currentUser.userId,
        });

        const session = await fetchAuthSession();
        const token = session.tokens?.accessToken?.toString();

        if (token) {
          const response = await fetch("/api/profile/photo", {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (response.ok) {
            const data = await response.json();
            setPhotoUrl(data.photoUrl || null);
          }
        }
      } catch (err) {
        console.error("Profile loading failed:", err);
        setError("Unable to load your profile. Please try again.");
      } finally {
        setFetching(false);
      }
    }

    void loadProfile();
  }, [user, loading, router]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFieldChange = (
    field: "name" | "displayUsername",
    value: string
  ) => {
    setProfile((current) =>
      current ? { ...current, [field]: value } : current
    );
    setError("");
    setSuccess("");
  };

  const handlePhotoSelect = (file?: File) => {
    if (!file) return;

    setError("");
    setSuccess("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Profile photo must be 5 MB or smaller.");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!profile) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const name = profile.name.trim();
      const displayUsername = profile.displayUsername.trim();

      if (!name) throw new Error("Full Name is required.");

      if (
        displayUsername.length < 3 ||
        displayUsername.length > 30
      ) {
        throw new Error(
          "Display Username must be between 3 and 30 characters."
        );
      }

      await updateUserAttributes({
        userAttributes: {
          name,
          "custom:display_username": displayUsername,
        },
      });

      if (selectedFile) {
        setUploading(true);

        const session = await fetchAuthSession();
        const token = session.tokens?.accessToken?.toString();

        if (!token) throw new Error("Authentication session expired.");

        const authorizationResponse = await fetch(
          "/api/profile/photo/upload-url",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              contentType: selectedFile.type,
              fileSize: selectedFile.size,
            }),
          }
        );

        const authorizationData = await authorizationResponse.json();

        if (!authorizationResponse.ok) {
          throw new Error(
            authorizationData.error ||
              "Unable to authorize photo upload."
          );
        }

        const uploadResponse = await fetch(
          authorizationData.uploadUrl,
          {
            method: "PUT",
            headers: {
              "Content-Type": selectedFile.type,
            },
            body: selectedFile,
          }
        );

        if (!uploadResponse.ok) {
          const s3Error = await uploadResponse.text();

          console.error("S3 Upload Error:", {
            status: uploadResponse.status,
            statusText: uploadResponse.statusText,
            response: s3Error,
          });

          throw new Error(
            `S3 upload failed (${uploadResponse.status}): ${
              s3Error.slice(0, 300) || uploadResponse.statusText
            }`
          );
        }

        const photoResponse = await fetch("/api/profile/photo", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!photoResponse.ok) {
          throw new Error(
            "Photo uploaded, but refreshing it failed."
          );
        }

        const photoData = await photoResponse.json();
        setPhotoUrl(photoData.photoUrl || null);
        setSelectedFile(null);
        setPreviewUrl(null);
      }

      await refreshUser();
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      console.error("Profile update failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  if (loading || fetching) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-3 text-sm text-muted-foreground">
          Loading your profile...
        </span>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  if (!profile) return null;

  const initial = (profile.name || profile.username)
    .charAt(0)
    .toUpperCase();

  const displayedPhoto = previewUrl || photoUrl;

  return (
    <div className="mx-auto max-w-4xl space-y-8 pt-8 pb-16">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="rounded-lg border p-2 hover:bg-muted"
          aria-label="Back to dashboard"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <div>
          <h1 className="text--x4 font-bold tracking-tight">
            My Profile
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your HR account information.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border bg-card p-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative">
            {displayedPhoto ? (
              <img
                src={displayedPhoto}
                alt="Profile"
                className="h-24 w-24 rounded-full border object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary text-3xl font-bold text-primary-foreground">
                {initial}
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload profile photo"
              className="absolute bottom-0 right-0 rounded-full border bg-background p-2 shadow hover:bg-muted"
            >
              <Camera className="h-4 w-4" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) =>
                handlePhotoSelect(event.target.files?.[0])
              }
            />
          </div>

          <div className="text-center sm:text-left">
            <h2 className="text-xl font-semibold">
              {profile.name || profile.username}
            </h2>
            <p className="text-sm text-muted-foreground">
              {profile.displayUsername || "HR Account"}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600">
              <ShieldCheck className="h-3.5 w-3.5" />
              Authenticated
            </span>
          </div>
        </div>

        {selectedFile && (
          <p className="mt-4 text-sm text-muted-foreground">
            Selected photo: {selectedFile.name}
          </p>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">
            Personal Information
          </h2>
          <p className="text-sm text-muted-foreground">
            Edit your HR display information.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <EditableField
            icon={<UserRound className="h-4 w-4" />}
            label="Full Name"
            value={profile.name}
            onChange={(value) =>
              handleFieldChange("name", value)
            }
          />

          <EditableField
            icon={<AtSign className="h-4 w-4" />}
            label="Display Username"
            value={profile.displayUsername}
            onChange={(value) =>
              handleFieldChange("displayUsername", value)
            }
          />

          <ProfileField
            icon={<Mail className="h-4 w-4" />}
            label="Email Address"
            value={profile.email}
            verified={profile.emailVerified}
          />

          <ProfileField
            icon={<Phone className="h-4 w-4" />}
            label="Phone Number"
            value={profile.phone}
            verified={
              profile.phone ? profile.phoneVerified : undefined
            }
          />
        </div>
      </section>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      {success && (
        <p className="text-sm text-green-600">{success}</p>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
      >
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}

        {uploading
          ? "Uploading photo..."
          : saving
            ? "Saving..."
            : "Save Changes"}
      </button>

      <section className="space-y-3 rounded-2xl border bg-card p-6">
        <h2 className="text-lg font-semibold">
          Account Information
        </h2>

        <div className="space-y-3 text-sm">
          <div className="flex flex-col justify-between gap-1 sm:flex-row">
            <span className="text-muted-foreground">
              Authentication
            </span>
            <span className="font-medium">Amazon Cognito</span>
          </div>

          <div className="flex flex-col justify-between gap-1 sm:flex-row">
            <span className="text-muted-foreground">User ID</span>
            <span className="break-all font-mono text-xs">
              {profile.userId}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

function EditableField({
  icon,
  label,
  value,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block rounded-xl border bg-card p-5">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>

      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={30}
        className="mt-3 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
      />
    </label>
  );
}

function ProfileField({
  icon,
  label,
  value,
  verified,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  verified?: boolean;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </div>

      <p className="mt-3 break-all font-medium">
        {value || "Not provided"}
      </p>

      {verified !== undefined && value && (
        <p
          className={`mt-2 text-xs ${
            verified ? "text-green-600" : "text-amber-600"
          }`}
        >
          {verified ? "Verified" : "Not verified"}
        </p>
      )}
    </div>
  );
}