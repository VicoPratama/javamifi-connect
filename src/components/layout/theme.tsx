"use client";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

function toggle() {
  const dark = document.documentElement.classList.toggle("dark");
  try { localStorage.setItem("jm-theme", dark ? "dark" : "light"); } catch { /* the choice lasts for this page only */ }
}

/** State is drawn with CSS from the html class, so server and client markup always match. */
export function ThemeToggle({ className }: { className?: string }) {
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark theme" className={cn("grid size-10 shrink-0 place-items-center rounded-md text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg", className)}>
      <Moon aria-hidden className="size-5 dark:hidden" />
      <Sun aria-hidden className="hidden size-5 dark:block" />
    </button>
  );
}
