import { useState } from "react";
import {
  ArrowRight,
  Binary,
  Code2,
  Cpu,
  HardDrive,
  Mail,
  MapPin,
  Moon,
  Play,
  Sun,
  Terminal,
  Zap,
} from "lucide-react";
import {
  IO_REFERENCE_OPCODES,
  MEMORY_REFERENCE_OPCODES,
  REGISTER_REFERENCE_OPCODES,
} from "../shared/mano.js";
import { SAMPLE_PROGRAMS } from "../samplePrograms.js";
import { LogoMark } from "./LogoMark.jsx";

const ISA_TABS = [
  { id: "memory", label: "Memory Reference", count: Object.keys(MEMORY_REFERENCE_OPCODES).length },
  { id: "register", label: "Register Reference", count: Object.keys(REGISTER_REFERENCE_OPCODES).length },
  { id: "io", label: "I/O & Interrupt", count: Object.keys(IO_REFERENCE_OPCODES).length },
  { id: "directives", label: "Directives", count: 4 },
];

const OPCODE_DOCS = {
  AND: "Bitwise AND memory word with AC",
  ADD: "Add memory word to AC (sets E on carry)",
  LDA: "Load memory word into AC",
  STA: "Store AC value into memory address",
  BUN: "Branch unconditionally to address",
  BSA: "Branch and save return address",
  ISZ: "Increment memory word and skip if zero",
  CLA: "Clear accumulator (AC ← 0)",
  CLE: "Clear carry flip-flop (E ← 0)",
  CMA: "Complement accumulator (AC ← AC′)",
  CME: "Complement carry flip-flop (E ← E′)",
  CIR: "Circulate right AC and E",
  CIL: "Circulate left AC and E",
  INC: "Increment accumulator (AC ← AC + 1)",
  SPA: "Skip next instruction if AC positive",
  SNA: "Skip next instruction if AC negative",
  SZA: "Skip next instruction if AC is zero",
  SZE: "Skip next instruction if E is zero",
  HLT: "Halt computer execution (S ← 0)",
  INP: "Input character to AC(0–7), clear FGI",
  OUT: "Output AC(0–7) to OUTR, clear FGO",
  SKI: "Skip on input flag (FGI = 1)",
  SKO: "Skip on output flag (FGO = 1)",
  ION: "Enable interrupt system (IEN ← 1)",
  IOF: "Disable interrupt system (IEN ← 0)",
};

const DIRECTIVE_ROWS = [
  { mnemonic: "ORG", code: "Pseudo", desc: "Set origin address for the next instruction or data word" },
  { mnemonic: "END", code: "Pseudo", desc: "Mark the end of the assembly source program" },
  { mnemonic: "DEC", code: "Data", desc: "Store a signed decimal constant as a 16-bit word" },
  { mnemonic: "HEX", code: "Data", desc: "Store a hexadecimal constant as a 16-bit word" },
];

function getIsaRows(tab) {
  if (tab === "memory") {
    return Object.entries(MEMORY_REFERENCE_OPCODES).map(([mnemonic, code]) => ({
      mnemonic,
      code: `${code.toString(16).toUpperCase()}xxx / ${(code + 8).toString(16).toUpperCase()}xxx`,
      desc: OPCODE_DOCS[mnemonic] ?? "",
    }));
  }
  if (tab === "register") {
    return Object.entries(REGISTER_REFERENCE_OPCODES).map(([mnemonic, code]) => ({
      mnemonic,
      code: (0x7000 | code).toString(16).toUpperCase(),
      desc: OPCODE_DOCS[mnemonic] ?? "",
    }));
  }
  if (tab === "io") {
    return Object.entries(IO_REFERENCE_OPCODES).map(([mnemonic, code]) => ({
      mnemonic,
      code: (0xf000 | code).toString(16).toUpperCase(),
      desc: OPCODE_DOCS[mnemonic] ?? "",
    }));
  }
  return DIRECTIVE_ROWS;
}

const SAMPLE_CATEGORIES = {
  loadAndStore: "Arithmetic",
  addTwoNumbers: "Arithmetic",
  addWithHexData: "Arithmetic",
  countdownLoop: "Loops",
  indirectPointer: "Addressing",
  subroutineCall: "Subroutines",
  waitForInput: "I/O",
  printCharacter: "I/O",
  ioEcho: "I/O",
};

