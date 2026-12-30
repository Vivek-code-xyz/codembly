export function ExecutionPanel({ meta, history, currentLine }) {
  return (
    <div className="execution-view">
      <div className="execution-metrics">
        <div className="execution-metric">
          <span>Timing</span>
          <strong>{meta.timing}</strong>
        </div>
        <div className="execution-metric">
          <span>Line</span>
          <strong>{currentLine ?? "—"}</strong>
        </div>
        <div className="execution-metric">
          <span>Opcode</span>
          <strong>{meta.decodedOpcode ?? "—"}</strong>
        </div>
      </div>

      <div className="rtl-box" role="status" aria-live="polite">
        {meta.microOperation}
      </div>

      <div className="history-list">
        {history.length === 0 ? <p className="muted">No micro-operations executed yet.</p> : null}
        {history.map((entry) => (
          <article key={entry.id} className="history-item">
            <div className="history-header">
              <strong>{entry.timing}</strong>
              <span>{entry.phase}</span>
              <span>Line {entry.line ?? "—"}</span>
            </div>
            <p>{entry.rtl}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
