"use client";
import { useSyncExternalStore } from "react";
import type { CartLine } from "@/types";

interface CartState { lines: CartLine[]; coupon: string | null }
const KEY = "jm-cart";
const EMPTY: CartState = { lines: [], coupon: null };
const MAX = 20;
const listeners = new Set<() => void>();
let state: CartState | undefined;

function read(): CartState {
  if (state) return state;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    state = Array.isArray(raw?.lines)
      ? { lines: raw.lines.filter((l: CartLine) => typeof l?.variantId === "string" && l.quantity > 0), coupon: typeof raw.coupon === "string" ? raw.coupon : null }
      : EMPTY;
  } catch {
    state = EMPTY;
  }
  return state;
}
function write(next: CartState) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep the cart in memory */ }
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const sync = (e: StorageEvent) => { if (e.key === KEY) { state = undefined; listener(); } };
  window.addEventListener("storage", sync);
  return () => { listeners.delete(listener); window.removeEventListener("storage", sync); };
}

/** Only variant ids and quantities are stored. Prices are always requested from the server. */
export const cart = {
  add(variantId: string, quantity = 1) {
    const { lines, coupon } = read();
    const existing = lines.find((l) => l.variantId === variantId);
    write({ coupon, lines: existing ? lines.map((l) => (l === existing ? { ...l, quantity: Math.min(MAX, l.quantity + quantity) } : l)) : [...lines, { variantId, quantity }] });
  },
  setQuantity(variantId: string, quantity: number) {
    const s = read();
    write({ ...s, lines: s.lines.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.max(1, Math.min(MAX, quantity)) } : l)) });
  },
  /** Swaps a plan option in place and merges when the target is already in the cart. */
  replace(from: string, to: string) {
    const s = read();
    const target = s.lines.find((l) => l.variantId === to);
    const moving = s.lines.find((l) => l.variantId === from);
    if (!moving || from === to) return;
    write({ ...s, lines: target
      ? s.lines.filter((l) => l !== moving).map((l) => (l === target ? { ...l, quantity: Math.min(MAX, l.quantity + moving.quantity) } : l))
      : s.lines.map((l) => (l === moving ? { ...l, variantId: to } : l)) });
  },
  remove(...ids: string[]) { const s = read(); write({ ...s, lines: s.lines.filter((l) => !ids.includes(l.variantId)) }); },
  setCoupon(coupon: string | null) { write({ ...read(), coupon }); },
  clear() { write(EMPTY); },
};

/** `ready` is false during SSR and hydration, so the server never renders a wrong count. */
export function useCart() {
  const current = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  return { ...current, ready, count: current.lines.reduce((n, l) => n + l.quantity, 0) };
}
