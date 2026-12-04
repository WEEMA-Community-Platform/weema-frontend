/** Load every page of a reference catalog used by form selectors. */
export async function getAllPages<
  T extends { id: string },
  R extends { totalPages?: number | null; totalElements?: number | null },
>(
  fetchPage: (page: number, pageSize: number) => Promise<R>,
  rows: (response: R) => T[],
  pageSize = 200
): Promise<T[]> {
  const first = await fetchPage(1, pageSize);
  const result = [...rows(first)];
  if (result.length === 0) return result;
  const firstPageSize = result.length;

  // Some list responses report one total page even when page 1 is full.
  // Probe the next page, and continue until a short/empty page is reached.
  const reportedCount = Number(first.totalElements);
  const totalCount = Number.isFinite(reportedCount) && reportedCount > 0 ? reportedCount : null;
  const reportedPages = Number(first.totalPages);
  const minimumPages = Math.max(
    1,
    Number.isFinite(reportedPages) ? reportedPages : 1,
    totalCount === null ? 1 : Math.ceil(totalCount / firstPageSize)
  );
  const seen = new Set(result.map((row) => row.id));
  let previousPageWasFull = true;
  let reachedEnd = false;

  for (let page = 2; page <= 1_000 && (page <= minimumPages || previousPageWasFull); page++) {
    const next = rows(await fetchPage(page, pageSize));
    if (next.length === 0) {
      if (page <= minimumPages || (totalCount !== null && result.length < totalCount)) {
        throw new Error("The catalog ended before all records were loaded. Please retry.");
      }
      reachedEnd = true;
      break;
    }
    const newRows = next.filter((row) => !seen.has(row.id));
    if (newRows.length === 0) {
      throw new Error("The catalog returned the same page again. Please retry.");
    }
    for (const row of newRows) seen.add(row.id);
    result.push(...newRows);
    previousPageWasFull = next.length >= firstPageSize;
    if (totalCount !== null && totalCount > firstPageSize && result.length >= totalCount && page >= minimumPages) {
      reachedEnd = true;
      break;
    }
    if (page >= minimumPages && !previousPageWasFull) {
      reachedEnd = true;
      break;
    }
  }
  if (!reachedEnd && previousPageWasFull) {
    throw new Error("The catalog exceeded the supported page limit. Please contact support.");
  }
  if (totalCount !== null && result.length < totalCount) {
    throw new Error("Only part of the catalog loaded. Please retry.");
  }
  return result;
}
