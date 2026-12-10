"use client";

import { useSyncExternalStore } from "react";

/**
 * A visitor's own API key, kept only in their browser (localStorage) and sent with each chat request.
 * The server uses it for that request and never stores it.
 */
const STORAGE_KEY = "sensei-api-key";
const CHANGED = "sensei-api-key-changed";

const read = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
};

const subscribe = (cb: () => void) => {
  window.addEventListener(CHANGED, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CHANGED, cb);
    window.removeEventListener("storage", cb);
  };
};

export const useUserKey = () => useSyncExternalStore(subscribe, read, () => "");

export function setUserKey(key: string) {
  try {
    if (key) localStorage.setItem(STORAGE_KEY, key);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked (private mode): the key just isn't remembered.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Which service a key belongs to, from its prefix (the server checks it again). */
export function keyProvider(key: string): string | null {
  if (key.startsWith("sk-th-")) return "OpenUI Gateway";
  if (key.startsWith("sk-ant-")) return "Anthropic";
  if (key.startsWith("AIza")) return "Google";
  if (key.startsWith("sk-")) return "OpenAI";
  return null;
}

// The server sets this cookie once a device has had its free answer with pictures and web search.
const usedFree = () => document.cookie.includes("sensei_free_search=used");
const everyFewSeconds = (cb: () => void) => {
  const t = setInterval(cb, 2000);
  return () => clearInterval(t);
};

/** Whether this device has spent its free picture and web search. */
export const useFreeSearchUsed = () =>
  useSyncExternalStore(everyFewSeconds, usedFree, () => false);

/** Opens the Settings dialog from anywhere (the free-tier note's button). */
export const openSettings = () =>
  window.dispatchEvent(new Event("sensei-open-settings"));
