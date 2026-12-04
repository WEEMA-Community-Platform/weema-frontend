"use client";

import { FormEvent, useMemo, useState } from "react";
import { LockIcon, UnlockIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { sileo } from "sileo";


import type { Member } from "@/lib/api/members";
import type { EntityStatus } from "@/lib/api/community";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SaveButton } from "@/components/base-data/shared";
import { MemberFormFields } from "@/components/community/members/member-form-fields";
import {
  MIN_MEMBER_AGE_YEARS,
  isAtLeastAge,
} from "@/components/community/members/constants";
import type { UseMutationResult } from "@tanstack/react-query";
import type { BaseApiResponse } from "@/lib/api/base-data";

type UpdateMutation = UseMutationResult<
  BaseApiResponse,
  Error,
  { id: string; payload: import("@/lib/api/members").MemberPatchPayload },
  unknown
>;

function snapshotFromMember(m: Member) {
  return {
    firstName: m.firstName.trim(),
    lastName: m.lastName.trim(),
    contactPhone: (m.contactPhone ?? "").trim(),
    gender: m.gender,
    dateOfBirth: m.dateOfBirth ?? "",
    dateJoinedShg: m.dateJoinedShg ?? "",
    maritalStatus: m.maritalStatus ?? "",
    religionId: m.religionId ?? "",
    status: m.status,
    selfHelpGroupId: m.selfHelpGroupId,
    fan: (m.fan ?? "").trim(),
  };
}

type MemberEditDialogProps = {
  member: Member | null;
  onClose: () => void;
  religionOptions: { value: string; label: string }[];
  shgOptions: { value: string; label: string }[];
  shgLoading: boolean;
  shgLoadError: string | null;
  onRetryShgs: () => void;
  updateMutation: UpdateMutation;
  isSubmitting: boolean;
  onDismiss?: () => void;
  onRequestLock: (member: Member) => void;
  onRequestUnlock: (member: Member) => void;
};

