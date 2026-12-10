"use client";

import { usePersistedModel } from "@/hooks/use-persisted-model";
import { MODEL_OPTIONS } from "@/lib/models";
import { OPENUI_LOGO, STARTERS } from "@/lib/starters";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import { library } from "@/lib/library";
import { SettingsButton } from "@/components/settings";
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
  // The route returns the AI SDK's native UIMessage stream, so the browser
  // decodes it with the SDK's own adapter and message format.
  const llm = fetchLLM({
    url: "/api/chat",
    streamAdapter: vercelAIAdapter(),
    messageFormat: vercelAIMessageFormat,
    body: { model: selectedModel, language },
  });

  const storage = useOpenuiCloudStorage({
    token: "/api/frontend-token",
    apiBaseUrl: "https://api.thesys.dev",
    features: { artifact: false },
  });

  return (
    <ThemeProvider mode={mode}>
      <AgentInterface
        storage={storage}
        llm={llm}
        componentLibrary={library}
        logoUrl={OPENUI_LOGO}
        theme={{ mode }}
        starters={STARTERS}
      >
        <AgentInterface.SidebarHeader agentName="神 Sensei" />
        <AgentInterface.SidebarFooter>
          <SettingsButton />
          <AgentInterface.ThemeModeToggle mode={mode} onModeChange={setPreference} />
        </AgentInterface.SidebarFooter>
        <AgentInterface.MobileHeader
          agentName=""
          logo={
            <div className="flex items-center gap-1">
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
            <div className="flex items-center gap-1">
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
          image={<span style={{ fontSize: 72, fontWeight: 800, fontFamily: "'Shippori Mincho', serif" }}>師</span>}
          title="Ask anything. Sensei answers in manga."
          starterVariant="card"
          glowAnimation
        />
      </AgentInterface>
    </ThemeProvider>
  );
}
