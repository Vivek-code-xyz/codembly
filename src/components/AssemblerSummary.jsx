import { formatAddress, formatWord } from "../shared/mano.js";

export function AssemblerSummary({ listing, symbols }) {
  const symbolRows = [...symbols.entries()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));

  return (
    <div className="listing-columns">
      <div className="listing-table">
        <div className="listing-head">Addr</div>
        <div className="listing-head">Word</div>
        <div className="listing-head">Source</div>
        {listing.map((line) => (
          <div key={`${line.lineNumber}-${line.address ?? "na"}`} className="listing-row">
            <span>{line.address === null ? "—" : formatAddress(line.address)}</span>
            <span>{line.machineWord === undefined ? "—" : formatWord(line.machineWord)}</span>
            <span>{line.code}</span>
          </div>
        ))}
      </div>

      <div className="symbol-table">
        <h3>Symbols ({symbols.size})</h3>
        {symbolRows.length === 0 ? <p className="muted">No labels defined in the current source.</p> : null}
        {symbolRows.map(([name, address]) => (
          <div key={name} className="symbol-row">
            <span>{name}</span>
            <strong>{formatAddress(address)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
