import {
  Clapperboard,
  MoreHorizontal,
  Plane,
  ReceiptText,
  ShoppingBag,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/lib/expenses/schema";

export const CATEGORY_STYLE: Record<Category, { dot: string; icon: LucideIcon }> = {
  Food: { dot: "bg-cat-food", icon: Utensils },
  Travel: { dot: "bg-cat-travel", icon: Plane },
  Shopping: { dot: "bg-cat-shopping", icon: ShoppingBag },
  Bills: { dot: "bg-cat-bills", icon: ReceiptText },
  Entertainment: { dot: "bg-cat-entertainment", icon: Clapperboard },
  Others: { dot: "bg-cat-others", icon: MoreHorizontal },
};
