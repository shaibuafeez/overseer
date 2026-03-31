import type { Posture, TurretPolicy } from "../types";

interface TurretPanelProps {
  turret: TurretPolicy;
  onPostureChange: (mode: Posture) => Promise<string>;
}

const postures: Posture[] = ["passive", "defensive", "aggressive"];

export function TurretPanel({ turret, onPostureChange }: TurretPanelProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Turret Doctrine</h2>
        <span>{turret.posture}</span>
      </div>
      <div className="mb-4 flex gap-3">
        {postures.map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => void onPostureChange(mode)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              mode === turret.posture
                ? "border-cyan-300/50 bg-cyan-300/14 text-cyan-50"
                : "border-white/10 bg-white/4 text-white/70 hover:bg-white/8"
            }`}
          >
            {mode}
          </button>
        ))}
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
          <p className="eyebrow">Fire Threshold</p>
          <p className="mt-2 text-sm font-semibold text-white">{turret.engageThreshold} score</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
          <p className="eyebrow">Focus</p>
          <p className="mt-2 text-sm font-semibold text-white">{turret.focus.replaceAll("_", " ")}</p>
        </div>
      </div>
      <p className="mb-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white/68">
        {turret.rationale}
      </p>
      <div className="space-y-3">
        {turret.priorityTargets.slice(0, 4).map((threat) => (
          <article key={threat.characterId} className="rounded-2xl border border-white/10 bg-white/4 p-3">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">{threat.label}</h3>
              <span className="font-mono text-xs text-white/55">
                {threat.score} · {threat.directive}
              </span>
            </div>
            <p className="text-xs text-white/55">
              {threat.shipName} · {threat.shipClass}
            </p>
            <p className="mt-2 text-sm text-white/72">{threat.reason}</p>
          </article>
        ))}
        {turret.priorityTargets.length === 0 ? (
          <p className="rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-white/55">
            No hostile targets currently exceed the turret watch floor.
          </p>
        ) : null}
      </div>
    </section>
  );
}
