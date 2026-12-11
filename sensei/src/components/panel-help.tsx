export function PanelHelp({ simple, example }: { simple?: string; example?: string }) {
  if (!simple || !example) return null;
  return (
    <details className="relative z-20 rounded border bg-white p-2 text-sm text-neutral-900">
      <summary className="cursor-pointer font-semibold">Explain this panel</summary>
      <div className="mt-2 grid gap-2">
        {[["Say it more simply", simple], ["Give me an example", example]].map(([label, text]) => (
          <details key={label}>
            <summary className="cursor-pointer underline">{label}</summary>
            <p className="mt-1 leading-snug">{text}</p>
          </details>
        ))}
      </div>
    </details>
  );
}
