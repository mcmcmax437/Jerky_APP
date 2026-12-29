"use client";

import { useState, type ReactNode } from "react";
import type { Dictionary } from "@/lib/i18n/types";

type Tab = "description" | "ingredients" | "nutrition" | "reviews";

export function ProductTabs({
  dict,
  profile,
  name,
  reviewCount,
  averageRating,
  reviews,
  initialTab = "description",
}: {
  dict: Dictionary;
  profile: string;
  name: string;
  reviewCount: number;
  averageRating: number | null;
  /** Server-rendered reviews and review form. */
  reviews: ReactNode;
  initialTab?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const tabs: { id: Tab; label: string }[] = [
    { id: "description", label: dict.product.tabDescription },
    { id: "ingredients", label: dict.product.tabIngredients },
    { id: "nutrition", label: dict.product.tabNutrition },
    { id: "reviews", label: reviewCount > 0 ? `${dict.product.reviewsTitle} (${reviewCount})` : dict.product.reviewsTitle },
  ];

  return (
    <div>
      <div role="tablist" aria-label={name} className="flex gap-6 overflow-x-auto border-b border-bone/12">
        {tabs.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={`shrink-0 border-b-2 py-3 text-[15px] ${
                selected ? "border-copper text-bone" : "border-transparent text-ash"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="pt-8" role="tabpanel">
        {tab === "description" ? (
          <p className="max-w-2xl text-lg leading-relaxed">{profile}</p>
        ) : null}
        {tab === "ingredients" ? (
          <div className="grid max-w-2xl gap-8">
            <p className="text-lg leading-relaxed text-ash">{dict.product.ingredientsBody}</p>
            <div>
              <h2 className="font-display text-[28px] leading-none font-medium">{dict.product.storageTitle}</h2>
              <p className="mt-3 text-lg leading-relaxed text-ash">{dict.product.storageBody}</p>
            </div>
          </div>
        ) : null}
        {tab === "nutrition" ? <p className="max-w-2xl text-lg leading-relaxed text-ash">{dict.product.nutritionBody}</p> : null}
        {tab === "reviews" ? (
          <div className="grid gap-6">
            {reviewCount > 0 ? (
              <p className="text-lg tabular-nums">
                {averageRating?.toFixed(1)} / 5 · {reviewCount}
              </p>
            ) : null}
            {reviews}
          </div>
        ) : null}
      </div>
    </div>
  );
}
