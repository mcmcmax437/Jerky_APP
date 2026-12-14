"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { mutateIngredient } from "@/features/admin/ingredient-actions";
import type { IngredientItem } from "@/features/admin/recipe";
import type { Dictionary } from "@/lib/i18n/types";

const inputClass =
  "min-w-0 flex-1 rounded-lg border border-linen/10 bg-graphite px-3 py-2.5 text-base font-normal normal-case tracking-normal text-linen outline-none sm:py-2 sm:text-sm placeholder:normal-case placeholder:tracking-normal placeholder:text-linen/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber";

const iconButtonClass =
  "press shrink-0 cursor-pointer rounded-lg border border-linen/10 p-3 text-linen/70 sm:p-1.5 hover:text-linen focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber";

export function IngredientsMenu({
  items: initialItems,
  dict,
  onItemsChange,
}: {
  items: IngredientItem[];
  dict: Dictionary;
  onItemsChange?: (items: IngredientItem[]) => void;
}) {
  const copy = dict.admin.terminal.recipe;
  const [items, setItems] = useState<IngredientItem[]>(initialItems);
  const [error, setError] = useState<"fields" | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();
  const addRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onItemsChange?.(items);
  }, [items, onItemsChange]);

  const run = (intent: "add" | "rename" | "delete", data: { id?: string; name?: string }) => {
    const formData = new FormData();
    formData.set("intent", intent);
    if (data.id) formData.set("id", data.id);
    if (data.name !== undefined) formData.set("name", data.name);
    startTransition(async () => {
      const next = await mutateIngredient(formData);
      setItems(next.items);
      setError(next.error);
      setAddedId(next.addedId);
      if (next.error) return;
      if (intent === "add" && addRef.current) addRef.current.value = "";
      if (intent === "rename") setEditingId(null);
    });
  };

  const startEdit = (item: IngredientItem) => {
    setEditingId(item.id);
    setDraft(item.name);
  };

  return (
    <details
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary className="press w-fit cursor-pointer list-none rounded-lg border border-linen/15 px-4 py-2 text-sm font-medium text-linen">
        {copy.ingredients}
      </summary>
      <div className="fixed inset-x-3 bottom-3 z-[70] grid max-h-[75dvh] gap-3 rounded-xl border border-linen/10 bg-graphite p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:bottom-auto sm:z-30 sm:mt-2 sm:w-[min(22rem,calc(100vw-3rem))]">
        <div className="flex items-center justify-between sm:hidden">
          <span className="text-sm font-medium text-linen/70">{copy.ingredients}</span>
          <button
            type="button"
            aria-label={dict.cart.close}
            onClick={(event) => {
              const details = event.currentTarget.closest("details");
              if (details) details.open = false;
            }}
            className="grid h-10 w-10 place-items-center rounded-lg border border-linen/10 text-xl leading-none text-linen/70"
          >
            ×
          </button>
        </div>
        <ul className="grid max-h-[45dvh] gap-1 overflow-y-auto text-base sm:max-h-60 sm:text-sm">
          {items.length === 0 ? <li className="text-linen/55">—</li> : null}
          {items.map((item) => (
            <li
              key={item.id}
              className={`flex items-center gap-2 rounded-lg px-1 py-0.5 ${item.id === addedId ? "ingredient-in" : ""}`}
            >
              {editingId === item.id ? (
                <>
                  <input
                    autoFocus
                    value={draft}
                    maxLength={160}
                    aria-label={copy.ingredientName}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") run("rename", { id: item.id, name: draft });
                      if (event.key === "Escape") setEditingId(null);
                    }}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    aria-label={dict.admin.save}
                    disabled={pending}
                    onClick={() => run("rename", { id: item.id, name: draft })}
                    className={iconButtonClass}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4">
                      <path d="M5 10.5l3.2 3.2L15 6.8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    aria-label={copy.removeLine}
                    onClick={() => setEditingId(null)}
                    className={iconButtonClass}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4">
                      <path d="M6 6l8 8M14 6l-8 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => startEdit(item)} className="min-w-0 flex-1 truncate text-left">
                    {item.name}
                  </button>
                  <button type="button" aria-label={dict.admin.edit} onClick={() => startEdit(item)} className={iconButtonClass}>
                    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4">
                      <path d="M4 16h3l8-8-3-3-8 8v3z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    aria-label={copy.removeLine}
                    disabled={pending}
                    onClick={() => run("delete", { id: item.id })}
                    className={iconButtonClass}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4">
                      <path d="M4 6h12M8 6V4.5h4V6M6 6l.8 10h6.4L14 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <input
            ref={addRef}
            aria-label={copy.ingredientName}
            placeholder={copy.example.ingredient}
            maxLength={160}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                run("add", { name: event.currentTarget.value });
              }
            }}
            className={inputClass}
          />
          <button
            type="button"
            aria-label={copy.addIngredient}
            disabled={pending}
            onClick={() => run("add", { name: addRef.current?.value ?? "" })}
            className="press shrink-0 cursor-pointer rounded-lg bg-linen px-4 py-2.5 text-sm sm:px-3 sm:py-2 font-semibold text-graphite focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
          >
            +
          </button>
        </div>
        {error === "fields" ? <p className="text-xs text-danger">{dict.admin.errors.fields}</p> : null}
      </div>
    </details>
  );
}
