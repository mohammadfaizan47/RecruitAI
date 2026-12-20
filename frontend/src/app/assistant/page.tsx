
"use client";
import { fetchAuthSession } from "aws-amplify/auth";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Bot,
  Plus,
  MessageSquare,
  Send,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Trash2,
  User,
  Loader2,
  AlertCircle,
  BriefcaseBusiness,
  Users,
  ClipboardList,
  ArrowUp,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function assistantFetch(path: string, options: RequestInit = {}) {
  const session = await fetchAuthSession();
  const accessToken = session.tokens?.accessToken?.toString();

  if (!accessToken) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

async function readApiError(response: Response) {
  const result = await response.json().catch(() => null);
  return result?.detail || `Request failed (${response.status})`;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

const STORAGE_KEY = "recruitai-assistant-conversations";
const ACTIVE_CHAT_KEY = "recruitai-assistant-active-chat";

const suggestedPrompts = [
  {
    icon: Users,
    title: "Candidate insights",
    prompt: "Give me an overview of all available candidate profiles.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Candidate screening",
    prompt: "How can I identify the most suitable candidates for a job role?",
  },
  {
    icon: ClipboardList,
    title: "Interview preparation",
    prompt: "Generate technical interview questions for a Python Developer.",
  },
  {
    icon: Sparkles,
    title: "Recruitment insights",
    prompt: "What recruitment insights can I generate from candidate data?",
  },
];

function AssistantContent() {
  const searchParams = useSearchParams();
  const isEmbedded = searchParams.get("embed") === "true";

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isHydrated, setIsHydrated] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeConversation =
    conversations.find((conversation) => conversation.id === activeId) ??
    null;

  const messages = activeConversation?.messages ?? [];

  // Restore conversations from the backend. localStorage remains a fallback
  // so existing browser history is not discarded if the API is unavailable.
  useEffect(() => {
    let cancelled = false;

    const restoreConversations = async () => {
      let localConversations: Conversation[] = [];
      let storedActiveId: string | null = null;

      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        storedActiveId = localStorage.getItem(ACTIVE_CHAT_KEY);
        if (stored) {
          const parsed: unknown = JSON.parse(stored);
          if (Array.isArray(parsed)) localConversations = parsed as Conversation[];
        }
      } catch (storageError) {
        console.error("Unable to read local assistant history:", storageError);
      }

      try {
        const listResponse = await assistantFetch("/api/assistant/conversations");
        if (!listResponse.ok) throw new Error(await readApiError(listResponse));

        const summaries: Array<{ conversation_id: string }> = await listResponse.json();
        const details = await Promise.all(
          summaries.map(async (summary) => {
            const response = await assistantFetch(
              `/api/assistant/conversations/${encodeURIComponent(summary.conversation_id)}`
            );
            if (!response.ok) throw new Error(await readApiError(response));
            return response.json();
          })
        );

        const remoteConversations: Conversation[] = details.map((detail) => ({
          id: detail.conversation_id,
          title: detail.title || "New conversation",
          messages: Array.isArray(detail.messages) ? detail.messages : [],
          updatedAt: Number.isFinite(Date.parse(detail.updated_at))
            ? Date.parse(detail.updated_at)
            : Date.now(),
        }));

        if (cancelled) return;

        // If the account has no server history yet, keep and migrate the
        // existing browser-only conversations instead of silently losing them.
        if (remoteConversations.length === 0 && localConversations.length > 0) {
          setConversations(localConversations);
          setActiveId(
            localConversations.some((item) => item.id === storedActiveId)
              ? storedActiveId
              : localConversations[0]?.id ?? null
          );
          for (const item of localConversations) {
            try {
              const saveResponse = await assistantFetch(
                `/api/assistant/conversations/${encodeURIComponent(item.id)}`,
                { method: "PUT", body: JSON.stringify({ title: item.title, messages: item.messages.slice(-500) }) }
              );
              if (!saveResponse.ok) console.error("Unable to migrate conversation:", await readApiError(saveResponse));
            } catch (saveError) {
              console.error("Unable to migrate conversation:", saveError);
            }
          }
          return;
        }

        setConversations(remoteConversations);
        setActiveId(
          remoteConversations.some((item) => item.id === storedActiveId)
            ? storedActiveId
            : remoteConversations[0]?.id ?? null
        );
      } catch (apiError) {
        console.error("Unable to restore server conversations:", apiError);
        if (!cancelled) {
          setConversations(localConversations);
          setActiveId(
            localConversations.some((item) => item.id === storedActiveId)
              ? storedActiveId
              : localConversations[0]?.id ?? null
          );
        }
      } finally {
        if (!cancelled) setIsHydrated(true);
      }
    };

    restoreConversations();
    return () => { cancelled = true; };
  }, []);

  // Save conversations only after localStorage restoration is complete.
  useEffect(() => {
    if (!isHydrated) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(conversations)
      );

      if (activeId) {
        localStorage.setItem(ACTIVE_CHAT_KEY, activeId);
      } else {
        localStorage.removeItem(ACTIVE_CHAT_KEY);
      }
    } catch (error) {
      console.error(
        "Unable to save assistant conversations:",
        error
      );
    }
  }, [conversations, activeId, isHydrated]);

  // Automatically scroll to the latest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Create a new conversation.
  const createConversation = useCallback(() => {
    const conversation: Conversation = {
      id: crypto.randomUUID(),
      title: "New conversation",
      messages: [],
      updatedAt: Date.now(),
    };

    setConversations((previous) => [conversation, ...previous]);
    setActiveId(conversation.id);
    setInput("");
    setError("");

    // Persist even an empty conversation so it remains in history after reload.
    void assistantFetch(`/api/assistant/conversations/${encodeURIComponent(conversation.id)}`, {
      method: "PUT",
      body: JSON.stringify({ title: conversation.title, messages: [] }),
    }).then(async (response) => {
      if (!response.ok) throw new Error(await readApiError(response));
    }).catch((saveError) => {
      console.error("Unable to create server conversation:", saveError);
      setError(saveError instanceof Error ? saveError.message : "Unable to save conversation.");
    });

    setTimeout(() => textareaRef.current?.focus(), 50);
  }, []);

  // Delete from the backend first, then remove it from the visible history.
  const deleteConversation = async (id: string) => {
    try {
      const response = await assistantFetch(
        `/api/assistant/conversations/${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!response.ok) throw new Error(await readApiError(response));

      setConversations((previous) =>
        previous.filter((conversation) => conversation.id !== id)
      );
      if (activeId === id) setActiveId(null);
      setError("");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete conversation.");
    }
  };

  // Send a message and persist the conversation on the backend.
  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    let conversation = conversations.find((item) => item.id === activeId);
    if (!conversation) {
      conversation = {
        id: crypto.randomUUID(),
        title: content.slice(0, 45),
        messages: [],
        updatedAt: Date.now(),
      };
      setActiveId(conversation.id);
      setConversations((previous) => [conversation!, ...previous]);
    }

    const conversationId = conversation.id;
    const title = conversation.messages.length === 0
      ? content.slice(0, 45)
      : conversation.title;
    const userMessages: Message[] = [
      ...conversation.messages,
      { role: "user", content },
    ];

    setConversations((previous) =>
      previous.map((item) => item.id === conversationId
        ? { ...item, title, messages: userMessages, updatedAt: Date.now() }
        : item
      )
    );
    setInput("");
    setError("");
    setLoading(true);

    // Persist the user message independently; a storage failure must not
    // prevent the model from answering.
    try {
      const saveUserResponse = await assistantFetch(
        `/api/assistant/conversations/${encodeURIComponent(conversationId)}`,
        { method: "PUT", body: JSON.stringify({ title, messages: userMessages.slice(-500) }) }
      );
      if (!saveUserResponse.ok) console.error("Unable to save user message:", await readApiError(saveUserResponse));
    } catch (saveError) {
      console.error("Unable to save user message:", saveError);
    }

    try {
      const response = await assistantFetch("/api/assistant/chat", {
        method: "POST",
        body: JSON.stringify({ messages: userMessages.slice(-30) }),
      });
      if (!response.ok) throw new Error(await readApiError(response));

      const result: { reply: string } = await response.json();
      const completedMessages: Message[] = [
        ...userMessages,
        { role: "assistant", content: result.reply },
      ];

      setConversations((previous) =>
        previous.map((item) => item.id === conversationId
          ? { ...item, title, messages: completedMessages, updatedAt: Date.now() }
          : item
        )
      );

      try {
        const saveResponse = await assistantFetch(
          `/api/assistant/conversations/${encodeURIComponent(conversationId)}`,
          { method: "PUT", body: JSON.stringify({ title, messages: completedMessages.slice(-500) }) }
        );
        if (!saveResponse.ok) {
          setError(`AI replied, but conversation history could not be saved: ${await readApiError(saveResponse)}`);
        }
      } catch (saveError) {
        setError(`AI replied, but conversation history could not be saved: ${saveError instanceof Error ? saveError.message : "Unknown error"}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect to the AI assistant.");
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage();
  };

  const chatInterface = (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-background">
      {/* Conversation Sidebar */}
      {!isEmbedded && sidebarOpen && (
        <aside className="flex w-[260px] shrink-0 flex-col border-r bg-muted/20">
          <div className="flex h-16 items-center justify-between border-b px-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Bot className="h-5 w-5" />
              </div>

              <span className="font-semibold tracking-tight">
                RecruitAI
              </span>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-md p-2 text-muted-foreground hover:bg-muted"
              aria-label="Hide conversation sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3">
            <button
              onClick={createConversation}
              className="flex h-10 w-full items-center gap-2 rounded-lg border bg-background px-3 text-sm font-medium transition-colors hover:bg-muted"
            >
              <Plus className="h-4 w-4" />
              New conversation
            </button>
          </div>

          <div className="px-4 pb-2 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent conversations
            </p>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
            {conversations.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                Your conversations will appear here.
              </p>
            ) : (
              conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`group flex items-center gap-2 rounded-lg px-3 py-2 ${
                    activeId === conversation.id
                      ? "bg-muted"
                      : "hover:bg-muted/70"
                  }`}
                >
                  <button
                    onClick={() => {
                      setActiveId(conversation.id);
                      setError("");
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />

                    <span className="truncate text-sm">
                      {conversation.title}
                    </span>
                  </button>

                  <button
                    onClick={() => deleteConversation(conversation.id)}
                    className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="border-t p-4">
            <div className="text-xs text-muted-foreground">
              Your Recruitment Workspace
            </div>
          </div>
        </aside>
      )}

      {/* Main Chat Area */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {!isEmbedded && !sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-md p-2 text-muted-foreground hover:bg-muted"
                aria-label="Show conversation sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            <div>
              <h1 className="text-sm font-semibold">
                AI Recruitment Assistant
              </h1>

              <p className="text-xs text-muted-foreground">
                Your intelligent HR workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />

            <span className="text-xs font-medium text-muted-foreground">
              AI Powered
            </span>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-5 py-10">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Your Recruitment Intelligence Assistant
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
                Ask questions about candidates, job requirements, screening,
                interviews, and recruitment insights. Your assistant is here
                to help HR teams make sense of recruitment information.
              </p>

              <div className="mt-9 grid gap-3 sm:grid-cols-2">
                {suggestedPrompts.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.title}
                      onClick={() => sendMessage(item.prompt)}
                      className="group rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <Icon className="h-5 w-5 text-primary" />

                        <ArrowUp className="h-4 w-4 rotate-45 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>

                      <p className="text-sm font-semibold">
                        {item.title}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {item.prompt}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-7 px-5 py-8">
              {messages.map((message, index) => (
                <div
                  key={`${activeId}-${index}`}
                  className={`flex gap-3 ${
                    message.role === "user" ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      message.role === "assistant"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground"
                    }`}
                  >
                    {message.role === "assistant" ? (
                      <Bot className="h-4 w-4" />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                  </div>

                  <div
                    className={`min-w-0 max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-7 ${
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted/50"
                    }`}
                  >
                    {message.role === "assistant" ? (
                      <div className="prose prose-sm max-w-none break-words dark:prose-invert prose-headings:font-semibold prose-p:leading-7 prose-pre:overflow-x-auto prose-table:block prose-table:overflow-x-auto">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Bot className="h-4 w-4" />
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    RecruitAI is thinking...
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                  <div className="min-w-0">
                    {error}

                    <button
                      onClick={() => setError("")}
                      className="ml-2 font-semibold underline"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="shrink-0 border-t bg-background px-4 pb-4 pt-3 sm:px-6">
          <form
            onSubmit={handleSubmit}
            className="mx-auto max-w-3xl"
          >
            <div className="relative rounded-xl border bg-card shadow-sm transition-shadow focus-within:ring-2 focus-within:ring-ring/30">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask RecruitAI anything about recruitment..."
                rows={2}
                disabled={loading}
                className="max-h-36 min-h-14 w-full resize-none bg-transparent px-4 py-4 pr-14 text-sm outline-none placeholder:text-muted-foreground disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send message"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>

            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              AI-generated responses may contain errors. Verify important
              recruitment decisions against candidate evidence.
            </p>
          </form>
        </div>
      </section>
    </div>
  );

  if (isEmbedded) {
    return (
      <main className="h-screen min-h-0 overflow-hidden">
        {chatInterface}
      </main>
    );
  }

  return (
    <DashboardShell>
      <div className="-m-6 h-[calc(100dvh-4rem)] min-h-[560px] overflow-hidden md:-m-8">
        {chatInterface}
      </div>
    </DashboardShell>
  );
}

export default function AssistantPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <AssistantContent />
    </Suspense>
  );
}