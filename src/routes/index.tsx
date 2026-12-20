import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { LayoutDashboard, PieChart, PiggyBank, Plus, ReceiptText, Wallet } from "lucide-react";
import { useState } from "react";
import { BudgetDialog } from "@/components/expenses/budget-dialog";
import { DeleteExpenseDialog } from "@/components/expenses/delete-expense-dialog";
import { ExpenseFilters } from "@/components/expenses/expense-filters";
import { ExpenseFormDialog } from "@/components/expenses/expense-form-dialog";
import { ExpenseList } from "@/components/expenses/expense-list";
import {
  BudgetPanel,
  CategoryBreakdown,
  Panel,
  SummaryCards,
} from "@/components/expenses/overview";
import { Button } from "@/components/ui/button";
import { currentMonthIST, formatMonth } from "@/lib/expenses/dates";
import { budgetQuery, expensesQuery } from "@/lib/expenses/queries";
import { hasFilters, parseSearch } from "@/lib/expenses/search";
import type { Expense } from "@/lib/expenses/types";

const TITLE = "Expense Tracker — spending, categories and monthly budget";
const DESCRIPTION =
  "Add, edit and delete expenses, see spending by category, and keep an eye on your monthly budget in rupees.";

import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: parseSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(expensesQuery(deps)),
      context.queryClient.ensureQueryData(budgetQuery(currentMonthIST())),
    ]);
  },
  component: Dashboard,
  errorComponent: DashboardError,
  notFoundComponent: () => <p className="p-8">Page not found.</p>,
});

const SECTIONS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "budget", label: "Budget", icon: PiggyBank },
  { id: "categories", label: "Categories", icon: PieChart },
  { id: "expenses", label: "Expenses", icon: ReceiptText },
] as const;

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Wallet className="size-5" />
      </span>
      <span className="font-display text-lg font-semibold leading-tight">Expense Tracker</span>
    </div>
  );
}

function Dashboard() {
  const search = Route.useSearch();
  const month = currentMonthIST();
  const { data } = useSuspenseQuery(expensesQuery(search));
  const { data: budget } = useSuspenseQuery(budgetQuery(month));

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense>();
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);

  const filtered = hasFilters(search);
  const openAdd = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      {/* Sidebar on large screens */}
      <aside className="sticky top-0 hidden h-screen flex-col gap-8 bg-sidebar p-5 text-sidebar-foreground lg:flex">
        <Brand />
        <nav aria-label="Sections" className="grid gap-1">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <Link
              key={id}
              to="/"
              hash={id}
              search={(prev) => prev}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto text-xs text-sidebar-foreground/60">
          Amounts in Indian rupees. Budget month follows Indian time.
        </p>
      </aside>

      <div className="min-w-0">
        {/* Top bar on phones and tablets */}
        <header className="sticky top-0 z-30 bg-sidebar text-sidebar-foreground lg:hidden">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
            <Brand />
            <Button
              size="sm"
              onClick={openAdd}
              className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
            >
              <Plus /> Add
            </Button>
          </div>
          <nav aria-label="Sections" className="flex gap-1 overflow-x-auto px-3 pb-2">
            {SECTIONS.map(({ id, label }) => (
              <Link
                key={id}
                to="/"
                hash={id}
                search={(prev) => prev}
                className="shrink-0 rounded-full px-3 py-1.5 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                {label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted-foreground">{formatMonth(month)}</p>
              <h1 className="truncate font-display text-3xl font-semibold tracking-tight">
                Dashboard
              </h1>
            </div>
            <Button onClick={openAdd} className="hidden lg:inline-flex">
              <Plus /> Add expense
            </Button>
          </div>

          <section id="overview" aria-label="Overview" className="scroll-mt-28 lg:scroll-mt-6">
            <SummaryCards summary={data.summary} budget={budget} filtered={filtered} />
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <section
              id="budget"
              aria-label="Monthly budget"
              className="scroll-mt-28 lg:scroll-mt-6"
            >
              <BudgetPanel budget={budget} onEdit={() => setBudgetOpen(true)} />
            </section>
            <section
              id="categories"
              aria-label="Spending by category"
              className="scroll-mt-28 lg:scroll-mt-6"
            >
              <CategoryBreakdown summary={data.summary} />
            </section>
          </div>

          <section id="expenses" aria-label="Expenses" className="scroll-mt-28 lg:scroll-mt-6">
            <Panel className="grid gap-5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-semibold">Expenses</h2>
                  <p className="text-sm text-muted-foreground">Newest first</p>
                </div>
                <Button variant="outline" size="sm" onClick={openAdd}>
                  <Plus /> Add expense
                </Button>
              </div>
              <ExpenseFilters search={search} />
              <ExpenseList
                expenses={data.expenses}
                filtered={filtered}
                onAdd={openAdd}
                onEdit={(expense) => {
                  setEditing(expense);
                  setFormOpen(true);
                }}
                onDelete={setDeleting}
              />
              {data.truncated ? (
                <p className="text-sm text-muted-foreground">
                  Showing the newest {data.expenses.length} of {data.summary.count} expenses. The
                  totals above include all of them; narrow the filters to see older ones.
                </p>
              ) : null}
            </Panel>
          </section>
        </main>
      </div>

      <ExpenseFormDialog open={formOpen} onOpenChange={setFormOpen} expense={editing} />
      <DeleteExpenseDialog expense={deleting} onClose={() => setDeleting(null)} />
      <BudgetDialog
        open={budgetOpen}
        onOpenChange={setBudgetOpen}
        budgetPaise={budget.budgetPaise}
      />
    </div>
  );
}

function DashboardError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-2xl font-semibold">Your expenses didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Nothing was lost. Check your connection and try again.
        </p>
        <Button
          className="mt-6"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
