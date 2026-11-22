import { MatchedFoodItem } from "@/lib/ai/types";

interface ItemListProps {
  items: MatchedFoodItem[];
  onEditItem: (index: number) => void;
}

/**
 * Item List Card (UI Design Spec 5.7)
 * - card background, 24px radius, 6px vertical / 16px horizontal padding
 * - Rows divided by 1px track divider
 * - Left: item name (15px, 500) over grams (12px, muted)
 * - Right: kcal (15px bold) and Edit button (min 44px touch target, 1px ink border)
 */
export function ItemList({ items, onEditItem }: ItemListProps) {
  return (
    <div className="rounded-[24px] bg-card p-[6px_20px] shadow-xs">
      <div className="divide-y divide-track">
        {items.map((item, index) => (
          <div
            key={index}
            className="flex items-center justify-between py-[14px]"
          >
            {/* Left: Food name (16px weight 500) & grams (12px muted) */}
            <div className="flex flex-col">
              <span className="text-[16px] font-medium text-ink">
                {item.name}
              </span>
              <span className="text-[12px] font-normal text-muted">
                {item.grams} g
              </span>
            </div>

            {/* Right: kcal (16px bold) & Edit Button */}
            <div className="flex items-center gap-3">
              <span className="text-[16px] font-bold text-ink">
                {item.kcal} kcal
              </span>

              <button
                type="button"
                onClick={() => onEditItem(index)}
                aria-label={`Edit portion for ${item.name}`}
                className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-ink bg-transparent px-4 text-[14px] font-normal text-ink transition-colors hover:bg-ink hover:text-bg active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
              >
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
