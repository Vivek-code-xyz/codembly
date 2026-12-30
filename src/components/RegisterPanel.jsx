import { formatAddress, formatByte, formatWord, toSigned16, wordToBinary } from "../shared/mano.js";

function RegisterCard({ name, value, width, highlight }) {
  const display = width === 12 ? formatAddress(value) : width === 8 ? formatByte(value) : formatWord(value);
  const numeric = width === 16 ? `${value} / ${toSigned16(value)}` : `${value}`;

  return (
    <article className={`register-card ${highlight ? "is-highlighted" : ""}`}>
      <div className="register-head">
        <strong className="register-name">{name}</strong>
        <span className="register-width">{width}b</span>
      </div>
      <div className="register-value">{display}</div>
      <div className="register-binary" title={wordToBinary(value, width)}>
        {wordToBinary(value, width)}
      </div>
      <div className="register-meta">
        <span>dec</span>
        <span>{numeric}</span>
      </div>
    </article>
  );
}

export function RegisterPanel({ registers, changedRegisters, flags = null, changedFlags = [] }) {
  const highlight = (name) => changedRegisters.includes(name);

  return (
    <div className="register-view">
      <div className="register-grid">
        <RegisterCard name="AR" value={registers.AR} width={12} highlight={highlight("AR")} />
        <RegisterCard name="PC" value={registers.PC} width={12} highlight={highlight("PC")} />
        <RegisterCard name="DR" value={registers.DR} width={16} highlight={highlight("DR")} />
        <RegisterCard name="AC" value={registers.AC} width={16} highlight={highlight("AC")} />
        <RegisterCard name="IR" value={registers.IR} width={16} highlight={highlight("IR")} />
        <RegisterCard name="TR" value={registers.TR} width={16} highlight={highlight("TR")} />
        <RegisterCard name="INPR" value={registers.INPR} width={8} highlight={highlight("INPR")} />
        <RegisterCard name="OUTR" value={registers.OUTR} width={8} highlight={highlight("OUTR")} />
        <RegisterCard name="SC" value={registers.SC} width={4} highlight={highlight("SC")} />
      </div>

      {flags ? (
        <section className="flags-section" aria-label="Flags and flip-flops">
          <h3>Flags &amp; flip-flops</h3>
          <div className="flag-grid">
            {Object.entries(flags).map(([name, value]) => (
              <div
                key={name}
                className={`flag-card ${value ? "is-on" : ""} ${changedFlags.includes(name) ? "is-highlighted" : ""}`}
              >
                <span className="flag-name">{name}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
