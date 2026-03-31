import type { ActivityEntry } from "../types";

interface ActivityLogProps {
  logs: ActivityEntry[];
}

export function ActivityLog({ logs }: ActivityLogProps) {
  return (
    <section className="panel h-full">
      <div className="panel-header">
        <h2>Activity Feed</h2>
        <span>{logs.length} events</span>
      </div>
      <div className="space-y-3 overflow-y-auto pr-1">
        {logs.slice(0, 12).map((log) => (
          <article key={log.id} className="rounded-2xl border border-white/10 bg-white/4 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.24em] text-white/45">
              <span>{log.level}</span>
              <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
            </div>
            <p className="text-sm leading-relaxed text-white/82">{log.message}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
