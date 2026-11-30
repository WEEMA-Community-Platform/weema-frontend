/** Load every page of a small reference catalog used by form selectors. */
export async function getAllPages<T, R extends { totalPages: number }>(
  fetchPage: (page: number, pageSize: number) => Promise<R>,
  rows: (response: R) => T[],
  pageSize = 200
): Promise<T[]> {
  const first = await fetchPage(1, pageSize);
  const totalPages = Math.max(1, Number(first.totalPages) || 1);
  const result = [...rows(first)];

  // Keep requests bounded so large catalogs do not overwhelm the API.
  for (let page = 2; page <= totalPages; page += 5) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(5, totalPages - page + 1) }, (_, index) =>
        fetchPage(page + index, pageSize)
      )
    );
    result.push(...batch.flatMap(rows));
  }

  return result;
}
