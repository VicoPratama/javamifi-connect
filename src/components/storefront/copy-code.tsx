"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function CopyCode({ code, label = `Copy code ${code}` }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copying is blocked by your browser. Select the code and copy it.");
    }
  };
  return (
    <button type="button" onClick={copy} aria-label={copied ? "Copied" : label} className="num flex h-10 items-center gap-2 rounded-md border-2 border-dashed border-navy/50 px-3 text-sm font-bold transition-colors hover:border-navy focus-visible:outline-navy">
      {code}{copied ? <Check className="size-4" /> : <Copy className="size-4" />}
    </button>
  );
}
