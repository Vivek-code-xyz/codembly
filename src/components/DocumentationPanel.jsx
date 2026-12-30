export function DocumentationPanel() {
  return (
    <div className="guide-stack">
      <section className="guide-block">
        <h3>1. Write or load a program</h3>
        <p>
          Create or open <code>.asm</code> files from the left <strong>Files</strong> explorer (click the vertical rail to expand it anytime), or pick a ready-made sample from the top-right dropdown.
        </p>
      </section>

      <section className="guide-block">
        <h3>2. Assemble &amp; inspect machine code</h3>
        <p>
          Click <strong>Assemble</strong> in the top bar (<code>Ctrl+S</code>) to convert your source into 16-bit machine words. Review resolved addresses and labels in the bottom <strong>Listing</strong> drawer, and view any errors inside the right <strong>I-O</strong> tab.
        </p>
      </section>

      <section className="guide-block">
        <h3>3. Run, step &amp; trace RTL</h3>
        <p>
          Use <strong>Run</strong> (<code>F5</code>) for continuous execution at your selected speed, or <strong>Step</strong> (<code>F10</code>) to execute one micro-operation at a time. Live timing signals and RTL transfers appear in the bottom <strong>Steps</strong> tab, while registers, flags, and virtualized 4,096-word memory live in the right inspector.
        </p>
      </section>

      <section className="guide-block">
        <h3>4. Input &amp; output (ASCII)</h3>
        <p>
          For programs using <code>INP</code>, enter ASCII characters in the editor toolbar and click <strong>Load</strong>. Output written via <code>OUT</code> appears inside the right <strong>I-O</strong> panel.
        </p>
      </section>

      <section className="guide-block">
        <h3>5. Resize &amp; collapse panels</h3>
        <p>
          Drag the divider lines between <strong>Files</strong>, <strong>Editor</strong>, <strong>Inspector</strong>, and the bottom drawer to resize them to your liking. Use each panel&apos;s collapse button to tuck it into a slim vertical or horizontal tab rail.
        </p>
      </section>

      <section className="guide-block">
        <h3>Keyboard shortcuts</h3>
        <div className="shortcut-grid">
          <div><kbd>Ctrl + S</kbd><span>Assemble program</span></div>
          <div><kbd>F5</kbd><span>Run / Pause</span></div>
          <div><kbd>F10</kbd><span>Step micro-operation</span></div>
          <div><kbd>Ctrl + N</kbd><span>New .asm file</span></div>
          <div><kbd>Ctrl + O</kbd><span>Import .asm file</span></div>
          <div><kbd>Ctrl + Shift + S</kbd><span>Export active .asm</span></div>
        </div>
      </section>
    </div>
  );
}
