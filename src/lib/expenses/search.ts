import { isValidISODate } from "./dates";
import { isCategory, type Category } from "./schema";

// Filters live in the URL so a filtered view can be reloaded or shared.
export type DashboardSearch = {
  q?: string;
  category?: Category;
  from?: string;
  to?: string;
};

export function parseSearch(search: Record<string, unknown>): DashboardSearch {
  const result: DashboardSearch = {};
  const q = search["q"];
  if (typeof q === "string" && q.trim() !== "") result.q = q.trim().slice(0, 100);
  const category = search["category"];
  if (isCategory(category)) result.category = category;
  const from = search["from"];
  if (typeof from === "string" && isValidISODate(from)) result.from = from;
  const to = search["to"];
  if (typeof to === "string" && isValidISODate(to) && (!result.from || result.from <= to)) {
    result.to = to;
  }
  return result;
}

export function hasFilters(search: DashboardSearch): boolean {
  return Boolean(search.q || search.category || search.from || search.to);
}

/** Returns a copy with one filter set, or removed when the value is empty. */
export function withFilter<K extends keyof DashboardSearch>(
  search: DashboardSearch,
  key: K,
  value: DashboardSearch[K] | undefined,
): DashboardSearch {
  const next: DashboardSearch = { ...search };
  if (value === undefined || value === "") delete next[key];
  else next[key] = value;
  return next;
}
