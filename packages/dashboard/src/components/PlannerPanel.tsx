import type { PlannerPolicy } from "../types";

export function PlannerPanel({ planner }: { planner: PlannerPolicy }) {
  const statusTone = {
    stabilizing: "border-amber-300/25 bg-amber-300/8 text-amber-50",
    optimizing: "border-cyan-300/25 bg-cyan-300/8 text-cyan-50",
    defending: "border-rose-300/25 bg-rose-300/8 text-rose-50"
  }[planner.status];

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Autopilot Planner</h2>
        <span>{planner.status}</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <article className={`rounded-[24px] border p-4 ${statusTone}`}>
          <p className="eyebrow">Current Intent</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-white">
            {planner.headline}
          </h3>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/72">
            {planner.reasoning}
          </p>
        </article>
        <article className="rounded-[24px] border border-white/10 bg-white/4 p-4">
          <p className="eyebrow">Operator Queue</p>
          <div className="mt-3 space-y-3">
            {planner.nextActions.map((action, index) => (
              <div
                key={`${action}-${index}`}
                className="flex items-start gap-3 rounded-2xl border border-white/8 bg-black/15 px-3 py-3"
              >
                <span className="mt-0.5 font-mono text-xs text-white/45">{index + 1}</span>
                <p className="text-sm text-white/72">{action}</p>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
