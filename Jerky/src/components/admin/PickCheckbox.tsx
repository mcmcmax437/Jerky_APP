"use client";

import { useSyncExternalStore } from "react";

function subscribe(query: string) {
  return (notify: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener("change", notify);
    return () => list.removeEventListener("change", notify);
  };
}

/**
 * A checkbox that belongs to a form elsewhere on the page and is drawn twice, once for phones
 * and once for wide screens. The copy that is not on screen is disabled, so only one is sent.
 */
export function PickCheckbox({
  form,
  name,
  value,
  label,
  defaultChecked,
  media,
  className,
}: {
  form: string;
  name: string;
  value: string;
  label: string;
  defaultChecked: boolean;
  media: string;
  className?: string;
}) {
  const shown = useSyncExternalStore(
    subscribe(media),
    () => window.matchMedia(media).matches,
    () => true,
  );
  return (
    <input
      type="checkbox"
      form={form}
      name={name}
      value={value}
      aria-label={label}
      defaultChecked={defaultChecked}
      disabled={!shown}
      className={className}
    />
  );
}
