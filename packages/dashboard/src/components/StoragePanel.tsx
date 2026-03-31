import type { PricingStrategy, StoragePolicy } from "../types";

const strategies: PricingStrategy[] = ["fixed", "dynamic", "auction"];

interface StoragePanelProps {
  storage: StoragePolicy;
  onStrategyChange: (strategy: PricingStrategy) => Promise<string>;
}

export function StoragePanel({ storage, onStrategyChange }: StoragePanelProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Storage Autopilot</h2>
        <span>{storage.reservePressure}</span>
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        {strategies.map((strategy) => (
          <button
            key={strategy}
            type="button"
            onClick={() => void onStrategyChange(strategy)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              strategy === storage.strategy
                ? "border-emerald-300/50 bg-emerald-300/14 text-emerald-50"
                : "border-white/10 bg-white/4 text-white/70 hover:bg-white/8"
            }`}
          >
            {strategy}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
          <p className="eyebrow">Toll Reserve</p>
          <p className="mt-2 text-sm font-semibold text-white">
            {storage.tollAmount} {storage.tollItemLabel ?? "units"}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
          <p className="eyebrow">Featured Route</p>
          <p className="mt-2 text-sm font-semibold text-white">
            {storage.featuredDirective
              ? `${storage.featuredDirective.label} · ${storage.featuredDirective.ratio}`
              : "Awaiting pricing feed"}
          </p>
        </div>
      </div>
      <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white/68">
        {storage.rationale}
      </p>
      <div className="mt-4 space-y-3">
        {storage.directives.slice(0, 4).map((directive) => (
          <article key={directive.itemTypeId} className="rounded-2xl border border-white/10 bg-white/4 p-3">
            <div className="mb-1 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-white">{directive.label}</h3>
              <span className="font-mono text-xs text-white/45">
                {directive.directive} · {(directive.confidence * 100).toFixed(0)}%
              </span>
            </div>
            <p className="text-xs text-white/55">
              Ratio {directive.ratio} · {directive.unitPrice.toFixed(2)} unit price
            </p>
            <p className="mt-2 text-sm text-white/72">{directive.reason}</p>
          </article>
        ))}
        {storage.directives.length === 0 ? (
          <p className="rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-white/55">
            No storage directives are available until market inputs are posted.
          </p>
        ) : null}
      </div>
    </section>
  );
}
