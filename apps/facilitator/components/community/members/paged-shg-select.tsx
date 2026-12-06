"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { getSHGById, getSHGs, type SHG } from "@/lib/api/community";
import { useCurrentUser } from "@/hooks/use-user";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/base-data/select-field";
import { PaginationRow, inputClass } from "@/components/base-data/shared";

const PAGE_SIZE = 20;

export function PagedShgSelect({
  id,
  value,
  onValueChange,
  placeholder,
  woredaId,
  kebeleId,
  required,
}: {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  woredaId?: string;
  kebeleId?: string;
  required?: boolean;
}) {
  const t = useTranslations("community.members.shgPicker");
  const userQuery = useCurrentUser();
  const facilitatorId = userQuery.data?.user?.id;
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedShg, setSelectedShg] = useState<SHG | null>(null);
  const searchPending = search.trim() !== debouncedSearch;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["shgs", "member-picker", { facilitatorId, page, pageSize: PAGE_SIZE, search: debouncedSearch, woredaId, kebeleId }],
    queryFn: ({ signal }) => getSHGs({
      facilitatorId,
      page,
      pageSize: PAGE_SIZE,
      searchQuery: debouncedSearch || undefined,
      woredaId: woredaId || undefined,
      kebeleId: kebeleId || undefined,
    }, signal),
    enabled: Boolean(facilitatorId) && !searchPending,
    retry: false,
  });

  const shgs = data?.selfHelpGroups ?? [];
  const selectedOnPage = shgs.find((shg) => shg.id === value);
  const selectedFromState = selectedShg?.id === value ? selectedShg : null;
  const selectedQuery = useQuery({
    queryKey: ["shg", value],
    queryFn: () => getSHGById(value),
    enabled: Boolean(facilitatorId && value) && !selectedOnPage && !selectedFromState,
    retry: false,
  });
  const selected = selectedOnPage ?? selectedFromState ?? selectedQuery.data?.selfHelpGroup;
  const labelFor = (shg: SHG) =>
    `${shg.name} · ${[shg.kebeleName, shg.woredaName].filter(Boolean).join(" / ") || t("unknownLocation")} · ${shg.id.slice(0, 8)}`;
  const options = shgs.map((shg) => ({ value: shg.id, label: labelFor(shg) }));
  if (selected && !selectedOnPage) options.unshift({ value: selected.id, label: labelFor(selected) });
  else if (value && !selectedOnPage) options.unshift({ value, label: value.slice(0, 8) });

  const totalPages = Math.max(1, data?.totalPages ?? 1, Math.ceil((data?.totalElements ?? 0) / PAGE_SIZE));
  useEffect(() => {
    if (!data || page <= totalPages) return;
    const timer = window.setTimeout(() => setPage(totalPages), 0);
    return () => window.clearTimeout(timer);
  }, [data, page, totalPages]);

  const loading = userQuery.isLoading || isLoading;
  const loadError = userQuery.error ?? error;
  return (
    <div className="space-y-2">
      <Input
        aria-label={t("search")}
        placeholder={t("search")}
        value={search}
        onChange={(event) => { setSearch(event.target.value); setPage(1); }}
        onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
        className={inputClass}
      />
      <SelectField
        id={id}
        value={value}
        placeholder={placeholder}
        options={options}
        onValueChange={(next) => {
          setSelectedShg(shgs.find((shg) => shg.id === next) ?? null);
          onValueChange(next);
        }}
        disabled={searchPending || loading || userQuery.isError || isError || Boolean(data && page > totalPages)}
        required={required}
      />
      {userQuery.isError || isError ? (
        <p role="alert" className="text-xs text-destructive">
          {loadError instanceof Error ? loadError.message : t("loadError")}{" "}
          <button type="button" className="font-medium underline underline-offset-2" onClick={() => void (userQuery.isError ? userQuery.refetch() : refetch())}>{t("retry")}</button>
        </p>
      ) : (
        <p role="status" className="text-xs text-muted-foreground">
          {searchPending || loading || (data && page > totalPages)
            ? t("loading")
            : data?.totalElements === 0 && debouncedSearch
              ? t("noResults")
              : t("available", { count: data?.totalElements ?? 0 })}
        </p>
      )}
      {!searchPending && !loading && !isError && data && page <= totalPages && totalPages > 1 && (
        <div role="navigation" aria-label={t("pages")}>
          <PaginationRow
            currentPage={page}
            totalPages={totalPages}
            totalElements={data.totalElements}
            onPrev={() => setPage(Math.max(1, page - 1))}
            onNext={() => setPage(Math.min(totalPages, page + 1))}
          />
        </div>
      )}
    </div>
  );
}
