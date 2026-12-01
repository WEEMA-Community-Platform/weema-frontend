"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { CircleCheck, CircleX, Download, FileText, LoaderCircle, RefreshCw } from "lucide-react";
import { sileo } from "sileo";

import { Button } from "@/components/ui/button";
import { getExportDownloads, type ExportDownload } from "@/lib/api/export";

function safeDownloadUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function ExportDownloadsPage() {
  const t = useTranslations("exportDownloads");
  const locale = useLocale();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["export-downloads"],
    queryFn: getExportDownloads,
    staleTime: 0,
    refetchInterval: (state) => state.state.data?.some((job) =>
      job.status === "PENDING" || job.status === "PROCESSING"
    ) ? 4_000 : false,
  });

  const formatDate = (value: string | null) => {
    const timestamp = value ? new Date(value).getTime() : NaN;
    return Number.isFinite(timestamp)
      ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(timestamp)
      : "—";
  };

  const download = async (job: ExportDownload) => {
    if (downloadingId) return;
    setDownloadingId(job.exportId);
    try {
      // Always refresh before using a short-lived signed URL. This also avoids
      // comparing timezone-less backend timestamps against the browser clock.
      const refreshed = await query.refetch();
      if (refreshed.isError) throw refreshed.error;
      const current = refreshed.data?.find((item) => item.exportId === job.exportId);
      if (!current) throw new Error(t("urlExpired"));
      const url = safeDownloadUrl(current.downloadUrl);
      if (current.status !== "COMPLETED" || !url) throw new Error(t("invalidUrl"));
      window.location.assign(url);
    } catch (error) {
      sileo.error({
        title: t("loadError"),
        description: error instanceof Error ? error.message : t("loadError"),
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const statusText = (job: ExportDownload) => {
    if (job.status === "PENDING") return t("preparing");
    if (job.status === "PROCESSING") return t("processing");
    if (job.status === "COMPLETED") return t("completed");
    return t("failed");
  };

  return (
    <>
      <div className="rounded-xl border border-primary/15 bg-card px-4 py-3">
        <h1 className="text-lg font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>
      <section className="rounded-xl border border-border bg-card p-4 md:p-6" aria-live="polite">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{t("title")}</h2>
          <Button variant="outline" size="sm" onClick={() => void query.refetch()} disabled={query.isFetching}>
            <RefreshCw className={`mr-2 size-4 ${query.isFetching ? "animate-spin" : ""}`} />{t("refresh")}
          </Button>
        </div>
        {query.isLoading ? (
          <p className="py-12 text-center text-sm text-muted-foreground">{t("preparing")}</p>
        ) : query.isError ? (
          <p className="py-12 text-center text-sm text-destructive">{query.error instanceof Error ? query.error.message : t("loadError")}</p>
        ) : !query.data?.length ? (
          <p className="py-12 text-center text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <div className="space-y-3">
            {query.data.map((job) => (
              <article key={job.exportId} className="flex flex-col gap-4 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="size-5" /></span>
                  <div className="min-w-0">
                    <h3 className="truncate font-medium">{job.exportName || job.fileName || job.exportType}</h3>
                    <p className="text-xs text-muted-foreground">{t("rows", { count: job.rowCount })} · {t("created", { date: formatDate(job.createdAt) })}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{t("expires", { date: formatDate(job.expiresAt) })}</p>
                    <p className={`mt-2 flex items-center gap-1.5 text-sm ${job.status === "FAILED" ? "text-destructive" : job.status === "COMPLETED" ? "text-primary" : "text-muted-foreground"}`}>
                      {job.status === "FAILED" ? <CircleX className="size-4" /> : job.status === "COMPLETED" ? <CircleCheck className="size-4" /> : <LoaderCircle className="size-4 animate-spin" />}
                      {statusText(job)}
                    </p>
                    {job.status === "FAILED" ? <p className="mt-1 text-xs text-muted-foreground">{job.message || t("retryHint")}</p> : null}
                  </div>
                </div>
                {job.status === "COMPLETED" && job.downloadUrl ? (
                  <Button className="shrink-0" disabled={downloadingId === job.exportId} onClick={() => void download(job)}>
                    <Download className="mr-2 size-4" />{t("download")}
                  </Button>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
