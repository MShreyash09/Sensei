"use client";

import { library } from "@/lib/library";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import { Renderer } from "@openuidev/react-lang";

// A hand-written Sensei answer: shows the components without an API key or model call.
const SAMPLE = `root = Col([title, hook, page, takeaway, quests])
title = ChapterTitle("電気", "How Electricity Reaches Your Room", "第一話 · Episode 1")
hook = SenseiSays("Flip a switch and the lights come on instantly. But the power travelled hundreds of kilometres to get there!", "shout")
page = MangaPage([{title: "The power plant", caption: "Spinning turbines push a magnet past copper coils. Moving magnetism makes electrons flow.", sfx: "ゴゴゴ"}, {title: "Step up", caption: "Transformers raise the voltage very high so less energy is lost as heat on the long trip.", bubble: "Hold on tight!"}, {title: "The long road", caption: "Transmission lines carry it across the country at hundreds of thousands of volts."}, {title: "Into your room", caption: "Near your home the voltage steps back down to a safe level, then flows through your switch.", sfx: "パッ"}])
takeaway = KeyTakeaway("Electricity is a relay of pushed electrons, not a river of them.")
quests = Row([QuestButton("Why AC not DC?", "Why does the grid use AC instead of DC?"), QuestButton("What is voltage?", "What is voltage, simply?")], 3)`;

export default function Preview() {
  return (
    <ThemeProvider mode="light">
      <main style={{ maxWidth: 760, margin: "0 auto", padding: 24 }}>
        <Renderer library={library} response={SAMPLE} isStreaming={false} />
      </main>
    </ThemeProvider>
  );
}
