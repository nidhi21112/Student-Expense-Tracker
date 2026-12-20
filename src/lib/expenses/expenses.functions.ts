// HTTP bridge: React calls the local Flask REST API. No cloud credentials.
import type { BudgetOverview, CreateExpenseResult, Expense, ExpensesResult } from "./types";
import type { ExpenseFilters } from "./schema";

type FormData = { title: string; amount: string; category: string; date: string; description?: string };

async function request<T>(path: string, method = "GET", data?: unknown): Promise<T> {
  const response = await fetch("/api" + path, {
    method,
    ...(data === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || "Could not complete the request. Check that Flask is running.");
  }
  return response.json() as Promise<T>;
}

export const getExpenses = ({ data }: { data: ExpenseFilters }) =>
  request<ExpensesResult>("/expenses?" + new URLSearchParams(Object.entries(data).filter(([, v]) => v !== undefined) as [string, string][]));
export const getBudgetOverview = ({ data }: { data: { month: string } }) =>
  request<BudgetOverview>("/budget?" + new URLSearchParams({ month: data.month }));
export const createExpense = ({ data }: { data: FormData & { allowDuplicate?: boolean } }) =>
  request<CreateExpenseResult>("/expenses", "POST", data);
export const updateExpense = ({ data }: { data: FormData & { id: string } }) => {
  const { id, ...values } = data;
  return request<Expense>("/expenses/" + encodeURIComponent(id), "PUT", values);
};
export const deleteExpense = ({ data }: { data: { id: string } }) =>
  request<{ id: string }>("/expenses/" + encodeURIComponent(data.id), "DELETE");
export const setBudget = ({ data }: { data: { amount: string } }) =>
  request<{ budgetPaise: number }>("/budget", "PUT", data);
