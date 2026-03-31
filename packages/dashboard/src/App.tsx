import { type FormEvent, useState } from "react";
import {
  abbreviateAddress,
  useConnection,
} from "@evefrontier/dapp-kit";
import { useCurrentAccount } from "@mysten/dapp-kit-react";

import type {
  GateMode,
  Posture,
  OverseerSnapshot,
  ThreatAssessment,
} from "./types";
import { useOverseer } from "./hooks/useOverseer";

const THREAT_COLORS: Record<string, string> = {
  green: "text-emerald-400",
  yellow: "text-amber-400",
  red: "text-rose-400",
};

const PLANNER_BG: Record<string, string> = {
  stabilizing: "border-amber-400/30 bg-amber-500/10",
  optimizing: "border-cyan-400/30 bg-cyan-500/10",
  defending: "border-rose-400/30 bg-rose-500/10",
};

export default function App() {
  const { snapshot, connected, error, commandReply, sendCommand } = useOverseer();
  const { handleConnect, handleDisconnect, isConnected } = useConnection();
  const account = useCurrentAccount();

  if (!snapshot) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg-0)]">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4 text-sm text-white/60">
          Connecting to OVERSEER engine...
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell flex h-screen flex-col overflow-hidden text-white">
      {/* ─── Top Bar ─── */}
      <header className="flex shrink-0 items-center justify-between border-b border-white/8 px-5 py-3">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold tracking-tight">OVERSEER</h1>
          <div className="flex items-center gap-3 text-xs">
            <Pill color={snapshot.state.engineStatus === "online" ? "cyan" : "amber"}>
              {snapshot.state.engineStatus}
            </Pill>
            <Pill color={snapshot.state.threatLevel === "green" ? "emerald" : snapshot.state.threatLevel === "yellow" ? "amber" : "rose"}>
              {snapshot.state.threatLevel} threat
            </Pill>
            <Pill color={connected ? "cyan" : "zinc"}>
              {connected ? "live" : "offline"}
            </Pill>
          </div>
        </div>
        <button
          onClick={() => (account?.address ? handleDisconnect() : handleConnect())}
          className="rounded-full border border-white/15 bg-white/8 px-4 py-1.5 text-xs text-white/80 transition hover:bg-white/12"
        >
          {account?.address ? abbreviateAddress(account.address) : "Connect wallet"}
        </button>
      </header>

      {error && (
        <div className="shrink-0 border-b border-rose-400/20 bg-rose-500/10 px-5 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* ─── Main Area ─── */}
      <div className="flex min-h-0 flex-1">
        {/* Left: Threat Radar */}
        <div className="flex w-[55%] flex-col border-r border-white/8 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-widest text-white/40">Threat Geometry</span>
            <span className={`text-xs font-bold uppercase ${THREAT_COLORS[snapshot.state.threatLevel]}`}>
              {snapshot.threats.length} contacts
            </span>
          </div>
          <div className="relative flex-1 overflow-hidden rounded-2xl border border-white/8 bg-[#020a0e]">
            <RadarSVG threats={snapshot.threats} assemblies={snapshot.state.assemblies} />
          </div>
        </div>

        {/* Right: Policy Stack */}
        <div className="flex w-[45%] flex-col gap-0 overflow-y-auto">
          {/* Planner */}
          <PolicyBlock
            label="Planner"
            badge={snapshot.planner.status}
            className={PLANNER_BG[snapshot.planner.status]}
          >
            <p className="text-sm font-semibold text-white">{snapshot.planner.headline}</p>
            <p className="mt-1 text-xs leading-relaxed text-white/60">{snapshot.planner.reasoning}</p>
            {snapshot.planner.nextActions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {snapshot.planner.nextActions.slice(0, 3).map((a, i) => (
                  <span key={i} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-white/50">
                    {a}
                  </span>
                ))}
              </div>
            )}
          </PolicyBlock>

          {/* Gate + Turret side by side */}
          <div className="grid grid-cols-2 gap-0">
            <PolicyBlock label="Gate" badge={snapshot.gate.mode.replace("_", " ")}>
              <div className="flex gap-2">
                {(["open", "allies_only", "locked", "toll"] as GateMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => void sendCommand(`set gate mode to ${m}`)}
                    className={`rounded-full px-2 py-0.5 text-[10px] transition ${
                      m === snapshot.gate.mode
                        ? "bg-amber-400/20 text-amber-200"
                        : "bg-white/5 text-white/40 hover:bg-white/10"
                    }`}
                  >
                    {m.replace("_", " ")}
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                <Stat label="Toll" value={`${snapshot.gate.tollAmount}`} />
                <Stat label="Trusted" value={`${snapshot.gate.allowlist.length}`} />
                <Stat label="Blocked" value={`${snapshot.gate.blocklist.length}`} />
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-white/50">{snapshot.gate.rationale}</p>
            </PolicyBlock>

            <PolicyBlock label="Turret" badge={snapshot.turret.posture}>
              <div className="flex gap-2">
                {(["passive", "defensive", "aggressive"] as Posture[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => void sendCommand(`set turret posture to ${p}`)}
                    className={`rounded-full px-2 py-0.5 text-[10px] transition ${
                      p === snapshot.turret.posture
                        ? "bg-cyan-400/20 text-cyan-200"
                        : "bg-white/5 text-white/40 hover:bg-white/10"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                <Stat label="Threshold" value={`${snapshot.turret.engageThreshold}`} />
                <Stat label="Targets" value={`${snapshot.turret.priorityTargets.length}`} />
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-white/50">{snapshot.turret.rationale}</p>
            </PolicyBlock>
          </div>

          {/* Storage */}
          <PolicyBlock label="Storage" badge={`${snapshot.storage.strategy} · ${snapshot.storage.reservePressure}`}>
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {(["fixed", "dynamic", "auction"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => void sendCommand(`set pricing strategy to ${s}`)}
                    className={`rounded-full px-2 py-0.5 text-[10px] transition ${
                      s === snapshot.storage.strategy
                        ? "bg-emerald-400/20 text-emerald-200"
                        : "bg-white/5 text-white/40 hover:bg-white/10"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-white/40">{snapshot.storage.directives.length} items</span>
            </div>
            {snapshot.storage.directives.slice(0, 3).map((d) => (
              <div key={d.itemTypeId} className="mt-1.5 flex items-center justify-between rounded-lg border border-white/6 bg-white/3 px-2.5 py-1.5">
                <span className="text-xs text-white/80">{d.label}</span>
                <span className="font-mono text-[10px] text-white/40">{d.directive} · {d.unitPrice.toFixed(1)}</span>
              </div>
            ))}
          </PolicyBlock>

          {/* Market mini */}
          <PolicyBlock label="Market" badge={`${snapshot.market.length} items · ${snapshot.state.totalTrades} trades`}>
            {snapshot.market.slice(0, 4).map((item) => (
              <div key={item.itemTypeId} className="flex items-center justify-between rounded-lg border border-white/6 bg-white/3 px-2.5 py-1.5">
                <span className="text-xs text-white/80">{item.label}</span>
                <span className="font-mono text-[10px] text-white/40">{item.unitPrice.toFixed(2)}</span>
              </div>
            ))}
          </PolicyBlock>

          {/* Activity mini */}
          <PolicyBlock label="Activity" badge={`${snapshot.logs.length} events`}>
            {snapshot.logs.slice(0, 4).map((log) => (
              <div key={log.id} className="flex items-start gap-2">
                <span className={`mt-0.5 text-[9px] font-bold uppercase ${
                  log.level === "error" ? "text-rose-400" : log.level === "warn" ? "text-amber-400" : "text-white/30"
                }`}>
                  {log.level}
                </span>
                <p className="text-[11px] leading-snug text-white/60">{log.message}</p>
              </div>
            ))}
          </PolicyBlock>
        </div>
      </div>

      {/* ─── Command Bar ─── */}
      <CommandBar
        commandReply={commandReply}
        onSubmit={sendCommand}
        alerts={snapshot.alerts}
      />
    </div>
  );
}

/* ── Compact helpers ── */

function Pill({ children, color }: { children: React.ReactNode; color: string }) {
  const colors: Record<string, string> = {
    cyan: "border-cyan-400/30 bg-cyan-500/10 text-cyan-300",
    emerald: "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
    amber: "border-amber-400/30 bg-amber-500/10 text-amber-300",
    rose: "border-rose-400/30 bg-rose-500/10 text-rose-300",
    zinc: "border-white/15 bg-white/5 text-white/50",
  };
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${colors[color] ?? colors.zinc}`}>
      {children}
    </span>
  );
}

function PolicyBlock({
  label,
  badge,
  className = "",
  children,
}: {
  label: string;
  badge: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`border-b border-white/8 px-4 py-3 ${className}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-white/45">{label}</span>
        <span className="text-[10px] capitalize text-white/35">{badge}</span>
      </div>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/8 bg-white/4 px-2 py-1.5 text-center">
      <div className="text-[9px] uppercase tracking-wider text-white/35">{label}</div>
      <div className="text-xs font-semibold text-white/80">{value}</div>
    </div>
  );
}

function RadarSVG({
  threats,
  assemblies,
}: {
  threats: ThreatAssessment[];
  assemblies: OverseerSnapshot["state"]["assemblies"];
}) {
  return (
    <svg viewBox="-110 -110 220 220" className="h-full w-full">
      <defs>
        <radialGradient id="rf">
          <stop offset="0%" stopColor="rgba(84,238,255,0.2)" />
          <stop offset="100%" stopColor="rgba(84,238,255,0)" />
        </radialGradient>
      </defs>
      <circle r="96" fill="url(#rf)" />
      {[25, 50, 75, 100].map((r) => (
        <circle key={r} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="0.6" />
      ))}
      <line x1="-110" y1="0" x2="110" y2="0" stroke="rgba(255,255,255,0.06)" />
      <line x1="0" y1="-110" x2="0" y2="110" stroke="rgba(255,255,255,0.06)" />

      {assemblies.map((a, i) => (
        <g key={a.id} transform={`translate(${i * 14 - 14},0)`}>
          <circle r="5" fill={a.kind === "turret" ? "#7cf0ff" : a.kind === "gate" ? "#ffd37c" : "#8cffb7"} />
          <text y="14" textAnchor="middle" fontSize="5" fill="rgba(255,255,255,0.5)">{a.kind}</text>
        </g>
      ))}

      {threats.slice(0, 20).map((t) => {
        const c = t.score >= 750 ? "#ff6a7f" : t.score >= 450 ? "#ffbd63" : "#8c9cab";
        const r = Math.max(3.5, t.score / 180);
        return (
          <g key={t.characterId} transform={`translate(${t.x},${t.y})`}>
            <circle r={r} fill={c} />
            <circle r={r + 5} fill="none" stroke={c} strokeOpacity="0.3" />
            <text y={-10} textAnchor="middle" fontSize="5" fill="rgba(255,255,255,0.65)">{t.score}</text>
          </g>
        );
      })}
    </svg>
  );
}

function CommandBar({
  commandReply,
  onSubmit,
  alerts,
}: {
  commandReply: string;
  onSubmit: (cmd: string) => Promise<string>;
  alerts: OverseerSnapshot["alerts"];
}) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim() || busy) return;
    setBusy(true);
    try {
      await onSubmit(value.trim());
      setValue("");
    } finally {
      setBusy(false);
    }
  }

  const hints = ["lock gates", "allies only", "toll 3 fuel cells", "aggressors first", "maximize profits"];

  return (
    <div className="shrink-0 border-t border-white/8 bg-black/30 px-5 py-3">
      {alerts.length > 0 && (
        <div className="mb-2 flex gap-2">
          {alerts.slice(0, 2).map((a) => (
            <span
              key={a.id}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] ${
                a.severity === "critical"
                  ? "border-rose-400/40 bg-rose-500/10 text-rose-200"
                  : "border-amber-400/40 bg-amber-500/10 text-amber-200"
              }`}
            >
              {a.message}
            </span>
          ))}
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex items-center gap-3">
        <span className="text-xs font-bold text-cyan-400/60">&gt;</span>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="lock the gate, set turrets to aggressive, maximize profits..."
          className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/25"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-full border border-cyan-400/40 bg-cyan-500/10 px-4 py-1.5 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/20 disabled:opacity-50"
        >
          {busy ? "..." : "Execute"}
        </button>
      </form>
      <div className="mt-2 flex items-center gap-3">
        <p className="flex-1 truncate text-xs text-white/40">
          {commandReply || "Awaiting command..."}
        </p>
        <div className="flex gap-1.5">
          {hints.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setValue(h)}
              className="rounded-full border border-white/8 bg-white/4 px-2 py-0.5 text-[10px] text-white/35 transition hover:bg-white/8 hover:text-white/60"
            >
              {h}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
