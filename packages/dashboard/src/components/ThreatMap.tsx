import type { AssemblySummary, ThreatAssessment, ThreatLevel } from "../types";

interface ThreatMapProps {
  assemblies: AssemblySummary[];
  threatLevel: ThreatLevel;
  threats: ThreatAssessment[];
}

export function ThreatMap({ assemblies, threatLevel, threats }: ThreatMapProps) {
  return (
    <section className="panel h-full">
      <div className="panel-header">
        <h2>Threat Geometry</h2>
        <span>{threatLevel}</span>
      </div>
      <div className="relative flex-1 overflow-hidden rounded-[28px] border border-white/10 bg-[#02090c]">
        <svg viewBox="-110 -110 220 220" className="h-full w-full">
          <defs>
            <radialGradient id="radar-fill">
              <stop offset="0%" stopColor="rgba(84, 238, 255, 0.24)" />
              <stop offset="100%" stopColor="rgba(84, 238, 255, 0)" />
            </radialGradient>
          </defs>

          <circle r="96" fill="url(#radar-fill)" />
          {[25, 50, 75, 100].map((ring) => (
            <circle
              key={ring}
              r={ring}
              fill="none"
              stroke="rgba(255,255,255,0.09)"
              strokeWidth="0.7"
            />
          ))}
          <line x1="-110" y1="0" x2="110" y2="0" stroke="rgba(255,255,255,0.08)" />
          <line x1="0" y1="-110" x2="0" y2="110" stroke="rgba(255,255,255,0.08)" />

          {assemblies.map((assembly, index) => (
            <g key={assembly.id} transform={`translate(${index * 14 - 14}, 0)`}>
              <circle r="6" fill={assembly.kind === "turret" ? "#7cf0ff" : assembly.kind === "gate" ? "#ffd37c" : "#8cffb7"} />
              <text y="16" textAnchor="middle" fontSize="6" fill="rgba(255,255,255,0.6)">
                {assembly.kind}
              </text>
            </g>
          ))}

          {threats.slice(0, 20).map((threat) => {
            const color = threat.score >= 750 ? "#ff6a7f" : threat.score >= 450 ? "#ffbd63" : "#8c9cab";
            const radius = Math.max(3.5, threat.score / 180);

            return (
              <g key={threat.characterId} transform={`translate(${threat.x}, ${threat.y})`}>
                <circle r={radius} fill={color} />
                <circle r={radius + 5} fill="none" stroke={color} strokeOpacity="0.35" />
                <text y={-10} textAnchor="middle" fontSize="5.5" fill="rgba(255,255,255,0.72)">
                  {threat.score}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
