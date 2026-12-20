import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { formatINR } from "@/lib/expenses/money";
import type { Expense } from "@/lib/expenses/types";
import { errorMessage, useExpenseMutations } from "./use-expense-mutations";

type Props = { expense: Expense | null; onClose: () => void };

export function DeleteExpenseDialog({ expense, onClose }: Props) {
  const { remove } = useExpenseMutations();
  return (
    <AlertDialog open={expense !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display">Delete this expense?</AlertDialogTitle>
          <AlertDialogDescription>
            {expense
              ? `"${expense.title}" (${formatINR(expense.amountPaise)}) will be removed for good. This cannot be undone.`
              : ""}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            onClick={() => {
              if (!expense) return;
              remove.mutate(expense.id, {
                onSuccess: () => toast.success("Expense deleted"),
                onError: (error) => toast.error(errorMessage(error)),
              });
              onClose();
            }}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
