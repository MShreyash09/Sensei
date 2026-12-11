import { fileURLToPath } from "node:url";
import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/**
 * Builds the unpacked extension into extension/dist, one classic script per entry (Chrome loads content
 * scripts as classic scripts): `--mode content`, then `--mode background`. npm run build:ext runs both.
 */
export default defineConfig(({ mode }) => ({
  root: here("."),
  plugins: [
    react(),
    tailwind(),
    {
      // Chrome refuses a content script holding Unicode noncharacters (a dependency's regex has a raw U+FFFF).
      // \uXXXX escapes mean the same thing in JS strings, regexes and identifiers, so ship plain ASCII.
      name: "ascii-only",
      generateBundle(_, bundle) {
        for (const chunk of Object.values(bundle))
          if (chunk.type === "chunk")
            chunk.code = chunk.code.replace(/[^\x00-\x7f]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
      },
    },
  ],
  resolve: { alias: { "@": here("../src") } },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    __SENSEI_API__: JSON.stringify(process.env.SENSEI_API ?? "http://localhost:3000"),
  },
  build: {
    outDir: here("dist"),
    emptyOutDir: mode === "content",
    lib: {
      entry: here(mode === "content" ? "src/content.tsx" : "src/background.ts"),
      formats: ["iife"],
      name: "sensei",
      fileName: () => `${mode}.js`,
    },
  },
}));
