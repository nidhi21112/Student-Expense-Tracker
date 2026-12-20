import { z } from "zod";
import { isValidISODate, isValidMonth } from "./dates";
import { toPaise } from "./money";

// Validation rules shared by the forms (instant feedback) and the server
// functions (the check that cannot be skipped).

export const CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Entertainment",
  "Others",
] as const;
export type Category = (typeof CATEGORIES)[number];

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

const amountPaise = (label: string) =>
  z.union([z.string(), z.number()], { message: `${label} is required` }).transform((value, ctx) => {
    const paise = toPaise(value);
    if (paise === null) {
      ctx.addIssue({
        code: "custom",
        message: `${label} must be a number with at most 2 decimal places`,
      });
      return z.NEVER;
    }
    if (paise <= 0) {
      ctx.addIssue({ code: "custom", message: `${label} must be greater than zero` });
      return z.NEVER;
    }
    return paise;
  });

const isoDate = (label: string) =>
  z
    .string({ message: `${label} is required` })
    .refine(isValidISODate, { message: `${label} must be a valid date` });

export const expenseInputSchema = z.object({
  title: z
    .string({ message: "Title is required" })
    .trim()
    .min(1, { message: "Title cannot be empty" })
    .max(100, { message: "Title must be 100 characters or fewer" }),
  amount: amountPaise("Amount"),
  category: z.enum(CATEGORIES, { message: "Choose a category" }),
  date: isoDate("Date"),
  description: z
    .string()
    .trim()
    .max(500, { message: "Description must be 500 characters or fewer" })
    .optional(),
});
export type ExpenseInput = z.infer<typeof expenseInputSchema>;

export const createExpenseSchema = expenseInputSchema.extend({
  allowDuplicate: z.boolean().optional(),
});
export const updateExpenseSchema = expenseInputSchema.extend({
  id: z.uuid({ message: "Unknown expense" }),
});
export const deleteExpenseSchema = z.object({ id: z.uuid({ message: "Unknown expense" }) });

export const filtersSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    category: z.enum(CATEGORIES).optional(),
    from: isoDate("From date").optional(),
    to: isoDate("To date").optional(),
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, {
    message: "The from date must be on or before the to date",
  });
export type ExpenseFilters = z.infer<typeof filtersSchema>;

export const budgetInputSchema = z.object({ amount: amountPaise("Budget") });
export const monthSchema = z.object({
  month: z.string().refine(isValidMonth, { message: "Month must look like 2026-12" }),
});

/** Runs a schema and throws a plain, readable message for the first problem. */
export function parseOrThrow<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error(result.error.issues[0]?.message ?? "Invalid input");
  }
  return result.data;
}
