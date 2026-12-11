# 師 Sensei

**Ask anything. Get an answer you actually remember.**

Sensei is an AI tutor that answers with an interface, not a wall of text. Each question comes back as a short visual lesson: a title, a one-line hook from Sensei, illustrated panels that explain one idea at a time, a notebook for the deep detail, the key takeaway, and follow-up questions you can ask with one click. Sensei can also read the answer aloud, with lip sync, in 20 languages.

Built for the [Burn The Chat](https://www.burnthechat.com) buildathon (Application track) with [OpenUI](https://www.openui.com) and [Kami UI](https://kamiui.me).

## Three themes, one tutor

Pick a theme in **Settings**. The same answer is drawn in a different visual language:

| Theme | Look | Made for |
|---|---|---|
| **Anime 神** | Manga chapter: hanko title stamp, speech bubbles, inked panels with real pictures, impact frame on the takeaway, hold-to-charge follow-up buttons | Anime fans, and anyone who learns best from stories |
| **Professional** | Clean everyday chat: numbered step cards, tabbed notes, a callout for the takeaway, suggestion chips | Students, developers, work use |
| **Creative** | An old-world travel journal over a painted town: postcards you flip to read, a leather journal, a wax-sealed letter, ticket-stub follow-ups. The sky follows your clock, and dark mode turns it to night | People who want learning to feel like a place |

## Features

- **Generative UI answers.** The model writes [OpenUI Lang](https://www.openui.com/docs), and the browser renders it with Sensei's component library while it streams.
- **Real pictures.** Sensei runs an image search before drawing the panels, so they show the actual thing you asked about.
- **Short and long answers.** Simple questions get panels only. Detailed ones (how-tos, comparisons, code) keep the gist in at most 6 panels and move the depth into a tabbed notebook.
- **Voice and languages.** Answers in 20 languages, including Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Urdu, Japanese, Korean, Chinese and Arabic. Sensei reads them aloud with the browser's own voices, and his mouth moves word by word.
- **Your avatar.** A browser-drawn character for each theme, with skin, hair, eye and outfit colours and glasses you can change in Settings.
- **Comfort settings.** Turn off impact flashes, change the voice, speed and pitch, or switch the model.
- **Free to try.** The starter questions replay ready-made answers (no model call). Each browser gets five search-enabled answers per UTC day. Visitors can add their own key to keep going.

## How it works

```
Browser (Next.js + OpenUI AgentInterface)
  │  question + model + language + theme (+ visitor key)
  ▼
/api/chat  ──►  OpenUI Gateway (or the visitor's provider)  ──►  OpenUI Lang stream
  │                 └─ image_search / web_search tools
  ▼
Renderer draws Sensei's components while the answer streams
```

- `src/lib/library.tsx` defines the components the model can use (`ChapterTitle`, `SenseiSays`, `MangaPage`, `Notebook`, `KeyTakeaway`, `QuestButton`) on top of OpenUI's base library, plus Sensei's teaching rules. `npm run generate` turns it into `src/generated/spec.json`, which the server uses to build the system prompt.
- Each component renders in the chosen theme: `src/components/kami/` (Anime), `src/components/themes/professional.tsx` and `src/components/themes/creative.tsx`.
- `src/app/api/chat/route.ts` validates the request, picks the model, adds the theme and language rules, applies the free-search limit, and streams the answer back. Turns are saved to OpenUI Cloud, so chats reload from the sidebar.
- `src/components/voice.tsx` handles read-aloud and lip sync; `src/components/avatar.tsx` draws the avatars.

## Free tier and your own key

Sensei runs on OpenUI Gateway's free models, which have daily call limits, and on a free monthly search quota. To keep a public demo alive:

- Each browser gets **five search-enabled answers per UTC day**, each with up to one image search and one web search. After that, answers keep coming without pictures.
- The **starter questions** are always free: they replay answers saved in `src/lib/starter-answers.ts`.
- In **Settings → Your API key**, visitors can add their own key:
  - an **OpenUI Gateway** key (`sk-th-…`, free at [console.thesys.dev](https://console.thesys.dev/keys)) brings pictures back to every answer, on their own search quota;
  - an **OpenAI**, **Anthropic** or **Google** key runs answers on their own account, with search subject to the daily demo allowance.

The visitor's key stays in their browser. The server uses it for that one request and never stores or logs it.

## Run it locally

Requirements: Node.js 22+ and an OpenUI Gateway secret key.

```bash
npm install
```

Create a `.env` file in this folder:

```bash
THESYS_API_KEY=   # secret key (sk-th-…): run `npm run generate:apiKey` or create one at console.thesys.dev/keys
DEMO_USER_ID=     # any id, e.g. demo-user; chat history is saved under it
APP_ID=           # optional: keeps this app's chats apart from other apps on the same key
```

Then:

```bash
npm run dev       # http://localhost:3000 (also regenerates the component spec)
```

Other scripts:

| Script | What it does |
|---|---|
| `npm run generate` | Rebuilds `src/generated/spec.json` after you change `src/lib/library.tsx` |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript checks |
| `npm run deploy` | Deploy with the OpenUI CLI |

Open `/preview` (for example `/preview?theme=creative&sky=night`) to see a hand-written sample answer in any theme without an API key.

## Tech stack

Next.js 16 · React 19 · OpenUI (`@openuidev/react-ui`, `react-lang`, `lang-core`, `server`, `intelligent-ui-library`) · OpenUI Gateway · Vercel AI SDK · Motion · Tailwind CSS v4 · Zustand · Web Speech API

## Notes

- Sensei is an original character. The app doesn't use or imitate characters, names or designs from existing anime or manga.
- Pictures come from image search and belong to their owners.
- If you change the code with an AI coding agent, have it read [AGENTS.md](AGENTS.md) first.

## Credits

- Manga components from [Kami UI](https://kamiui.me), my anime-style React component library.
- Built on [OpenUI](https://www.openui.com) by Thesys.

## License

[MIT](LICENSE) © 2026 Shreyash Mandlapure
