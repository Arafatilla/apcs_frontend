"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Briefcase,
  Users,
  Calendar,
  Loader2,
  AlertCircle,
  RefreshCw,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Clock,
  Target,
  Play,
  CheckCircle,
  Search,
  UserPlus,
  LayoutDashboard,
  ClipboardList,
  Rocket,
  StopCircle,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, Space, SpaceMember, Sprint, Meeting, User } from "@/lib/api";
import Header from "@/components/layout/Header";
import KanbanBoard from "@/components/workspace/KanbanBoard";
import ProductBacklog from "@/components/workspace/ProductBacklog";
import ChatWidget from "@/components/workspace/ChatWidget";
import { DocumentWorkflowView } from "@/components/workflow";
import { FileCheck } from "lucide-react";

interface WorkspaceDetailViewProps {
  workspaceId: string;
  sidebar: React.ReactNode;
  backPath: string;
}

const WorkspaceDetailView: React.FC<WorkspaceDetailViewProps> = ({
  workspaceId,
  sidebar,
  backPath,
}) => {
  const router = useRouter();
  const { user: currentUser, isLoading: authLoading } = useAuth();

  const [workspace, setWorkspace] = useState<Space | null>(null);
  const [members, setMembers] = useState<SpaceMember[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<
    "board" | "backlog" | "members" | "sprints" | "meetings" | "workflow" | null
  >(null);

  // Session state for chatbot
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionSpaceId, setSessionSpaceId] = useState<string | null>(null);
  const [sessionSprintId, setSessionSprintId] = useState<string | null>(null);

  // Sprint creation state
  const [showCreateSprint, setShowCreateSprint] = useState(false);
  const [newSprintName, setNewSprintName] = useState("");
  const [newSprintGoal, setNewSprintGoal] = useState("");
  const [newSprintStart, setNewSprintStart] = useState("");
  const [newSprintEnd, setNewSprintEnd] = useState("");
  const [creatingSprint, setCreatingSprint] = useState(false);
  const [sprintActionLoading, setSprintActionLoading] = useState<string | null>(
    null
  );

  // Add member state
  const [showAddMember, setShowAddMember] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [addingMember, setAddingMember] = useState<string | null>(null);
  const [removingMember, setRemovingMember] = useState<string | null>(null);

  const fetchWorkspace = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [spaceRes, membersRes] = await Promise.all([
        api.getSpaceById(workspaceId),
        api.getSpaceMembers(workspaceId),
      ]);

      if (spaceRes.success && spaceRes.data) {
        setWorkspace(spaceRes.data);
      } else {
        setError("Workspace not found");
        return;
      }

      if (membersRes.success && membersRes.data) {
        setMembers(membersRes.data);
      }

      // Fetch and update session data for chatbot (non-blocking, silent)
      // Run in background without blocking page load
      api
        .getSession()
        .then(async (sessionRes) => {
          if (sessionRes.success && sessionRes.data) {
            setSessionId(sessionRes.data.id);
            setSessionSpaceId(sessionRes.data.spaceId);
            setSessionSprintId(sessionRes.data.sprintId);

            // If user opened a different workspace, update their session
            if (sessionRes.data.spaceId !== workspaceId) {
              try {
                await fetch(
                  `${
                    process.env.NEXT_PUBLIC_API_URL ||
                    "http://localhost:3000/api"
                  }/session/workspace`,
                  {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      Authorization: `Bearer ${localStorage.getItem(
                        "accessToken"
                      )}`,
                    },
                    body: JSON.stringify({ spaceId: workspaceId }),
                  }
                );
                setSessionSpaceId(workspaceId);
              } catch {
                // Ignore if session update fails
              }
            }
          } else {
            // No session exists - try to create one by setting workspace
            try {
              await fetch(
                `${
                  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"
                }/session/workspace`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${localStorage.getItem(
                      "accessToken"
                    )}`,
                  },
                  body: JSON.stringify({ spaceId: workspaceId }),
                }
              );
              setSessionSpaceId(workspaceId);
            } catch {
              // Ignore if session creation fails
            }
          }
        })
        .catch(() => {
          // Session fetch failed silently - chatbot will work without session
          setSessionSpaceId(workspaceId);
        });

      // Fetch sprints and meetings for SCRUM spaces
      if (spaceRes.data?.methodology === "SCRUM") {
        try {
          const [sprintsRes, meetingsRes] = await Promise.all([
            api.getSpaceSprints(workspaceId),
            api.getSpaceMeetings(workspaceId),
          ]);
          if (sprintsRes.success && sprintsRes.data) {
            setSprints(sprintsRes.data);
          }
          if (meetingsRes.success && meetingsRes.data) {
            setMeetings(meetingsRes.data);
          }
        } catch {
          // Sprints/meetings might fail if user is not a member; that's okay
        }
        // Set default tab for SCRUM: Backlog
        if (!activeTab) {
          setActiveTab("backlog");
        }
      } else {
        // Set default tab for KANBAN: Board
        if (!activeTab) {
          setActiveTab("board");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workspace");
    } finally {
      setIsLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    if (!authLoading && currentUser) {
      fetchWorkspace();
    }
  }, [authLoading, currentUser, fetchWorkspace]);

  const fetchAvailableUsers = async () => {
    setLoadingUsers(true);
    try {
      const response = await api.getUsers(1, 100);
      if (response.success && response.data) {
        // Filter out users already in the workspace and SUPERADMIN
        const memberIds = members.map((m) => m.userId);
        const filtered = response.data.filter(
          (u) => u.role !== "SUPERADMIN" && !memberIds.includes(u.id)
        );
        setAvailableUsers(filtered);
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleAddMember = async (
    userId: string,
    scrumRole?: "PRODUCT_OWNER" | "SCRUM_MASTER" | "DEVELOPER"
  ) => {
    setAddingMember(userId);
    try {
      const response = await api.addSpaceMember(
        workspaceId,
        userId,
        workspace?.methodology === "SCRUM"
          ? scrumRole || "DEVELOPER"
          : undefined
      );
      if (response.success && response.data) {
        setMembers((prev) => [...prev, response.data!]);
        setAvailableUsers((prev) => prev.filter((u) => u.id !== userId));
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to add member");
    } finally {
      setAddingMember(null);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!confirm("Remove this member from the workspace?")) return;
    setRemovingMember(userId);
    try {
      const response = await api.removeSpaceMember(workspaceId, userId);
      if (response.success) {
        setMembers((prev) => prev.filter((m) => m.userId !== userId));
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to remove member");
    } finally {
      setRemovingMember(null);
    }
  };

  const filteredAvailableUsers = availableUsers.filter((u) => {
    if (!userSearch) return true;
    const q = userSearch.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  });

  const getRoleBadgeColor = (role?: string | null) => {
    switch (role) {
      case "PRODUCT_OWNER":
        return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400";
      case "SCRUM_MASTER":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "DEVELOPER":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      default:
        return "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400";
    }
  };

  const formatRole = (role?: string | null) => {
    if (!role) return "Member";
    return role
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const getSprintStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
      case "PLANNING":
        return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
      case "COMPLETED":
        return "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400";
      default:
        return "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400";
    }
  };

  const getSprintStatusIcon = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return <Play size={14} />;
      case "PLANNING":
        return <Clock size={14} />;
      case "COMPLETED":
        return <CheckCircle size={14} />;
      default:
        return <Clock size={14} />;
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Not set";
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getMeetingTypeLabel = (type: string) => {
    return type
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  // ─── Current user's scrum role in this workspace ───────────
  const currentMember = members.find((m) => m.userId === currentUser?.id);
  const currentScrumRole = currentMember?.scrumRole;
  const isScrumMaster = currentScrumRole === "SCRUM_MASTER";
  const isProductOwner = currentScrumRole === "PRODUCT_OWNER";
  const isSpaceOwner = workspace?.ownerId === currentUser?.id;
  const isSuperAdmin = currentUser?.role === "SUPERADMIN";
  const canManageSprints = isScrumMaster || isSpaceOwner || isSuperAdmin;

  // ─── Sprint handlers ──────────────────────────────────────

  const handleCreateSprint = async () => {
    if (!newSprintName.trim()) return;
    setCreatingSprint(true);
    try {
      const data: {
        name: string;
        goal?: string;
        startDate?: string;
        endDate?: string;
      } = {
        name: newSprintName.trim(),
      };
      if (newSprintGoal.trim()) data.goal = newSprintGoal.trim();
      if (newSprintStart) data.startDate = newSprintStart;
      if (newSprintEnd) data.endDate = newSprintEnd;

      const response = await api.createSprint(workspaceId, data);
      if (response.success && response.data) {
        setSprints((prev) => [...prev, response.data!]);
        setShowCreateSprint(false);
        setNewSprintName("");
        setNewSprintGoal("");
        setNewSprintStart("");
        setNewSprintEnd("");
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to create sprint");
    } finally {
      setCreatingSprint(false);
    }
  };

  const handleStartSprint = async (sprintId: string) => {
    if (
      !confirm(
        "Start this sprint? Any currently active sprint will need to be completed first."
      )
    )
      return;
    setSprintActionLoading(sprintId);
    try {
      const response = await api.updateSprintStatus(sprintId, "ACTIVE");
      if (response.success && response.data) {
        setSprints((prev) =>
          prev.map((s) => (s.id === sprintId ? response.data! : s))
        );
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to start sprint");
    } finally {
      setSprintActionLoading(null);
    }
  };

  const handleCompleteSprint = async (sprintId: string) => {
    if (!confirm("Complete this sprint? This action cannot be undone.")) return;
    setSprintActionLoading(sprintId);
    try {
      const response = await api.updateSprintStatus(sprintId, "COMPLETED");
      if (response.success && response.data) {
        setSprints((prev) =>
          prev.map((s) => (s.id === sprintId ? response.data! : s))
        );
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to complete sprint");
    } finally {
      setSprintActionLoading(null);
    }
  };

  const handleDeleteSprint = async (sprintId: string) => {
    if (!confirm("Delete this sprint permanently?")) return;
    setSprintActionLoading(sprintId);
    try {
      const response = await api.deleteSprint(sprintId);
      if (response.success) {
        setSprints((prev) => prev.filter((s) => s.id !== sprintId));
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete sprint");
    } finally {
      setSprintActionLoading(null);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2
            className="animate-spin mx-auto mb-4 text-indigo-600"
            size={32}
          />
          <p className="text-zinc-500 dark:text-zinc-400 font-medium">
            Loading workspace...
          </p>
        </div>
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex">
        {sidebar}
        <main className="flex-1 ml-64 min-w-0">
          <Header />
          <div className="p-8">
            <div className="max-w-5xl mx-auto text-center py-20">
              <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={32} className="text-red-500" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                {error || "Workspace not found"}
              </h3>
              <button
                onClick={() => router.push(backPath)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors mt-4"
              >
                <ArrowLeft size={18} />
                Go Back
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex transition-colors duration-300">
      {sidebar}

      <main className="flex-1 ml-64 min-w-0">
        <Header />

        <div className="p-8">
          <div className="max-w-5xl mx-auto">
            {/* Back Button */}
            <button
              onClick={() => router.push(backPath)}
              className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors mb-6"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>

            {/* Workspace Header */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 mb-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                    <Briefcase size={28} />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                      {workspace.name}
                    </h1>
                    <div className="flex items-center gap-3 mt-1">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                          workspace.methodology === "SCRUM"
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                            : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                        }`}
                      >
                        {workspace.methodology}
                      </span>
                      {workspace.owner && (
                        <span className="text-sm text-zinc-500">
                          Owner:{" "}
                          <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            {workspace.owner.name}
                          </span>
                        </span>
                      )}
                      <span className="text-sm text-zinc-400">
                        Created {formatDate(workspace.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={fetchWorkspace}
                  className="flex items-center gap-2 px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl text-sm font-semibold transition-colors"
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="bg-zinc-50 dark:bg-zinc-950/50 rounded-2xl p-4">
                  <div className="flex items-center gap-2 text-zinc-500 mb-1">
                    <Users size={16} />
                    <span className="text-xs font-semibold uppercase tracking-wider">
                      Members
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                    {members.length}
                  </p>
                </div>
                {workspace.methodology === "SCRUM" && (
                  <>
                    <div className="bg-zinc-50 dark:bg-zinc-950/50 rounded-2xl p-4">
                      <div className="flex items-center gap-2 text-zinc-500 mb-1">
                        <Target size={16} />
                        <span className="text-xs font-semibold uppercase tracking-wider">
                          Sprints
                        </span>
                      </div>
                      <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                        {sprints.length}
                      </p>
                    </div>
                    <div className="bg-zinc-50 dark:bg-zinc-950/50 rounded-2xl p-4">
                      <div className="flex items-center gap-2 text-zinc-500 mb-1">
                        <Calendar size={16} />
                        <span className="text-xs font-semibold uppercase tracking-wider">
                          Meetings
                        </span>
                      </div>
                      <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                        {meetings.length}
                      </p>
                    </div>
                    <div className="bg-zinc-50 dark:bg-zinc-950/50 rounded-2xl p-4">
                      <div className="flex items-center gap-2 text-zinc-500 mb-1">
                        <Play size={16} />
                        <span className="text-xs font-semibold uppercase tracking-wider">
                          Active Sprint
                        </span>
                      </div>
                      <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                        {sprints.find((s) => s.status === "ACTIVE")?.name ||
                          "None"}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 mb-6 bg-zinc-200/50 dark:bg-zinc-900/50 p-1.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 w-fit">
              {/* Board tab: For KANBAN always, for SCRUM only if sprints exist */}
              {(workspace.methodology === "KANBAN" ||
                (workspace.methodology === "SCRUM" && sprints.length > 0)) && (
                <button
                  onClick={() => setActiveTab("board")}
                  className={`px-5 py-2 rounded-xl text-sm font-bold transition-colors ${
                    activeTab === "board"
                      ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <LayoutDashboard size={16} /> Board
                  </span>
                </button>
              )}
              {workspace.methodology === "SCRUM" && (
                <button
                  onClick={() => setActiveTab("backlog")}
                  className={`px-5 py-2 rounded-xl text-sm font-bold transition-colors ${
                    activeTab === "backlog"
                      ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <ClipboardList size={16} /> Backlog
                  </span>
                </button>
              )}
              <button
                onClick={() => setActiveTab("members")}
                className={`px-5 py-2 rounded-xl text-sm font-bold transition-colors ${
                  activeTab === "members"
                    ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-700"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Users size={16} /> Members ({members.length})
                </span>
              </button>
              {workspace.methodology === "SCRUM" && (
                <>
                  <button
                    onClick={() => setActiveTab("sprints")}
                    className={`px-5 py-2 rounded-xl text-sm font-bold transition-colors ${
                      activeTab === "sprints"
                        ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                        : "text-zinc-500 hover:text-zinc-700"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Target size={16} /> Sprints ({sprints.length})
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab("meetings")}
                    className={`px-5 py-2 rounded-xl text-sm font-bold transition-colors ${
                      activeTab === "meetings"
                        ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                        : "text-zinc-500 hover:text-zinc-700"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Calendar size={16} /> Meetings ({meetings.length})
                    </span>
                  </button>
                </>
              )}
              <button
                onClick={() => setActiveTab("workflow")}
                className={`px-5 py-2 rounded-xl text-sm font-bold transition-colors ${
                  activeTab === "workflow"
                    ? "bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-700"
                }`}
              >
                <span className="flex items-center gap-2">
                  <FileCheck size={16} /> Workflow
                </span>
              </button>
            </div>

            {/* Tab Content */}
            <div className="space-y-4">
              {/* Board Tab */}
              {activeTab === "board" && (
                <KanbanBoard
                  spaceId={workspaceId}
                  methodology={workspace.methodology as "KANBAN" | "SCRUM"}
                  members={members}
                  sprints={
                    workspace.methodology === "SCRUM" ? sprints : undefined
                  }
                />
              )}

              {/* Backlog Tab */}
              {activeTab === "backlog" && workspace.methodology === "SCRUM" && (
                <div>
                  {/* Info banner for SCRUM workflow */}
                  {sprints.length === 0 && (
                    <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-2xl">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                          <Target
                            size={18}
                            className="text-blue-600 dark:text-blue-400"
                          />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-1">
                            SCRUM Workflow
                          </h4>
                          <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
                            The Kanban board becomes available once you create a
                            sprint. Product Owners build the backlog here, then
                            Scrum Masters create sprints from the
                            <button
                              onClick={() => setActiveTab("sprints")}
                              className="inline mx-1 font-bold underline hover:text-blue-800 dark:hover:text-blue-200"
                            >
                              Sprints tab
                            </button>
                            to start working.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  <ProductBacklog
                    spaceId={workspaceId}
                    members={members}
                    currentUserId={currentUser?.id || ""}
                    currentUserName={currentUser?.name || "Unknown"}
                    currentUserScrumRole={currentScrumRole}
                  />
                </div>
              )}

              {/* Members Tab */}
              {activeTab === "members" && (
                <div>
                  {/* Add Member Button */}
                  <div className="mb-4">
                    <button
                      onClick={() => {
                        setShowAddMember(!showAddMember);
                        if (!showAddMember) fetchAvailableUsers();
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-colors shadow-lg shadow-indigo-200 dark:shadow-indigo-900/30"
                    >
                      <UserPlus size={18} />
                      Add Member
                    </button>
                  </div>

                  {/* Add Member Panel */}
                  <AnimatePresence>
                    {showAddMember && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden mb-4"
                      >
                        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5">
                          <div className="relative mb-4">
                            <Search
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                              size={16}
                            />
                            <input
                              type="text"
                              placeholder="Search users to add..."
                              value={userSearch}
                              onChange={(e) => setUserSearch(e.target.value)}
                              className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none"
                            />
                          </div>
                          {loadingUsers ? (
                            <div className="text-center py-4">
                              <Loader2
                                className="animate-spin mx-auto text-zinc-400"
                                size={20}
                              />
                            </div>
                          ) : filteredAvailableUsers.length === 0 ? (
                            <p className="text-sm text-zinc-500 text-center py-4">
                              No users available to add
                            </p>
                          ) : (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {filteredAvailableUsers.map((u) => (
                                <div
                                  key={u.id}
                                  className="flex items-center justify-between p-3 hover:bg-zinc-50 dark:hover:bg-zinc-950 rounded-xl transition-colors"
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                                      {u.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                        {u.name}
                                      </p>
                                      <p className="text-xs text-zinc-500">
                                        {u.email}
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => handleAddMember(u.id)}
                                    disabled={addingMember === u.id}
                                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg text-xs font-bold transition-colors"
                                  >
                                    {addingMember === u.id ? (
                                      <Loader2
                                        size={14}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      "Add"
                                    )}
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Members List */}
                  {members.length === 0 ? (
                    <div className="text-center py-16 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800">
                      <Users size={40} className="mx-auto text-zinc-300 mb-3" />
                      <p className="text-zinc-500">
                        No members in this workspace yet.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {members.map((member) => (
                        <motion.div
                          key={member.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex flex-col md:flex-row md:items-center justify-between p-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl transition-all hover:shadow-md"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-100 dark:border-indigo-900/30">
                              {member.user?.name?.charAt(0).toUpperCase() ||
                                "U"}
                            </div>
                            <div>
                              <p className="font-bold text-zinc-900 dark:text-zinc-100">
                                {member.user?.name || "Unknown User"}
                              </p>
                              <p className="text-sm text-zinc-500">
                                {member.user?.email || "No email"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 mt-3 md:mt-0">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getRoleBadgeColor(
                                member.scrumRole
                              )}`}
                            >
                              {formatRole(member.scrumRole)}
                            </span>
                            {/* Don't allow removing workspace owner */}
                            {member.userId !== workspace.ownerId && (
                              <button
                                onClick={() =>
                                  handleRemoveMember(member.userId)
                                }
                                disabled={removingMember === member.userId}
                                className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all disabled:opacity-50"
                              >
                                {removingMember === member.userId ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : (
                                  <Trash2 size={16} />
                                )}
                              </button>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sprints Tab */}
              {activeTab === "sprints" && (
                <div>
                  {/* Create Sprint Button */}
                  {canManageSprints && (
                    <div className="mb-4">
                      <button
                        onClick={() => setShowCreateSprint(!showCreateSprint)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-colors shadow-lg shadow-indigo-200 dark:shadow-indigo-900/30"
                      >
                        <Plus size={18} />
                        New Sprint
                      </button>
                    </div>
                  )}

                  {/* Create Sprint Form */}
                  <AnimatePresence>
                    {showCreateSprint && canManageSprints && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden mb-4"
                      >
                        <div className="bg-white dark:bg-zinc-900 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-6 shadow-md">
                          <div className="flex items-center justify-between mb-5">
                            <h4 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                              Create New Sprint
                            </h4>
                            <button
                              onClick={() => setShowCreateSprint(false)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                              <X size={16} />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                              <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">
                                Sprint Name *
                              </label>
                              <input
                                value={newSprintName}
                                onChange={(e) =>
                                  setNewSprintName(e.target.value)
                                }
                                placeholder="e.g. Sprint 1"
                                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">
                                Sprint Goal
                              </label>
                              <textarea
                                value={newSprintGoal}
                                onChange={(e) =>
                                  setNewSprintGoal(e.target.value)
                                }
                                placeholder="What do we want to achieve this sprint?"
                                rows={2}
                                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none transition-all"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">
                                Start Date
                              </label>
                              <input
                                type="date"
                                value={newSprintStart}
                                onChange={(e) =>
                                  setNewSprintStart(e.target.value)
                                }
                                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">
                                End Date
                              </label>
                              <input
                                type="date"
                                value={newSprintEnd}
                                onChange={(e) =>
                                  setNewSprintEnd(e.target.value)
                                }
                                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-3 mt-5">
                            <button
                              onClick={handleCreateSprint}
                              disabled={!newSprintName.trim() || creatingSprint}
                              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl text-sm font-bold transition-colors inline-flex items-center gap-2"
                            >
                              {creatingSprint && (
                                <Loader2 size={14} className="animate-spin" />
                              )}
                              Create Sprint
                            </button>
                            <button
                              onClick={() => {
                                setShowCreateSprint(false);
                                setNewSprintName("");
                                setNewSprintGoal("");
                                setNewSprintStart("");
                                setNewSprintEnd("");
                              }}
                              className="px-4 py-2.5 text-sm font-bold text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Sprint List */}
                  {sprints.length === 0 ? (
                    <div className="text-center py-16 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800">
                      <Target
                        size={40}
                        className="mx-auto text-zinc-300 mb-3"
                      />
                      <p className="text-zinc-500 font-medium">
                        No sprints created yet.
                      </p>
                      {canManageSprints && (
                        <p className="text-xs text-zinc-400 mt-1">
                          Click &quot;New Sprint&quot; to plan your first
                          sprint.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {sprints.map((sprint) => (
                        <motion.div
                          key={sprint.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`bg-white dark:bg-zinc-900 border rounded-2xl p-6 transition-all ${
                            sprint.status === "ACTIVE"
                              ? "border-emerald-200 dark:border-emerald-800 ring-1 ring-emerald-100 dark:ring-emerald-900/30"
                              : "border-zinc-200 dark:border-zinc-800"
                          }`}
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-1">
                                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                                  {sprint.name}
                                </h3>
                                <span
                                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getSprintStatusColor(
                                    sprint.status
                                  )}`}
                                >
                                  {getSprintStatusIcon(sprint.status)}
                                  {sprint.status}
                                </span>
                              </div>
                              {sprint.goal && (
                                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-2">
                                  {sprint.goal}
                                </p>
                              )}
                              <div className="flex items-center gap-4 text-xs text-zinc-400">
                                <span>
                                  Start: {formatDate(sprint.startDate)}
                                </span>
                                <span>End: {formatDate(sprint.endDate)}</span>
                              </div>
                            </div>

                            {/* Sprint Actions */}
                            {canManageSprints && (
                              <div className="flex items-center gap-2 shrink-0">
                                {sprint.status === "PLANNING" && (
                                  <button
                                    onClick={() => handleStartSprint(sprint.id)}
                                    disabled={sprintActionLoading === sprint.id}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-xl text-xs font-bold transition-colors shadow-md"
                                  >
                                    {sprintActionLoading === sprint.id ? (
                                      <Loader2
                                        size={14}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <Rocket size={14} />
                                    )}
                                    Start Sprint
                                  </button>
                                )}
                                {sprint.status === "ACTIVE" && (
                                  <button
                                    onClick={() =>
                                      handleCompleteSprint(sprint.id)
                                    }
                                    disabled={sprintActionLoading === sprint.id}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white rounded-xl text-xs font-bold transition-colors shadow-md"
                                  >
                                    {sprintActionLoading === sprint.id ? (
                                      <Loader2
                                        size={14}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <StopCircle size={14} />
                                    )}
                                    Complete Sprint
                                  </button>
                                )}
                                {sprint.status !== "ACTIVE" && (
                                  <button
                                    onClick={() =>
                                      handleDeleteSprint(sprint.id)
                                    }
                                    disabled={sprintActionLoading === sprint.id}
                                    className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all disabled:opacity-50"
                                  >
                                    {sprintActionLoading === sprint.id ? (
                                      <Loader2
                                        size={14}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <Trash2 size={14} />
                                    )}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Meetings Tab */}
              {activeTab === "meetings" && (
                <div>
                  {meetings.length === 0 ? (
                    <div className="text-center py-16 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800">
                      <Calendar
                        size={40}
                        className="mx-auto text-zinc-300 mb-3"
                      />
                      <p className="text-zinc-500">
                        No meetings scheduled yet.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {meetings.map((meeting) => (
                        <motion.div
                          key={meeting.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6"
                        >
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-3 mb-1">
                                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                                  {meeting.title}
                                </h3>
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 uppercase tracking-wider">
                                  {getMeetingTypeLabel(meeting.type)}
                                </span>
                              </div>
                              {meeting.description && (
                                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-2">
                                  {meeting.description}
                                </p>
                              )}
                              <div className="flex items-center gap-4 text-xs text-zinc-400">
                                <span className="flex items-center gap-1">
                                  <Calendar size={12} />
                                  {formatDateTime(meeting.scheduledAt)}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock size={12} />
                                  {meeting.duration} min
                                </span>
                                {meeting.createdBy && (
                                  <span>By: {meeting.createdBy.name}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Workflow Tab */}
              {activeTab === "workflow" && currentUser && (
                <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 min-h-[600px]">
                  <DocumentWorkflowView
                    spaceId={workspaceId}
                    currentUserId={currentUser.id}
                    currentUserName={currentUser.name}
                    members={members.map((m) => ({
                      id: m.user?.id || m.userId,
                      name: m.user?.name || "Unknown",
                      email: m.user?.email,
                    }))}
                    isOwner={workspace?.ownerId === currentUser.id}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* AI Chatbot Widget */}
        {currentUser &&
          workspace &&
          (() => {
            console.log("Passing to ChatWidget - currentUser:", currentUser);
            console.log(
              "Passing to ChatWidget - currentUser.id:",
              currentUser.id
            );
            return (
              <ChatWidget
                workspaceId={workspaceId}
                userId={currentUser.id || currentUser.email || "unknown"}
                workspaceName={workspace.name}
                sessionId={sessionId || undefined}
                spaceId={sessionSpaceId || workspaceId}
                sprintId={sessionSprintId}
              />
            );
          })()}
      </main>
    </div>
  );
};

export default WorkspaceDetailView;
