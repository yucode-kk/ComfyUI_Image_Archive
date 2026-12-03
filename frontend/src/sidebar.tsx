import { useCallback, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";

import { api, type Counts } from "./api";
import { openInNewTab } from "./mount";
import { ensureStyles } from "./styles";
import { Chip, Spinner } from "./ui";

/**
 * Sidebar tab body. The archive itself is a wide workbench, so the tab only
 * carries the entry point plus a compact status line.
 */
function SidebarPanel() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [state, setState] = useState<{ label: string; tone: "good" | "warn" | "bad" } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [health, summary] = await Promise.all([api.health(), api.dashboard()]);
      setCounts(summary.overview);
      if (!health.config_ok) setState({ label: "配置错误", tone: "bad" });
      else if (health.catalog_error) setState({ label: "索引异常", tone: "bad" });
      else if (health.index.scanning) setState({ label: "索引中", tone: "warn" });
      else setState({ label: "索引正常", tone: "good" });
      setError(null);
    } catch (reason) {
      setState({ label: "接口不可用", tone: "bad" });
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  return (
    <div className="ia-panel">
      <div className="ia-panel-head">
        <span className="ia-brand-mark">◈</span>
        <div>
          <div className="ia-brand-title">图片档案馆</div>
          <div className="ia-brand-sub">历史生成资产与复用</div>
        </div>
      </div>

      {loading && !counts ? (
        <Spinner label="读取状态…" />
      ) : (
        <div className="ia-panel-grid">
          <div>
            <div className="ia-stat-label">图片</div>
            <div className="ia-panel-value">{counts?.images ?? "—"}</div>
          </div>
          <div>
            <div className="ia-stat-label">归档任务</div>
            <div className="ia-panel-value">{counts?.archives ?? "—"}</div>
          </div>
          <div>
            <div className="ia-stat-label">UI Workflow</div>
            <div className="ia-panel-value">{counts?.ui_workflows ?? "—"}</div>
          </div>
          <div>
            <div className="ia-stat-label">提示词</div>
            <div className="ia-panel-value">{counts?.prompts ?? "—"}</div>
          </div>
        </div>
      )}

      {state ? (
        <Chip tone={state.tone} dot>
          {state.label}
        </Chip>
      ) : null}
      {error ? <div className="ia-error" style={{ marginBottom: 0 }}>{error}</div> : null}

      <button className="ia-btn primary" style={{ justifyContent: "center" }} onClick={openInNewTab}>
        在新标签页打开工作台
      </button>
      <div className="ia-brand-sub" style={{ lineHeight: 1.55 }}>
        新开一个浏览器标签页承载档案馆；当前画布标签页不受影响。
      </div>
    </div>
  );
}

let root: Root | null = null;
let host: HTMLDivElement | null = null;

/** Mount (or reuse) the sidebar body. ComfyUI calls render() on every tab switch. */
export function renderSidebar(el: HTMLElement): void {
  ensureStyles();
  if (host && host.parentElement === el) return;
  unmountSidebar();
  host = document.createElement("div");
  host.className = "ia-root ia-root-panel";
  el.appendChild(host);
  root = createRoot(host);
  root.render(<SidebarPanel />);
}

export function unmountSidebar(): void {
  if (root) {
    root.unmount();
    root = null;
  }
  host?.remove();
  host = null;
}
