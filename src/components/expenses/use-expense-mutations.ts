import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createExpense,
  deleteExpense,
  setBudget,
  updateExpense,
} from "@/lib/expenses/expenses.functions";

export type ExpenseFormValues = {
  title: string;
  amount: string;
  category: string;
  date: string;
  description: string;
};

/** Every change refreshes the list, the totals and the budget together. */
export function useExpenseMutations() {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["expenses"] }),
      queryClient.invalidateQueries({ queryKey: ["budget"] }),
    ]);

  const createFn = createExpense;
  const updateFn = updateExpense;
  const deleteFn = deleteExpense;
  const budgetFn = setBudget;

  const create = useMutation({
    mutationFn: (input: { values: ExpenseFormValues; allowDuplicate: boolean }) =>
      createFn({ data: { ...input.values, allowDuplicate: input.allowDuplicate } }),
    onSuccess: (result) => (result.status === "created" ? refresh() : undefined),
  });
  const update = useMutation({
    mutationFn: (input: { id: string; values: ExpenseFormValues }) =>
      updateFn({ data: { ...input.values, id: input.id } }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    // A failed delete often means someone else removed it; refresh either way.
    onSettled: refresh,
  });
  const saveBudget = useMutation({
    mutationFn: (amount: string) => budgetFn({ data: { amount } }),
    onSuccess: refresh,
  });

  return { create, update, remove, saveBudget };
}

export function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Something went wrong. Please try again.";
}
