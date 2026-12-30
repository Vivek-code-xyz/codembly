import { useMemo, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Trash2 } from "lucide-react";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "error", label: "Errors" },
  { id: "warning", label: "Warnings" },
  { id: "info", label: "Info" },
];

function LevelIcon({ level }) {
  if (level === "error") return <AlertCircle aria-hidden="true" />;
  if (level === "warning") return <AlertTriangle aria-hidden="true" />;
  if (level === "success") return <CheckCircle2 aria-hidden="true" />;
  return <Info aria-hidden="true" />;
}

export function ConsolePanel({ logs, onClear }) {
  const [filter, setFilter] = useState("all");

  const counts = useMemo(() => {
    const c = { all: logs.length, error: 0, warning: 0, info: 0 };
    logs.forEach((entry) => {
      if (entry.level === "error") c.error += 1;
      else if (entry.level === "warning") c.warning += 1;
      else c.info += 1;
    });
    return c;
  }, [logs]);

  const visibleLogs = useMemo(() => {
    if (filter === "all") return logs;
    if (filter === "info") return logs.filter((e) => e.level === "info" || e.level === "success");
    return logs.filter((e) => e.level === filter);
  }, [logs, filter]);

  return (
    <div className="console-panel">
      <div className="console-toolbar">
        <div className="console-filters" role="tablist" aria-label="Filter console logs">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`console-filter-btn is-${item.id} ${filter === item.id ? "is-active" : ""}`}
              onClick={() => setFilter(item.id)}
            >
              <span>{item.label}</span>
              <span className="console-count">{counts[item.id]}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="subbar-btn"
          onClick={onClear}
          disabled={logs.length === 0}
          title="Clear console"
        >
          <Trash2 aria-hidden="true" />
          Clear
        </button>
      </div>

      <div className="console-list" role="log" aria-live="polite">
        {visibleLogs.length === 0 ? (
          <p className="console-empty">
            {logs.length === 0
              ? "No console entries yet. Click Assemble to inspect build logs, warnings, and errors."
              : `No ${filter} entries to display.`}
          </p>
        ) : (
          visibleLogs.map((entry) => (
            <article key={entry.id} className={`console-row is-${entry.level}`}>
              <span className="console-level-icon">
                <LevelIcon level={entry.level} />
              </span>
              <span className="console-time">{entry.time}</span>
              <div className="console-message">
                <div className="console-message-head">
                  {entry.source ? <span className="console-source">{entry.source}</span> : null}
                  {entry.line !== null && entry.line !== undefined ? (
                    <span className="console-line-badge">Line {entry.line}</span>
                  ) : null}
                  <strong>{entry.message}</strong>
                </div>
                {entry.detail ? <p className="console-detail">{entry.detail}</p> : null}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
