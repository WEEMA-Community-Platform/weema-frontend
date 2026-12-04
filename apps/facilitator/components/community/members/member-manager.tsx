"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import {
  useCreateMemberMutation,
  useDeleteMemberMutation,
  useMembersQuery,
  useUpdateMemberMutation,
} from "@/hooks/use-members";
import { useReligionsQuery } from "@/hooks/use-base-data";
import { useAllSHGsQuery } from "@/hooks/use-community";
import { useCurrentUser } from "@/hooks/use-user";
import type { Member } from "@/lib/api/members";
import { useListEmptyMessage } from "@/components/base-data/shared";
import { MemberCreateDialog } from "@/components/community/members/member-create-dialog";
import { MemberDeleteDialog } from "@/components/community/members/member-delete-dialog";
import { MemberDetailDialog } from "@/components/community/members/member-detail-dialog";
import { MemberEditDialog } from "@/components/community/members/member-edit-dialog";
import {
  MemberFiltersDialog,
  type MemberAppliedFilters,
} from "@/components/community/members/member-filters-dialog";
import { MemberTableCard } from "@/components/community/members/member-table-card";

export function MemberManager() {
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [appliedStatus, setAppliedStatus] = useState("");
  const [appliedApprovalStatus, setAppliedApprovalStatus] = useState("");
  const [appliedGender, setAppliedGender] = useState("");
  const [appliedMarital, setAppliedMarital] = useState("");
  const [appliedShgId, setAppliedShgId] = useState("");
  const [appliedReligionId, setAppliedReligionId] = useState("");
  const [appliedDobFrom, setAppliedDobFrom] = useState("");
  const [appliedDobTo, setAppliedDobTo] = useState("");
  const [appliedAgeFrom, setAppliedAgeFrom] = useState("");
  const [appliedAgeTo, setAppliedAgeTo] = useState("");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createDialogKey, setCreateDialogKey] = useState(0);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [editDialogKey, setEditDialogKey] = useState(0);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Member | null>(null);

  const membersQuery = useMembersQuery({
    page,
    pageSize: 10,
    searchQuery,
    status: appliedStatus || undefined,
    approvalStatus: appliedApprovalStatus || undefined,
    gender: appliedGender || undefined,
    maritalStatus: appliedMarital || undefined,
    shgId: appliedShgId || undefined,
    religionId: appliedReligionId || undefined,
    dateOfBirthFrom: appliedDobFrom || undefined,
    dateOfBirthTo: appliedDobTo || undefined,
    ageFrom: appliedAgeFrom ? parseInt(appliedAgeFrom, 10) : undefined,
    ageTo: appliedAgeTo ? parseInt(appliedAgeTo, 10) : undefined,
  });

  const { data: religionsData } = useReligionsQuery({ page: 1, pageSize: 200 });
  const { data: currentUserData } = useCurrentUser();
  const allShgsQuery = useAllSHGsQuery(currentUserData?.user?.id);
  const allShgs = allShgsQuery.data;

  const religionOptions = useMemo(
    () => (religionsData?.religions ?? []).map((r) => ({ value: r.id, label: r.name })),
    [religionsData?.religions]
  );
  const shgOptions = useMemo(
    () => (allShgs ?? []).map((s) => ({ value: s.id, label: s.name, woredaId: s.woredaId, woredaName: s.woredaName, kebeleId: s.kebeleId, kebeleName: s.kebeleName })),
    [allShgs]
  );

  const createMutation = useCreateMemberMutation();
  const updateMutation = useUpdateMemberMutation();
  const deleteMutation = useDeleteMemberMutation();

  const hasActiveFilters = Boolean(
    appliedStatus ||
      appliedApprovalStatus ||
      appliedGender ||
      appliedMarital ||
      appliedShgId ||
      appliedReligionId ||
      appliedDobFrom ||
      appliedDobTo ||
      appliedAgeFrom ||
      appliedAgeTo
  );

  const appliedFilters: MemberAppliedFilters = useMemo(
    () => ({
      status: appliedStatus,
      approvalStatus: appliedApprovalStatus,
      gender: appliedGender,
      marital: appliedMarital,
      shgId: appliedShgId,
      religionId: appliedReligionId,
      dobFrom: appliedDobFrom,
      dobTo: appliedDobTo,
      ageFrom: appliedAgeFrom,
      ageTo: appliedAgeTo,
    }),
    [
      appliedStatus,
      appliedApprovalStatus,
      appliedGender,
      appliedMarital,
      appliedShgId,
      appliedReligionId,
      appliedDobFrom,
      appliedDobTo,
      appliedAgeFrom,
      appliedAgeTo,
    ]
  );

  const hasSearch = Boolean(searchQuery.trim());
  const listEmptyMessage = useListEmptyMessage();
  const tTable = useTranslations("community.members.table");
  const tListEmpty = useTranslations("listEmpty.entity");
  const emptyMessage = listEmptyMessage({
    entityPlural: tListEmpty("members"),
    hasSearch,
    hasFilters: hasActiveFilters,
    emptyCatalogHint: tTable("emptyHint"),
  });

  const isSubmittingCreate = createMutation.isPending;
  const isSubmittingEdit = updateMutation.isPending;

  const list = membersQuery.data;

  const isFormOpen = isCreateOpen || !!editingMember;
  /** View dialog is independent: hidden while add/edit is open; never stacks with form. */
  const isViewOpen = !!viewingId && !isFormOpen;

  const applyMemberFilters = (f: MemberAppliedFilters) => {
    setAppliedStatus(f.status);
    setAppliedApprovalStatus(f.approvalStatus);
    setAppliedGender(f.gender);
    setAppliedMarital(f.marital);
    setAppliedShgId(f.shgId);
    setAppliedReligionId(f.religionId);
    setAppliedDobFrom(f.dobFrom);
    setAppliedDobTo(f.dobTo);
    setAppliedAgeFrom(f.ageFrom);
    setAppliedAgeTo(f.ageTo);
    setPage(1);
    setIsFilterOpen(false);
  };

  return (
    <>
      <MemberCreateDialog
        key={`create-${createDialogKey}`}
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        religionOptions={religionOptions}
        shgOptions={shgOptions}
        shgLoading={allShgsQuery.isPending}
        shgLoadError={allShgsQuery.error instanceof Error ? allShgsQuery.error.message : null}
        onRetryShgs={() => void allShgsQuery.refetch()}
        createMutation={createMutation}
        isSubmitting={isSubmittingCreate}
        setPage={setPage}
      />

      <MemberEditDialog
        key={`edit-${editDialogKey}`}
        member={editingMember}
        onClose={() => setEditingMember(null)}
        onDismiss={() => setViewingId(null)}
        religionOptions={religionOptions}
        shgOptions={shgOptions}
        shgLoading={allShgsQuery.isPending}
        shgLoadError={allShgsQuery.error instanceof Error ? allShgsQuery.error.message : null}
        onRetryShgs={() => void allShgsQuery.refetch()}
        updateMutation={updateMutation}
        isSubmitting={isSubmittingEdit}
      />

      <MemberDetailDialog
        id={viewingId}
        open={isViewOpen}
        onClose={() => setViewingId(null)}
      />

      <MemberTableCard
        searchQuery={searchQuery}
        onSearchChange={(value) => {
          setSearchQuery(value);
          setPage(1);
        }}
        onAdd={() => {
          setEditingMember(null);
          setCreateDialogKey((k) => k + 1);
          setIsCreateOpen(true);
        }}
        onOpenFilters={() => setIsFilterOpen(true)}
        hasActiveFilters={hasActiveFilters}
        isLoading={membersQuery.isLoading}
        isError={membersQuery.isError}
        errorMessage={membersQuery.error instanceof Error ? membersQuery.error.message : undefined}
        onRetry={membersQuery.refetch}
        members={list?.members}
        currentPage={list?.currentPage ?? 1}
        totalPages={list?.totalPages ?? 1}
        totalElements={list?.totalElements ?? 0}
        onPageChange={setPage}
        emptyMessage={emptyMessage}
        onView={(id) => {
          setIsCreateOpen(false);
          setEditingMember(null);
          setViewingId(id);
        }}
        onEdit={(m) => {
          setEditDialogKey((k) => k + 1);
          setEditingMember(m);
        }}
        onDelete={setPendingDelete}
      />

      <MemberFiltersDialog
        open={isFilterOpen}
        onOpenChange={setIsFilterOpen}
        applied={appliedFilters}
        onApply={applyMemberFilters}
        shgOptions={shgOptions}
        religionOptions={religionOptions}
      />

      <MemberDeleteDialog
        open={!!pendingDelete}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        member={pendingDelete}
        deleteMutation={deleteMutation}
      />
    </>
  );
}
