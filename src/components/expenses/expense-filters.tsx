import { useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORIES, isCategory } from "@/lib/expenses/schema";
import { hasFilters, withFilter, type DashboardSearch } from "@/lib/expenses/search";

const ALL = "all";

export function ExpenseFilters({ search }: { search: DashboardSearch }) {
  const navigate = useNavigate({ from: "/" });
  const [text, setText] = useState(search.q ?? "");
  const [rangeError, setRangeError] = useState<string>();

  const apply = (next: (prev: DashboardSearch) => DashboardSearch) =>
    navigate({ to: ".", search: next, replace: true, resetScroll: false });

  // Search as you type, after a short pause.
  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === (search.q ?? "")) return;
    const timer = setTimeout(() => {
      void apply((prev) => withFilter(prev, "q", trimmed));
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const setDate = (key: "from" | "to", value: string) => {
    const from = key === "from" ? value : search.from;
    const to = key === "to" ? value : search.to;
    if (from && to && from > to) {
      setRangeError("The from date must be on or before the to date.");
      return;
    }
    setRangeError(undefined);
    void apply((prev) => withFilter(prev, key, value));
  };

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor="filter-search">Search by title</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="filter-search"
              type="search"
              value={text}
              maxLength={100}
              placeholder="e.g. groceries"
              className="pl-9"
              onChange={(e) => setText(e.target.value)}
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="filter-category">Category</Label>
          <Select
            value={search.category ?? ALL}
            onValueChange={(value) =>
              void apply((prev) =>
                withFilter(prev, "category", isCategory(value) ? value : undefined),
              )
            }
          >
            <SelectTrigger id="filter-category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="filter-from">From</Label>
          <Input
            id="filter-from"
            type="date"
            value={search.from ?? ""}
            onChange={(e) => setDate("from", e.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="filter-to">To</Label>
          <Input
            id="filter-to"
            type="date"
            value={search.to ?? ""}
            onChange={(e) => setDate("to", e.target.value)}
          />
        </div>
        <Button
          variant="ghost"
          disabled={!hasFilters(search) && text === ""}
          onClick={() => {
            setText("");
            setRangeError(undefined);
            void apply(() => ({}));
          }}
        >
          <X /> Clear
        </Button>
      </div>
      {rangeError ? (
        <p role="alert" className="text-sm text-destructive">
          {rangeError}
        </p>
      ) : null}
    </div>
  );
}
