import { queryOptions } from "@tanstack/react-query";
import { getBudgetOverview, getExpenses } from "./expenses.functions";
import type { ExpenseFilters } from "./schema";

export const expensesQuery = (filters: ExpenseFilters) =>
  queryOptions({
    queryKey: ["expenses", filters],
    queryFn: () => getExpenses({ data: filters }),
  });

export const budgetQuery = (month: string) =>
  queryOptions({
    queryKey: ["budget", month],
    queryFn: () => getBudgetOverview({ data: { month } }),
  });
