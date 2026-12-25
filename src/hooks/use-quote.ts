"use client";
import { useCallback, useEffect, useState } from "react";
import { api, messageOf } from "@/lib/api-client";
import type { Quote } from "@/types";
import { cart, useCart } from "./use-cart";

/** Server-priced view of the cart. Keeps the last quote on screen while a new one loads. */
export function useQuote() {
  const { lines, coupon, ready } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answered, setAnswered] = useState("");
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([lines, coupon, attempt]);

  useEffect(() => {
    if (!ready || !lines.length) return;
    const controller = new AbortController();
    api<Quote>("/api/cart/quote", { body: { lines, coupon }, signal: controller.signal })
      .then((q) => {
        setQuote(q);
        setError(null);
        setAnswered(key);
        if (q.removed.length) cart.remove(...q.removed);
      })
      .catch((e) => { if (!controller.signal.aborted) { setError(messageOf(e)); setAnswered(key); } });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` covers lines, coupon and attempt
  }, [key, ready]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { quote: lines.length ? quote : null, error, retry, ready, isEmpty: ready && lines.length === 0, updating: ready && lines.length > 0 && answered !== key };
}
