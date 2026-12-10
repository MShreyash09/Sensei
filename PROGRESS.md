# Sensei: Burn The Chat buildathon progress

**Entry:** Application track · burnthechat.com · submissions close **Dec 20, 11:59 PM PT** · voting closes Dec 21 · winners Dec 22

**Idea:** Ask anything and the AI answers as a manga chapter, built with OpenUI plus my own Kami UI components (kamiui.me).

## How the contest is decided
- **Application prize (MacBook Pro M5 Max): only 1 winner.** Judges score these, 1–5 each, all weighted equally:
  - **Usefulness:** does it really help someone learn or decide something?
  - **Interface fit:** does the UI suit the answer better than text would?
  - **Polish:** smooth streaming, no broken renders, works on mobile, a clean demo.
- **Hottest Build (PS5 Pro):** most upvotes when voting closes Dec 21. One vote per person; fake votes get you disqualified.
- One build can win both.
- ✅ **Confirmed:** the submission can be updated until the deadline. Strategy: **ship tomorrow with a polished demo video**, then keep updating the app, video and description as we go.

## Product direction: 3 answer styles
Not everyone likes anime, so the user picks a **style** (switcher in the chat header). The same question gets answered in that style's components. This also helps with judging: a broader audience (usefulness), and the same idea proven in 3 visual languages (interface fit).

| Style | Library | Audience | Effort |
|---|---|---|---|
| **Anime** 神 | Kami UI: manga panels, speech bubbles, hanko stamp, impact frame, aura buttons | Anime fans, viral and shareable | Done (needs a visual check) |
| **Professional** | Modern everyday UI (cards, tables, charts, steps, badges), clean and minimal like shadcn | Students, devs, work use | Low: OpenUI's base library already has these; mostly prompt + theme |
| **Creative** | Abstract themes: gradient blobs, generative shapes, glass cards, kinetic type | Designers, people who want "wow" | Medium: build 4–5 new components |

**How it works:**
- `src/lib/styles/{anime,professional,creative}.tsx`, each exporting `library` + `promptOptions` (anime = today's `library.tsx`).
- `npm run generate` writes one spec per style (`src/generated/{style}.spec.json`).
- The chat sends `style` in the request body (like `model` today). `/api/chat` picks that spec's system prompt, and the browser renders with the matching library.
- Saved chats remember their style so old answers render correctly.

## Done (Dec 10)
- Scaffolded `sensei/` with `npx @openuidev/cli create`: Next.js 16 + Vercel AI SDK + OpenUI Gateway.
- Copied 6 Kami components into `sensei/src/components/kami/`: speech-bubble, manga-panel, kanji-stamp, speed-lines, impact-frame, aura-button.
- `sensei/src/lib/library.tsx` extends the OpenUI base library with:
  - `ChapterTitle(kanji, title, episode?)` → KanjiStamp
  - `SenseiSays(text, mood?)` → SpeechBubble + 師 avatar (types out after streaming ends)
  - `MangaPage(panels[], perRow?)` → MangaPanels
  - `KeyTakeaway(text, sfx?)` → SpeedLines + ImpactFrame (fires once when an answer finishes)
  - `QuestButton(label, question)` → AuraButton; hold it to ask the follow-up
  - Sensei persona rules in the prompt (chapter structure, no real anime characters or names)
- Rebranded the chat (title, welcome, starters) in `cloud-chat.tsx`, `starters.tsx` and `layout.tsx`.
- Added Tailwind v4 (utilities only, no preflight) for the Kami classes.
- `/preview` page shows a hand-written sample answer and needs no API key.
- ✅ typecheck, lint and production build all pass.
- ❌ Never run in a browser: **the C: drive is full** (dev server failed with "not enough space").

## Tomorrow (Dec 11): build + ship
**Goal:** a live URL, all 3 styles working, a polished 1-minute video, submitted and posted, all in one day.

**Morning: unblock + run**
1. Free several GB on C:. Move the project out of OneDrive (it syncs node_modules).
2. `cd sensei` → `npx @openuidev/cli@latest generate-api-key`
3. `npm run dev` → check `/preview`, then `/`. Fix any visual bugs (panels, bubbles, stamp, impact frame, dark mode, mobile).

**Midday: 3 styles**

4. Style switcher + per-style library/spec plumbing (see "How it works" above).
5. **Professional:** base library + a clean prompt (title, short summary, the right component for the data, follow-up buttons) + a neutral theme.
6. **Creative:** 4–5 abstract components (e.g. GradientHero, ShapeGrid, GlassCard, KineticHeadline, OrbitList) + prompt.
7. **Anime:** tune `senseiRules` until 5–10 test questions give consistent chapters.

**Afternoon: polish for judges**

8. Polish checklist: no broken or blank renders mid-stream, loader while streaming, works on mobile, starter questions that show each style's strengths, a page title, an OG image and a favicon.
9. `npm run deploy` → live Vercel URL.

**Evening: ship**

10. Record a **polished** demo of about 1 minute (Loom or unlisted YouTube). Script:
    - Hook (5s): "AI answers shouldn't be walls of text."
    - Ask one question in Anime (impact frame moment) → switch to Professional → switch to Creative.
    - End on a follow-up button continuing the chapter, then the URL plus "built with OpenUI + Kami UI".
11. Submit on burnthechat.com (name, one-line description, Application track, repo, video).
12. Post on X + LinkedIn tagging @openuidev, #kamiui, with a short screen-capture GIF and the live link.

## Next (Dec 12–20): update as we go
- Share-as-image button (save any answer as a PNG with the app URL) to drive organic upvotes.
- More components per style based on what testers ask.
- Extras: voice input (Kami `voice-command`), chapter transitions.
- Update the submission (video and description) whenever something notable ships. Post progress updates.
- Final video and a "v2" post around Dec 18–20.

## Notes
- Leaderboard (burnthechat.com/leaderboard) loads in the browser; check it manually.
- Avoid trademarked anime names (Sharingan, Bankai…) in the UI and video.
- The vendored Kami folder is excluded from lint (React Compiler strict rules).
