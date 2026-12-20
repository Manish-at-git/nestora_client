import { useAppSelector } from "@/app/hooks";
import {
  AccessRestricted,
  DataTable,
  EmptyState,
  FormField,
  LoadingSpinner,
  ModalWrapper,
  StatusPill,
  type Column,
} from "@/components/common";
import { QrCodeImage } from "@/components/common/QrCodeImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROLE_CODE } from "@/constants/roleCodes";
import { useAuth } from "@/context/AuthContext";
import { usePageHeader } from "@/hooks/usePageHeader";
import { formatDateTime } from "@/utils";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Download,
  Pencil,
  Play,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2
} from "lucide-react";
import QRCode from "qrcode";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  useCheckInPatrolCheckpointMutation,
  useCompletePatrolRunMutation,
  useCreatePatrolCheckpointMutation,
  useCreatePatrolRouteMutation,
  useDeletePatrolCheckpointMutation,
  useDeletePatrolRouteMutation,
  useGetPatrolCheckpointsQuery,
  useGetPatrolRoutesQuery,
  useGetPatrolRunsQuery,
  useStartPatrolRunMutation,
  useUpdatePatrolCheckpointMutation,
  useUpdatePatrolRouteMutation,
} from "../api/patrolsApi";
import type { PatrolCheckpoint, PatrolRoute } from "../types";

const ALLOWED_ROLES = new Set<string>([
  ROLE_CODE.SUPER_ADMIN,
  ROLE_CODE.ADMIN,
  ROLE_CODE.BOARD_MEMBER,
  ROLE_CODE.SECURITY,
]);

const MANAGER_ROLES = new Set<string>([
  ROLE_CODE.SUPER_ADMIN,
  ROLE_CODE.ADMIN,
  ROLE_CODE.BOARD_MEMBER,
]);

