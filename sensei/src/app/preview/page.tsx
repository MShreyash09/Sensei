"use client";

import { useEffect, useState } from "react";
import { library } from "@/lib/library";
import { useVoice } from "@/components/voice";
import { Scene, useSky } from "@/components/themes/creative";
import type { AvatarStyle } from "@/components/avatar";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import { Renderer } from "@openuidev/react-lang";

// A hand-written Sensei answer: shows the components without an API key or model call.
const SAMPLE = `root = Col([title, hook, page, notes, takeaway, quests])
title = ChapterTitle("電気", "How Electricity Reaches Your Room", "第一話 · Episode 1")
hook = SenseiSays("Flip a switch and the lights come on instantly. But the power travelled hundreds of kilometres to get there!", "shout")
page = MangaPage([{simple: "A generator turns motion into electricity.", example: "A wind turbine spins a generator.", title: "The power plant", caption: "Spinning turbines push a magnet past copper coils. Moving magnetism makes electrons flow.", sfx: "RUMBLE", image: "https://picsum.photos/id/1018/640/400"}, {simple: "Higher voltage lets the grid use less current.", example: "Doubling voltage halves the current needed for the same power.", title: "Step up", caption: "Transformers raise the voltage very high so less energy is lost as heat on the long trip.", bubble: "Hold on tight!"}, {simple: "Power lines carry electricity between regions.", example: "A remote wind farm can supply a city.", title: "The long road", caption: "Transmission lines carry it across the country at hundreds of thousands of volts."}, {simple: "Local transformers lower the voltage for homes.", example: "A neighborhood transformer supplies nearby buildings.", title: "Into your room", caption: "Near your home the voltage steps back down to a safe level, then flows through your switch.", sfx: "CLICK"}, {title: "The substation", caption: "Substations switch, split and protect the flow so one fault never darkens a whole city.", bubble: "Routing power!"}, {title: "Poles and cables", caption: "Distribution lines branch down every street, like veins from an artery.", image: "https://picsum.photos/id/1036/640/400"}, {title: "The meter", caption: "Your meter counts every kilowatt-hour that crosses into your home.", sfx: "TICK"}, {title: "The breaker box", caption: "Breakers cut the current if a wire draws too much, before it overheats."}, {title: "The wall socket", caption: "Two slots, a push and a pull: alternating current flips direction fifty times a second.", bubble: "Plug in!"}, {title: "Light!", caption: "Electrons jostle through the bulb's filament or LED chip, and energy leaves as light.", sfx: "FLASH", image: "https://picsum.photos/id/1040/640/400"}])
notes = Notebook("Grid notes", [{tab: "Voltage", heading: "Why high voltage?", body: "Power lost as heat is **I²R**. Raise the voltage and the current drops:\\n\\n- 10× the voltage\\n- 1/100 the loss", keyPoint: "Higher voltage means less current, so far less heat is wasted."}, {tab: "AC vs DC", heading: "Why AC?", body: "Transformers only work with alternating current.\\n\\n| | AC | DC |\\n|---|---|---|\\n| Transformers | yes | no |", keyPoint: "AC won because transformers make voltage easy to change."}])
takeaway = KeyTakeaway("Electricity is a relay of pushed electrons, not a river of them.", "ZAP", {question: "Why raise transmission voltage?", options: ["Reduce heat loss", "Speed up electrons"], correctIndex: 0, explanation: "Higher voltage allows the same power to travel at lower current, reducing heat loss."})
quests = Row([QuestButton("Why AC not DC?", "Why does the grid use AC instead of DC?"), QuestButton("What is voltage?", "What is voltage, simply?")], 3)`;

/** /preview?theme=professional&mode=dark */
export default function Preview() {
  const sky = useSky();
  const theme = useVoice((s) => s.avatar);
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    useVoice.setState({
      avatar: (q.get("theme") as AvatarStyle) || "anime",
      on: false,
    });
    // Query params exist only in the browser, so they're read after mount (dev-only page).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q.get("mode") === "dark") setMode("dark");
    setReady(true);
  }, []);
  return (
    <ThemeProvider mode={mode}>
      {/* A container, so the manga book can break out of the 760px column to the page width (100cqw). */}
      <div data-sky={sky} style={{ containerType: "inline-size" }}>
        {theme === "creative" && <Scene sky={sky} />}
        <main
          data-theme-style={theme}
          data-sky={sky}
          style={{
            position: "relative",
            maxWidth: 760,
            margin: "0 auto",
            padding: 24,
            minHeight: "100vh",
            // The app's lamplit-paper glow at night (globals.css), mirrored here.
            boxShadow:
              theme === "creative" && sky === "night"
                ? "0 0 0 1px rgb(255 210 150 / 0.25), 0 0 90px rgb(255 160 80 / 0.22)"
                : undefined,
            background:
              theme === "creative"
                ? sky === "night"
                  ? "#f1e4c6"
                  : "#fbf5e6"
                : mode === "dark"
                  ? "#111"
                  : undefined,
          }}
        >
          {ready && (
            <Renderer library={library} response={SAMPLE} isStreaming={false} />
          )}
        </main>
      </div>
    </ThemeProvider>
  );
}
