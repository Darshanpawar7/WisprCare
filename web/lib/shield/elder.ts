"use client";
// What setup learned about this elder. Kept on the device (localStorage); nothing leaves the browser.
import { useSyncExternalStore } from "react";
import { LANGS, type Lang } from "./languages";
import type { Profile } from "./engine";
import { DEFAULT_VARIANTS, DEFAULT_WAKE, OLD_DEFAULT_WAKE } from "./wakeword";

export type Child = { name: string; phone: string };
export type Elder = {
  done: boolean; lang: Lang; profile: Profile; children: Child[];
  wake: string; variants: string[]; noisy: boolean; sample?: string; // the setup voice sample, as a data URL
};

export const NEW_ELDER: Elder = {
  done: false, lang: "hi", profile: "none", children: [{ name: "Nikhil", phone: "+91 90000 00001" }],
  wake: DEFAULT_WAKE, variants: DEFAULT_VARIANTS, noisy: false,
};

const KEY = "wisprcare.elder";
const EVENT = "wisprcare:elder";
let cache: { raw: string | null; value: Elder } = { raw: null, value: NEW_ELDER };

const PROFILE_KEYS = new Set<Profile>(["none", "blind", "hearing", "speech", "hands", "memory"]);

function decode(raw: string | null): Elder {
  if (!raw) return NEW_ELDER;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return NEW_ELDER;
    const saved = value as Record<string, unknown>;
    const children = Array.isArray(saved.children)
      ? saved.children
        .filter((child): child is Record<string, unknown> => !!child && typeof child === "object" && !Array.isArray(child))
        .filter((child) => typeof child.name === "string" && typeof child.phone === "string")
        .slice(0, 3)
        .map((child) => ({ name: (child.name as string).slice(0, 100), phone: (child.phone as string).slice(0, 40) }))
      : [...NEW_ELDER.children];
    const variants = Array.isArray(saved.variants)
      ? saved.variants.filter((variant): variant is string => typeof variant === "string").slice(0, 64)
      : [...DEFAULT_VARIANTS];
    const oldDefault = saved.wake === OLD_DEFAULT_WAKE;
    const sample = typeof saved.sample === "string" && saved.sample.startsWith("data:audio/") && saved.sample.length <= 1_000_000
      ? saved.sample
      : undefined;

    return {
      done: saved.done === true,
      lang: typeof saved.lang === "string" && LANGS.some((lang) => lang.code === saved.lang) ? saved.lang as Lang : NEW_ELDER.lang,
      profile: typeof saved.profile === "string" && PROFILE_KEYS.has(saved.profile as Profile) ? saved.profile as Profile : NEW_ELDER.profile,
      children,
      wake: !oldDefault && typeof saved.wake === "string" && saved.wake.trim().length > 0 && saved.wake.trim().length <= 100 ? saved.wake : DEFAULT_WAKE,
      variants: !oldDefault && variants.length ? variants : [...DEFAULT_VARIANTS],
      noisy: saved.noisy === true,
      sample,
    };
  } catch {
    return NEW_ELDER;
  }
}

function read(): Elder {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch {}
  if (raw === cache.raw) return cache.value;
  const value = decode(raw);
  cache = { raw, value };
  return value;
}

const subscribe = (cb: () => void) => {
  addEventListener(EVENT, cb);
  addEventListener("storage", cb);
  return () => { removeEventListener(EVENT, cb); removeEventListener("storage", cb); };
};

export const useElder = () => useSyncExternalStore(subscribe, read, () => NEW_ELDER);

export function saveElder(next: Elder) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  dispatchEvent(new Event(EVENT));
}
