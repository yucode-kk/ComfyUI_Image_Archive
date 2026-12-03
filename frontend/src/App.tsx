import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { api, type Counts, type HealthStatus, type SearchResult } from "./api";
import { toast } from "./comfy";
import { useDebounced, Chip, cx } from "./ui";
import { Dashboard } from "./pages/Dashboard";
import { Gallery } from "./pages/Gallery";
import { ImageDetail } from "./pages/ImageDetail";
import { Workflows } from "./pages/Workflows";
import { Prompts } from "./pages/Prompts";
import { Reviews } from "./pages/Reviews";

export type Module = "dashboard" | "gallery" | "workflows" | "prompts" | "reviews";

export interface Route {
  module: Module;
  imageId: number | null;
  from: Module;
  navIds: number[];
  galleryScrollTop: number;
}

const NAV: { id: Module; icon: string; label: string; countKey?: keyof Counts }[] = [
  { id: "dashboard", icon: "◧", label: "创作工作台", countKey: "archives" },
  { id: "gallery", icon: "▦", label: "图片库", countKey: "images" },
  { id: "workflows", icon: "◈", label: "工作流库", countKey: "ui_workflows" },
  { id: "prompts", icon: "❝", label: "提示词库", countKey: "prompts" },
  { id: "reviews", icon: "◬", label: "待审核" },
];

const MODULE_TITLE: Record<Module, string> = {
  dashboard: "创作工作台",
  gallery: "图片库",
  workflows: "工作流库",
  prompts: "提示词库",
  reviews: "待审核",
};

function statusChips(health: HealthStatus | null): { tone: "good" | "warn" | "bad"; text: string }[] {
  if (!health) return [{ tone: "warn", text: "状态读取中" }];
  const chips: { tone: "good" | "warn" | "bad"; text: string }[] = [];
  if (!health.config_ok) chips.push({ tone: "bad", text: "配置错误" });
  else if (health.catalog_error) chips.push({ tone: "bad", text: "索引异常" });
  else if (health.index.scanning) chips.push({ tone: "warn", text: "索引中" });
  else chips.push({ tone: "good", text: "索引正常" });
  const archiver = health.archiver;
  if (archiver.blocked) chips.push({ tone: "warn", text: "归档器被占用" });
  else if (archiver.error) chips.push({ tone: "bad", text: "归档线程异常" });
  else if (archiver.running) chips.push({ tone: "good", text: "归档运行中" });
  else if (!archiver.auto_start) chips.push({ tone: "warn", text: "归档未启动" });
  else chips.push({ tone: "warn", text: "归档待启动" });
  const comfy = health.comfyui.reachable;
  chips.push(
    comfy === true
      ? { tone: "good", text: "ComfyUI 在线" }
      : comfy === false
        ? { tone: "bad", text: "ComfyUI 离线" }
        : { tone: "warn", text: "ComfyUI 未知" },
  );
  return chips;
}

