"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useAllKebelesQuery, useAllWoredasQuery } from "@/hooks/use-base-data";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/base-data/select-field";
import { inputClass } from "@/components/base-data/shared";
import { PagedShgSelect } from "@/components/community/members/paged-shg-select";
import {
  GENDER_OPTIONS,
  MARITAL_OPTIONS,
  MIN_MEMBER_AGE_YEARS,
  STATUS_OPTIONS,
  getMaxDobDate,
} from "@/components/community/members/constants";

export type MemberFormFieldsProps = {
  firstName: string;
  setFirstName: (v: string) => void;
  lastName: string;
  setLastName: (v: string) => void;
  contactPhone: string;
  setContactPhone: (v: string) => void;
  dateOfBirth: string;
  setDateOfBirth: (v: string) => void;
  dateJoinedShg: string;
  setDateJoinedShg: (v: string) => void;
  fan: string;
  setFan: (v: string) => void;
  gender: string;
  setGender: (v: string) => void;
  maritalStatus: string;
  setMaritalStatus: (v: string) => void;
  religionId?: string;
  setReligionId?: (v: string) => void;
  status: string;
  setStatus: (v: string) => void;
  selfHelpGroupId: string;
  setSelfHelpGroupId: (v: string) => void;
  religionOptions?: { value: string; label: string }[];
  showReligionField?: boolean;
};

export function MemberFormFields({
  firstName,
  setFirstName,
  lastName,
  setLastName,
  contactPhone,
  setContactPhone,
  dateOfBirth,
  setDateOfBirth,
  dateJoinedShg,
  setDateJoinedShg,
  gender,
  setGender,
  maritalStatus,
  setMaritalStatus,
  status,
  setStatus,
  selfHelpGroupId,
  setSelfHelpGroupId,
}: MemberFormFieldsProps) {
  const t = useTranslations("community.members");
  const tGender = useTranslations("community.members.options.gender");
  const tMarital = useTranslations("community.members.options.marital");
  const tStatus = useTranslations("community.members.options.status");
  const maxDobDate = getMaxDobDate();
  const tPicker = useTranslations("community.members.shgPicker");
  const [woredaId, setWoredaId] = useState("");
  const [kebeleId, setKebeleId] = useState("");
  const { data: woredas } = useAllWoredasQuery();
  const { data: kebeles, isLoading: kebelesLoading } = useAllKebelesQuery(woredaId, { enabled: Boolean(woredaId) });
  const woredaOptions = useMemo(() => (woredas ?? []).map((w) => ({ value: w.id, label: w.name })), [woredas]);
  const kebeleOptions = useMemo(() => (kebeles ?? []).map((k) => ({ value: k.id, label: k.name })), [kebeles]);

  const genderOptions = GENDER_OPTIONS.map((o) => ({
    value: o.value,
    label: tGender(o.value.toLowerCase() as "male" | "female"),
  }));
  const maritalOptions = MARITAL_OPTIONS.map((o) => ({
    value: o.value,
    label: tMarital(o.value.toLowerCase() as "single" | "married" | "divorced"),
  }));
  const statusOptions = STATUS_OPTIONS.map((o) => ({
    value: o.value,
    label: tStatus(o.value.toLowerCase() as "active" | "inactive"),
  }));

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="space-y-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("sections.details")}
          </p>
          <div className="flex flex-col gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="member-first-name" required>{t("fields.firstName")}</Label>
              <Input
                id="member-first-name"
                placeholder={t("placeholders.firstName")}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={inputClass}
                required
                autoComplete="given-name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="member-last-name" required>{t("fields.lastName")}</Label>
              <Input
                id="member-last-name"
                placeholder={t("placeholders.lastName")}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={inputClass}
                required
                autoComplete="family-name"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="member-phone">{t("fields.contactPhone")}</Label>
            <Input
              id="member-phone"
              placeholder={t("placeholders.contactPhone")}
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className={inputClass}
              autoComplete="tel"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="member-dob" required>{t("fields.dateOfBirth")}</Label>
            <Input
              id="member-dob"
              type="date"
              className={inputClass}
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              max={maxDobDate}
              required
            />
            <p className="text-xs text-muted-foreground">
              {t("minAgeHint", { years: MIN_MEMBER_AGE_YEARS })}
            </p>
          </div>
          {/*
          <div className="space-y-1.5">
            <Label htmlFor="member-fan">{t("fields.fan")}</Label>
            <Input
              id="member-fan"
              placeholder={t("placeholders.fan")}
              value={fan}
              onChange={(e) => setFan(e.target.value)}
              className={inputClass}
            />
          </div>
          */}
          <div className="space-y-1.5">
            <Label htmlFor="member-date-joined-shg">{t("fields.dateJoinedShg")}</Label>
            <Input
              id="member-date-joined-shg"
              type="date"
              className={inputClass}
              value={dateJoinedShg}
              onChange={(e) => setDateJoinedShg(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("sections.classifications")}
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="member-gender" required>{t("fields.gender")}</Label>
            <SelectField
              id="member-gender"
              value={gender}
              placeholder={t("placeholders.gender")}
              options={genderOptions}
              onValueChange={setGender}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="member-marital" required>{t("fields.maritalStatus")}</Label>
            <SelectField
              id="member-marital"
              value={maritalStatus}
              placeholder={t("placeholders.maritalStatus")}
              options={maritalOptions}
              onValueChange={setMaritalStatus}
              required
            />
          </div>
          {/*
          {showReligionField ? (
            <div className="space-y-1.5">
              <Label htmlFor="member-religion">{t("fields.religion")}</Label>
              <SelectField
                id="member-religion"
                value={religionId ?? ""}
                placeholder={t("placeholders.religion")}
                options={religionOptions ?? []}
                onValueChange={setReligionId ?? (() => {})}
              />
            </div>
          ) : null}
          */}
          <div className="space-y-1.5">
            <Label htmlFor="member-status" required>{t("fields.status")}</Label>
            <SelectField
              id="member-status"
              value={status}
              placeholder={t("placeholders.status")}
              options={statusOptions}
              onValueChange={setStatus}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="member-shg" required>{t("fields.shg")}</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              <Label htmlFor="member-shg-woreda" className="sr-only">{tPicker("woreda")}</Label>
              <SelectField id="member-shg-woreda" value={woredaId} placeholder={tPicker("allWoredas")} options={woredaOptions}
                onValueChange={(value) => { setWoredaId(value); setKebeleId(""); setSelfHelpGroupId(""); }} />
              <Label htmlFor="member-shg-kebele" className="sr-only">{tPicker("kebele")}</Label>
              <SelectField id="member-shg-kebele" value={kebeleId} placeholder={tPicker("allKebeles")} options={kebeleOptions}
                disabled={!woredaId || kebelesLoading}
                onValueChange={(value) => { setKebeleId(value); setSelfHelpGroupId(""); }} />
            </div>
            <PagedShgSelect
              key={`${woredaId}:${kebeleId}`}
              id="member-shg"
              value={selfHelpGroupId}
              placeholder={t("placeholders.shg")}
              onValueChange={setSelfHelpGroupId}
              woredaId={woredaId}
              kebeleId={kebeleId}
              required
            />
          </div>
        </div>
      </div>
    </>
  );
}
