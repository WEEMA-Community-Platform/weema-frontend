import type { BaseApiResponse } from "@/lib/api/base-data";

export class DownloadExportRequiredError extends Error {
  constructor(
    readonly rowCount: number,
    message: string
  ) {
    super(message);
    this.name = "DownloadExportRequiredError";
  }
}

export function throwIfDownloadExportRequired(response: Response, payload: unknown): void {
  if (response.status !== 422 || !payload || typeof payload !== "object") return;
  const error = payload as Record<string, unknown>;
  if (error.requiredExportMode !== "download" || typeof error.rowCount !== "number") return;
  throw new DownloadExportRequiredError(
    error.rowCount,
    typeof error.message === "string" ? error.message : "Download export is required."
  );
}

export type DownloadExportAcceptedResponse = BaseApiResponse & {
  exportId: string;
  status: "PENDING" | "PROCESSING";
  rowCount: number;
  exportMode: "download";
};

/** Reuse the authenticated same-origin export proxy, preserving any existing filters. */
export async function requestDownloadExport(path: string): Promise<DownloadExportAcceptedResponse> {
  if (!path.startsWith("/api/export/")) {
    throw new Error("Invalid export path");
  }
  const url = new URL(path, "http://localhost");
  url.searchParams.set("exportMode", "download");
  const response = await fetch(`${url.pathname}${url.search}`, {
    cache: "no-store",
    credentials: "include",
  });
  const payload = (await response.json().catch(() => null)) as
    | (Partial<DownloadExportAcceptedResponse> & { message?: string })
    | null;

  if (response.status !== 202 || payload?.exportMode !== "download" || !payload.exportId) {
    throw new Error(payload?.message ?? "Could not request the download export.");
  }

  return payload as DownloadExportAcceptedResponse;
}

export type ExportDownload = {
  exportId: string;
  exportType: string;
  exportName: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  rowCount: number;
  fileName: string | null;
  createdAt: string;
  completedAt: string | null;
  expiresAt: string;
  downloadUrl: string | null;
  downloadUrlExpiresAt: string | null;
  message?: string | null;
};

export async function getExportDownloads(): Promise<ExportDownload[]> {
  const response = await fetch("/api/exports", { cache: "no-store", credentials: "include" });
  const payload = await response.json().catch(() => null) as { message?: string; data?: unknown } | null;
  if (!response.ok) throw new Error(payload?.message || "Could not load export downloads.");
  return Array.isArray(payload?.data) ? payload.data as ExportDownload[] : [];
}
