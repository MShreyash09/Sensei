"use client";

import { useEffect, useRef, useState } from "react";

import {
  Avatar,
  DEFAULT_LOOKS,
  SKIN_TONES,
  type AvatarStyle,
  type Look,
} from "@/components/avatar";
import { VoiceControls, useVoice } from "@/components/voice";
import { MODEL_OPTIONS } from "@/lib/models";
import { keyProvider, setUserKey, useUserKey } from "@/lib/user-key";
import { DAILY_SEARCH_LIMIT } from "@/lib/search-quota";

/** Each theme restyles Sensei and every answer, not just the avatar. */
const STYLES: { id: AvatarStyle; name: string; about: string }[] = [
  {
    id: "anime",
    name: "Anime 神",
    about: "Manga panels, ink and impact frames",
  },
  {
    id: "professional",
    name: "Professional",
    about: "Clean chat with cards and tabs",
  },
  {
    id: "creative",
    name: "Creative",
    about: "A cozy study room with polaroids",
  },
];

const section = "grid gap-3 border-t-2 border-black pt-4";
const heading = "text-xs font-black uppercase tracking-widest";

type ModelProps = { model: string; onModelChange: (id: string) => void };

/** Sidebar footer button that opens Settings: AI model, character, theme, look, voice and effects. */
export function SettingsButton(models: ModelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The free-tier note's "Add your key" opens this dialog too.
  useEffect(() => {
    const open = () => dialog.current?.showModal();
    window.addEventListener("sensei-open-settings", open);
    return () => window.removeEventListener("sensei-open-settings", open);
  }, []);
  return (
    <>
      <button
        type="button"
        aria-label="Settings"
        title="Settings"
        onClick={() => dialog.current?.showModal()}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm font-semibold hover:opacity-80"
      >
        <span aria-hidden>⚙</span>
        <span className="sensei-settings-label">Settings</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="settings-title"
        // Click on the backdrop closes it.
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto [color-scheme:light] max-h-[90dvh] w-[min(820px,94vw)] overflow-y-auto rounded-md border-[3px] border-black bg-white p-0 text-black shadow-[6px_6px_0_#000] backdrop:bg-black/50"
      >
        <SettingsPanel {...models} onClose={() => dialog.current?.close()} />
      </dialog>
    </>
  );
}

function SettingsPanel({
  onClose,
  model,
  onModelChange,
}: ModelProps & { onClose: () => void }) {
  const v = useVoice();
  const look = v.looks[v.avatar];
  const setLook = (patch: Partial<Look>) =>
    v.set({ looks: { ...v.looks, [v.avatar]: { ...look, ...patch } } });

  return (
    <div className="grid gap-6 p-6 text-sm md:grid-cols-[220px_1fr]">
      <header className="flex items-center justify-between md:col-span-2">
        <h2 id="settings-title" className="text-xl font-black">
          Settings
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="px-2 text-2xl leading-none"
        >
          ×
        </button>
      </header>

      {/* Live preview: test the voice and watch him talk */}
      <aside className="flex flex-col items-center gap-3 md:sticky md:top-0 md:self-start">
        <Avatar
          variant={v.avatar}
          look={look}
          speaking={v.speakingId === "settings"}
          word={v.word}
          wordMs={v.wordMs}
          size={200}
          label="Avatar preview"
        />
        <p className="text-center text-xs text-neutral-600">
          Press ▶ Test voice to see him talk.
        </p>
      </aside>

      <div className="grid gap-5">
        <section className="grid gap-3">
          <h3 className={heading}>Character</h3>
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed="true"
              className="rounded border-2 border-black bg-black px-3 py-1 font-bold text-white"
            >
              Male
            </button>
            <button
              type="button"
              disabled
              className="cursor-not-allowed rounded border-2 border-neutral-300 px-3 py-1 text-neutral-400"
            >
              Female · soon
            </button>
          </div>
        </section>

        <section className={section}>
          <h3 className={heading}>Theme</h3>
          <div className="grid grid-cols-3 gap-2">
            {STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={v.avatar === s.id}
                onClick={() => v.set({ avatar: s.id })}
                className={`flex flex-col items-center gap-1 rounded border-2 p-2 font-semibold ${
                  v.avatar === s.id
                    ? "border-black bg-neutral-100 shadow-[3px_3px_0_#000]"
                    : "border-neutral-300"
                }`}
              >
                <Avatar
                  variant={s.id}
                  look={v.looks[s.id]}
                  speaking={false}
                  size={64}
                />
                {s.name}
                <span className="text-center text-[11px] font-normal leading-tight text-neutral-600">
                  {s.about}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className={section}>
          <div className="flex items-center justify-between">
            <h3 className={heading}>
              Look · {STYLES.find((s) => s.id === v.avatar)?.name}
            </h3>
            <button
              type="button"
              className="text-xs underline"
              onClick={() => setLook(DEFAULT_LOOKS[v.avatar])}
            >
              Reset
            </button>
          </div>
          <fieldset className="grid gap-1">
            <legend className="mb-1">Skin tone</legend>
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Skin tone ${c}`}
                  aria-pressed={look.skin === c}
                  onClick={() => setLook({ skin: c })}
                  className={`size-8 rounded-full border-2 ${look.skin === c ? "border-black ring-2 ring-black ring-offset-2" : "border-neutral-300"}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ["hair", "Hair"],
                ["eyes", "Eyes"],
                ["outfit", "Outfit"],
              ] as const
            ).map(([key, name]) => (
              <label key={key} className="grid gap-1">
                {name}
                <input
                  type="color"
                  value={look[key]}
                  onChange={(e) => setLook({ [key]: e.target.value })}
                  className="h-9 w-full cursor-pointer rounded border-2 border-black bg-white"
                />
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={look.glasses}
              onChange={(e) => setLook({ glasses: e.target.checked })}
            />
            Glasses
          </label>
        </section>

        <section className={section}>
          <h3 className={heading}>AI model</h3>
          <select
            aria-label="AI model"
            value={model}
            onChange={(e) => onModelChange(e.target.value)}
            className="w-full rounded border-2 border-black bg-white px-2 py-1 text-sm text-black"
          >
            {[...new Set(MODEL_OPTIONS.map((m) => m.group))].map((group) => (
              <optgroup key={group} label={group}>
                {MODEL_OPTIONS.filter((m) => m.group === group).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.badge ? ` · ${m.badge}` : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </section>

        <ApiKeySection />

        <section className={section}>
          <h3 className={heading}>Voice & language</h3>
          <VoiceControls testId="settings" />
        </section>
      </div>
    </div>
  );
}

/** The visitor's own key: kept in this browser only, sent with each request, never stored on the server. */
function ApiKeySection() {
  const saved = useUserKey();
  const [draft, setDraft] = useState("");
  const provider = keyProvider(draft.trim());
  const savedProvider = keyProvider(saved);
  return (
    <section className={section}>
      <h3 className={heading}>Your API key</h3>
      <p className="text-xs leading-relaxed text-neutral-700">
        Free demo: each browser gets {DAILY_SEARCH_LIMIT} search-enabled answers per day. Starter lessons are free. Add your own key to keep going. An <b>OpenUI Gateway</b> key
        (free at{" "}
        <a
          className="underline"
          href="https://console.thesys.dev/keys"
          target="_blank"
          rel="noreferrer"
        >
          console.thesys.dev
        </a>
        ) brings pictures to every answer. An <b>OpenAI, Anthropic or Google</b>{" "}
        key runs answers on your account and uses the daily demo allowance for search. Your key stays in
        this browser and is never saved on our server.
      </p>
      {saved ? (
        <div className="flex items-center justify-between gap-2 rounded border-2 border-black bg-neutral-100 px-3 py-2">
          <span>
            Using your <b>{savedProvider}</b> key ····{saved.slice(-4)}
          </span>
          <button
            type="button"
            className="text-xs font-bold underline"
            onClick={() => setUserKey("")}
          >
            Remove
          </button>
        </div>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!provider) return;
            setUserKey(draft.trim());
            setDraft("");
          }}
        >
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            aria-label="Your API key"
            placeholder="sk-th-…, sk-…, sk-ant-… or AIza…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="min-w-0 flex-1 rounded border-2 border-black bg-white px-2 py-1 text-sm text-black"
          />
          <button
            type="submit"
            disabled={!provider}
            className="rounded border-2 border-black bg-black px-3 py-1 text-sm font-bold text-white disabled:opacity-40"
          >
            Save
          </button>
        </form>
      )}
      {!saved && draft.trim() && (
        <p className="text-xs text-neutral-700">
          {provider
            ? `Looks like an ${provider} key.`
            : "That doesn't look like a supported key yet."}
        </p>
      )}
    </section>
  );
}
