import type { AlertEntry } from "../types";

interface AlertBannerProps {
  alerts: AlertEntry[];
}

export function AlertBanner({ alerts }: AlertBannerProps) {
  if (alerts.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-3">
      {alerts.slice(0, 2).map((alert) => (
        <div
          key={alert.id}
          className={`rounded-full border px-4 py-2 text-sm ${
            alert.severity === "critical"
              ? "border-rose-400/60 bg-rose-500/15 text-rose-100"
              : alert.severity === "warning"
                ? "border-amber-300/50 bg-amber-400/15 text-amber-50"
                : "border-sky-300/40 bg-sky-400/15 text-sky-50"
          }`}
        >
          {alert.message}
        </div>
      ))}
    </div>
  );
}
