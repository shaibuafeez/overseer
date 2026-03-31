import type { GateMode, GatePolicy } from "../types";

interface GatePanelProps {
  gate: GatePolicy;
  onModeChange: (mode: GateMode) => Promise<string>;
}

const modes: GateMode[] = ["open", "allies_only", "locked", "toll"];

export function GatePanel({ gate, onModeChange }: GatePanelProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Gate Control</h2>
        <span>{gate.mode.replace("_", " ")}</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {modes.map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => void onModeChange(mode)}
            className={`rounded-2xl border px-4 py-3 text-left text-sm transition ${
              mode === gate.mode
                ? "border-amber-300/50 bg-amber-300/14 text-amber-50"
                : "border-white/10 bg-white/4 text-white/72 hover:bg-white/8"
            }`}
          >
            {mode.replace("_", " ")}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <PolicyStat label="Toll" value={`${gate.tollAmount} ${gate.tollItemLabel ?? "units"}`} />
        <PolicyStat label="Trusted" value={String(gate.allowlist.length)} />
        <PolicyStat label="Denied" value={String(gate.blocklist.length)} />
      </div>
      <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white/68">
        {gate.rationale}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <RosterCard title="Trusted" entries={gate.allowlist} accent="cyan" empty="No trusted contacts." />
        <RosterCard title="Review" entries={gate.watchlist} accent="amber" empty="No contacts under review." />
        <RosterCard title="Denied" entries={gate.blocklist} accent="rose" empty="No denied contacts." />
      </div>
    </section>
  );
}

function PolicyStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
      <p className="eyebrow">{label}</p>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function RosterCard({
  title,
  entries,
  accent,
  empty
}: {
  title: string;
  entries: GatePolicy["allowlist"];
  accent: "cyan" | "amber" | "rose";
  empty: string;
}) {
  const accents = {
    cyan: "border-cyan-300/20 bg-cyan-300/6",
    amber: "border-amber-300/20 bg-amber-300/6",
    rose: "border-rose-300/20 bg-rose-300/6"
  };

  return (
    <article className={`rounded-2xl border p-3 ${accents[accent]}`}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <span className="font-mono text-xs text-white/45">{entries.length}</span>
      </div>
      <div className="space-y-2">
        {entries.length === 0 ? (
          <p className="text-sm text-white/45">{empty}</p>
        ) : (
          entries.slice(0, 3).map((entry) => (
            <div key={entry.characterId} className="rounded-xl border border-white/8 bg-black/15 p-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-white">{entry.label}</span>
                <span className="font-mono text-xs text-white/45">{entry.score}</span>
              </div>
              <p className="mt-1 text-xs text-white/55">{entry.note}</p>
            </div>
          ))
        )}
      </div>
    </article>
  );
}
