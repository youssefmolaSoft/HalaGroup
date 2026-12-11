export type PaginationToken = number | "ellipsis";

/**
 * Builds a compact windowed page list (e.g. [1, "ellipsis", 5, 6, 7, "ellipsis", 11])
 * so pagination fits cleanly on mobile viewports without overflowing.
 */
export function getPaginationRange(
  currentPage: number,
  totalPages: number,
  siblings: number = 1
): PaginationToken[] {
  if (totalPages <= 0) return [];
  if (totalPages <= 5 + siblings * 2) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const safeCurrent = Math.max(1, Math.min(currentPage, totalPages));
  const left = Math.max(2, safeCurrent - siblings);
  const right = Math.min(totalPages - 1, safeCurrent + siblings);

  const range: PaginationToken[] = [1];

  if (left > 2) {
    range.push("ellipsis");
  }

  for (let p = left; p <= right; p += 1) {
    range.push(p);
  }

  if (right < totalPages - 1) {
    range.push("ellipsis");
  }

  range.push(totalPages);
  return range;
}
