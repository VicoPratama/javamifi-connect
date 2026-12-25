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
    <button type="button" onClick={toggle} aria-label="Switch between light and dark theme" className={cn("relative flex h-10 w-18 shrink-0 items-center rounded-full border bg-surface-2 p-1", className)}>
      <span aria-hidden className="absolute left-1 size-8 rounded-full bg-primary transition-transform duration-200 ease-out-soft dark:translate-x-[30px]" />
      <Sun aria-hidden className="relative z-10 mx-auto size-4 text-white dark:text-fg-3" />
      <Moon aria-hidden className="relative z-10 mx-auto size-4 text-fg-3 dark:text-yellow" />
    </button>
  );
}