export function LandingPage({ onEnter, onOpenSample, theme = "dark", onToggleTheme }) {
  const [isaTab, setIsaTab] = useState("memory");
  const isaRows = getIsaRows(isaTab);
  const sampleEntries = Object.entries(SAMPLE_PROGRAMS);

  return (
    <div className="lp-shell">
      <header className="lp-nav">
        <a href="#top" className="lp-brand">
          <LogoMark size={28} />
          <span>Codembly</span>
        </a>
        <nav className="lp-nav-links" aria-label="Primary navigation">
          <a href="#features">Features</a>
          <a href="#instructions">Instructions</a>
          <a href="#samples">Samples</a>
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </button>
          <button type="button" className="lp-btn lp-btn-primary" onClick={onEnter}>
            Launch IDE
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </header>

      <main id="top">
        {/* Monumental Typography Hero */}
        <section className="jb-hero" aria-labelledby="jb-hero-title">
          <h1 id="jb-hero-title" className="jb-display">
            Assembly,<br />made visual.
          </h1>
          <p className="jb-hero-sub">
            A modern browser IDE for the Morris Mano Basic Computer. Write 16-bit assembly, step through every RTL micro-operation, and inspect registers and memory live.
          </p>
          <div className="jb-hero-actions">
            <button type="button" className="lp-btn lp-btn-primary lp-btn-lg" onClick={onEnter}>
              <Play aria-hidden="true" />
              Launch IDE
            </button>
            <a href="#samples" className="lp-btn lp-btn-outline lp-btn-lg">
              Browse {sampleEntries.length} samples
            </a>
          </div>

          {/* Crisp Framed IDE Preview Box */}
          <div className="jb-ide-frame" aria-label="Codembly workspace preview">
            <div className="jb-frame-bar">
              <div className="jb-frame-tabs">
                <span className="is-active">MAIN.asm</span>
                <span>Listing</span>
              </div>
              <div className="jb-frame-meta">
                <span>PC 103</span>
                <span className="jb-status-ok">Assembled</span>
              </div>
            </div>

            <div className="jb-frame-body">
              <div className="jb-frame-code">
                <div><span className="jb-ln">1</span><span className="token-directive">ORG</span> <span className="token-number">100</span></div>
                <div><span className="jb-ln">2</span><span className="token-memory-op">LDA</span> <span className="token-symbol">FIRST</span> <span className="token-comment">// AC ← 0014</span></div>
                <div className="is-active"><span className="jb-ln">3</span><span className="token-memory-op">ADD</span> <span className="token-symbol">SECOND</span> <span className="token-comment">// AC ← 0014 + 001B</span></div>
                <div><span className="jb-ln">4</span><span className="token-memory-op">STA</span> <span className="token-symbol">RESULT</span> <span className="token-comment">// M[106] ← 002F</span></div>
                <div><span className="jb-ln">5</span><span className="token-register-op">HLT</span></div>
                <div><span className="jb-ln">6</span><span className="token-label">FIRST</span><span className="token-punctuation">,</span> <span className="token-directive">HEX</span> <span className="token-number">0014</span></div>
                <div><span className="jb-ln">7</span><span className="token-label">SECOND</span><span className="token-punctuation">,</span> <span className="token-directive">DEC</span> <span className="token-number">27</span></div>
                <div><span className="jb-ln">8</span><span className="token-label">RESULT</span><span className="token-punctuation">,</span> <span className="token-directive">HEX</span> <span className="token-number">0000</span></div>
              </div>

              <div className="jb-frame-inspector">
                <div className="jb-mini-regs">
                  <div className="jb-reg-box is-hot"><span>AC</span><strong>002F</strong><small>dec 47</small></div>
                  <div className="jb-reg-box"><span>PC</span><strong>103</strong><small>dec 259</small></div>
                  <div className="jb-reg-box"><span>DR</span><strong>001B</strong><small>dec 27</small></div>
                  <div className="jb-reg-box"><span>IR</span><strong>1105</strong><small>ADD</small></div>
                </div>
                <div className="jb-mini-rtl">
                  <span className="jb-rtl-badge">T5</span>
                  <code>AC ← AC + DR, SC ← 0</code>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* JetBrains-style Bento Feature Boxes */}
        <section id="features" className="jb-section">
          <div className="jb-section-head">
            <h2>Engineered like a desktop IDE.</h2>
            <p>Every tool you need to write, assemble, and trace Basic Computer programs in one crisp, distraction-free workspace.</p>
          </div>

          <div className="jb-bento-grid">
            <article className="jb-box jb-span-2">
              <div className="jb-box-icon"><Code2 aria-hidden="true" /></div>
              <h3>Two-pass assembler with instant listing</h3>
              <p>Translate mnemonics, labels, indirect bits, and HEX/DEC constants into 16-bit machine words immediately. Symbol tables and line-by-line errors stay synchronized as you edit.</p>
              <div className="jb-box-chips">
                <span>ORG / END</span>
                <span>DEC / HEX</span>
                <span>Indirect (I)</span>
                <span>Symbol table</span>
              </div>
            </article>

            <article className="jb-box">
              <div className="jb-box-icon"><HardDrive aria-hidden="true" /></div>
              <h3>4,096-word memory</h3>
              <p>Virtualized scrolling renders only visible rows for smooth 60fps inspection. Auto-jumps straight to PC with HEX/DEC switching.</p>
            </article>

            <article className="jb-box">
              <div className="jb-box-icon"><Cpu aria-hidden="true" /></div>
              <h3>9 registers &amp; 8 flags</h3>
              <p>Tabular hex, full 16-bit binary, and signed/unsigned decimal values highlight immediately when changed.</p>
            </article>

            <article className="jb-box jb-span-2">
              <div className="jb-box-icon"><Zap aria-hidden="true" /></div>
              <h3>Cycle-accurate RTL stepper</h3>
              <p>Advance one micro-operation at a time across fetch, decode, execute, and interrupt cycles, or run continuously up to 20x speed while watching every register transfer log live.</p>
              <div className="jb-box-chips">
                <span>T0: AR ← PC</span>
                <span>T1: IR ← M[AR]</span>
                <span>T2: Decode</span>
                <span>F5 Run / F10 Step</span>
              </div>
            </article>

            <article className="jb-box">
              <div className="jb-box-icon"><Terminal aria-hidden="true" /></div>
              <h3>Live ASCII I/O</h3>
              <p>Queue characters into INPR, trigger SKI/SKO flags, and inspect OUTR output directly inside the inspector.</p>
            </article>

            <article className="jb-box">
              <div className="jb-box-icon"><Binary aria-hidden="true" /></div>
              <h3>Local multi-file explorer</h3>
              <p>Create, rename, import, and export .asm files with full tab management persisted automatically in your browser.</p>
            </article>

            <article className="jb-box">
              <div className="jb-box-icon"><Play aria-hidden="true" /></div>
              <h3>Multiple IDE themes</h3>
              <p>Switch between Google Slate, VS Code, Minimal Flat, and Teal Lab across dark and light modes with custom typography.</p>
            </article>
          </div>
        </section>

        {/* Interactive Instruction Set Reference Table */}
        <section id="instructions" className="jb-section">
          <div className="jb-section-head">
            <h2>Complete instruction set.</h2>
            <p>Explore every Morris Mano Basic Computer opcode and directive supported by the Codembly assembler.</p>
          </div>

          <div className="jb-isa-card">
            <div className="jb-isa-tabs" role="tablist" aria-label="Instruction categories">
              {ISA_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isaTab === tab.id}
                  className={isaTab === tab.id ? "is-active" : ""}
                  onClick={() => setIsaTab(tab.id)}
                >
                  {tab.label} <span>{tab.count}</span>
                </button>
              ))}
            </div>

            <div className="jb-isa-table">
              <div className="jb-isa-row jb-isa-head">
                <span>Mnemonic</span>
                <span>Opcode / Hex</span>
                <span>Operation</span>
              </div>
              {isaRows.map((row) => (
                <div key={row.mnemonic} className="jb-isa-row">
                  <strong className="jb-mnemonic">{row.mnemonic}</strong>
                  <code className="jb-opcode">{row.code}</code>
                  <span>{row.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sample Programs Launch Grid */}
        <section id="samples" className="jb-section">
          <div className="jb-section-head">
            <h2>Start with a real program.</h2>
            <p>Pick any built-in example to launch straight into the IDE with code loaded, assembled, and ready to step through.</p>
          </div>

          <div className="jb-sample-grid">
            {sampleEntries.map(([key, sample]) => (
              <button
                key={key}
                type="button"
                className="jb-sample-box"
                onClick={() => onOpenSample(key)}
              >
                <div className="jb-sample-top">
                  <span className="jb-sample-cat">{SAMPLE_CATEGORIES[key] ?? "Example"}</span>
                  <ArrowRight aria-hidden="true" />
                </div>
                <h3>{sample.name}</h3>
                <pre className="jb-sample-code" aria-hidden="true">
                  {sample.code.split("\n").slice(0, 4).join("\n")}
                </pre>
              </button>
            ))}
          </div>
        </section>

        {/* Monumental Bottom CTA */}
        <section className="jb-cta-section">
          <h2>Start writing<br />assembly.</h2>
          <p>Free, instant, and runs completely in your browser.</p>
          <button type="button" className="lp-btn lp-btn-primary lp-btn-lg" onClick={onEnter}>
            Launch IDE
            <ArrowRight aria-hidden="true" />
          </button>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <div className="lp-brand">
              <LogoMark size={26} />
              <span>Codembly</span>
            </div>
            <p>Browser-based Morris Mano Basic Computer IDE for computer architecture students and educators.</p>
          </div>

          <div className="lp-footer-col">
            <strong>Workspace</strong>
            <button type="button" onClick={onEnter}>Assembly editor</button>
            <button type="button" onClick={onEnter}>Registers &amp; flags</button>
            <button type="button" onClick={onEnter}>Memory viewer</button>
            <button type="button" onClick={onEnter}>Assembler listing</button>
          </div>

          <div className="lp-footer-col">
            <strong>Explore</strong>
            <a href="#features">Features</a>
            <a href="#instructions">Instruction set</a>
            <a href="#samples">Sample programs</a>
          </div>

          <div className="lp-footer-col">
            <strong>Connect</strong>
            <a href="https://github.com/Vivek-code-xyz" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://www.linkedin.com/in/vivek-khasiya-0aa6b1305/" target="_blank" rel="noreferrer">LinkedIn</a>
            <a href="mailto:khasiyavivek86@gmail.com">
              <Mail aria-hidden="true" />
              Email
            </a>
            <span className="lp-footer-loc">
              <MapPin aria-hidden="true" />
              Ahmedabad, India
            </span>
          </div>
        </div>
        <div className="lp-footer-bottom">
          <span>© {new Date().getFullYear()} Codembly — Morris Mano Basic Computer Simulator.</span>
        </div>
      </footer>
    </div>
  );
}
