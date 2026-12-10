"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { DEFAULT_LOOKS, type AvatarStyle, type Look } from "@/components/avatar";
import { DEFAULT_LANGUAGE, LANGUAGES, findLanguage, type LanguageCode } from "@/lib/languages";

type Settings = {
  on: boolean;
  lang: LanguageCode;
  voiceURI: string;
  rate: number;
  pitch: number;
  avatar: AvatarStyle;
  impact: boolean;
  /** The male preset's colours, per style. */
  looks: Record<AvatarStyle, Look>;
};

/** Voice settings (saved) + which bubble is talking right now (not saved). */
type Live = {
  /** Which avatar is talking right now. */
  speakingId: string;
  /** Words spoken so far in the current line, and how long the last one takes: drives the lip sync. */
  word: number;
  wordMs: number;
};

export const useVoice = create<Settings & Live & { set: (p: Partial<Settings>) => void }>()(
  persist(
    (set) => ({
      on: true,
      lang: DEFAULT_LANGUAGE,
      voiceURI: "",
      rate: 1,
      pitch: 1.1,
      avatar: "anime",
      impact: true,
      looks: DEFAULT_LOOKS,
      speakingId: "",
      word: 0,
      wordMs: 300,
      set,
    }),
    {
      name: "sensei-voice",
      // Loaded after mount (VoicePicker) so the server render matches the first client render.
      skipHydration: true,
      partialize: (s) => ({
        on: s.on,
        lang: s.lang,
        voiceURI: s.voiceURI,
        rate: s.rate,
        pitch: s.pitch,
        avatar: s.avatar,
        impact: s.impact,
        looks: s.looks,
      }),
      // Saved looks are merged over the defaults, so a style added later still gets its colours.
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<Settings>;
        return { ...current, ...s, looks: { ...current.looks, ...s.looks } };
      },
    },
  ),
);

const norm = (lang: string) => lang.replace("_", "-").toLowerCase();

/** The OS/browser voices for a language: exact locale first, then same base language (hi-IN → hi). */
function voicesFor(all: SpeechSynthesisVoice[], lang: string) {
  const exact = all.filter((v) => norm(v.lang) === norm(lang));
  const base = all.filter((v) => norm(v.lang).split("-")[0] === norm(lang).split("-")[0] && !exact.includes(v));
  return [...exact, ...base];
}

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const load = () => setVoices(speechSynthesis.getVoices());
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

// ponytail: browser speechSynthesis, free and offline-ish; Indian-language voices depend on the
// user's OS/browser (Chrome + Edge ship most). Swap for a cloud TTS if coverage matters.
// Chrome drops an utterance's events if nothing references it, so the mouth would never stop. Keep them here.
const live = new Set<SpeechSynthesisUtterance>();

/** Sentences, so no single utterance runs past Chrome's ~15 s cut-off. Covers Latin, Devanagari and CJK stops. */
const sentences = (text: string) =>
  text
    .match(/[^.!?।。！？]+[.!?।。！？]*\s*/g)
    ?.map((t) => t.trim())
    .filter(Boolean) ?? [text];

// ponytail: browser speechSynthesis, free and offline-ish; Indian-language voices depend on the
// user's OS/browser (Chrome + Edge ship most). Swap for a cloud TTS if coverage matters.
export function speak(text: string, id: string) {
  if (typeof speechSynthesis === "undefined" || !text.trim()) return;
  const s = useVoice.getState();
  const all = speechSynthesis.getVoices();
  const voice = all.find((v) => v.voiceURI === s.voiceURI) ?? voicesFor(all, s.lang)[0] ?? null;
  const parts = sentences(text);
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = s.lang;
    u.rate = s.rate;
    u.pitch = s.pitch;
    u.voice = voice;
    live.add(u);
    if (i === 0) u.onstart = () => useVoice.setState({ speakingId: id, word: 0 });
    u.onboundary = (e) => {
      if (e.name !== "word") return;
      // About 70 ms a character at normal speed, within sensible limits.
      const ms = Math.min(600, Math.max(160, ((e.charLength || 4) * 70) / u.rate));
      useVoice.setState((st) => ({ word: st.word + 1, wordMs: ms }));
    };
    u.onend = u.onerror = () => {
      live.delete(u);
      if (i === parts.length - 1 || !live.size) useVoice.setState((st) => (st.speakingId === id ? { speakingId: "", word: 0 } : {}));
    };
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  live.clear();
  useVoice.setState({ speakingId: "", word: 0 });
}

