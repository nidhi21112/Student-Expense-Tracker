import { describe, expect, it } from "vitest";
import { budgetStatus, topCategory } from "@/lib/expenses/budget";
import { isValidISODate } from "@/lib/expenses/dates";
import { formatINR, paiseToDecimal, toPaise } from "@/lib/expenses/money";
import { budgetInputSchema, expenseInputSchema, filtersSchema } from "@/lib/expenses/schema";
import { parseSearch } from "@/lib/expenses/search";

const rupees = (...amounts: string[]) => amounts.reduce((sum, a) => sum + (toPaise(a) ?? NaN), 0);
const valid = { title: "Lunch", amount: "250", category: "Food", date: "2026-12-19" };

describe("money", () => {
  it("adds decimals exactly", () => {
    expect(rupees("0.10", "0.20")).toBe(30);
    expect(rupees("19.99", "0.01")).toBe(2000);
    expect(paiseToDecimal(rupees("1200.55", "700.45"))).toBe("1901.00");
  });
  it("rejects anything that is not a plain amount with up to 2 decimals", () => {
    for (const bad of ["", "abc", "-5", "1.234", "1,000", "1e3", " "]) {
      expect(toPaise(bad)).toBeNull();
    }
  });
  it("formats rupees", () => {
    expect(formatINR(330000)).toBe("₹3,300.00");
  });
});

describe("expense validation", () => {
  it("accepts a valid expense and trims the title", () => {
    const result = expenseInputSchema.parse({ ...valid, title: "  Lunch  " });
    expect(result).toMatchObject({ title: "Lunch", amount: 25000 });
  });
  it("requires a nonempty title", () => {
    expect(expenseInputSchema.safeParse({ ...valid, title: "   " }).success).toBe(false);
  });
  it("requires a positive amount", () => {
    for (const amount of ["0", "0.00", "-250", "abc", ""]) {
      expect(expenseInputSchema.safeParse({ ...valid, amount }).success).toBe(false);
    }
  });
  it("requires a real date", () => {
    expect(isValidISODate("2028-02-29")).toBe(true);
    for (const date of ["2026-02-30", "2026-13-01", "19/12/2026", ""]) {
      expect(expenseInputSchema.safeParse({ ...valid, date }).success).toBe(false);
    }
  });
  it("allows only the six categories", () => {
    expect(expenseInputSchema.safeParse({ ...valid, category: "Rent" }).success).toBe(false);
  });
  it("rejects a zero budget and a reversed date range", () => {
    expect(budgetInputSchema.safeParse({ amount: "0" }).success).toBe(false);
    expect(filtersSchema.safeParse({ from: "2026-12-20", to: "2026-12-01" }).success).toBe(false);
    expect(parseSearch({ from: "2026-12-20", to: "2026-12-01" })).toEqual({ from: "2026-12-20" });
  });
});

describe("budget rule (PDF example, ₹5,000 budget)", () => {
  const budget = toPaise("5000") ?? 0;

  it("Lunch 250 + Bus Pass 800 + Movie 350 + Groceries 1200 + Internet 700 = 3300, 1700 left", () => {
    const spent = rupees("250", "800", "350", "1200", "700");
    expect(spent).toBe(330000);
    expect(budgetStatus(budget, spent)).toMatchObject({
      remainingPaise: 170000,
      exceeded: false,
      percentUsed: 66,
    });
  });
  it("Lunch edited to 300 gives 3350 spent, 1650 left", () => {
    const spent = rupees("300", "800", "350", "1200", "700");
    expect(spent).toBe(335000);
    expect(budgetStatus(budget, spent).remainingPaise).toBe(165000);
  });
  it("Movie deleted gives 3000 spent, 2000 left", () => {
    const spent = rupees("300", "800", "1200", "700");
    expect(budgetStatus(budget, spent)).toMatchObject({ remainingPaise: 200000, exceeded: false });
  });
  it("adding 3000 gives 6000 spent: exceeded by 1000", () => {
    const spent = rupees("300", "800", "1200", "700", "3000");
    expect(budgetStatus(budget, spent)).toEqual({
      remainingPaise: -100000,
      exceeded: true,
      overByPaise: 100000,
      percentUsed: 120,
    });
  });
  it("spending exactly the budget is not exceeded", () => {
    expect(budgetStatus(budget, budget)).toMatchObject({ remainingPaise: 0, exceeded: false });
  });
});

describe("highest category", () => {
  it("picks the largest total and is empty when nothing is spent", () => {
    expect(topCategory({ Food: 145000, Travel: 80000, Bills: 70000 })).toEqual({
      category: "Food",
      paise: 145000,
    });
    expect(topCategory({})).toBeNull();
  });
});
