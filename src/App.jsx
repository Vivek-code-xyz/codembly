import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Cpu,
  FileCode2,
  FolderOpen,
  HardDrive,
  ListOrdered,
  Mail,
  MapPin,
  Moon,
  PanelBottomClose,
  PanelBottomOpen,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  StepForward,
  Sun,
  Terminal,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { assemble } from "./assembler/assembler.js";
import { BasicComputer } from "./cpu/basicComputer.js";
import { AssemblerSummary } from "./components/AssemblerSummary.jsx";
import { CodeEditor } from "./components/CodeEditor.jsx";
import { ConsolePanel } from "./components/ConsolePanel.jsx";
import { ExecutionPanel } from "./components/ExecutionPanel.jsx";
import { FileSidebar } from "./components/FileSidebar.jsx";
import { LandingPage } from "./components/LandingPage.jsx";
import { LogoMark } from "./components/LogoMark.jsx";
import { MemoryViewer } from "./components/MemoryViewer.jsx";
import { RegisterPanel } from "./components/RegisterPanel.jsx";
import { SettingsPanel } from "./components/SettingsPanel.jsx";
import { SAMPLE_PROGRAMS } from "./samplePrograms.js";
import "./index.css";

const DEFAULT_SOURCE = SAMPLE_PROGRAMS.addWithHexData.code;
const STORAGE_KEY = "mano-workspace-files-v1";
const ACTIVE_FILE_KEY = "mano-workspace-active-file-v1";
const OPEN_TABS_KEY = "mano-workspace-open-tabs-v1";
const APPEARANCE_KEY = "mano-workspace-appearance-v1";

function saveTextFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

function createFileRecord(name, content = "") {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    name,
    content,
    updatedAt: Date.now(),
  };
}

function getDefaultWorkspace() {
  const starter = createFileRecord("MAIN", DEFAULT_SOURCE);
  return {
    files: [starter],
    activeFileId: starter.id,
    openFileIds: [starter.id],
  };
}

function loadWorkspace() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const activeFileId = window.localStorage.getItem(ACTIVE_FILE_KEY);
    const rawOpenTabs = window.localStorage.getItem(OPEN_TABS_KEY);
    if (!raw) return getDefaultWorkspace();

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return getDefaultWorkspace();

    const files = parsed
      .filter((file) => file && typeof file.name === "string" && typeof file.content === "string")
      .map((file) => ({
        id: file.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        name: file.name.replace(/\.ASM$/i, "") || "UNTITLED",
        content: file.content,
        updatedAt: file.updatedAt ?? Date.now(),
      }));

    if (files.length === 0) return getDefaultWorkspace();

    const selectedId = files.some((file) => file.id === activeFileId) ? activeFileId : files[0].id;
    const parsedOpenTabs = (() => {
      try {
        const list = JSON.parse(rawOpenTabs ?? "[]");
        return Array.isArray(list) ? list.filter((id) => files.some((file) => file.id === id)) : [];
      } catch {
        return [];
      }
    })();

    return {
      files,
      activeFileId: selectedId,
      openFileIds: parsedOpenTabs.length ? parsedOpenTabs : [selectedId],
    };
  } catch {
    return getDefaultWorkspace();
  }
}

function loadAppearanceSettings() {
  const defaults = { theme: "dark", stylePreset: "studio", fontPreset: "modern", density: "comfortable" };
  try {
    const raw = window.localStorage.getItem(APPEARANCE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      theme: parsed.theme === "light" ? "light" : "dark",
      stylePreset: ["basic", "studio", "vscode", "mano"].includes(parsed.stylePreset) ? parsed.stylePreset : "studio",
      fontPreset: ["modern", "editor", "classic"].includes(parsed.fontPreset) ? parsed.fontPreset : "modern",
      density: parsed.density === "compact" ? "compact" : "comfortable",
    };
  } catch {
    return defaults;
  }
}

function sanitizeFileName(value) {
  return value.toUpperCase().replace(/\.ASM$/i, "").replace(/[^A-Z0-9_-]/g, "_").trim();
}

function buildAddressToLineMap(listing) {
  const map = new Map();
  listing.forEach((line) => {
    if (line.address !== null && line.address !== undefined) {
      map.set(line.address, line.lineNumber);
    }
  });
  return map;
}

function createEmptyAssembly() {
  return { lines: [], listing: [], image: [], symbolTable: new Map(), errors: [], startAddress: 0 };
}

function createAssemblyForSource(text) {
  return text.trim() ? assemble(text) : createEmptyAssembly();
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function makeLog(level, source, message, detail = "", line = null) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    time: nowTime(),
    level,
    source,
    message,
    detail,
    line,
  };
}

function collectAssemblyWarnings(sourceText) {
  const warnings = [];
  if (!sourceText.trim()) {
    warnings.push(makeLog("warning", "Assembler", "Editor is empty. Write assembly code or load a sample."));
    return warnings;
  }
  const codeLines = sourceText
    .split("\n")
    .map((line) => line.replace(/(\/\/|;).*$/, "").trim())
    .filter(Boolean);
  const hasOrg = codeLines.some((line) => /\bORG\b/i.test(line));
  const hasEnd = codeLines.some((line) => /\bEND\b/i.test(line));
  const hasHlt = codeLines.some((line) => /\bHLT\b/i.test(line));
  if (!hasOrg) {
    warnings.push(makeLog("warning", "Assembler", "No ORG directive found; program defaults to address 000."));
  }
  if (!hasEnd) {
    warnings.push(makeLog("warning", "Assembler", "Missing END directive at the end of source."));
  }
  if (!hasHlt) {
    warnings.push(makeLog("warning", "Assembler", "No HLT instruction detected; execution may loop or run into zeroed memory."));
  }
  return warnings;
}

