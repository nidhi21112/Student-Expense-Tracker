import type { CategoryTotals } from "./budget";
import type { Category } from "./schema";

export type Expense = {
  id: string;
  title: string;
  amountPaise: number;
  category: Category;
  date: string;
  description: string | null;
};

export type ExpenseSummary = {
  totalPaise: number;
  count: number;
  byCategory: CategoryTotals;
};

export type ExpensesResult = {
  expenses: Expense[];
  /** True when more expenses match than the list shows; totals still cover all of them. */
  truncated: boolean;
  summary: ExpenseSummary;
};

export type BudgetOverview = {
  month: string;
  budgetPaise: number | null;
  spentPaise: number;
};

export type CreateExpenseResult = { status: "created"; expense: Expense } | { status: "duplicate" };
