import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { paiseToDecimal } from "@/lib/expenses/money";
import { budgetInputSchema } from "@/lib/expenses/schema";
import { Field } from "./expense-form-dialog";
import { errorMessage, useExpenseMutations } from "./use-expense-mutations";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budgetPaise: number | null;
};

export function BudgetDialog({ open, onOpenChange, budgetPaise }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Monthly budget</DialogTitle>
          <DialogDescription>
            The amount you plan to spend each month. It applies to every month.
          </DialogDescription>
        </DialogHeader>
        {open ? <BudgetForm budgetPaise={budgetPaise} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function BudgetForm({ budgetPaise, onDone }: { budgetPaise: number | null; onDone: () => void }) {
  const { saveBudget } = useExpenseMutations();
  const [amount, setAmount] = useState(budgetPaise === null ? "" : paiseToDecimal(budgetPaise));
  const [error, setError] = useState<string>();

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = budgetInputSchema.safeParse({ amount });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid budget");
      return;
    }
    saveBudget.mutate(amount, {
      onSuccess: () => {
        toast.success("Budget saved");
        onDone();
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <Field id="budget-amount" label="Budget (₹)" error={error}>
        <Input
          id="budget-amount"
          inputMode="decimal"
          autoFocus
          value={amount}
          placeholder="0.00"
          aria-invalid={Boolean(error)}
          onChange={(e) => {
            setAmount(e.target.value);
            setError(undefined);
          }}
        />
      </Field>
      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onDone} disabled={saveBudget.isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={saveBudget.isPending}>
          {saveBudget.isPending ? "Saving…" : "Save budget"}
        </Button>
      </DialogFooter>
    </form>
  );
}