export default function App() {
  const initialWorkspace = useMemo(() => loadWorkspace(), []);
  const initialAppearance = useMemo(() => loadAppearanceSettings(), []);
  const computerRef = useRef(new BasicComputer());
  const frameRef = useRef(null);
  const lastFrameTimeRef = useRef(0);
  const stepAccumulatorRef = useRef(0);
  const importInputRef = useRef(null);
  const didInitAssembleRef = useRef(false);

  const [files, setFiles] = useState(initialWorkspace.files);
  const [activeFileId, setActiveFileId] = useState(initialWorkspace.activeFileId);
  const [openFileIds, setOpenFileIds] = useState(initialWorkspace.openFileIds ?? [initialWorkspace.activeFileId]);
  const [dirtyFileIds, setDirtyFileIds] = useState([]);
  const [source, setSource] = useState(
    () => initialWorkspace.files.find((file) => file.id === initialWorkspace.activeFileId)?.content ?? "",
  );
  const [assembly, setAssembly] = useState(() =>
    createAssemblyForSource(initialWorkspace.files.find((file) => file.id === initialWorkspace.activeFileId)?.content ?? ""),
  );
  const [computerState, setComputerState] = useState(() => computerRef.current.getState());
  const [changedRegisters, setChangedRegisters] = useState([]);
  const [changedFlags, setChangedFlags] = useState([]);
  const [history, setHistory] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [inputBuffer, setInputBuffer] = useState("");
  const [runSpeed, setRunSpeed] = useState(2);
  const [bottomTab, setBottomTab] = useState("listing");
  const [inspectorView, setInspectorView] = useState("registers");
  const [memoryDisplayMode, setMemoryDisplayMode] = useState("hex");
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [appearance, setAppearance] = useState(initialAppearance);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState("editor");
  const [showWelcome, setShowWelcome] = useState(true);
  const [isWelcomeClosing, setIsWelcomeClosing] = useState(false);
  const [toast, setToast] = useState(null);

  // Resizable & collapsible LeetCode-style pane state
  const [leftWidth, setLeftWidth] = useState(236);
  const [rightWidth, setRightWidth] = useState(430);
  const [bottomHeight, setBottomHeight] = useState(215);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [bottomCollapsed, setBottomCollapsed] = useState(false);
  const [activeResizer, setActiveResizer] = useState(null);

  const startResize = useCallback(
    (kind, event) => {
      event.preventDefault();
      const startX = event.clientX;
      const startY = event.clientY;
      const startLeft = leftWidth;
      const startRight = rightWidth;
      const startBottom = bottomHeight;

      setActiveResizer(kind);
      document.body.style.userSelect = "none";
      document.body.style.cursor = kind === "bottom" ? "row-resize" : "col-resize";

      const onMove = (moveEvent) => {
        if (kind === "left") {
          const next = startLeft + (moveEvent.clientX - startX);
          if (next < 110) {
            setLeftCollapsed(true);
          } else {
            setLeftCollapsed(false);
            setLeftWidth(Math.min(440, Math.max(168, next)));
          }
        } else if (kind === "right") {
          const next = startRight - (moveEvent.clientX - startX);
          if (next < 160) {
            setRightCollapsed(true);
          } else {
            setRightCollapsed(false);
            setRightWidth(Math.min(640, Math.max(280, next)));
          }
        } else if (kind === "bottom") {
          const next = startBottom - (moveEvent.clientY - startY);
          if (next < 90) {
            setBottomCollapsed(true);
          } else {
            setBottomCollapsed(false);
            setBottomHeight(Math.min(480, Math.max(130, next)));
          }
        }
      };

      const onUp = () => {
        setActiveResizer(null);
        document.body.style.userSelect = "";
        document.body.style.cursor = "";
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [leftWidth, rightWidth, bottomHeight],
  );

  const activeFile = useMemo(
    () => (activeFileId ? files.find((file) => file.id === activeFileId) ?? null : null),
    [files, activeFileId],
  );

  const addressToLine = useMemo(() => buildAddressToLineMap(assembly.listing), [assembly]);
  const errorLines = useMemo(() => new Set(assembly.errors.map((error) => error.lineNumber)), [assembly]);

  const syncCpuState = useCallback(
    (result) => {
      setComputerState(result.state);
      setChangedRegisters(result.changedRegisters ?? []);
      setChangedFlags(result.changedFlags ?? []);
      if (result.rtl) {
        const line = addressToLine.get(result.state.registers.PC) ?? addressToLine.get(result.state.registers.AR) ?? null;
        setHistory((prev) =>
          [
            {
              id: `${Date.now()}-${prev.length}`,
              timing: result.state.meta.timing,
              phase: result.state.meta.phase,
              rtl: result.rtl,
              line,
            },
          ]
            .concat(prev)
            .slice(0, 20),
        );
      }
    },
    [addressToLine],
  );

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
  }, [files]);

  useEffect(() => {
    if (activeFileId) {
      window.localStorage.setItem(ACTIVE_FILE_KEY, activeFileId);
    } else {
      window.localStorage.removeItem(ACTIVE_FILE_KEY);
    }
  }, [activeFileId]);

  useEffect(() => {
    window.localStorage.setItem(OPEN_TABS_KEY, JSON.stringify(openFileIds));
  }, [openFileIds]);

  useEffect(() => {
    setSource(activeFile ? activeFile.content : "");
  }, [activeFile]);

  const addConsoleLog = useCallback((level, logSource, message, detail = "", line = null) => {
    setConsoleLogs((prev) => [makeLog(level, logSource, message, detail, line), ...prev].slice(0, 120));
  }, []);

  const handleAssemble = () => {
    const nextAssembly = createAssemblyForSource(source);
    setAssembly(nextAssembly);
    setHistory([]);
    setChangedRegisters([]);
    setChangedFlags([]);
    setIsRunning(false);

    const computer = computerRef.current;
    computer.reset();
    const warnings = collectAssemblyWarnings(source);
    const batch = [];

    if (nextAssembly.errors.length === 0) {
      computer.loadProgram(nextAssembly.image, nextAssembly.startAddress);
      if (activeFileId) {
        setDirtyFileIds((prev) => prev.filter((id) => id !== activeFileId));
      }
      const startHex = nextAssembly.startAddress.toString(16).toUpperCase().padStart(3, "0");
      batch.push(
        makeLog(
          "success",
          "Assembler",
          `Build succeeded — ${nextAssembly.image.length} words loaded at ORG ${startHex}`,
          `${nextAssembly.symbolTable.size} symbols · 0 errors · ${warnings.length} warning${warnings.length === 1 ? "" : "s"}`,
        ),
      );
      batch.push(...warnings);
      setToast({ kind: "success", text: "Assembled and loaded into memory." });
    } else {
      batch.push(
        makeLog(
          "info",
          "Assembler",
          `Build stopped with ${nextAssembly.errors.length} error${nextAssembly.errors.length > 1 ? "s" : ""}`,
          "Fix the reported lines below and re-assemble (Ctrl+S).",
        ),
      );
      nextAssembly.errors.forEach((err) => {
        batch.push(makeLog("error", "Assembler", err.message, err.suggestion ?? "", err.lineNumber));
      });
      batch.push(...warnings);
      setBottomCollapsed(false);
      setBottomTab("console");
      setToast({
        kind: "error",
        text: `Assembly failed with ${nextAssembly.errors.length} issue${nextAssembly.errors.length > 1 ? "s" : ""}.`,
      });
    }

    setConsoleLogs((prev) => [...batch, ...prev].slice(0, 120));
    setComputerState(computer.getState());
  };

  const handleStep = () => {
    if (assembly.errors.length > 0) return;
    const result = computerRef.current.stepMicroOperation(true);
    syncCpuState(result);
    if (result.state.meta.halted) {
      setIsRunning(false);
      addConsoleLog("info", "CPU", "Program halted (HLT executed).");
    }
  };

  const handleRun = () => {
    if (assembly.errors.length > 0) {
      addConsoleLog("error", "CPU", "Cannot run while assembly errors exist.");
      setBottomCollapsed(false);
      setBottomTab("console");
      setToast({ kind: "error", text: "Fix assembly errors before running." });
      return;
    }
    setIsRunning((prev) => !prev);
    if (!isRunning) {
      computerRef.current.start();
      addConsoleLog("info", "CPU", `Execution started at ${runSpeed}x speed.`);
    } else {
      computerRef.current.stop();
      addConsoleLog("info", "CPU", "Execution paused.");
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setHistory([]);
    setChangedRegisters([]);
    setChangedFlags([]);
    const computer = computerRef.current;
    computer.reset();
    if (assembly.errors.length === 0) {
      computer.loadProgram(assembly.image, assembly.startAddress);
    }
    setComputerState(computer.getState());
    addConsoleLog("info", "CPU", "Registers, flags, and memory reset.");
  };

  const handleAppearanceChange = (key, value) => {
    setAppearance((prev) => ({ ...prev, [key]: value }));
  };

  const handleToggleTheme = () => {
    setAppearance((prev) => ({ ...prev, theme: prev.theme === "dark" ? "light" : "dark" }));
  };

  const handleClearSource = () => {
    if (!window.confirm("Clear the active editor?")) return;
    setSource("");
    if (activeFileId) {
      setDirtyFileIds((prev) => (prev.includes(activeFileId) ? prev : [...prev, activeFileId]));
      setFiles((prev) =>
        prev.map((file) => (file.id === activeFileId ? { ...file, content: "", updatedAt: Date.now() } : file)),
      );
    }
    setAssembly(createEmptyAssembly());
    setHistory([]);
    setChangedRegisters([]);
    setChangedFlags([]);
    setIsRunning(false);
    computerRef.current.reset();
    setComputerState(computerRef.current.getState());
  };

  const handleLoadSample = (key) => {
    if (!key || !SAMPLE_PROGRAMS[key]) return;
    const code = SAMPLE_PROGRAMS[key].code;
    setSource(code);
    if (activeFileId) {
      setDirtyFileIds((prev) => (prev.includes(activeFileId) ? prev : [...prev, activeFileId]));
      setFiles((prev) =>
        prev.map((file) => (file.id === activeFileId ? { ...file, content: code, updatedAt: Date.now() } : file)),
      );
    }
    setTimeout(() => {
      const nextAssembly = createAssemblyForSource(code);
      setAssembly(nextAssembly);
      const computer = computerRef.current;
      computer.reset();
      if (nextAssembly.errors.length === 0) {
        computer.loadProgram(nextAssembly.image, nextAssembly.startAddress);
        if (activeFileId) {
          setDirtyFileIds((prev) => prev.filter((id) => id !== activeFileId));
        }
        setToast({ kind: "success", text: `Loaded ${SAMPLE_PROGRAMS[key].name}.` });
      } else {
        setToast({
          kind: "error",
          text: `Sample loaded with ${nextAssembly.errors.length} issue${nextAssembly.errors.length > 1 ? "s" : ""}.`,
        });
      }
      setComputerState(computer.getState());
      setHistory([]);
      setChangedRegisters([]);
      setChangedFlags([]);
      setBottomTab("listing");
      setIsRunning(false);
    }, 0);
  };

  const handleLoadInput = () => {
    if (!inputBuffer) return;
    computerRef.current.queueInput(inputBuffer);
    setComputerState(computerRef.current.getState());
    addConsoleLog("info", "I-O", `Queued ASCII input: "${inputBuffer}".`);
    setInputBuffer("");
    setToast({ kind: "success", text: "Input queued in INPR buffer." });
  };

  const handleSourceChange = (nextSource) => {
    setSource(nextSource);
    if (!activeFileId) return;
    setDirtyFileIds((prev) => (prev.includes(activeFileId) ? prev : [...prev, activeFileId]));
    setFiles((prev) =>
      prev.map((file) => (file.id === activeFileId ? { ...file, content: nextSource, updatedAt: Date.now() } : file)),
    );
  };

  const handleOpenFile = (fileId) => {
    setOpenFileIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));
    setActiveFileId(fileId);
    const file = files.find((entry) => entry.id === fileId);
    if (file) {
      setSource(file.content);
      setAssembly(createAssemblyForSource(file.content));
    }
  };

  const handleCloseFileTab = (fileId) => {
    setOpenFileIds((prev) => {
      const nextOpenIds = prev.filter((id) => id !== fileId);
      if (activeFileId === fileId) {
        const fallbackId = nextOpenIds[nextOpenIds.length - 1] ?? null;
        setActiveFileId(fallbackId);
        if (fallbackId) {
          const fallbackFile = files.find((file) => file.id === fallbackId);
          if (fallbackFile) {
            setSource(fallbackFile.content);
            setAssembly(createAssemblyForSource(fallbackFile.content));
          }
        } else {
          setSource("");
          setAssembly(createEmptyAssembly());
        }
      }
      return nextOpenIds;
    });
  };

  const handleCreateFile = () => {
    const input = window.prompt("New assembly file name:");
    if (!input) return;
    const name = sanitizeFileName(input);
    if (!name) {
      setToast({ kind: "error", text: "File name cannot be empty." });
      return;
    }
    if (files.some((file) => file.name === name)) {
      setToast({ kind: "error", text: `${name}.asm already exists.` });
      return;
    }
    const newFile = createFileRecord(name, "");
    setFiles((prev) => [...prev, newFile]);
    setOpenFileIds((prev) => [...prev, newFile.id]);
    setActiveFileId(newFile.id);
    setSource("");
    setAssembly(createEmptyAssembly());
    computerRef.current.reset();
    setComputerState(computerRef.current.getState());
    setDirtyFileIds((prev) => prev.filter((id) => id !== newFile.id));
    setToast({ kind: "success", text: `Created ${name}.asm` });
  };

  const handleRenameFile = (fileId) => {
    const target = files.find((file) => file.id === fileId);
    if (!target) return;
    const input = window.prompt("Rename assembly file:", target.name);
    if (!input) return;
    const nextName = sanitizeFileName(input);
    if (!nextName) {
      setToast({ kind: "error", text: "File name cannot be empty." });
      return;
    }
    if (files.some((file) => file.id !== fileId && file.name === nextName)) {
      setToast({ kind: "error", text: `${nextName}.asm already exists.` });
      return;
    }
    setFiles((prev) => prev.map((file) => (file.id === fileId ? { ...file, name: nextName } : file)));
    setToast({ kind: "success", text: `Renamed to ${nextName}.asm` });
  };

  const handleDeleteFile = (fileId) => {
    const target = files.find((file) => file.id === fileId);
    if (!target) return;
    if (files.length === 1) {
      setToast({ kind: "error", text: "At least one .asm file must remain." });
      return;
    }
    if (!window.confirm(`Delete ${target.name}.asm?`)) return;
    const nextFiles = files.filter((file) => file.id !== fileId);
    setFiles(nextFiles);
    setOpenFileIds((prev) => prev.filter((id) => id !== fileId));
    setDirtyFileIds((prev) => prev.filter((id) => id !== fileId));
    if (activeFileId === fileId) {
      const nextActive = nextFiles[0] ?? null;
      setActiveFileId(nextActive?.id ?? null);
      setSource(nextActive?.content ?? "");
      setAssembly(createAssemblyForSource(nextActive?.content ?? ""));
    }
    setToast({ kind: "success", text: `Deleted ${target.name}.asm` });
  };

  const handleExportFile = useCallback(() => {
    if (!activeFile) return;
    saveTextFile(`${activeFile.name}.asm`, activeFile.content);
    setDirtyFileIds((prev) => prev.filter((id) => id !== activeFile.id));
    setToast({ kind: "success", text: `Exported ${activeFile.name}.asm` });
  }, [activeFile]);

  const handleOpenImportPicker = useCallback(() => {
    importInputRef.current?.click();
  }, []);

  const handleImportFile = async (event) => {
    const fileObject = event.target.files?.[0];
    if (!fileObject) return;
    try {
      const importedContent = await fileObject.text();
      const rawName = fileObject.name.replace(/\.[^.]+$/, "");
      const baseName = sanitizeFileName(rawName || "IMPORTED");
      let nextName = baseName || "IMPORTED";
      let suffix = 1;
      while (files.some((file) => file.name === nextName)) {
        nextName = `${baseName}_${suffix}`;
        suffix += 1;
      }
      const newFile = createFileRecord(nextName, importedContent.toUpperCase());
      setFiles((prev) => [...prev, newFile]);
      setOpenFileIds((prev) => [...prev, newFile.id]);
      setActiveFileId(newFile.id);
      setSource(newFile.content);
      setAssembly(createAssemblyForSource(newFile.content));
      setDirtyFileIds((prev) => prev.filter((id) => id !== newFile.id));
      setBottomTab("listing");
      setToast({ kind: "success", text: `Imported ${newFile.name}.asm` });
    } catch {
      setToast({ kind: "error", text: "Could not import that file." });
    } finally {
      event.target.value = "";
    }
  };

  useEffect(() => {
    if (didInitAssembleRef.current) return;
    didInitAssembleRef.current = true;
    handleAssemble();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = appearance.theme;
    document.documentElement.dataset.stylePreset = appearance.stylePreset;
    document.documentElement.dataset.fontPreset = appearance.fontPreset;
    document.documentElement.dataset.density = appearance.density;
    window.localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance));
  }, [appearance]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!isSettingsOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setIsSettingsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSettingsOpen]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const isModifier = event.ctrlKey || event.metaKey;
      const target = event.target;
      const isTypingTarget =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if (isModifier && event.shiftKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        handleExportFile();
      } else if (isModifier && event.key.toLowerCase() === "s") {
        event.preventDefault();
        handleAssemble();
      } else if (isModifier && event.key.toLowerCase() === "o") {
        event.preventDefault();
        handleOpenImportPicker();
      } else if (isModifier && event.key.toLowerCase() === "n") {
        event.preventDefault();
        handleCreateFile();
      } else if (event.key === "F5") {
        event.preventDefault();
        handleRun();
      } else if (event.key === "F10" && !isTypingTarget) {
        event.preventDefault();
        handleStep();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  useEffect(() => {
    if (!isRunning) {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      lastFrameTimeRef.current = 0;
      stepAccumulatorRef.current = 0;
      return undefined;
    }

    const targetMicroStepsPerSecond = 10 * runSpeed;
    const maxStepsPerFrame = 320;

    const tick = (timestamp) => {
      if (!lastFrameTimeRef.current) lastFrameTimeRef.current = timestamp;
      const elapsedMs = timestamp - lastFrameTimeRef.current;
      lastFrameTimeRef.current = timestamp;
      stepAccumulatorRef.current += (elapsedMs * targetMicroStepsPerSecond) / 1000;

      const stepsToRun = Math.min(maxStepsPerFrame, Math.floor(stepAccumulatorRef.current));
      if (stepsToRun > 0) {
        stepAccumulatorRef.current -= stepsToRun;
        let latestResult = null;
        for (let i = 0; i < stepsToRun; i += 1) {
          latestResult = computerRef.current.stepMicroOperation();
          if (latestResult.done || latestResult.state.meta.halted) {
            syncCpuState(latestResult);
            setIsRunning(false);
            frameRef.current = null;
            return;
          }
        }
        if (latestResult) syncCpuState(latestResult);
      }
      frameRef.current = window.requestAnimationFrame(tick);
    };

    frameRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      lastFrameTimeRef.current = 0;
      stepAccumulatorRef.current = 0;
    };
  }, [isRunning, runSpeed, syncCpuState]);

  const currentEditorLine = addressToLine.get(computerState.registers.PC) ?? null;
  const consoleErrorCount = useMemo(
    () => consoleLogs.filter((entry) => entry.level === "error").length,
    [consoleLogs],
  );
  const consoleWarningCount = useMemo(
    () => consoleLogs.filter((entry) => entry.level === "warning").length,
    [consoleLogs],
  );

  const handleEnterApp = () => {
    setIsWelcomeClosing(true);
    window.setTimeout(() => {
      setShowWelcome(false);
      setIsWelcomeClosing(false);
    }, 220);
  };

  const handleOpenSampleFromLanding = (key) => {
    if (key && SAMPLE_PROGRAMS[key]) {
      handleLoadSample(key);
    }
    handleEnterApp();
  };

  if (showWelcome) {
    return (
      <div className={isWelcomeClosing ? "intro-screen-shell is-leaving" : "intro-screen-shell"}>
        <LandingPage
          onEnter={handleEnterApp}
          onOpenSample={handleOpenSampleFromLanding}
          theme={appearance.theme}
          onToggleTheme={handleToggleTheme}
        />
      </div>
    );
  }

  return (
    <div className="app-shell">
      {toast ? (
        <div className={`toast-notice ${toast.kind}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      ) : null}

      <header className="ide-header">
        <div className="ide-header-left">
          <button
            type="button"
            className="icon-btn sidebar-toggle-btn"
            onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
            aria-label="Toggle file explorer"
          >
            <FolderOpen />
          </button>
          <button
            type="button"
            className="brand-home-btn"
            onClick={() => {
              setIsRunning(false);
              setShowWelcome(true);
            }}
            aria-label="Go to Codembly landing page"
            title="Back to landing page"
          >
            <LogoMark size={26} />
            <span className="brand-title">Codembly</span>
          </button>
          <span
            className={`status-pill header-status-pill ${computerState.meta.halted ? "is-halted" : isRunning ? "is-running" : assembly.errors.length ? "is-error" : ""}`}
          >
            {computerState.meta.halted
              ? "Halted"
              : isRunning
                ? "Running"
                : assembly.errors.length
                  ? `${assembly.errors.length} error${assembly.errors.length === 1 ? "" : "s"}`
                  : `PC ${computerState.registers.PC.toString(16).toUpperCase().padStart(3, "0")}`}
          </span>
        </div>

        {/* LeetCode / Android Studio-style centered Run Control Group */}
        <div className="header-run-bar" role="toolbar" aria-label="Execution controls">
          <button type="button" className="run-seg-btn is-primary" onClick={handleAssemble} title="Assemble (Ctrl+S)">
            <Wrench aria-hidden="true" />
            <span>Assemble</span>
          </button>
          <button
            type="button"
            className={`run-seg-btn ${isRunning ? "is-pause" : "is-run"}`}
            onClick={handleRun}
            disabled={assembly.errors.length > 0}
            title="Run or Pause (F5)"
          >
            {isRunning ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            <span>{isRunning ? "Pause" : "Run"}</span>
          </button>
          <button
            type="button"
            className="run-seg-btn"
            onClick={handleStep}
            disabled={assembly.errors.length > 0 || isRunning}
            title="Step micro-operation (F10)"
          >
            <StepForward aria-hidden="true" />
            <span>Step</span>
          </button>
          <button type="button" className="run-seg-btn" onClick={handleReset} title="Reset CPU state">
            <RotateCcw aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="ide-header-right">
          <input
            ref={importInputRef}
            type="file"
            accept=".asm,.txt,text/plain"
            className="hidden-file-input"
            onChange={handleImportFile}
          />
          <select
            className="sample-select"
            defaultValue=""
            aria-label="Load sample program"
            onChange={(event) => handleLoadSample(event.target.value)}
          >
            <option value="" disabled>
              Load sample…
            </option>
            {Object.entries(SAMPLE_PROGRAMS).map(([key, sample]) => (
              <option key={key} value={key}>
                {sample.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="icon-btn"
            onClick={handleToggleTheme}
            aria-label={appearance.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={appearance.theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {appearance.theme === "dark" ? <Sun /> : <Moon />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsSettingsOpen(true)}
            aria-label="Open settings and guide"
            title="Settings & How to use"
          >
            <Settings2 />
          </button>
        </div>
      </header>

      <nav className="mobile-pane-switcher" aria-label="Workspace view">
        <button type="button" className={mobilePane === "editor" ? "is-active" : ""} onClick={() => setMobilePane("editor")}>
          Editor
        </button>
        <button type="button" className={mobilePane === "inspector" ? "is-active" : ""} onClick={() => setMobilePane("inspector")}>
          Inspector
        </button>
      </nav>

      <SettingsPanel
        isOpen={isSettingsOpen}
        settings={appearance}
        onChange={handleAppearanceChange}
        onClose={() => setIsSettingsOpen(false)}
      />

      <main className="ide-flex-workspace" data-mobile-pane={mobilePane}>
        {/* LEFT PANE: Files Sidebar or LeetCode Vertical Collapsed Rail */}
        {leftCollapsed ? (
          <div className="collapsed-rail collapsed-rail-left" aria-label="Collapsed file explorer">
            <button
              type="button"
              className="icon-btn rail-expand-btn"
              onClick={() => setLeftCollapsed(false)}
              aria-label="Expand file explorer"
              title="Expand Files"
            >
              <PanelLeftOpen />
            </button>
            <button
              type="button"
              className="rail-tab-btn"
              onClick={() => setLeftCollapsed(false)}
              title="Open Files explorer"
            >
              <FolderOpen aria-hidden="true" />
              <span>Files</span>
            </button>
          </div>
        ) : (
          <div className="pane-slot-left" style={{ width: `${leftWidth}px` }}>
            <FileSidebar
              files={files}
              activeFileId={activeFileId}
              onOpenFile={handleOpenFile}
              onCreateFile={handleCreateFile}
              onRenameFile={handleRenameFile}
              onDeleteFile={handleDeleteFile}
              onImportFile={handleOpenImportPicker}
              onExportFile={handleExportFile}
              canExport={Boolean(activeFile)}
              isMobileOpen={isMobileSidebarOpen}
              onCloseMobile={() => setIsMobileSidebarOpen(false)}
              onCollapse={() => setLeftCollapsed(true)}
            />
          </div>
        )}

        {!leftCollapsed ? (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize file explorer"
            className={`resizer resizer-v ${activeResizer === "left" ? "is-dragging" : ""}`}
            onPointerDown={(e) => startResize("left", e)}
          />
        ) : null}

        {/* CENTER PANE: Editor + Resizable Bottom Drawer (Listing | Steps) */}
        <section className="ide-center" aria-label="Assembly editor workspace">
          <div className="editor-tab-strip" role="tablist" aria-label="Open assembly files">
            {openFileIds.map((fileId) => {
              const file = files.find((entry) => entry.id === fileId);
              if (!file) return null;
              const isActive = file.id === activeFileId;
              return (
                <button
                  key={file.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`editor-tab-chip ${isActive ? "is-active" : ""}`}
                  onClick={() => handleOpenFile(file.id)}
                >
                  <span>
                    {file.name}.asm
                    {dirtyFileIds.includes(file.id) ? (
                      <span className="dirty-indicator" aria-label="Unsaved changes" title="Unsaved changes" />
                    ) : null}
                  </span>
                  <span
                    className="editor-tab-close"
                    role="button"
                    tabIndex={0}
                    aria-label={`Close ${file.name}.asm`}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleCloseFileTab(file.id);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        handleCloseFileTab(file.id);
                      }
                    }}
                  >
                    <X />
                  </span>
                </button>
              );
            })}
          </div>

          {activeFile ? (
            <>
              <div className="editor-subbar">
                <div className="editor-subbar-left">
                  <span className="editor-lang-badge">
                    <FileCode2 aria-hidden="true" />
                    Mano ASM
                  </span>
                  <button type="button" className="subbar-btn danger" onClick={handleClearSource} title="Clear active editor">
                    <Trash2 aria-hidden="true" />
                    Clear
                  </button>
                </div>

                <div className="editor-subbar-right">
                  <div className="toolbar-input-group">
                    <input
                      type="text"
                      className="toolbar-input"
                      value={inputBuffer}
                      onChange={(event) => setInputBuffer(event.target.value.toUpperCase())}
                      placeholder="ASCII input"
                      aria-label="ASCII input buffer"
                    />
                    <button type="button" className="subbar-btn" onClick={handleLoadInput}>
                      Load
                    </button>
                  </div>
                  <div className="speed-control">
                    <label htmlFor="speed-bar">Speed</label>
                    <input
                      id="speed-bar"
                      type="range"
                      min="1"
                      max="20"
                      step="1"
                      value={runSpeed}
                      onChange={(event) => setRunSpeed(Number(event.target.value))}
                    />
                    <span className="speed-value">{runSpeed}x</span>
                  </div>
                </div>
              </div>

              <CodeEditor
                value={source}
                onChange={handleSourceChange}
                activeLine={currentEditorLine}
                errorLines={errorLines}
                isDark={appearance.theme === "dark"}
              />
            </>
          ) : (
            <div className="editor-empty-state">
              <div>
                <h3>No file open</h3>
                <p>Create a new file, import an existing <code>.asm</code> program, or pick a sample below.</p>
              </div>
              <div className="editor-empty-actions">
                <button type="button" className="action-btn action-btn-primary" onClick={handleCreateFile}>
                  New file
                </button>
                <button type="button" className="action-btn" onClick={handleOpenImportPicker}>
                  Import file
                </button>
              </div>
              <div className="editor-empty-sample-list">
                {Object.entries(SAMPLE_PROGRAMS).slice(0, 4).map(([key, sample]) => (
                  <button key={key} type="button" className="editor-empty-sample" onClick={() => handleLoadSample(key)}>
                    {sample.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* BOTTOM PANE: Draggable Splitter + Listing & Steps OR LeetCode Horizontal Strip */}
          {bottomCollapsed ? (
            <div className="collapsed-rail-bottom" role="tablist" aria-label="Bottom panel tabs">
              <div className="rail-h-group">
                <button
                  type="button"
                  className="rail-h-btn"
                  onClick={() => {
                    setBottomTab("listing");
                    setBottomCollapsed(false);
                  }}
                >
                  <ListOrdered aria-hidden="true" />
                  Listing
                </button>
                <button
                  type="button"
                  className="rail-h-btn"
                  onClick={() => {
                    setBottomTab("steps");
                    setBottomCollapsed(false);
                  }}
                >
                  <StepForward aria-hidden="true" />
                  Steps
                </button>
                <button
                  type="button"
                  className="rail-h-btn"
                  onClick={() => {
                    setBottomTab("console");
                    setBottomCollapsed(false);
                  }}
                >
                  <Terminal aria-hidden="true" />
                  Console
                  {consoleErrorCount > 0 ? (
                    <span className="tab-badge">{consoleErrorCount}</span>
                  ) : consoleWarningCount > 0 ? (
                    <span className="tab-badge is-warn">{consoleWarningCount}</span>
                  ) : null}
                </button>
              </div>
              <button
                type="button"
                className="icon-btn panel-hover-btn"
                onClick={() => setBottomCollapsed(false)}
                aria-label="Expand bottom panel"
                title="Expand bottom panel"
              >
                <PanelBottomOpen />
              </button>
            </div>
          ) : (
            <>
              <div
                role="separator"
                aria-orientation="horizontal"
                aria-label="Resize bottom panel"
                className={`resizer resizer-h ${activeResizer === "bottom" ? "is-dragging" : ""}`}
                onPointerDown={(e) => startResize("bottom", e)}
              />
              <section
                className="bottom-drawer"
                style={{ height: `${bottomHeight}px` }}
                aria-label="Listing and execution steps"
              >
                <div className="drawer-tab-bar" role="tablist">
                  <div className="drawer-tab-group">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bottomTab === "listing"}
                      className={bottomTab === "listing" ? "is-active" : ""}
                      onClick={() => setBottomTab("listing")}
                    >
                      <ListOrdered aria-hidden="true" />
                      Listing
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bottomTab === "steps"}
                      className={bottomTab === "steps" ? "is-active" : ""}
                      onClick={() => setBottomTab("steps")}
                    >
                      <StepForward aria-hidden="true" />
                      Steps
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bottomTab === "console"}
                      className={bottomTab === "console" ? "is-active" : ""}
                      onClick={() => setBottomTab("console")}
                    >
                      <Terminal aria-hidden="true" />
                      Console
                      {consoleErrorCount > 0 ? (
                        <span className="tab-badge">{consoleErrorCount}</span>
                      ) : consoleWarningCount > 0 ? (
                        <span className="tab-badge is-warn">{consoleWarningCount}</span>
                      ) : null}
                    </button>
                  </div>
                  <button
                    type="button"
                    className="icon-btn drawer-collapse-btn panel-hover-btn"
                    onClick={() => setBottomCollapsed(true)}
                    aria-label="Collapse bottom panel"
                    title="Collapse panel"
                  >
                    <PanelBottomClose />
                  </button>
                </div>
                <div className="drawer-body">
                  {bottomTab === "listing" ? (
                    <AssemblerSummary listing={assembly.listing} symbols={assembly.symbolTable} />
                  ) : bottomTab === "steps" ? (
                    <ExecutionPanel meta={computerState.meta} history={history} currentLine={currentEditorLine} />
                  ) : (
                    <ConsolePanel logs={consoleLogs} onClear={() => setConsoleLogs([])} />
                  )}
                </div>
              </section>
            </>
          )}
        </section>

        {!rightCollapsed ? (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize inspector"
            className={`resizer resizer-v ${activeResizer === "right" ? "is-dragging" : ""}`}
            onPointerDown={(e) => startResize("right", e)}
          />
        ) : null}

        {/* RIGHT PANE: Inspector (Registers | Memory | I-O) OR LeetCode Vertical Collapsed Rail */}
        {rightCollapsed ? (
          <div className="collapsed-rail collapsed-rail-right" aria-label="Collapsed inspector tabs">
            <button
              type="button"
              className="icon-btn rail-expand-btn"
              onClick={() => setRightCollapsed(false)}
              aria-label="Expand inspector"
              title="Expand Inspector"
            >
              <PanelRightOpen />
            </button>
            <button
              type="button"
              className="rail-tab-btn"
              onClick={() => {
                setInspectorView("registers");
                setRightCollapsed(false);
              }}
              title="Open Registers"
            >
              <Cpu aria-hidden="true" />
              <span>Registers</span>
            </button>
            <button
              type="button"
              className="rail-tab-btn"
              onClick={() => {
                if (!isRunning) {
                  setInspectorView("memory");
                  setRightCollapsed(false);
                }
              }}
              disabled={isRunning}
              title="Open Memory"
            >
              <HardDrive aria-hidden="true" />
              <span>Memory</span>
            </button>
            <button
              type="button"
              className="rail-tab-btn"
              onClick={() => {
                if (!isRunning) {
                  setInspectorView("io");
                  setRightCollapsed(false);
                }
              }}
              disabled={isRunning}
              title="Open I-O"
            >
              <Terminal aria-hidden="true" />
              <span>I-O</span>
            </button>
          </div>
        ) : (
          <aside className="ide-inspector" style={{ width: `${rightWidth}px` }} aria-label="CPU and runtime inspector">
            <div className="inspector-tabs-bar">
              <div className="inspector-tabs inspector-tabs-3" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorView === "registers"}
                  className={`inspector-tab ${inspectorView === "registers" ? "is-active" : ""}`}
                  onClick={() => setInspectorView("registers")}
                >
                  Registers
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorView === "memory"}
                  disabled={isRunning}
                  className={`inspector-tab ${inspectorView === "memory" ? "is-active" : ""}`}
                  onClick={() => setInspectorView("memory")}
                  title={isRunning ? "Pause execution to inspect memory" : "Memory viewer"}
                >
                  Memory
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorView === "io"}
                  disabled={isRunning}
                  className={`inspector-tab ${inspectorView === "io" ? "is-active" : ""}`}
                  onClick={() => setInspectorView("io")}
                  title={isRunning ? "Pause execution to inspect I-O" : "Output and assembler errors"}
                >
                  I-O
                </button>
              </div>
              <button
                type="button"
                className="icon-btn desktop-only-btn panel-hover-btn"
                onClick={() => setRightCollapsed(true)}
                aria-label="Collapse inspector"
                title="Collapse Inspector"
              >
                <PanelRightClose />
              </button>
            </div>

            <div className="inspector-body">
              {inspectorView === "registers" ? (
                <RegisterPanel
                  registers={computerState.registers}
                  changedRegisters={changedRegisters}
                  flags={computerState.flags}
                  changedFlags={changedFlags}
                />
              ) : inspectorView === "memory" ? (
                <MemoryViewer
                  memory={computerState.memory}
                  pc={computerState.registers.PC}
                  lastAccessedAddress={computerState.meta.lastAccessedAddress}
                  symbols={assembly.symbolTable}
                  listing={assembly.listing}
                  displayMode={memoryDisplayMode}
                  onDisplayModeChange={setMemoryDisplayMode}
                />
              ) : (
                <div className="io-view">
                  <section>
                    <div className="io-section-head">
                      <h3>Output (OUTR)</h3>
                    </div>
                    <pre className="terminal-output">{computerState.meta.outputBuffer || "No output yet."}</pre>
                  </section>

                  <section>
                    <div className="io-section-head">
                      <h3>Error log</h3>
                      <span className={`chip ${assembly.errors.length ? "chip-danger" : "chip-ok"}`}>
                        {assembly.errors.length ? `${assembly.errors.length} issues` : "No errors"}
                      </span>
                    </div>
                    {assembly.errors.length === 0 ? (
                      <p className="muted">Assembly completed cleanly.</p>
                    ) : (
                      assembly.errors.map((error, index) => (
                        <article key={`${error.lineNumber}-${index}`} className="error-item">
                          <strong>Line {error.lineNumber}</strong>
                          <p>{error.message}</p>
                          {error.suggestion ? <span>{error.suggestion}</span> : null}
                        </article>
                      ))
                    )}
                  </section>
                </div>
              )}
            </div>
          </aside>
        )}
      </main>

      <footer className="ide-footer">
        <span>© {new Date().getFullYear()} Codembly — Morris Mano Basic Computer Simulator</span>
        <div className="ide-footer-links">
          <a href="https://github.com/Vivek-code-xyz" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/vivek-khasiya-0aa6b1305/" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="mailto:khasiyavivek86@gmail.com">
            <Mail aria-hidden="true" />
            Email
          </a>
          <span>
            <MapPin aria-hidden="true" style={{ width: 12, height: 12, verticalAlign: "-1px", marginRight: 3 }} />
            Ahmedabad, India
          </span>
        </div>
      </footer>
    </div>
  );
}
