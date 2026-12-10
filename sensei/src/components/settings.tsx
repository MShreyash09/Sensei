"use client";

import { useRef } from "react";

import { Avatar, DEFAULT_LOOKS, SKIN_TONES, type AvatarStyle, type Look } from "@/components/avatar";
import { VoiceControls, useVoice } from "@/components/voice";

/** Each theme restyles Sensei and every answer, not just the avatar. */
const STYLES: { id: AvatarStyle; name: string; about: string }[] = [
  { id: "anime", name: "Anime 神", about: "Manga panels, ink and impact frames" },
  { id: "professional", name: "Professional", about: "Clean chat with cards and tabs" },
  { id: "creative", name: "Creative", about: "A cozy study room with polaroids" },
];

const section = "grid gap-3 border-t-2 border-black pt-4";
const heading = "text-xs font-black uppercase tracking-widest";

/** Sidebar footer button that opens Settings: character, style, look, voice and effects. */
export function SettingsButton() {
  const dialog = useRef<HTMLDialogElement>(null);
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
        className="m-auto max-h-[90dvh] w-[min(820px,94vw)] overflow-y-auto rounded-md border-[3px] border-black bg-white p-0 text-black shadow-[6px_6px_0_#000] backdrop:bg-black/50"
      >
        <SettingsPanel onClose={() => dialog.current?.close()} />
      </dialog>
    </>
  );
}

function SettingsPanel({ onClose }: { onClose: () => void }) {
  const v = useVoice();
  const look = v.looks[v.avatar];
  const setLook = (patch: Partial<Look>) => v.set({ looks: { ...v.looks, [v.avatar]: { ...look, ...patch } } });

  return (
    <div className="grid gap-6 p-6 text-sm md:grid-cols-[220px_1fr]">
      <header className="flex items-center justify-between md:col-span-2">
        <h2 id="settings-title" className="text-xl font-black">
          Settings
        </h2>
        <button type="button" onClick={onClose} aria-label="Close settings" className="px-2 text-2xl leading-none">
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
        <p className="text-center text-xs text-neutral-600">Press ▶ Test voice to see him talk.</p>
      </aside>

      <div className="grid gap-5">
        <section className="grid gap-3">
          <h3 className={heading}>Character</h3>
          <div className="flex gap-2">
            <button type="button" aria-pressed="true" className="rounded border-2 border-black bg-black px-3 py-1 font-bold text-white">
              Male
            </button>
            <button type="button" disabled className="cursor-not-allowed rounded border-2 border-neutral-300 px-3 py-1 text-neutral-400">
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
                  v.avatar === s.id ? "border-black bg-neutral-100 shadow-[3px_3px_0_#000]" : "border-neutral-300"
                }`}
              >
                <Avatar variant={s.id} look={v.looks[s.id]} speaking={false} size={64} />
                {s.name}
                <span className="text-center text-[11px] font-normal leading-tight text-neutral-600">{s.about}</span>
              </button>
            ))}
          </div>
        </section>

        <section className={section}>
          <div className="flex items-center justify-between">
            <h3 className={heading}>Look · {STYLES.find((s) => s.id === v.avatar)?.name}</h3>
            <button type="button" className="text-xs underline" onClick={() => setLook(DEFAULT_LOOKS[v.avatar])}>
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
            <input type="checkbox" checked={look.glasses} onChange={(e) => setLook({ glasses: e.target.checked })} />
            Glasses
          </label>
        </section>

        <section className={section}>
          <h3 className={heading}>Voice & effects</h3>
          <VoiceControls testId="settings" />
        </section>
      </div>
    </div>
  );
}
