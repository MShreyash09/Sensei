"use client";

import { useEffect, type CSSProperties } from "react";

import { usePersistedModel } from "@/hooks/use-persisted-model";
import { OPENUI_LOGO, STARTERS } from "@/lib/starters";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import { library } from "@/lib/library";
import { Avatar } from "@/components/avatar";
import { SettingsButton } from "@/components/settings";
import { Scene, useSky } from "@/components/themes/creative";
import { useVoice } from "@/components/voice";
import { openSettings, useFreeSearchUsed, useUserKey } from "@/lib/user-key";
import {
  AgentInterface,
  fetchLLM,
  useOpenuiCloudStorage,
  useThemeModePreference,
  vercelAIAdapter,
  vercelAIMessageFormat,
} from "@openuidev/react-ui";

export default function CloudChat() {
  // Follows the system theme until the footer toggle is first used, then
  // remembers the choice.
  const { setPreference, mode } = useThemeModePreference();
  const [selectedModel, setSelectedModel] = usePersistedModel();
  const language = useVoice((s) => s.lang);
  // Saved voice and theme settings load after mount, so the server render matches the first client render.
  useEffect(() => {
    useVoice.persist.rehydrate();
  }, []);
  const theme = useVoice((s) => s.avatar);
  const userKey = useUserKey();
  const freeUsed = useFreeSearchUsed();
  // The free-tier limit, said up front on the welcome screen and again once it's spent.
  const freeNote = userKey
    ? undefined
    : freeUsed
      ? "This device has used its free picture and web search. Answers keep coming without pictures; add your own API key in Settings for more."
      : "Free demo: because of free-tier limits, each device gets 1 answer with real pictures and web search. The starter examples are always free.";
  const look = useVoice((s) => s.looks[s.avatar]);
  const clockSky = useSky();
  // Creative is paper on a painted town: its pages stay light, and dark mode turns the sky to night instead.
  const creative = theme === "creative";
  const sky = creative && mode === "dark" ? "night" : clockSky;
  const uiMode = creative ? "light" : mode;
  // The route returns the AI SDK's native UIMessage stream, so the browser
  // decodes it with the SDK's own adapter and message format.
  const llm = fetchLLM({
    url: "/api/chat",
    streamAdapter: vercelAIAdapter(),
    messageFormat: vercelAIMessageFormat,
    body: { model: selectedModel, language, theme, userKey },
  });

  const storage = useOpenuiCloudStorage({
    token: "/api/frontend-token",
    apiBaseUrl: "https://api.thesys.dev",
    features: { artifact: false },
  });

  const welcome = {
    anime: {
      title: "Ask anything. Sensei answers in manga.",
      image: (
        <span
          style={{
            fontSize: 72,
            fontWeight: 800,
            fontFamily: "'Shippori Mincho', serif",
          }}
        >
          師
        </span>
      ),
    },
    professional: {
      title: "What would you like to learn today?",
      image: (
        <Avatar variant="professional" look={look} speaking={false} size={88} />
      ),
    },
    creative: {
      title: "Pull up a chair. What shall we explore?",
      image: (
        <Avatar variant="creative" look={look} speaking={false} size={88} />
      ),
    },
  }[theme];

  return (
    // The chosen theme, for theme-scoped styles in globals.css. `contents` keeps the chat's own layout.
    <div
      data-theme-style={theme}
      data-sky={sky}
      className="contents"
      // The free-tier note, shown small under the starters by globals.css.
      style={
        freeNote
          ? ({
              "--sensei-free-note": JSON.stringify(freeNote),
            } as CSSProperties)
          : undefined
      }
    >
      {theme === "creative" && <Scene sky={sky} />}
      <ThemeProvider mode={uiMode}>
        <AgentInterface
          storage={storage}
          llm={llm}
          componentLibrary={library}
          logoUrl={OPENUI_LOGO}
          theme={{ mode: uiMode }}
          starters={STARTERS}
        >
          <AgentInterface.SidebarHeader
            agentName={theme === "anime" ? "神 Sensei" : "Sensei"}
          />
          <AgentInterface.SidebarFooter>
            <SettingsButton
              model={selectedModel}
              onModelChange={setSelectedModel}
            />
            <AgentInterface.ThemeModeToggle
              mode={mode}
              onModeChange={setPreference}
            />
          </AgentInterface.SidebarFooter>
          {/* Model, language and voice live in Settings, so the headers stay clean. */}
          <AgentInterface.MobileHeader agentName="Sensei" />
          <AgentInterface.ThreadHeader
            showChatTitle={false}
            start={
              freeUsed && !userKey ? (
                <p className="sensei-free-note flex items-center gap-2 rounded-full border border-black/10 bg-white/90 px-3 py-1 text-xs text-neutral-800 shadow-sm">
                  <span>Free picture search used on this device</span>
                  <button
                    type="button"
                    onClick={openSettings}
                    className="font-semibold underline"
                  >
                    Add your key
                  </button>
                </p>
              ) : undefined
            }
          />
          <AgentInterface.Welcome
            image={welcome.image}
            title={welcome.title}
            starterVariant="card"
            glowAnimation
          />
        </AgentInterface>
      </ThemeProvider>
    </div>
  );
}
