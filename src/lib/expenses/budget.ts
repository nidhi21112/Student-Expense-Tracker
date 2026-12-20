import { CATEGORIES, type Category } from "./schema";

export type BudgetStatus = {
  remainingPaise: number;
  exceeded: boolean;
  overByPaise: number;
  /** Share of the budget used, 0-100+, rounded down to a whole percent. */
  percentUsed: number;
};

/** The budget rule: remaining = budget - spent; exceeded only when spent is more than the budget. */
export function budgetStatus(budgetPaise: number, spentPaise: number): BudgetStatus {
  const remainingPaise = budgetPaise - spentPaise;
  const exceeded = spentPaise > budgetPaise;
  return {
    remainingPaise,
    exceeded,
    overByPaise: exceeded ? spentPaise - budgetPaise : 0,
    percentUsed: budgetPaise > 0 ? Math.floor((spentPaise * 100) / budgetPaise) : 0,
  };
}

export type CategoryTotals = Partial<Record<Category, number>>;

/** Category with the highest spending; ties go to the one listed first. Null when nothing is spent. */
export function topCategory(totals: CategoryTotals): { category: Category; paise: number } | null {
  let best: { category: Category; paise: number } | null = null;
  for (const category of CATEGORIES) {
    const paise = totals[category] ?? 0;
    if (paise > 0 && (best === null || paise > best.paise)) best = { category, paise };
  }
  return best;
}
