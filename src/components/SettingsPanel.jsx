import { useState } from "react";
import { X } from "lucide-react";
import { DocumentationPanel } from "./DocumentationPanel.jsx";

const STYLE_OPTIONS = [
  {
    value: "studio",
    label: "Google Slate",
    description: "Clean Material-inspired surfaces with crisp blue accents.",
  },
  {
    value: "vscode",
    label: "VS Code",
    description: "Classic editor surfaces with tighter corners and higher contrast.",
  },
  {
    value: "basic",
    label: "Minimal Flat",
    description: "Sharp, restrained geometry with neutral slate framing.",
  },
  {
    value: "mano",
    label: "Teal Lab",
    description: "Classroom-oriented palette with teal accents and softer corners.",
  },
];

const THEME_OPTIONS = [
  {
    value: "dark",
    label: "Dark",
    description: "Low-glare dark surfaces tuned for extended coding.",
  },
  {
    value: "light",
    label: "Light",
    description: "Bright neutral surfaces suited for daylight workspaces.",
  },
];

const FONT_OPTIONS = [
  {
    value: "modern",
    label: "Plus Jakarta + JetBrains",
    description: "Clean geometric UI sans paired with JetBrains Mono.",
  },
  {
    value: "editor",
    label: "System + Cascadia",
    description: "Native OS UI font with Cascadia Code.",
  },
  {
    value: "classic",
    label: "System + Courier",
    description: "Classic monospaced lab styling.",
  },
];

const DENSITY_OPTIONS = [
  {
    value: "comfortable",
    label: "Comfortable",
    description: "Balanced spacing across panes and toolbars.",
  },
  {
    value: "compact",
    label: "Compact",
    description: "Tighter spacing to fit more code and memory rows.",
  },
];

function OptionGroup({ title, description, options, value, onChange }) {
  const colsClass = options.length === 3 ? "is-cols-3" : "";
  return (
    <section className="settings-group">
      <strong>{title}</strong>
      <p>{description}</p>
      <div className={`settings-option-grid ${colsClass}`}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`settings-option-card ${value === option.value ? "is-active" : ""}`}
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
          >
            <span>{option.label}</span>
            <small>{option.description}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

export function SettingsPanel({ isOpen, settings, onChange, onClose }) {
  const [activeTab, setActiveTab] = useState("appearance");

  if (!isOpen) {
    return null;
  }

  return (
    <div className="settings-overlay" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={onClose}>
      <div className="settings-panel" onClick={(event) => event.stopPropagation()}>
        <div className="settings-panel-head">
          <div>
            <h2 id="settings-title">Settings &amp; Guide</h2>
            <p>Customize the workspace or review how to assemble and debug programs.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings" title="Close settings">
            <X />
          </button>
        </div>

        <div className="settings-tabs" role="tablist" aria-label="Settings sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "appearance"}
            className={activeTab === "appearance" ? "is-active" : ""}
            onClick={() => setActiveTab("appearance")}
          >
            Appearance
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "guide"}
            className={activeTab === "guide" ? "is-active" : ""}
            onClick={() => setActiveTab("guide")}
          >
            How to use
          </button>
        </div>

        <div className="settings-panel-body">
          {activeTab === "appearance" ? (
            <>
              <OptionGroup
                title="Style preset"
                description="Choose the surface palette and corner geometry."
                options={STYLE_OPTIONS}
                value={settings.stylePreset}
                onChange={(nextValue) => onChange("stylePreset", nextValue)}
              />
              <OptionGroup
                title="Theme mode"
                description="Switch between dark and light polarity."
                options={THEME_OPTIONS}
                value={settings.theme}
                onChange={(nextValue) => onChange("theme", nextValue)}
              />
              <OptionGroup
                title="Typography"
                description="Select the UI and code editor font pairing."
                options={FONT_OPTIONS}
                value={settings.fontPreset}
                onChange={(nextValue) => onChange("fontPreset", nextValue)}
              />
              <OptionGroup
                title="Density"
                description="Adjust padding and header height across the IDE."
                options={DENSITY_OPTIONS}
                value={settings.density}
                onChange={(nextValue) => onChange("density", nextValue)}
              />
            </>
          ) : (
            <DocumentationPanel />
          )}
        </div>
      </div>
    </div>
  );
}