export function MemberEditDialog({
  member,
  onClose,
  religionOptions,
  shgOptions,
  shgLoading,
  shgLoadError,
  onRetryShgs,
  updateMutation,
  isSubmitting,
  onDismiss,
  onRequestLock,
  onRequestUnlock,
}: MemberEditDialogProps) {
  const t = useTranslations("community.members");
  const tEdit = useTranslations("community.members.edit");
  const tActions = useTranslations("community.members.actions");
  const tCommon = useTranslations("common.validation");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [gender, setGender] = useState("MALE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [dateJoinedShg, setDateJoinedShg] = useState("");
  const [maritalStatus, setMaritalStatus] = useState("");
  const [religionId, setReligionId] = useState("");
  const [status, setStatus] = useState<EntityStatus>("ACTIVE");
  const [selfHelpGroupId, setSelfHelpGroupId] = useState("");
  const [fan, setFan] = useState("");
  const [editFormSynced, setEditFormSynced] = useState(false);
  const [syncedMember, setSyncedMember] = useState<Member | null>(null);

  // Re-hydrate the form whenever a new member is selected (or the selection
  // is cleared). Using "adjust state during render" avoids the cascading
  // render caused by setState-in-useEffect.
  if (member !== syncedMember) {
    setSyncedMember(member);
    if (member) {
      setFirstName(member.firstName);
      setLastName(member.lastName);
      setContactPhone(member.contactPhone ?? "");
      setGender(member.gender);
      setDateOfBirth(member.dateOfBirth ?? "");
      setDateJoinedShg(member.dateJoinedShg ?? "");
      setMaritalStatus(member.maritalStatus ?? "");
      setReligionId(member.religionId ?? "");
      setStatus((member.status as EntityStatus) || "ACTIVE");
      setSelfHelpGroupId(member.selfHelpGroupId);
      setFan(member.fan ?? "");
      setEditFormSynced(true);
    } else {
      setEditFormSynced(false);
    }
  }

  const open = !!member;

  const formSnapshot = useMemo(
    () => ({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      contactPhone: contactPhone.trim(),
      gender,
      dateOfBirth,
      dateJoinedShg,
      maritalStatus,
      religionId,
      status,
      selfHelpGroupId,
      fan: fan.trim(),
    }),
    [firstName, lastName, contactPhone, gender, dateOfBirth, dateJoinedShg, maritalStatus, religionId, status, selfHelpGroupId, fan]
  );

  const isEditDirty = useMemo(() => {
    if (!member || !editFormSynced) return false;
    return JSON.stringify(snapshotFromMember(member)) !== JSON.stringify(formSnapshot);
  }, [member, editFormSynced, formSnapshot]);

  const dismiss = () => {
    onClose();
    onDismiss?.();
  };

  const dismissAfterExit = () => {
    window.setTimeout(dismiss, 220);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) dismiss();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!member) return;
    if (!firstName.trim() || !lastName.trim() || !gender) {
      sileo.warning({
        title: t("validation.nameRequiredTitle"),
        description: t("validation.nameAndGenderRequiredMessage"),
      });
      return;
    }
    if (!dateOfBirth) {
      sileo.warning({
        title: t("validation.dobTitle"),
        description: t("validation.dobMessage"),
      });
      return;
    }
    if (!isAtLeastAge(dateOfBirth, MIN_MEMBER_AGE_YEARS)) {
      sileo.warning({
        title: t("validation.invalidAgeTitle"),
        description: t("validation.invalidAgeMessage", {
          years: MIN_MEMBER_AGE_YEARS,
        }),
      });
      return;
    }
    if (!isEditDirty) return;

    try {
      const result = await updateMutation.mutateAsync({
        id: member.id,
        payload: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          contactPhone: contactPhone.trim() || undefined,
          gender,
          dateOfBirth: dateOfBirth || null,
          dateJoinedShg: dateJoinedShg || null,
          maritalStatus: maritalStatus || null,
          religionId: religionId || null,
          status,
          selfHelpGroupId,
          fan: fan.trim() || null,
        },
      });
      sileo.success({
        title: tEdit("toasts.updatedTitle"),
        description: result.message,
      });
      dismissAfterExit();
    } catch (error) {
      sileo.error({
        title: tEdit("toasts.errorTitle"),
        description:
          error instanceof Error ? error.message : tCommon("unexpectedError"),
      });
    }
  };

  const handleRequestLock = () => {
    if (!member) return;
    dismiss();
    onRequestLock(member);
  };

  const handleRequestUnlock = () => {
    if (!member) return;
    dismiss();
    onRequestUnlock(member);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] w-[min(100vw-1.5rem,42rem)] gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <form onSubmit={submit} className="flex max-h-[85vh] flex-col">
          <DialogHeader className="space-y-1 border-b border-border/60 px-6 py-5">
            <DialogTitle>{tEdit("title")}</DialogTitle>
            <DialogDescription>{tEdit("description")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 overflow-y-auto px-6 py-5">
            <MemberFormFields
              firstName={firstName}
              setFirstName={setFirstName}
              lastName={lastName}
              setLastName={setLastName}
              contactPhone={contactPhone}
              setContactPhone={setContactPhone}
              dateOfBirth={dateOfBirth}
              setDateOfBirth={setDateOfBirth}
              dateJoinedShg={dateJoinedShg}
              setDateJoinedShg={setDateJoinedShg}
              fan={fan}
              setFan={setFan}
              gender={gender}
              setGender={setGender}
              maritalStatus={maritalStatus}
              setMaritalStatus={setMaritalStatus}
              religionId={religionId}
              setReligionId={setReligionId}
              status={status}
              setStatus={(v) => setStatus(v as EntityStatus)}
              selfHelpGroupId={selfHelpGroupId}
              setSelfHelpGroupId={setSelfHelpGroupId}
              religionOptions={religionOptions}
              shgOptions={shgOptions}
              shgLoading={shgLoading}
              shgLoadError={shgLoadError}
              onRetryShgs={onRetryShgs}
            />
          </div>
          <DialogFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-6 py-4">
            <div className="flex items-center gap-2">
              {member?.locked ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={handleRequestUnlock}
                  className="gap-1.5 text-amber-600 hover:text-amber-700 border-amber-200 hover:border-amber-300"
                >
                  <UnlockIcon className="size-4" />
                  {tActions("unlock")}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={handleRequestLock}
                  className="gap-1.5 text-slate-600 hover:text-slate-700 border-slate-200 hover:border-slate-300"
                >
                  <LockIcon className="size-4" />
                  {tActions("lock")}
                </Button>
              )}
            </div>
            <SaveButton
              isPending={isSubmitting}
              idleLabel={tEdit("submit")}
              pendingLabel={tEdit("submitting")}
              disabled={!isEditDirty}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
