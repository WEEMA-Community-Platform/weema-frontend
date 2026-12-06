"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { getFederationById, getFederations, type Federation } from "@/lib/api/community";
import { SelectField } from "@/components/base-data/select-field";
import { PaginationRow, inputClass } from "@/components/base-data/shared";
import { Input } from "@/components/ui/input";

const PAGE_SIZE = 20;

export function PagedFederationSelect({
  value,
  onValueChange,
  placeholder,
}: {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
}) {
  const t = useTranslations("community.cluster.federationPicker");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedFederation, setSelectedFederation] = useState<Federation | null>(null);
  const searchPending = search.trim() !== debouncedSearch;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["federations", "cluster-filter", { page, pageSize: PAGE_SIZE, search: debouncedSearch }],
    queryFn: ({ signal }) => getFederations({
      page,
      pageSize: PAGE_SIZE,
      searchQuery: debouncedSearch || undefined,
    }, signal),
    enabled: !searchPending,
    retry: false,
  });

  const federations = data?.federations ?? [];
  const selectedOnPage = federations.find((federation) => federation.id === value);
  const selectedFromState = selectedFederation?.id === value ? selectedFederation : null;
  const selectedQuery = useQuery({
    queryKey: ["federation", value],
    queryFn: () => getFederationById(value),
    enabled: Boolean(value) && !selectedOnPage && !selectedFromState,
    retry: false,
  });
  const selected = selectedOnPage ?? selectedFromState ?? selectedQuery.data?.federation;
  const options = federations.map((federation) => ({ value: federation.id, label: federation.name }));
  if (selected && !selectedOnPage) options.unshift({ value: selected.id, label: selected.name });
  else if (value && !selectedOnPage) options.unshift({ value, label: value.slice(0, 8) });

  const totalPages = Math.max(1, data?.totalPages ?? 1, Math.ceil((data?.totalElements ?? 0) / PAGE_SIZE));
  useEffect(() => {
    if (!data || page <= totalPages) return;
    const timer = window.setTimeout(() => setPage(totalPages), 0);
    return () => window.clearTimeout(timer);
  }, [data, page, totalPages]);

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
        value={value}
        placeholder={placeholder}
        options={options}
        onValueChange={(next) => {
          setSelectedFederation(federations.find((federation) => federation.id === next) ?? null);
          onValueChange(next);
        }}
        disabled={searchPending || isLoading || isError || Boolean(data && page > totalPages)}
      />
      {isError ? (
        <p role="alert" className="text-xs text-destructive">
          {error instanceof Error ? error.message : t("loadError")}{" "}
          <button type="button" className="font-medium underline underline-offset-2" onClick={() => void refetch()}>{t("retry")}</button>
        </p>
      ) : (
        <p role="status" className="text-xs text-muted-foreground">
          {searchPending || isLoading || (data && page > totalPages)
            ? t("loading")
            : data?.totalElements === 0 && debouncedSearch
              ? t("noResults")
              : t("available", { count: data?.totalElements ?? 0 })}
        </p>
      )}
      {!searchPending && !isLoading && !isError && data && page <= totalPages && totalPages > 1 && (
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