export function App({ onClose }: { onClose: () => void }) {
  const [route, setRoute] = useState<Route>({ module: "dashboard", imageId: null, from: "dashboard", navIds: [], galleryScrollTop: 0 });
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [reindexing, setReindexing] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchResult | null>(null);
  const [searching, setSearching] = useState(false);
  const debounced = useDebounced(query, 320);
  const inputRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await api.status();
      setHealth(status);
    } catch (error) {
      setHealth(null);
      console.warn("[图片档案馆] 状态读取失败", error);
    }
  }, []);

  const refreshCounts = useCallback(async () => {
    try {
      const summary = await api.dashboard();
      setCounts(summary.overview);
    } catch (error) {
      console.warn("[图片档案馆] 统计读取失败", error);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
    void refreshCounts();
    const timer = window.setInterval(() => void refreshStatus(), 20000);
    return () => window.clearInterval(timer);
  }, [refreshStatus, refreshCounts]);

  useEffect(() => {
    if (!route.imageId && route.module === "gallery" && mainRef.current) {
      mainRef.current.scrollTop = route.galleryScrollTop;
    }
  }, [route.imageId, route.module, route.galleryScrollTop]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (query) {
          setQuery("");
          setHits(null);
          return;
        }
        onClose();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, query]);

  useEffect(() => {
    const text = debounced.trim();
    if (text.length < 2) {
      setHits(null);
      return;
    }
    let live = true;
    setSearching(true);
    api
      .search(text)
      .then((result) => {
        if (live) setHits(result);
      })
      .catch(() => {
        if (live) setHits(null);
      })
      .finally(() => {
        if (live) setSearching(false);
      });
    return () => {
      live = false;
    };
  }, [debounced]);

  const reindex = useCallback(async () => {
    setReindexing(true);
    try {
      await api.reindex(false);
      toast({ severity: "success", summary: "已请求重新索引", detail: "增量扫描在后台线程运行" });
      window.setTimeout(() => {
        void refreshStatus();
        void refreshCounts();
      }, 2500);
    } catch (error) {
      toast({
        severity: "error",
        summary: "重新索引失败",
        detail: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setReindexing(false);
    }
  }, [refreshStatus, refreshCounts]);

  const goto = useCallback((module: Module) => {
    setRoute({ module, imageId: null, from: module, navIds: [], galleryScrollTop: 0 });
    setQuery("");
    setHits(null);
  }, []);

  const openImage = useCallback((imageId: number, navIds: number[] = []) => {
    const main = document.querySelector(".ia-main") as HTMLElement | null;
    const galleryScrollTop = main?.scrollTop ?? 0;
    setRoute((current) => ({ module: "gallery", imageId, from: current.module, navIds, galleryScrollTop }));
    setQuery("");
    setHits(null);
  }, []);

  const chips = useMemo(() => statusChips(health), [health]);
  const activeModule = route.imageId ? "gallery" : route.module;

  return (
    <div className="ia-root">
      <header className="ia-topbar">
        <div className="ia-brand">
          <span className="ia-brand-mark">◈</span>
          <div className="ia-brand-text">
            <div className="ia-brand-title">图片档案馆</div>
            <div className="ia-brand-sub">生成资产档案与复用工作台</div>
          </div>
        </div>

        <div className="ia-search">
          <span className="ia-search-icon">⌕</span>
          <input
            ref={inputRef}
            value={query}
            placeholder="搜索提示词、文件名、工作流…（⌘K / Ctrl+K）"
            onChange={(event) => setQuery(event.target.value)}
          />
          {hits && query.trim().length >= 2 ? (
            <div className="ia-search-pop">
              {hits.images.length === 0 && hits.workflows.length === 0 && hits.prompts.length === 0 ? (
                <div className="ia-search-group">{searching ? "搜索中…" : "没有匹配结果"}</div>
              ) : null}
              {hits.images.length ? <div className="ia-search-group">图片</div> : null}
              {hits.images.map((item) => (
                <div key={`img-${item.id}`} className="ia-search-hit" onClick={() => openImage(item.id)}>
                  <img src={item.thumbnail_url ?? item.thumb_url ?? ""} alt="" loading="lazy" />
                  <div style={{ minWidth: 0 }}>
                    <div className="ia-clamp1">{item.filename}</div>
                    <div className="ia-card-meta">
                      <span>{item.width && item.height ? `${item.width}×${item.height}` : "尺寸未记录"}</span>
                      <span>{item.sampler ?? "sampler 未记录"}</span>
                    </div>
                  </div>
                </div>
              ))}
              {hits.workflows.length ? <div className="ia-search-group">工作流</div> : null}
              {hits.workflows.map((item) => (
                <div
                  key={`wf-${item.id}`}
                  className="ia-search-hit"
                  onClick={() => {
                    goto("workflows");
                    setRoute({ module: "workflows", imageId: null, from: "workflows", navIds: [], galleryScrollTop: 0 });
                    window.setTimeout(() => {
                      window.dispatchEvent(new CustomEvent("ia:open-workflow", { detail: item.id }));
                    }, 0);
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="ia-clamp1">{item.name}</div>
                    <div className="ia-card-meta">
                      <span>{item.node_count} 节点</span>
                      <span>{item.availability === "available" ? "可用" : "不可用"}</span>
                    </div>
                  </div>
                </div>
              ))}
              {hits.prompts.length ? <div className="ia-search-group">提示词</div> : null}
              {hits.prompts.map((item) => (
                <div key={`pr-${item.id}`} className="ia-search-hit" onClick={() => goto("prompts")}>
                  <div style={{ minWidth: 0 }}>
                    <div className="ia-clamp2">{item.positive_text || "（空正向提示词）"}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="ia-top-actions">
          {chips.map((chip) => (
            <Chip key={chip.text} tone={chip.tone} dot>
              {chip.text}
            </Chip>
          ))}
          <button className="ia-btn" onClick={() => void reindex()} disabled={reindexing}>
            {reindexing ? "请求中…" : "重新索引"}
          </button>
          <button className="ia-btn" onClick={onClose} title="关闭工作台，回到画布">
            关闭
          </button>
        </div>
      </header>

      <div className="ia-shell">
        <nav className="ia-sidebar">
          {NAV.map((item) => (
            <button
              key={item.id}
              className={cx("ia-nav", activeModule === item.id && "on")}
              onClick={() => goto(item.id)}
              title={item.label}
            >
              <span className="ia-nav-icon">{item.icon}</span>
              <span className="ia-nav-text">{item.label}</span>
              <span className="ia-nav-count">{item.countKey && counts ? counts[item.countKey] : ""}</span>
            </button>
          ))}
          <div className="ia-sidebar-foot">
            <span>{health?.archive_root ?? "归档目录未配置"}</span>
            <span>
              {health?.index.scanning
                ? "索引中…"
                : health?.index.last_scan
                  ? `上次扫描 ${String((health.index.last_scan as { finished_at?: string }).finished_at ?? "—")}`
                  : "尚未扫描"}
            </span>
          </div>
        </nav>

        <main className="ia-main" ref={mainRef as any}>
          <div className="ia-main-inner">
            {route.module === "gallery" ? (
              <>
                <div style={{ display: route.imageId ? "none" : "block" }}>
                  <Gallery onOpenImage={openImage} />
                </div>
                {route.imageId ? (
                  <ImageDetail
                    imageId={route.imageId}
                    navIds={route.navIds}
                    onBack={() => setRoute({ module: route.from, imageId: null, from: route.from, navIds: [], galleryScrollTop: route.galleryScrollTop })}
                    onOpen={openImage}
                  />
                ) : null}
              </>
            ) : route.imageId ? (
              <ImageDetail
                imageId={route.imageId}
                navIds={route.navIds}
                onBack={() => setRoute({ module: route.from, imageId: null, from: route.from, navIds: [], galleryScrollTop: route.galleryScrollTop })}
                onOpen={openImage}
              />
            ) : route.module === "dashboard" ? (
              <Dashboard onOpenImage={openImage} onGoto={goto} />
            ) : route.module === "workflows" ? (
              <Workflows onOpenImage={openImage} />
            ) : route.module === "prompts" ? (
              <Prompts onOpenImage={openImage} />
            ) : (
              <Reviews onOpenImage={openImage} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export { MODULE_TITLE };