export const SecurityPatrollingPage: React.FC = () => {
  const { account } = useAuth();
  const activeAssociationId = useAppSelector((state) => state.ui.activeAssociationId);
  const roleCode = account?.role_code || "";
  const isAuthorized = ALLOWED_ROLES.has(roleCode);
  const canManage = MANAGER_ROLES.has(roleCode);
  const canRunPatrol = roleCode === ROLE_CODE.SECURITY;

  usePageHeader({
    title: "Security Patrolling",
    description: "Track guard patrol runs, checkpoints, timestamps, and completion status.",
  });

  const [tab, setTab] = useState("runs");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [checkpointModalOpen, setCheckpointModalOpen] = useState(false);
  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const [startModalOpen, setStartModalOpen] = useState(false);

  const [cpName, setCpName] = useState("");
  const [cpHint, setCpHint] = useState("");
  const [editingCheckpointId, setEditingCheckpointId] = useState<string | null>(null);
  const [routeName, setRouteName] = useState("");
  const [routeDesc, setRouteDesc] = useState("");
  const [routeDuration, setRouteDuration] = useState("30");
  const [selectedCheckpointIds, setSelectedCheckpointIds] = useState<string[]>([]);
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
  const [startRouteId, setStartRouteId] = useState("");
  const [qrCheckpoint, setQrCheckpoint] = useState<PatrolCheckpoint | null>(null);

  const assocParam = activeAssociationId && activeAssociationId !== "ALL" ? activeAssociationId : undefined;
  const requiresAssociationSelection =
    roleCode === ROLE_CODE.SUPER_ADMIN || roleCode === ROLE_CODE.ADMIN;
  const skipPatrolQueries = !isAuthorized || (requiresAssociationSelection && !assocParam);

  const { data: checkpoints = [], isLoading: cpLoading } = useGetPatrolCheckpointsQuery(
    assocParam,
    { skip: skipPatrolQueries },
  );
  const { data: routes = [], isLoading: routeLoading } = useGetPatrolRoutesQuery(
    assocParam,
    { skip: skipPatrolQueries },
  );
  const { data: runs = [], isLoading: runLoading } = useGetPatrolRunsQuery(
    { associationId: assocParam, status: statusFilter },
    { skip: skipPatrolQueries },
  );

  const [createCheckpoint, { isLoading: creatingCp }] = useCreatePatrolCheckpointMutation();
  const [updateCheckpoint, { isLoading: updatingCp }] = useUpdatePatrolCheckpointMutation();
  const [deleteCheckpoint] = useDeletePatrolCheckpointMutation();
  const [createRoute, { isLoading: creatingRoute }] = useCreatePatrolRouteMutation();
  const [updateRoute, { isLoading: updatingRoute }] = useUpdatePatrolRouteMutation();
  const [deleteRoute] = useDeletePatrolRouteMutation();
  const [startRun, { isLoading: startingRun }] = useStartPatrolRunMutation();
  const [checkInCheckpoint] = useCheckInPatrolCheckpointMutation();
  const [completeRun] = useCompletePatrolRunMutation();

  const checkpointById = useMemo(() => {
    const map = new Map<string, (typeof checkpoints)[number]>();
    checkpoints.forEach((c) => map.set(c.id, c));
    return map;
  }, [checkpoints]);

  const routeColumns: Column<PatrolRoute>[] = [
    {
      key: "name",
      header: "Route Name",
      width: "22%",
      sortable: false,
      render: (route) => (
        <div>
          <p className="text-xs font-semibold text-slate-800">{route.name}</p>
          {route.description ? (
            <p className="text-[11px] text-slate-500">{route.description}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "association_name",
      header: "Association",
      width: "18%",
      sortable: false,
      render: (route) => (
        <span className="text-xs text-slate-700">
          {route.association_name || route.association_id}
        </span>
      ),
    },
    {
      key: "checkpoints",
      header: "Checkpoints",
      width: "34%",
      sortable: false,
      render: (route) => (
        <div className="flex flex-wrap gap-1">
          {route.checkpoints.map((cp, idx) => (
            <span
              key={cp.id}
              className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {idx + 1}. {cp.name}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "expected_duration_mins",
      header: "Est. Duration",
      width: "14%",
      sortable: false,
      render: (route) => (
        <span className="text-xs text-slate-700">{route.expected_duration_mins} mins</span>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "Action",
            width: "12%",
            sortable: false,
            className: "text-right",
            headerClassName: "justify-end text-right",
            render: (route: PatrolRoute) => (
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Edit route"
                  onClick={() => openEditRouteModal(route)}
                >
                  <Pencil size={14} className="text-slate-600" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Delete route"
                  onClick={async () => {
                    await deleteRoute(route.id).unwrap();
                    toast.success("Route removed.");
                  }}
                >
                  <Trash2 size={14} className="text-rose-600" />
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ];

  const checkpointColumns: Column<PatrolCheckpoint>[] = [
    {
      key: "name",
      header: "Checkpoint",
      width: "24%",
      sortable: false,
      render: (cp) => (
        <div>
          <p className="text-xs font-semibold text-slate-800">{cp.name}</p>
          {cp.location_hint ? (
            <p className="text-[11px] text-slate-500">{cp.location_hint}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "association_name",
      header: "Association",
      width: "22%",
      sortable: false,
      render: (cp) => (
        <span className="text-xs text-slate-700">
          {cp.association_name || cp.association_id}
        </span>
      ),
    },
    {
      key: "qr_token",
      header: "QR Token",
      width: "26%",
      sortable: false,
      render: (cp) => (
        <button
          type="button"
          onClick={() => setQrCheckpoint(cp)}
          className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700 hover:bg-slate-100 transition"
          title="View QR Code"
        >
          <QrCode size={13} className="text-slate-500 shrink-0" />
          <span>{cp.qr_token}</span>
        </button>
      ),
    },
    {
      key: "created_at",
      header: "Created",
      width: "16%",
      sortable: false,
      render: (cp) => (
        <span className="text-xs text-slate-600">
          {cp.created_at ? formatDateTime(cp.created_at) : "—"}
        </span>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "Action",
            width: "12%",
            sortable: false,
            className: "text-right",
            headerClassName: "justify-end text-right",
            render: (cp: PatrolCheckpoint) => (
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="View QR code"
                  onClick={() => setQrCheckpoint(cp)}
                >
                  <QrCode size={14} className="text-slate-600" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Edit checkpoint"
                  onClick={() => openEditCheckpointModal(cp)}
                >
                  <Pencil size={14} className="text-slate-600" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Delete checkpoint"
                  onClick={async () => {
                    await deleteCheckpoint(cp.id).unwrap();
                    toast.success("Checkpoint removed.");
                  }}
                >
                  <Trash2 size={14} className="text-rose-600" />
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ];

  if (!isAuthorized) {
    return <AccessRestricted moduleName="Security Patrolling" showAction />;
  }

  const closeCheckpointModal = () => {
    setEditingCheckpointId(null);
    setCpName("");
    setCpHint("");
    setCheckpointModalOpen(false);
  };

  const closeRouteModal = () => {
    setEditingRouteId(null);
    setRouteName("");
    setRouteDesc("");
    setRouteDuration("30");
    setSelectedCheckpointIds([]);
    setRouteModalOpen(false);
  };

  const openEditCheckpointModal = (cp: PatrolCheckpoint) => {
    setEditingCheckpointId(cp.id);
    setCpName(cp.name);
    setCpHint(cp.location_hint || "");
    setCheckpointModalOpen(true);
  };

  const openEditRouteModal = (route: PatrolRoute) => {
    setEditingRouteId(route.id);
    setRouteName(route.name);
    setRouteDesc(route.description || "");
    setRouteDuration(String(route.expected_duration_mins || 30));
    setSelectedCheckpointIds([...(route.checkpoint_ids || [])]);
    setRouteModalOpen(true);
  };

  const closeStartModal = () => {
    setStartRouteId("");
    setStartModalOpen(false);
  };

  const handleDownloadCheckpointQr = async (cp: PatrolCheckpoint) => {
    try {
      const dataUrl = await QRCode.toDataURL(cp.qr_token, { width: 512, margin: 2 });
      const link = document.createElement("a");
      link.href = dataUrl;
      const safeName = cp.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      link.download = `checkpoint-${safeName || cp.id}-qr.png`;
      link.click();
    } catch {
      toast.error("Unable to generate QR image.");
    }
  };

  const moveSelectedCheckpoint = (index: number, delta: -1 | 1) => {
    setSelectedCheckpointIds((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleCreateCheckpoint = async () => {
    if (!editingCheckpointId && requiresAssociationSelection && !assocParam) {
      toast.error("Select an association first.");
      return;
    }
    if (!cpName.trim()) {
      toast.error("Enter a checkpoint name.");
      return;
    }
    try {
      if (editingCheckpointId) {
        await updateCheckpoint({
          id: editingCheckpointId,
          name: cpName.trim(),
          location_hint: cpHint.trim() || undefined,
        }).unwrap();
        toast.success("Patrol checkpoint updated.");
      } else {
        await createCheckpoint({
          association_id: assocParam,
          name: cpName.trim(),
          location_hint: cpHint.trim() || undefined,
        }).unwrap();
        toast.success("Patrol checkpoint created.");
      }
      closeCheckpointModal();
    } catch {
      toast.error(editingCheckpointId ? "Unable to update checkpoint." : "Unable to create checkpoint.");
    }
  };

  const handleCreateRoute = async () => {
    if (!editingRouteId && requiresAssociationSelection && !assocParam) {
      toast.error("Select an association first.");
      return;
    }
    if (!routeName.trim() || selectedCheckpointIds.length === 0) {
      toast.error("Enter a route name and select at least one checkpoint.");
      return;
    }
    try {
      if (editingRouteId) {
        await updateRoute({
          id: editingRouteId,
          name: routeName.trim(),
          description: routeDesc.trim() || undefined,
          checkpoint_ids: selectedCheckpointIds,
          expected_duration_mins: Math.max(5, Number(routeDuration) || 30),
        }).unwrap();
        toast.success("Patrol route updated.");
      } else {
        await createRoute({
          association_id: assocParam,
          name: routeName.trim(),
          description: routeDesc.trim() || undefined,
          checkpoint_ids: selectedCheckpointIds,
          expected_duration_mins: Math.max(5, Number(routeDuration) || 30),
        }).unwrap();
        toast.success("Patrol route created.");
      }
      closeRouteModal();
    } catch {
      toast.error(editingRouteId ? "Unable to update patrol route." : "Unable to create patrol route.");
    }
  };

  const handleStartRun = async () => {
    if (!startRouteId) {
      toast.error("Select a patrol route.");
      return;
    }
    try {
      await startRun({ route_id: startRouteId }).unwrap();
      toast.success("Patrol started.");
      setStartRouteId("");
      setStartModalOpen(false);
    } catch {
      toast.error("Unable to start patrol.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="runs">Patrol Runs ({runs.length})</TabsTrigger>
            <TabsTrigger value="routes">Routes ({routes.length})</TabsTrigger>
            <TabsTrigger value="checkpoints">Checkpoints ({checkpoints.length})</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          {canRunPatrol && routes.length > 0 && (
            <Button type="button" onClick={() => setStartModalOpen(true)}>
              <Play size={14} className="mr-1.5" /> Start Patrol
            </Button>
          )}
          {canManage && tab === "routes" && (
            <Button type="button" onClick={() => setRouteModalOpen(true)}>
              <Plus size={14} className="mr-1.5" /> New Route
            </Button>
          )}
          {canManage && tab === "checkpoints" && (
            <Button type="button" onClick={() => setCheckpointModalOpen(true)}>
              <Plus size={14} className="mr-1.5" /> Add Checkpoint
            </Button>
          )}
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsContent value="runs" className="space-y-4">
          <div className="w-52">
            <Select
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={[
                { value: "ALL", label: "All Statuses" },
                { value: "in_progress", label: "In Progress" },
                { value: "completed", label: "Completed" },
                { value: "incomplete", label: "Incomplete" },
              ]}
            />
          </div>

          {runLoading ? (
            <LoadingSpinner />
          ) : runs.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No patrol runs yet"
              description="Start a patrol from an existing route to track checkpoint timestamps and completion."
            />
          ) : (
            <div className="space-y-4">
              {runs.map((run) => {
                const loggedIds = new Set(run.logs.map((l) => l.checkpoint_id));
                const logByCp = new Map(run.logs.map((l) => [l.checkpoint_id, l]));
                return (
                  <div
                    key={run.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h3 className="text-base font-semibold text-slate-900">{run.route_name}</h3>
                          <StatusPill
                            size="xs"
                            variant={
                              run.status === "completed"
                                ? "success"
                                : run.status === "in_progress"
                                  ? "warning"
                                  : "danger"
                            }
                          >
                            {run.status === "in_progress"
                              ? "In Progress"
                              : run.status === "completed"
                                ? "Completed"
                                : "Incomplete"}
                          </StatusPill>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Guard: <span className="font-medium text-slate-700">{run.guard_name}</span> · Started{" "}
                          {run.started_at ? formatDateTime(run.started_at) : "—"}
                          {run.completed_at ? ` · Finished ${formatDateTime(run.completed_at)}` : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          {run.completed_checkpoints} / {run.total_checkpoints} checkpoints
                        </span>
                        {canRunPatrol && run.status === "in_progress" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={async () => {
                                await completeRun({
                                  runId: run.id,
                                  status:
                                    run.completed_checkpoints >= run.total_checkpoints
                                      ? "completed"
                                      : "incomplete",
                                }).unwrap();
                                toast.success("Patrol run updated.");
                              }}
                            >
                              Finish Patrol
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {run.expected_checkpoint_ids.map((cpId) => {
                        const cp = checkpointById.get(cpId);
                        const log = logByCp.get(cpId);
                        const checked = loggedIds.has(cpId);
                        return (
                          <div
                            key={cpId}
                            className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                              checked
                                ? "border-emerald-200 bg-emerald-50/60"
                                : "border-slate-200 bg-slate-50/60"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800 truncate">
                                {log?.checkpoint_name || cp?.name || "Checkpoint"}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {log?.scanned_at
                                  ? `${formatDateTime(log.scanned_at)} (${log.verification_method})`
                                  : "Pending"}
                              </p>
                            </div>
                            {checked ? (
                              <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                            ) : canRunPatrol && run.status === "in_progress" ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  await checkInCheckpoint({
                                    runId: run.id,
                                    checkpoint_id: cpId,
                                    verification_method: "manual",
                                  }).unwrap();
                                  toast.success("Checkpoint logged.");
                                }}
                              >
                                Check In
                              </Button>
                            ) : (
                              <Clock size={15} className="shrink-0 text-slate-400" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="routes" className="space-y-4">
          <DataTable
            data={routes}
            columns={routeColumns}
            density="compact"
            isLoading={routeLoading}
            emptyTitle="No patrol routes defined"
            emptyMessage="Create checkpoints first, then group them into ordered patrol routes."
            enableColumnFilters={false}
            enableSorting={false}
          />
        </TabsContent>

        <TabsContent value="checkpoints" className="space-y-4">
          <DataTable
            data={checkpoints}
            columns={checkpointColumns}
            density="compact"
            isLoading={cpLoading}
            emptyTitle="No patrol checkpoints yet"
            emptyMessage="Add physical locations like Main Gate, Basement B1, or Clubhouse."
            enableColumnFilters={false}
            enableSorting={false}
          />
        </TabsContent>
      </Tabs>

      {/* Add / Edit Checkpoint Modal */}
      <ModalWrapper
        isOpen={checkpointModalOpen}
        onClose={closeCheckpointModal}
        title={editingCheckpointId ? "Edit Patrol Checkpoint" : "Add Patrol Checkpoint"}
      >
        <div className="space-y-4">
          <FormField label="Checkpoint Name" required>
            <Input
              value={cpName}
              onChange={(e) => setCpName(e.target.value)}
              placeholder="e.g. Tower A Basement"
            />
          </FormField>
          <FormField label="Location Hint">
            <Input
              value={cpHint}
              onChange={(e) => setCpHint(e.target.value)}
              placeholder="e.g. Near elevator lobby"
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={closeCheckpointModal}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={creatingCp || updatingCp}
              onClick={() => void handleCreateCheckpoint()}
            >
              {creatingCp || updatingCp
                ? "Saving..."
                : editingCheckpointId
                  ? "Update Checkpoint"
                  : "Save Checkpoint"}
            </Button>
          </div>
        </div>
      </ModalWrapper>

      {/* Add / Edit Route Modal */}
      <ModalWrapper
        isOpen={routeModalOpen}
        onClose={closeRouteModal}
        title={editingRouteId ? "Edit Patrol Route" : "Create Patrol Route"}
      >
        <div className="space-y-4">
          <FormField label="Route Name" required>
            <Input
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              placeholder="e.g. Night Perimeter Round"
            />
          </FormField>
          <FormField label="Description">
            <Input
              value={routeDesc}
              onChange={(e) => setRouteDesc(e.target.value)}
              placeholder="Optional instructions"
            />
          </FormField>
          <FormField label="Expected Duration (minutes)">
            <Input
              type="number"
              value={routeDuration}
              onChange={(e) => setRouteDuration(e.target.value)}
            />
          </FormField>
          <FormField label="Select Checkpoints" required>
            <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-xl border border-slate-200 p-3">
              {checkpoints.length === 0 ? (
                <p className="text-xs text-slate-500">Add checkpoints first.</p>
              ) : (
                checkpoints.map((cp) => {
                  const orderIndex = selectedCheckpointIds.indexOf(cp.id);
                  const checked = orderIndex !== -1;
                  return (
                    <label
                      key={cp.id}
                      className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            setSelectedCheckpointIds((prev) =>
                              e.target.checked
                                ? [...prev, cp.id]
                                : prev.filter((id) => id !== cp.id),
                            );
                          }}
                        />
                        <span>{cp.name}</span>
                      </span>
                      {checked ? (
                        <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                          #{orderIndex + 1}
                        </span>
                      ) : null}
                    </label>
                  );
                })
              )}
            </div>
            {selectedCheckpointIds.length > 0 ? (
              <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-600">
                  Patrol Order ({selectedCheckpointIds.length})
                </p>
                {selectedCheckpointIds.map((id, idx) => {
                  const cp = checkpointById.get(id);
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-xs border border-slate-200"
                    >
                      <span className="font-medium text-slate-800">
                        {idx + 1}. {cp?.name || "Checkpoint"}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSelectedCheckpoint(idx, -1)}
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          aria-label="Move up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedCheckpointIds.length - 1}
                          onClick={() => moveSelectedCheckpoint(idx, 1)}
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          aria-label="Move down"
                        >
                          <ArrowDown size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={closeRouteModal}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={creatingRoute || updatingRoute}
              onClick={() => void handleCreateRoute()}
            >
              {creatingRoute || updatingRoute
                ? "Saving..."
                : editingRouteId
                  ? "Update Route"
                  : "Create Route"}
            </Button>
          </div>
        </div>
      </ModalWrapper>

      {/* Start Patrol Modal */}
      <ModalWrapper
        isOpen={startModalOpen}
        onClose={closeStartModal}
        title="Start Security Patrol"
      >
        <div className="space-y-4">
          <FormField label="Patrol Route" required>
            <Select
              value={startRouteId}
              onValueChange={setStartRouteId}
              options={routes.map((r) => ({ value: r.id, label: r.name }))}
              placeholder="Select a route"
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={closeStartModal}>
              Cancel
            </Button>
            <Button type="button" disabled={startingRun} onClick={() => void handleStartRun()}>
              {startingRun ? "Starting..." : "Start Patrol"}
            </Button>
          </div>
        </div>
      </ModalWrapper>

      {/* Checkpoint QR Code Modal */}
      <ModalWrapper
        isOpen={Boolean(qrCheckpoint)}
        onClose={() => setQrCheckpoint(null)}
        title={qrCheckpoint ? `${qrCheckpoint.name} — QR Code` : "Checkpoint QR Code"}
      >
        {qrCheckpoint ? (
          <div className="flex flex-col items-center space-y-4 text-center">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-slate-600">
                {qrCheckpoint.association_name || qrCheckpoint.association_id}
              </p>
              {qrCheckpoint.location_hint ? (
                <p className="text-xs text-slate-500">{qrCheckpoint.location_hint}</p>
              ) : null}
            </div>
            <QrCodeImage
              value={qrCheckpoint.qr_token}
              alt={`QR code for ${qrCheckpoint.name}`}
              className="h-56 w-56 rounded-xl border border-slate-200 bg-white p-2"
            />
            <p className="rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs text-slate-700">
              {qrCheckpoint.qr_token}
            </p>
            <div className="flex w-full justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setQrCheckpoint(null)}>
                Close
              </Button>
              <Button type="button" onClick={() => void handleDownloadCheckpointQr(qrCheckpoint)}>
                <Download size={15} /> Download PNG
              </Button>
            </div>
          </div>
        ) : null}
      </ModalWrapper>
    </div>
  );
};

export default SecurityPatrollingPage;
