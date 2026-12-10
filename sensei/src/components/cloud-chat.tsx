"use client";

import { usePersistedModel } from "@/hooks/use-persisted-model";
import { MODEL_OPTIONS } from "@/lib/models";
import { OPENUI_LOGO, STARTERS } from "@/lib/starters";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import { library } from "@/lib/library";
import { Avatar } from "@/components/avatar";
import { SettingsButton } from "@/components/settings";
import { Scene, useSky } from "@/components/themes/creative";
import { VoicePicker, useVoice } from "@/components/voice";
import {
  AgentInterface,
  fetchLLM,
  ModelSwitcher,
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
  const theme = useVoice((s) => s.avatar);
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
    body: { model: selectedModel, language, theme },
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
    <div data-theme-style={theme} data-sky={sky} className="contents">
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
            <SettingsButton />
            <AgentInterface.ThemeModeToggle
              mode={mode}
              onModeChange={setPreference}
            />
          </AgentInterface.SidebarFooter>
          <AgentInterface.MobileHeader
            agentName=""
            logo={
              <div className="sensei-header-tools flex items-center gap-1">
                <ModelSwitcher
                  models={MODEL_OPTIONS}
                  value={selectedModel}
                  onValueChange={setSelectedModel}
                />
                <VoicePicker />
              </div>
            }
          />
          <AgentInterface.ThreadHeader
            showChatTitle={false}
            start={
              <div className="sensei-header-tools flex items-center gap-1">
                <ModelSwitcher
                  models={MODEL_OPTIONS}
                  value={selectedModel}
                  onValueChange={setSelectedModel}
                />
                <VoicePicker />
              </div>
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
