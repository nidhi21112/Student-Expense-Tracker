import { Pencil, Plus, ReceiptText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/expenses/dates";
import { formatINR } from "@/lib/expenses/money";
import type { Category } from "@/lib/expenses/schema";
import type { Expense } from "@/lib/expenses/types";
import { cn } from "@/lib/utils";
import { CATEGORY_STYLE } from "./category-style";

type Props = {
  expenses: Expense[];
  filtered: boolean;
  onAdd: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
};

function CategoryTag({ category }: { category: Category }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
      <span className={cn("size-2 rounded-full", CATEGORY_STYLE[category].dot)} />
      {category}
    </span>
  );
}

function RowActions({
  expense,
  onEdit,
  onDelete,
}: Pick<Props, "onEdit" | "onDelete"> & { expense: Expense }) {
  return (
    <div className="flex shrink-0 justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Edit ${expense.title}`}
        onClick={() => onEdit(expense)}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        aria-label={`Delete ${expense.title}`}
        onClick={() => onDelete(expense)}
      >
        <Trash2 />
      </Button>
    </div>
  );
}

export function ExpenseList({ expenses, filtered, onAdd, onEdit, onDelete }: Props) {
  if (expenses.length === 0) {
    return (
      <div
        data-testid="empty-state"
        className="grid place-items-center gap-3 rounded-lg border border-dashed px-6 py-12 text-center"
      >
        <span className="grid size-12 place-items-center rounded-full bg-accent text-accent-foreground">
          <ReceiptText className="size-5" />
        </span>
        <div>
          <p className="font-display text-lg font-semibold">
            {filtered ? "No expenses match these filters" : "No expenses yet"}
          </p>
          <p className="text-sm text-muted-foreground">
            {filtered
              ? "Try a different search, category or date range."
              : "Add your first expense to start tracking your spending."}
          </p>
        </div>
        {filtered ? null : (
          <Button onClick={onAdd}>
            <Plus /> Add expense
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Phones: one card per expense. */}
      <ul className="grid gap-3 md:hidden" data-testid="expense-cards">
        {expenses.map((expense) => (
          <li key={expense.id} className="rounded-lg border bg-background p-3.5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{expense.title}</p>
                <p className="text-sm text-muted-foreground">{formatDate(expense.date)}</p>
              </div>
              <p className="font-display font-semibold tabular-nums">
                {formatINR(expense.amountPaise)}
              </p>
            </div>
            {expense.description ? (
              <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                {expense.description}
              </p>
            ) : null}
            <div className="mt-2 flex items-center justify-between gap-3">
              <CategoryTag category={expense.category} />
              <RowActions expense={expense} onEdit={onEdit} onDelete={onDelete} />
            </div>
          </li>
        ))}
      </ul>

      {/* Larger screens: a table. */}
      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <Table data-testid="expense-table">
          <TableHeader>
            <TableRow className="bg-muted/60 hover:bg-muted/60">
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell className="max-w-72">
                  <p className="truncate font-medium">{expense.title}</p>
                  {expense.description ? (
                    <p className="truncate text-sm text-muted-foreground">{expense.description}</p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <CategoryTag category={expense.category} />
                </TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {formatDate(expense.date)}
                </TableCell>
                <TableCell className="text-right font-display font-semibold tabular-nums">
                  {formatINR(expense.amountPaise)}
                </TableCell>
                <TableCell>
                  <RowActions expense={expense} onEdit={onEdit} onDelete={onDelete} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
