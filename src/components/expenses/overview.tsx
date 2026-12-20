import { AlertTriangle, PiggyBank, Receipt, Trophy, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { budgetStatus, topCategory } from "@/lib/expenses/budget";
import { formatMonth } from "@/lib/expenses/dates";
import { formatINR } from "@/lib/expenses/money";
import { CATEGORIES } from "@/lib/expenses/schema";
import type { BudgetOverview, ExpenseSummary } from "@/lib/expenses/types";
import { cn } from "@/lib/utils";
import { CATEGORY_STYLE } from "./category-style";

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-xl border bg-card p-5 shadow-card", className)}>{children}</div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  tone?: "default" | "danger";
}) {
  return (
    <Panel>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground [&_svg]:size-4">
          {icon}
        </span>
      </div>
      <p
        className={cn(
          "mt-3 truncate font-display text-2xl font-semibold tabular-nums",
          tone === "danger" && "text-destructive",
        )}
      >
        {value}
      </p>
      <p className="mt-1 truncate text-sm text-muted-foreground">{hint}</p>
    </Panel>
  );
}

export function SummaryCards({
  summary,
  budget,
  filtered,
}: {
  summary: ExpenseSummary;
  budget: BudgetOverview;
  filtered: boolean;
}) {
  const top = topCategory(summary.byCategory);
  const scope = filtered ? "Matching your filters" : "All expenses";
  const status =
    budget.budgetPaise === null ? null : budgetStatus(budget.budgetPaise, budget.spentPaise);
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Total spending"
        value={formatINR(summary.totalPaise)}
        hint={scope}
        icon={<Wallet />}
      />
      <StatCard
        label="Number of expenses"
        value={String(summary.count)}
        hint={scope}
        icon={<Receipt />}
      />
      <StatCard
        label="Highest category"
        value={top ? top.category : "—"}
        hint={top ? formatINR(top.paise) : "Nothing spent yet"}
        icon={<Trophy />}
      />
      <StatCard
        label="Remaining budget"
        value={status ? formatINR(status.remainingPaise) : "—"}
        hint={status ? formatMonth(budget.month) : "No budget set"}
        icon={<PiggyBank />}
        tone={status?.exceeded ? "danger" : "default"}
      />
    </div>
  );
}

export function BudgetPanel({ budget, onEdit }: { budget: BudgetOverview; onEdit: () => void }) {
  const status =
    budget.budgetPaise === null ? null : budgetStatus(budget.budgetPaise, budget.spentPaise);
  return (
    <Panel>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold">Monthly budget</h2>
          <p className="text-sm text-muted-foreground">{formatMonth(budget.month)}</p>
        </div>
        <Button variant="outline" size="sm" onClick={onEdit}>
          {budget.budgetPaise === null ? "Set budget" : "Change budget"}
        </Button>
      </div>

      {budget.budgetPaise === null || status === null ? (
        <p className="mt-5 text-sm text-muted-foreground">
          No budget yet. Set one to see how much you have left this month. Spent so far:{" "}
          <span className="font-medium text-foreground tabular-nums">
            {formatINR(budget.spentPaise)}
          </span>
        </p>
      ) : (
        <>
          <div
            className="mt-5 h-3 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Budget used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(status.percentUsed, 100)}
          >
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-500",
                status.exceeded
                  ? "bg-destructive"
                  : status.percentUsed >= 80
                    ? "bg-warning"
                    : "bg-primary",
              )}
              style={{ width: `${Math.min(status.percentUsed, 100)}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{status.percentUsed}% of budget used</p>

          <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
            <BudgetFigure
              label="Budget"
              value={formatINR(budget.budgetPaise)}
              testId="budget-amount"
            />
            <BudgetFigure
              label="Spent"
              value={formatINR(budget.spentPaise)}
              testId="budget-spent"
            />
            <BudgetFigure
              label="Remaining"
              value={formatINR(status.remainingPaise)}
              danger={status.exceeded}
              testId="budget-remaining"
            />
          </dl>

          {status.exceeded ? (
            <div
              role="alert"
              data-testid="budget-warning"
              className="mt-4 flex gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <p className="min-w-0">
                <span className="font-semibold">Budget exceeded.</span> You have spent{" "}
                {formatINR(status.overByPaise)} more than your monthly budget.
              </p>
            </div>
          ) : null}
        </>
      )}
    </Panel>
  );
}

function BudgetFigure({
  label,
  value,
  danger,
  testId,
}: {
  label: string;
  value: string;
  danger?: boolean;
  testId: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        data-testid={testId}
        className={cn(
          "truncate font-display text-base font-semibold tabular-nums sm:text-lg",
          danger && "text-destructive",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export function CategoryBreakdown({ summary }: { summary: ExpenseSummary }) {
  return (
    <Panel>
      <h2 className="font-display text-lg font-semibold">Spending by category</h2>
      <ul className="mt-4 grid gap-3.5">
        {CATEGORIES.map((category) => {
          const paise = summary.byCategory[category] ?? 0;
          const share = summary.totalPaise > 0 ? (paise * 100) / summary.totalPaise : 0;
          const { dot, icon: Icon } = CATEGORY_STYLE[category];
          return (
            <li key={category} data-testid={`category-${category}`}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium">{category}</span>
                </span>
                <span className="tabular-nums text-muted-foreground">
                  <span className="font-medium text-foreground">{formatINR(paise)}</span>
                  {" · "}
                  {Math.round(share)}%
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-500", dot)}
                  style={{ width: `${share}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
