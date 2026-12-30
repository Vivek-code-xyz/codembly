import { Download, FileCode2, FileUp, PanelLeftClose, PencilLine, Plus, Trash2, X } from "lucide-react";

export function FileSidebar({
  files,
  activeFileId,
  onOpenFile,
  onCreateFile,
  onRenameFile,
  onDeleteFile,
  onImportFile,
  onExportFile,
  canExport,
  isMobileOpen = false,
  onCloseMobile,
  onCollapse,
}) {
  return (
    <aside
      className={`file-sidebar ${isMobileOpen ? "is-mobile-open" : ""}`}
      aria-label="Project files"
    >
      <div className="sidebar-head">
        <h2>Files</h2>
        <div className="sidebar-actions">
          <button type="button" className="icon-btn" onClick={onImportFile} aria-label="Import assembly file" title="Import file (Ctrl+O)">
            <FileUp />
          </button>
          <button type="button" className="icon-btn" onClick={onExportFile} disabled={!canExport} aria-label="Export active file" title="Export file (Ctrl+Shift+S)">
            <Download />
          </button>
          <button type="button" className="icon-btn" onClick={onCreateFile} aria-label="Create new file" title="New file (Ctrl+N)">
            <Plus />
          </button>
          {onCollapse ? (
            <button type="button" className="icon-btn desktop-only-btn panel-hover-btn" onClick={onCollapse} aria-label="Collapse file explorer" title="Collapse Files">
              <PanelLeftClose />
            </button>
          ) : null}
          {onCloseMobile && isMobileOpen ? (
            <button type="button" className="icon-btn" onClick={onCloseMobile} aria-label="Close file explorer">
              <X />
            </button>
          ) : null}
        </div>
      </div>

      <div className="sidebar-section-label">
        <span>Workspace</span>
        <span>{files.length}</span>
      </div>

      <div className="explorer-file-list" role="list">
        {files.map((file) => {
          const isActive = file.id === activeFileId;
          return (
            <div key={file.id} role="listitem" className={`explorer-file-row ${isActive ? "is-active" : ""}`}>
              <button
                type="button"
                className="explorer-file-main"
                onClick={() => {
                  onOpenFile(file.id);
                  onCloseMobile?.();
                }}
                aria-current={isActive ? "page" : undefined}
              >
                <FileCode2 aria-hidden="true" />
                <span className="explorer-file-title">{file.name}.asm</span>
              </button>
              <div className="explorer-file-actions">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onRenameFile(file.id)}
                  aria-label={`Rename ${file.name}.asm`}
                  title="Rename"
                >
                  <PencilLine />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => onDeleteFile(file.id)}
                  aria-label={`Delete ${file.name}.asm`}
                  title="Delete"
                >
                  <Trash2 />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="sidebar-footer">
        Files persist locally in your browser. Use <code>+</code> to create or the upload icon to import <code>.asm</code> source.
      </div>
    </aside>
  );
}
