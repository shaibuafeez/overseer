import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis
} from "recharts";

import type { PricingDecision } from "../types";

interface MarketPanelProps {
  market: PricingDecision[];
  totalTrades: number;
  totalItemsSold: number;
}

export function MarketPanel({ market, totalTrades, totalItemsSold }: MarketPanelProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Market Autopilot</h2>
        <span>{market.length} tracked items</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="h-56 rounded-3xl border border-white/10 bg-black/20 p-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={market}>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="label" tick={{ fill: "rgba(255,255,255,0.6)", fontSize: 11 }} />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
                contentStyle={{
                  background: "rgba(4, 18, 24, 0.96)",
                  borderRadius: "16px",
                  border: "1px solid rgba(120, 235, 255, 0.16)"
                }}
              />
              <Bar dataKey="unitPrice" fill="rgba(120, 235, 255, 0.8)" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="space-y-3">
          <div className="rounded-3xl border border-white/10 bg-white/4 p-4">
            <p className="eyebrow">Total Trades</p>
            <p className="mt-2 text-3xl font-semibold text-white">{totalTrades}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/4 p-4">
            <p className="eyebrow">Items Sold</p>
            <p className="mt-2 text-3xl font-semibold text-white">{totalItemsSold}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/4 p-4">
            <p className="eyebrow">Market Notes</p>
            <div className="mt-3 space-y-3">
              {market.slice(0, 3).map((item) => (
                <article key={item.itemTypeId} className="rounded-2xl border border-white/8 bg-black/15 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-white">{item.label}</h3>
                    <span className="font-mono text-xs text-white/45">{item.unitPrice.toFixed(2)}</span>
                  </div>
                  <p className="mt-2 text-sm text-white/68">{item.reason}</p>
                </article>
              ))}
              {market.length === 0 ? (
                <p className="text-sm text-white/55">No market recommendations loaded yet.</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
