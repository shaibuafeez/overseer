import { type FormEvent, useState } from "react";

interface CommandInputProps {
  commandReply: string;
  onSubmit: (command: string) => Promise<string>;
}

export function CommandInput({ commandReply, onSubmit }: CommandInputProps) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!value.trim() || busy) {
      return;
    }

    setBusy(true);
    try {
      await onSubmit(value.trim());
      setValue("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Command Deck</h2>
        <span>Natural language to strategy</span>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="relative">
          <span className="absolute left-4 top-4 font-mono text-xs uppercase tracking-[0.24em] text-cyan-200/65">
            Overseer
          </span>
          <textarea
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Try: allies only, toll 2 fuel cells, block 4312, aggressors first, maximize profits on fuel cells"
            className="h-28 w-full rounded-3xl border border-white/10 bg-black/25 px-4 pb-4 pl-28 pt-4 text-sm text-white outline-none transition focus:border-cyan-300/50"
          />
        </div>
        <div className="flex items-center justify-between gap-4">
          <p className="max-w-xl text-sm text-white/55">
            {commandReply || "Awaiting command acknowledgement from the engine."}
          </p>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full border border-cyan-300/50 bg-cyan-300/14 px-5 py-2 text-sm font-medium text-cyan-50 transition hover:bg-cyan-300/22 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Sending..." : "Execute"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-white/45">
          {[
            "lock gates",
            "allies only",
            "toll 3 fuel cells",
            "block 4312",
            "allow 2217",
            "aggressors first",
            "maximize profits"
          ].map((hint) => (
            <span
              key={hint}
              className="rounded-full border border-white/10 bg-white/4 px-3 py-1"
            >
              {hint}
            </span>
          ))}
        </div>
      </form>
    </section>
  );
}
