"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { DEFAULT_LANGUAGE, LANGUAGES, findLanguage, type LanguageCode } from "@/lib/languages";

export type AvatarStyle = "anime" | "professional" | "creative";

type Settings = { on: boolean; lang: LanguageCode; voiceURI: string; rate: number; pitch: number; avatar: AvatarStyle; impact: boolean };

/** Voice settings (saved) + which bubble is talking right now (not saved). */
export const useVoice = create<Settings & { speakingId: string; set: (p: Partial<Settings>) => void }>()(
  persist(
    (set) => ({
      on: true,
      lang: DEFAULT_LANGUAGE,
      voiceURI: "",
      rate: 1,
      pitch: 1.1,
      avatar: "anime",
      impact: true,
      speakingId: "",
      set,
    }),
    {
      name: "sensei-voice",
      // Loaded after mount (VoicePicker) so the server render matches the first client render.
      skipHydration: true,
      partialize: (s) => ({ on: s.on, lang: s.lang, voiceURI: s.voiceURI, rate: s.rate, pitch: s.pitch, avatar: s.avatar, impact: s.impact }),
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
export function speak(text: string, id: string) {
  if (typeof speechSynthesis === "undefined" || !text.trim()) return;
  const s = useVoice.getState();
  const all = speechSynthesis.getVoices();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = s.lang;
  u.rate = s.rate;
  u.pitch = s.pitch;
  u.voice = all.find((v) => v.voiceURI === s.voiceURI) ?? voicesFor(all, s.lang)[0] ?? null;
  u.onstart = () => useVoice.setState({ speakingId: id });
  u.onend = u.onerror = () => useVoice.setState((st) => (st.speakingId === id ? { speakingId: "" } : {}));
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  useVoice.setState({ speakingId: "" });
}

const field = "w-full rounded border-2 border-black bg-white px-2 py-1 text-sm text-black";

/** Header control: avatar style, answer language, voice, speed and pitch. */
export function VoicePicker() {
  const v = useVoice();
  const voices = useVoices();
  const options = voicesFor(voices, v.lang);
  const lang = findLanguage(v.lang) ?? LANGUAGES[0];

  useEffect(() => {
    useVoice.persist.rehydrate();
  }, []);

  return (
    <details className="relative">
      <summary
        className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2 py-1 text-sm font-semibold hover:opacity-80"
        title="Settings: avatar, language, voice, effects"
      >
        {v.on ? "🔊" : "🔇"} {lang.label}
      </summary>
      <div className="absolute left-0 z-50 mt-2 grid w-72 gap-3 rounded-md border-[3px] border-black bg-white p-4 text-sm text-black shadow-[4px_4px_0_#000]">
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={v.on} onChange={(e) => (e.target.checked ? v.set({ on: true }) : (stopSpeaking(), v.set({ on: false })))} />
          Read answers aloud
        </label>

        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={v.impact} onChange={(e) => v.set({ impact: e.target.checked })} />
          Impact flashes (turn off if flashing bothers you)
        </label>

        <label className="grid gap-1">
          Avatar
          <select className={field} value={v.avatar} onChange={(e) => v.set({ avatar: e.target.value as AvatarStyle })}>
            <option value="anime">Anime 神</option>
            <option value="professional">Professional</option>
            <option value="creative">Creative</option>
          </select>
        </label>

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
          onClick={() => (stopSpeaking(), speak(lang.hello, "test"))}
        >
          ▶ Test voice
        </button>
      </div>
    </details>
  );
}
