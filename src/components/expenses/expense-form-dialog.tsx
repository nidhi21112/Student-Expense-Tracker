import { useState, type FormEvent } from "react";
import { AlertTriangle } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { todayIST } from "@/lib/expenses/dates";
import { paiseToDecimal } from "@/lib/expenses/money";
import { CATEGORIES, expenseInputSchema } from "@/lib/expenses/schema";
import type { Expense } from "@/lib/expenses/types";
import { errorMessage, useExpenseMutations, type ExpenseFormValues } from "./use-expense-mutations";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The expense being edited; omitted when adding a new one. */
  expense?: Expense | undefined;
};

export function ExpenseFormDialog({ open, onOpenChange, expense }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {expense ? "Edit expense" : "Add expense"}
          </DialogTitle>
          <DialogDescription>
            {expense
              ? "Change the details and save. The totals update straight away."
              : "Record what you spent. Description is optional."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ExpenseForm
            key={expense?.id ?? "new"}
            expense={expense}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

type FieldErrors = Partial<Record<keyof ExpenseFormValues, string>>;

function ExpenseForm({ expense, onDone }: { expense?: Expense | undefined; onDone: () => void }) {
  const { create, update } = useExpenseMutations();
  const [values, setValues] = useState<ExpenseFormValues>(() => ({
    title: expense?.title ?? "",
    amount: expense ? paiseToDecimal(expense.amountPaise) : "",
    category: expense?.category ?? "",
    date: expense?.date ?? todayIST(),
    description: expense?.description ?? "",
  }));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [duplicate, setDuplicate] = useState(false);
  const pending = create.isPending || update.isPending;

  const set = (key: keyof ExpenseFormValues, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setDuplicate(false);
  };

  const submit = (allowDuplicate: boolean) => {
    const parsed = expenseInputSchema.safeParse(values);
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && key in values && !next[key as keyof ExpenseFormValues]) {
          next[key as keyof ExpenseFormValues] = issue.message;
        }
      }
      setErrors(next);
      return;
    }
    if (expense) {
      update.mutate(
        { id: expense.id, values },
        {
          onSuccess: () => {
            toast.success("Expense updated");
            onDone();
          },
          onError: (error) => toast.error(errorMessage(error)),
        },
      );
      return;
    }
    create.mutate(
      { values, allowDuplicate },
      {
        onSuccess: (result) => {
          if (result.status === "duplicate") {
            setDuplicate(true);
            return;
          }
          toast.success("Expense added");
          onDone();
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(false);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <Field id="expense-title" label="Title" error={errors.title}>
        <Input
          id="expense-title"
          value={values.title}
          maxLength={100}
          autoFocus
          placeholder="e.g. Lunch"
          aria-invalid={Boolean(errors.title)}
          onChange={(e) => set("title", e.target.value)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="expense-amount" label="Amount (₹)" error={errors.amount}>
          <Input
            id="expense-amount"
            inputMode="decimal"
            value={values.amount}
            placeholder="0.00"
            aria-invalid={Boolean(errors.amount)}
            onChange={(e) => set("amount", e.target.value)}
          />
        </Field>
        <Field id="expense-date" label="Date" error={errors.date}>
          <Input
            id="expense-date"
            type="date"
            value={values.date}
            aria-invalid={Boolean(errors.date)}
            onChange={(e) => set("date", e.target.value)}
          />
        </Field>
      </div>
      <Field id="expense-category" label="Category" error={errors.category}>
        <Select value={values.category} onValueChange={(v) => set("category", v)}>
          <SelectTrigger id="expense-category" aria-invalid={Boolean(errors.category)}>
            <SelectValue placeholder="Choose a category" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field id="expense-description" label="Description (optional)" error={errors.description}>
        <Textarea
          id="expense-description"
          value={values.description}
          maxLength={500}
          rows={3}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>

      {duplicate ? (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-warning bg-warning/20 p-3 text-sm text-warning-foreground"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0">
            <p className="font-medium">This looks like a duplicate</p>
            <p>An expense with the same title, amount, category and date already exists.</p>
          </div>
        </div>
      ) : null}

      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        {duplicate ? (
          <Button type="button" onClick={() => submit(true)} disabled={pending}>
            {pending ? "Saving…" : "Add anyway"}
          </Button>
        ) : (
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : expense ? "Save changes" : "Add expense"}
          </Button>
        )}
      </DialogFooter>
    </form>
  );
}

export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