const field = "w-full rounded border-2 border-black bg-white px-2 py-1 text-sm text-black";

/** Header shortcut: language, voice and effects in a small popover. */
export function VoicePicker() {
  const v = useVoice();
  const lang = findLanguage(v.lang) ?? LANGUAGES[0];

  useEffect(() => {
    useVoice.persist.rehydrate();
  }, []);

  return (
    <details className="relative">
      <summary
        className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2 py-1 text-sm font-semibold hover:opacity-80"
        title="Language, voice and effects"
      >
        {v.on ? "🔊" : "🔇"} {lang.label}
      </summary>
      <div className="absolute left-0 z-50 mt-2 grid w-72 gap-3 rounded-md border-[3px] border-black bg-white p-4 text-sm text-black shadow-[4px_4px_0_#000]">
        <VoiceControls showAvatar />
      </div>
    </details>
  );
}

/** Read-aloud, effects, (optionally) avatar style, language, voice, speed and pitch. */
export function VoiceControls({ showAvatar = false, testId = "test" }: { showAvatar?: boolean; testId?: string }) {
  const v = useVoice();
  const voices = useVoices();
  const options = voicesFor(voices, v.lang);
  const lang = findLanguage(v.lang) ?? LANGUAGES[0];

  return (
    <>
      <label className="flex items-center gap-2 font-semibold">
        <input
          type="checkbox"
          checked={v.on}
          onChange={(e) => (e.target.checked ? v.set({ on: true }) : (stopSpeaking(), v.set({ on: false })))}
        />
        Read answers aloud
      </label>

      <label className="flex items-center gap-2 font-semibold">
        <input type="checkbox" checked={v.impact} onChange={(e) => v.set({ impact: e.target.checked })} />
        Impact flashes (turn off if flashing bothers you)
      </label>

      {showAvatar && (
        <label className="grid gap-1">
          Avatar
          <select className={field} value={v.avatar} onChange={(e) => v.set({ avatar: e.target.value as AvatarStyle })}>
            <option value="anime">Anime 神</option>
            <option value="professional">Professional</option>
            <option value="creative">Creative</option>
          </select>
        </label>
      )}

      <label className="grid gap-1">
        Language (answers + voice)
        <select className={field} value={v.lang} onChange={(e) => v.set({ lang: e.target.value as LanguageCode, voiceURI: "" })}>
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </label>

      <label className="grid gap-1">
        Voice
        <select className={field} value={v.voiceURI} onChange={(e) => v.set({ voiceURI: e.target.value })}>
          <option value="">{options.length ? "Auto" : "Auto (no voice installed for this language)"}</option>
          {options.map((o) => (
            <option key={o.voiceURI} value={o.voiceURI}>
              {o.name}
            </option>
          ))}
        </select>
      </label>

      <label className="grid gap-1">
        Speed {v.rate.toFixed(1)}×
        <input type="range" min={0.5} max={2} step={0.1} value={v.rate} onChange={(e) => v.set({ rate: +e.target.value })} />
      </label>

      <label className="grid gap-1">
        Pitch {v.pitch.toFixed(1)}
        <input type="range" min={0.5} max={2} step={0.1} value={v.pitch} onChange={(e) => v.set({ pitch: +e.target.value })} />
      </label>

      <button
        type="button"
        className="rounded border-2 border-black bg-black px-3 py-1 font-bold text-white"
        onClick={() => (stopSpeaking(), speak(lang.hello, testId))}
      >
        ▶ Test voice
      </button>
    </>
  );
}
