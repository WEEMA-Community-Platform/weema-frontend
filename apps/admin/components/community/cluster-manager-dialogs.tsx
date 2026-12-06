"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2Icon, Trash2Icon, UsersIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { sileo } from "sileo";

import {
  useAddSHGsToClusterMutation,
  useClusterDetailQuery,
  useRemoveSHGFromClusterMutation,
} from "@/hooks/use-community";
import type { Cluster, EntityStatus, SHG } from "@/lib/api/community";
import { getSHGs } from "@/lib/api/community";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StatusBadge } from "@/components/community/community-card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationRow, SaveButton, inputClass } from "@/components/base-data/shared";
import { useIsViewerAdmin } from "@/hooks/use-viewer-admin";
import { SelectField } from "@/components/base-data/select-field";

function isEmptyDetailValue(value: React.ReactNode) {
  return value == null || (typeof value === "string" && value.trim().length === 0);
}

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium wrap-break-word">
        {isEmptyDetailValue(value) ? <span className="text-muted-foreground/50">--</span> : value}
      </dd>
    </>
  );
}

const ASSIGNABLE_PAGE_SIZE = 20;
const ASSIGNED_PAGE_SIZE = 20;

export function AssignSHGsDialog({
  cluster,
  open,
  onClose,
}: {
  cluster: Cluster | null;
  open: boolean;
  onClose: () => void;
}) {
  const tAssign = useTranslations("community.cluster.assign");
  const tActions = useTranslations("common.actions");
  const tValidation = useTranslations("common.validation");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [availablePage, setAvailablePage] = useState(1);
  const [assignedPage, setAssignedPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pendingRemove, setPendingRemove] = useState<{ id: string; name: string } | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const searchPending = search.trim() !== debouncedSearch;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const {
    data: availableData,
    isLoading: unassignedLoading,
    isError: unassignedError,
    error: unassignedLoadError,
    refetch: refetchUnassigned,
  } = useQuery({
    queryKey: ["shgs", { assignClusterUnassigned: true, page: availablePage, pageSize: ASSIGNABLE_PAGE_SIZE, searchQuery: debouncedSearch }],
    queryFn: ({ signal }) => getSHGs({
      page: availablePage,
      pageSize: ASSIGNABLE_PAGE_SIZE,
      searchQuery: debouncedSearch || undefined,
      unassignedCluster: true,
    }, signal),
    enabled: open && !!cluster && !searchPending,
    retry: false,
  });

  const {
    data: assignedData,
    isLoading: assignedLoading,
    isError: assignedError,
    error: assignedLoadError,
    refetch: refetchAssigned,
  } = useQuery({
    queryKey: ["shgs", { clusterId: cluster?.id, assignModalAssigned: true, page: assignedPage, pageSize: ASSIGNED_PAGE_SIZE }],
    queryFn: ({ signal }) => getSHGs({
      clusterId: cluster!.id,
      page: assignedPage,
      pageSize: ASSIGNED_PAGE_SIZE,
    }, signal),
    enabled: open && !!cluster,
    retry: false,
  });

  const addMutation = useAddSHGsToClusterMutation();
  const removeMutation = useRemoveSHGFromClusterMutation();

  const availableShgs = availableData?.selfHelpGroups ?? [];
  const currentShgs = assignedData?.selfHelpGroups ?? [];
  const availableTotalPages = Math.max(1, availableData?.totalPages ?? 1, Math.ceil((availableData?.totalElements ?? 0) / ASSIGNABLE_PAGE_SIZE));
  const assignedTotalPages = Math.max(1, assignedData?.totalPages ?? 1, Math.ceil((assignedData?.totalElements ?? 0) / ASSIGNED_PAGE_SIZE));

  useEffect(() => {
    if (availableData && availablePage > availableTotalPages) setAvailablePage(availableTotalPages);
  }, [availableData, availablePage, availableTotalPages]);

  useEffect(() => {
    if (assignedData && assignedPage > assignedTotalPages) setAssignedPage(assignedTotalPages);
  }, [assignedData, assignedPage, assignedTotalPages]);

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleClose = () => {
    setSearch("");
    setDebouncedSearch("");
    setAvailablePage(1);
    setAssignedPage(1);
    setSelectedIds(new Set());
    setPendingRemove(null);
    onClose();
  };

  const confirmRemoveAssigned = async () => {
    if (!pendingRemove || !cluster) return;
    const target = pendingRemove;
    setPendingRemove(null);
    setRemovingId(target.id);
    try {
      await removeMutation.mutateAsync({ clusterId: cluster.id, shgId: target.id });
      sileo.success({ title: tAssign("removedToastTitle") });
    } catch (error) {
      sileo.error({
        title: tAssign("removeErrorTitle"),
        description: error instanceof Error ? error.message : tValidation("unexpectedError"),
      });
    } finally {
      setRemovingId(null);
    }
  };

  const handleAssign = async () => {
    if (!cluster || selectedIds.size === 0) return;
    try {
      const result = await addMutation.mutateAsync({
        clusterId: cluster.id,
        shgIds: [...selectedIds],
      });
      sileo.success({ title: tAssign("assignedToastTitle"), description: result.message });
      handleClose();
    } catch (error) {
      sileo.error({
        title: tAssign("assignErrorTitle"),
        description: error instanceof Error ? error.message : tValidation("unexpectedError"),
      });
    }
  };

  const selectedCount = selectedIds.size;
  const assignButtonLabel = addMutation.isPending
    ? tAssign("assignButtonPending")
    : selectedCount === 0
      ? tAssign("assignButtonIdle")
      : selectedCount === 1
        ? tAssign("assignButtonWithCountOne", { count: selectedCount })
        : tAssign("assignButtonWithCountOther", { count: selectedCount });

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{tAssign("title")}</DialogTitle>
            <DialogDescription>
              {tAssign("descriptionPrefix")}
              <span className="font-medium text-foreground">{cluster?.name}</span>
              {tAssign("descriptionSuffix")}
            </DialogDescription>
          </DialogHeader>
          <div className="px-5 pb-2 space-y-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2">
                {tAssign("assignedSection")}
              </p>
              <div key={assignedPage} className="max-h-40 overflow-y-auto rounded-lg border border-border divide-y divide-border/60">
                {assignedLoading || (assignedData && assignedPage > assignedTotalPages) ? (
                  <div className="p-4 space-y-2">
                    {Array.from({ length: 2 }).map((_, i) => (
                      <Skeleton key={i} className="h-11 w-full" />
                    ))}
                  </div>
                ) : assignedError ? (
                  <div className="space-y-2 px-4 py-4 text-sm text-muted-foreground">
                    <p>{assignedLoadError instanceof Error ? assignedLoadError.message : tValidation("unexpectedError")}</p>
                    <Button type="button" variant="outline" size="sm" onClick={() => void refetchAssigned()}>{tActions("retry")}</Button>
                  </div>
                ) : currentShgs.length === 0 ? (
                  <p className="px-4 py-6 text-sm text-center text-muted-foreground">
                    {tAssign("noneAssigned")}
                  </p>
                ) : (
                  currentShgs.map((s) => (
                    <div key={s.id} className="flex items-center gap-3 px-4 py-3 bg-muted/30">
                      <UsersIcon className="size-3.5 shrink-0 text-muted-foreground/70" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{s.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {s.kebeleName ?? s.woredaName ?? tAssign("noLocation")}
                        </p>
                      </div>
                      <StatusBadge status={s.status} />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0 size-9 text-destructive hover:text-destructive border border-transparent hover:border-orange-300 hover:bg-orange-500/8 dark:hover:border-orange-400/50 dark:hover:bg-orange-500/10"
                        disabled={removingId === s.id || removeMutation.isPending}
                        onClick={() => setPendingRemove({ id: s.id, name: s.name })}
                        aria-label={tAssign("removeAriaLabel")}
                      >
                        {removingId === s.id ? (
                          <Loader2Icon className="size-4 animate-spin text-muted-foreground" aria-hidden />
                        ) : (
                          <Trash2Icon className="size-4" aria-hidden />
                        )}
                      </Button>
                    </div>
                  ))
                )}
              </div>
              {!assignedLoading && !assignedError && assignedData && assignedPage <= assignedTotalPages && assignedTotalPages > 1 && (
                <div role="navigation" aria-label={tAssign("assignedSection")}>
                  <PaginationRow
                    currentPage={assignedPage}
                    totalPages={assignedTotalPages}
                    totalElements={assignedData.totalElements}
                    onPrev={() => setAssignedPage(Math.max(1, assignedPage - 1))}
                    onNext={() => setAssignedPage(Math.min(assignedTotalPages, assignedPage + 1))}
                  />
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2">
                {tAssign("addSection")}
              </p>
              <Input
                placeholder={tAssign("searchPlaceholder")}
                value={search}
                onChange={(e) => { setSearch(e.target.value); setAvailablePage(1); }}
                className={inputClass}
              />
              <div key={`${availablePage}:${debouncedSearch}`} className="mt-2 max-h-52 overflow-y-auto rounded-lg border border-border divide-y divide-border/60">
                {searchPending || unassignedLoading || (availableData && availablePage > availableTotalPages) ? (
                  <div className="p-4 space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : unassignedError ? (
                  <div className="space-y-2 px-4 py-4 text-sm text-muted-foreground">
                    <p>{unassignedLoadError instanceof Error ? unassignedLoadError.message : tValidation("unexpectedError")}</p>
                    <Button type="button" variant="outline" size="sm" onClick={() => void refetchUnassigned()}>{tActions("retry")}</Button>
                  </div>
                ) : availableShgs.length === 0 ? (
                  <p className="px-4 py-8 text-sm text-center text-muted-foreground">
                    {search ? tAssign("noSearchResults") : tAssign("noAvailable")}
                  </p>
                ) : (
                  availableShgs.map((s) => (
                    <label
                      key={s.id}
                      className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.has(s.id)}
                        onChange={() => toggle(s.id)}
                        className="size-4 rounded accent-primary shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{s.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {[s.kebeleName, s.woredaName].filter(Boolean).join(" · ") || tAssign("noWoreda")}
                        </p>
                      </div>
                      <StatusBadge status={s.status} />
                    </label>
                  ))
                )}
              </div>
              {!searchPending && !unassignedLoading && !unassignedError && availableData && availablePage <= availableTotalPages && availableTotalPages > 1 && (
                <div role="navigation" aria-label={tAssign("addSection")}>
                  <PaginationRow
                    currentPage={availablePage}
                    totalPages={availableTotalPages}
                    totalElements={availableData.totalElements}
                    onPrev={() => setAvailablePage(Math.max(1, availablePage - 1))}
                    onNext={() => setAvailablePage(Math.min(availableTotalPages, availablePage + 1))}
                  />
                </div>
              )}
              {selectedCount > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {selectedCount === 1
                    ? tAssign("selectedOne", { count: selectedCount })
                    : tAssign("selectedOther", { count: selectedCount })}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleClose} type="button">{tActions("cancel")}</Button>
            <Button
              onClick={handleAssign}
              disabled={selectedCount === 0 || addMutation.isPending || searchPending || unassignedLoading || unassignedError}
              type="button"
            >
              {assignButtonLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!pendingRemove} onOpenChange={(o) => { if (!o) setPendingRemove(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tAssign("removeTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tAssign("removeConfirmPrefix")}
              <span className="font-semibold text-foreground">{pendingRemove?.name}</span>
              {tAssign("removeConfirmSuffix")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tActions("cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmRemoveAssigned}>
              {tActions("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function ClusterDetailDialog({ id, open, onClose }: { id: string | null; open: boolean; onClose: () => void }) {
  const tDetail = useTranslations("community.cluster.detail");
  const tActions = useTranslations("common.actions");
  const tValidation = useTranslations("common.validation");
  const isViewerAdmin = useIsViewerAdmin();

  const [activeId, setActiveId] = useState<string | null>(id);
  const [shgsPage, setShgsPage] = useState(1);

  useEffect(() => {
    if (open && id) {
      setActiveId(id);
      setShgsPage(1);
    }
  }, [open, id]);

  const { data, isLoading, isError, error, refetch } = useClusterDetailQuery(activeId);
  const {
    data: shgsData,
    isLoading: shgsLoading,
    isError: shgsError,
    error: shgsLoadError,
    refetch: refetchShgs,
  } = useQuery({
    queryKey: ["shgs", { clusterId: activeId, detailPage: shgsPage, pageSize: ASSIGNED_PAGE_SIZE }],
    queryFn: ({ signal }) => getSHGs({
      clusterId: activeId!,
      page: shgsPage,
      pageSize: ASSIGNED_PAGE_SIZE,
    }, signal),
    enabled: !!activeId && open,
    retry: false,
  });
  const removeMutation = useRemoveSHGFromClusterMutation();
  const [pendingRemove, setPendingRemove] = useState<{ id: string; name: string } | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const cluster = data?.cluster;
  const assignedShgs = shgsData?.selfHelpGroups ?? [];
  const shgsTotalPages = Math.max(1, shgsData?.totalPages ?? 1, Math.ceil((shgsData?.totalElements ?? 0) / ASSIGNED_PAGE_SIZE));

  useEffect(() => {
    if (shgsData && shgsPage > shgsTotalPages) setShgsPage(shgsTotalPages);
  }, [shgsData, shgsPage, shgsTotalPages]);

  const confirmRemove = async () => {
    if (!pendingRemove || !activeId) return;
    const target = pendingRemove;
    setPendingRemove(null);
    setRemovingId(target.id);
    try {
      await removeMutation.mutateAsync({ clusterId: activeId, shgId: target.id });
      sileo.success({ title: tDetail("removeToastTitle") });
    } catch (error) {
      sileo.error({
        title: tDetail("removeErrorTitle"),
        description: error instanceof Error ? error.message : tValidation("unexpectedError"),
      });
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
        <DialogContent className="w-[min(100vw-1.5rem,42rem)] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{cluster?.name ?? tDetail("title")}</DialogTitle>
            <DialogDescription>{tDetail("description")}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 pb-6">
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
              </div>
            ) : isError ? (
              <div className="py-4 text-center">
                <p className="text-sm text-muted-foreground">
                  {error instanceof Error ? error.message : tDetail("errorFallback")}
                </p>
                <button type="button" onClick={() => refetch()} className="mt-3 text-sm font-medium text-primary hover:underline">
                  {tActions("retry")}
                </button>
              </div>
            ) : cluster ? (
              <>
                <dl className="grid grid-cols-[112px_minmax(0,1fr)] lg:grid-cols-[112px_minmax(0,1fr)_112px_minmax(0,1fr)] gap-x-3 gap-y-2.5">
                  <DetailField label={tDetail("fields.name")} value={cluster.name} />
                  <DetailField label={tDetail("fields.federation")} value={cluster.federationName} />
                  <DetailField label={tDetail("fields.status")} value={<StatusBadge status={cluster.status} />} />
                  <DetailField label={tDetail("fields.manager")} value={cluster.managerName} />
                  <DetailField label={tDetail("fields.description")} value={cluster.description} />
                </dl>

                <div className="pt-3 border-t border-border">
                  <p className="text-sm font-medium mb-3">
                    {tDetail("shgsTitle")}
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                      ({shgsLoading || shgsError ? "…" : (shgsData?.totalElements ?? 0)})
                    </span>
                  </p>
                  {shgsLoading || (shgsData && shgsPage > shgsTotalPages) ? (
                    <div className="space-y-2">
                      {Array.from({ length: 2 }).map((_, i) => (
                        <Skeleton key={i} className="h-11 w-full rounded-lg" />
                      ))}
                    </div>
                  ) : shgsError ? (
                    <div className="space-y-2 py-1 text-sm text-muted-foreground">
                      <p>{shgsLoadError instanceof Error ? shgsLoadError.message : tValidation("unexpectedError")}</p>
                      <Button type="button" variant="outline" size="sm" onClick={() => void refetchShgs()}>{tActions("retry")}</Button>
                    </div>
                  ) : assignedShgs.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-1">{tDetail("noShgs")}</p>
                  ) : (
                    <div key={shgsPage} className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
                      {assignedShgs.map((s: SHG) => (
                        <div key={s.id} className="flex items-center gap-3 rounded-lg px-3 py-2.5 bg-muted/40 ring-1 ring-border/40">
                          <UsersIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{s.name}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {s.kebeleName ?? s.woredaName ?? tDetail("noLocation")}
                            </p>
                          </div>
                          <StatusBadge status={s.status} />
                          {!isViewerAdmin ? <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="shrink-0 size-9 text-destructive hover:text-destructive border border-transparent hover:border-orange-300 hover:bg-orange-500/8 dark:hover:border-orange-400/50 dark:hover:bg-orange-500/10"
                            onClick={() => setPendingRemove({ id: s.id, name: s.name })}
                            disabled={removingId === s.id}
                            aria-label={tDetail("removeAriaLabel")}
                          >
                            {removingId === s.id ? (
                              <Loader2Icon className="size-4 animate-spin text-muted-foreground" aria-hidden />
                            ) : (
                              <Trash2Icon className="size-4" aria-hidden />
                            )}
                          </Button> : null}
                        </div>
                      ))}
                    </div>
                  )}
                  {!shgsLoading && !shgsError && shgsData && shgsPage <= shgsTotalPages && shgsTotalPages > 1 && (
                    <div role="navigation" aria-label={tDetail("shgsTitle")}>
                      <PaginationRow
                        currentPage={shgsPage}
                        totalPages={shgsTotalPages}
                        totalElements={shgsData.totalElements}
                        onPrev={() => setShgsPage(Math.max(1, shgsPage - 1))}
                        onNext={() => setShgsPage(Math.min(shgsTotalPages, shgsPage + 1))}
                      />
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      {!isViewerAdmin ? <AlertDialog open={!!pendingRemove} onOpenChange={(o) => { if (!o) setPendingRemove(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tDetail("removeTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tDetail("removeConfirmPrefix")}
              <span className="font-semibold text-foreground">{pendingRemove?.name}</span>
              {tDetail("removeConfirmSuffix")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tActions("cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmRemove}>
              {tActions("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog> : null}
    </>
  );
}

export function ClusterFormDialog({
  open,
  onOpenChange,
  editingCluster,
  name,
  description,
  status,
  statusOptions,
  setName,
  setDescription,
  setStatus,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingCluster: Cluster | null;
  name: string;
  description: string;
  status: EntityStatus | "";
  statusOptions: Array<{ value: string; label: string }>;
  setName: (value: string) => void;
  setDescription: (value: string) => void;
  setStatus: (value: EntityStatus | "") => void;
  onSubmit: (event: React.FormEvent) => void;
  isSubmitting: boolean;
}) {
  const tForm = useTranslations("community.cluster.form");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[min(100vw-1.5rem,50rem)] gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <form className="flex max-h-[85vh] flex-col overflow-hidden" onSubmit={onSubmit}>
          <DialogHeader className="space-y-1 border-b border-border/60 px-6 py-5">
            <DialogTitle>{editingCluster ? tForm("titleEdit") : tForm("titleAdd")}</DialogTitle>
            <DialogDescription>
              {editingCluster ? tForm("descriptionEdit") : tForm("descriptionAdd")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 overflow-y-auto px-6 py-5">
            <div className="space-y-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{tForm("sectionDetails")}</p>
              <div className="space-y-1.5">
                <Label htmlFor="cluster-name" required>{tForm("nameLabel")}</Label>
                <Input
                  id="cluster-name"
                  placeholder={tForm("namePlaceholder")}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                  autoComplete="off"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cluster-status" required>{tForm("statusLabel")}</Label>
                <SelectField
                  id="cluster-status"
                  value={status}
                  onValueChange={(v) => setStatus(v as EntityStatus | "")}
                  options={statusOptions}
                  placeholder={tForm("statusPlaceholder")}
                  className="h-11"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cluster-description">{tForm("descriptionLabel")}</Label>
                <textarea
                  id="cluster-description"
                  className="min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  placeholder={tForm("descriptionPlaceholder")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter className="flex justify-end border-t border-border/60 px-6 py-4">
            <SaveButton
              isPending={isSubmitting}
              idleLabel={editingCluster ? tForm("saveEditLabel") : tForm("saveAddLabel")}
              pendingLabel={editingCluster ? tForm("saveEditPending") : tForm("saveAddPending")}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ClusterDeleteDialog({
  pendingDelete,
  onOpenChange,
  onConfirmDelete,
}: {
  pendingDelete: Cluster | null;
  onOpenChange: (open: boolean) => void;
  onConfirmDelete: () => Promise<void>;
}) {
  const tDelete = useTranslations("community.cluster.delete");
  const tActions = useTranslations("common.actions");

  return (
    <AlertDialog open={!!pendingDelete} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{tDelete("title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {tDelete("confirmPrefix")}
            <span className="font-semibold text-foreground">{pendingDelete?.name}</span>
            {tDelete("confirmSuffix")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tActions("cancel")}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => void onConfirmDelete()}>
            {tDelete("action")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
