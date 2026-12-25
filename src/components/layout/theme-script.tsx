"use client";
import { useServerInsertedHTML } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

const script = `(function(){try{var s=localStorage.getItem("jm-theme"),d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

function applyTheme() {
  try {
    const stored = localStorage.getItem("jm-theme");
    document.documentElement.classList.toggle("dark", stored ? stored === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  } catch { /* storage is blocked: keep the light theme */ }
}

/** Applies the stored theme before the first paint. Only the server's HTML carries the script, because React never runs one it renders in the browser. */
export function ThemeScript() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: script }} />;
  });
  // A "not found" page makes React rebuild <html>, which drops the class the script had set.
  useLayoutEffect(applyTheme, []);
  return null;
}
