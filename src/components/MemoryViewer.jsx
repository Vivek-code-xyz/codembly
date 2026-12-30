import { useEffect, useMemo, useRef, useState } from "react";
import { formatAddress, formatWord, toSigned16 } from "../shared/mano.js";

const ROW_HEIGHT = 28;
const OVERSCAN = 8;

function formatDisplayValue(value, mode, type = "word") {
  if (mode === "dec") {
    return type === "address" ? String(value) : String(toSigned16(value));
  }
  return type === "address" ? formatAddress(value) : formatWord(value);
}

export function MemoryViewer({
  memory,
  pc,
  lastAccessedAddress,
  symbols = new Map(),
  listing = [],
  displayMode = "hex",
  onDisplayModeChange,
}) {
  const [searchValue, setSearchValue] = useState("");
  const [searchedAddress, setSearchedAddress] = useState(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(420);
  const scrollRef = useRef(null);
  const hasAutoJumpedRef = useRef(false);

  const labelLookup = useMemo(() => {
    const map = new Map();
    symbols.forEach((address, name) => {
      if (!map.has(address)) {
        map.set(address, []);
      }
      map.get(address).push(name);
    });
    return map;
  }, [symbols]);

  const listingLookup = useMemo(() => {
    const map = new Map();
    listing.forEach((line) => {
      if (line.address !== null && line.address !== undefined) {
        map.set(line.address, line);
      }
    });
    return map;
  }, [listing]);

  const symbolRows = useMemo(() => [...symbols.entries()].slice(0, 24), [symbols]);

  const jumpToAddress = (addr) => {
    const container = scrollRef.current;
    if (!container) return;
    const clamped = Math.max(0, Math.min(memory.length - 1, addr));
    const target = Math.max(0, clamped * ROW_HEIGHT - container.clientHeight / 2 + ROW_HEIGHT / 2);
    container.scrollTo({ top: target, behavior: "smooth" });
  };

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const measure = () => {
      const h = Math.min(1200, Math.max(200, container.clientHeight || 420));
      setViewportHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
    };
    measure();
    if (!hasAutoJumpedRef.current && pc > 0) {
      hasAutoJumpedRef.current = true;
      const target = Math.max(0, pc * ROW_HEIGHT - 80);
      container.scrollTop = target;
      setScrollTop(target);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [pc]);

  const handleLocateAddress = () => {
    const trimmed = searchValue.trim();
    if (!trimmed) return;
    const parsed = displayMode === "hex" ? Number.parseInt(trimmed, 16) : Number.parseInt(trimmed, 10);
    if (Number.isNaN(parsed) || parsed < 0 || parsed >= memory.length) return;
    setSearchedAddress(parsed);
    setSearchValue("");
    jumpToAddress(parsed);
  };

  // Virtual window so only ~30 DOM rows exist instead of 4096
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const endIndex = Math.min(memory.length, Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + OVERSCAN);
  const visibleRows = [];
  for (let address = startIndex; address < endIndex; address += 1) {
    const word = memory[address];
    const isPc = address === pc;
    const isAccessed = address === lastAccessedAddress;
    const labels = labelLookup.get(address) ?? [];
    const line = listingLookup.get(address);
    const roles = [];
    if (line?.kind === "instruction" || line?.kind === "directive") {
      roles.push(line.opcode);
    }
    if (isPc) roles.push("PC");
    if (isAccessed) roles.push("BUS");

    visibleRows.push(
      <div
        key={address}
        style={{ top: `${address * ROW_HEIGHT}px` }}
        className={`memory-row ${isPc ? "pc-row" : ""} ${isAccessed ? "accessed-row" : ""} ${searchedAddress === address ? "searched-row" : ""}`}
      >
        <span>{formatDisplayValue(address, displayMode, "address")}</span>
        <span>{labels.join(", ") || "—"}</span>
        <span>{formatDisplayValue(word, displayMode, "word")}</span>
        <span>{roles.join(" ") || "—"}</span>
      </div>,
    );
  }

  return (
    <div className="memory-view">
      <div className="memory-toolbar">
        <div className="memory-search">
          <input
            type="text"
            value={searchValue}
            onChange={(event) =>
              setSearchValue(displayMode === "hex" ? event.target.value.toUpperCase() : event.target.value)
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") handleLocateAddress();
            }}
            placeholder={displayMode === "hex" ? "Hex addr" : "Dec addr"}
            aria-label="Locate memory address"
          />
          <button type="button" onClick={handleLocateAddress}>
            Go
          </button>
          <button type="button" onClick={() => jumpToAddress(pc)} title="Jump to PC">
            PC
          </button>
        </div>
        <div className="segmented-toggle" role="group" aria-label="Number format">
          <button type="button" className={displayMode === "hex" ? "is-active" : ""} onClick={() => onDisplayModeChange?.("hex")}>
            HEX
          </button>
          <button type="button" className={displayMode === "dec" ? "is-active" : ""} onClick={() => onDisplayModeChange?.("dec")}>
            DEC
          </button>
        </div>
      </div>

      <div className="memory-table-head" aria-hidden="true">
        <span>Addr</span>
        <span>Label</span>
        <span>Data</span>
        <span>Role</span>
      </div>

      <div
        ref={scrollRef}
        className="memory-scroll-area"
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        <div style={{ height: `${memory.length * ROW_HEIGHT}px`, position: "relative" }}>
          {visibleRows}
        </div>
      </div>

      {symbolRows.length > 0 ? (
        <div className="symbol-watch">
          <div className="symbol-watch-head">Program variables</div>
          {symbolRows.map(([name, address]) => (
            <div key={name} className="symbol-watch-row">
              <span>{name}</span>
              <span>{formatDisplayValue(address, displayMode, "address")}</span>
              <span>{formatDisplayValue(memory[address] ?? 0, displayMode, "word")}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
