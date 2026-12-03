import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { ImageItem } from "./api";
import { copyText, toast } from "./comfy";

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/* ---------------------------------------------------------------- formatting */

export function fmtBytes(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "未记录";
  if (value < 1024) return `${value} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let size = value / 1024;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  return `${size.toFixed(size >= 10 ? 1 : 2)} ${units[index]}`;
}

export function fmtDate(value: string | null | undefined): string {
  if (!value) return "未记录";
  const stamp = Date.parse(value.includes("T") ? value : value.replace(" ", "T"));
  if (Number.isNaN(stamp)) return value;
  const date = new Date(stamp);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fmtRelative(value: string | null | undefined): string {
  if (!value) return "—";
  const stamp = Date.parse(value.includes("T") ? value : value.replace(" ", "T"));
  if (Number.isNaN(stamp)) return value;
  const delta = Math.round((Date.now() - stamp) / 1000);
  if (delta < 60) return "刚刚";
  if (delta < 3600) return `${Math.floor(delta / 60)} 分钟前`;
  if (delta < 86400) return `${Math.floor(delta / 3600)} 小时前`;
  if (delta < 86400 * 30) return `${Math.floor(delta / 86400)} 天前`;
  return fmtDate(value);
}

export function shortName(name: string | null | undefined, max = 34): string {
  if (!name) return "未命名";
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

const SOURCE_LABELS: Record<string, string> = {
  image_metadata: "图片元数据",
  image_file_fallback: "图片文件内嵌",
  task_metadata_fallback: "任务级补充",
  image_universal_metadata: "图片通用元数据",
  image_prompt_graph: "图片内嵌 Prompt Graph",
  history_api_graph: "History API Graph",
  task_universal_fallback: "任务级参数",
  unknown: "未记录",
};

export function sourceLabel(source: string | null | undefined): string {
  if (!source) return SOURCE_LABELS.unknown;
  return SOURCE_LABELS[source] ?? source;
}

/* ------------------------------------------------------------------ feedback */

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="ia-loading">
      <span className="ia-spin" />
      {label ?? "加载中…"}
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: string | null; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <div className="ia-error">
      {error}
      {onRetry ? (
        <button className="ia-btn sm" style={{ marginLeft: 10 }} onClick={onRetry}>
          重试
        </button>
      ) : null}
    </div>
  );
}

export function Empty({ children, hint }: { children?: ReactNode; hint?: string }) {
  return (
    <div className="ia-empty">
      <div>{children ?? "暂无数据"}</div>
      {hint ? <div style={{ marginTop: 4, color: "#6f7f99", fontSize: 11 }}>{hint}</div> : null}
    </div>
  );
}

export function Chip({ tone, dot, children }: { tone?: "good" | "warn" | "bad"; dot?: boolean; children: ReactNode }) {
  return (
    <span className={cx("ia-chip", tone)}>
      {dot ? <span className={cx("ia-dot", tone)} /> : null}
      {children}
    </span>
  );
}

export function Section({
  title,
  actions,
  children,
  defaultOpen = true,
}: {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="ia-group">
      <div className="ia-group-head" onClick={() => setOpen((value) => !value)} style={{ cursor: "pointer" }}>
        <span style={{ color: "#5d769b", fontSize: 10 }}>{open ? "▾" : "▸"}</span>
        {title}
        {actions ? (
          <span onClick={(event) => event.stopPropagation()} style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            {actions}
          </span>
        ) : null}
      </div>
      {open ? <div className="ia-group-body">{children}</div> : null}
    </div>
  );
}

export function Field({
  label,
  value,
  mono,
  title,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  title?: string;
}) {
  const missing = value === null || value === undefined || value === "";
  return (
    <dl className="ia-field">
      <dt>{label}</dt>
      <dd className={cx(mono && !missing ? "ia-mono" : "", missing ? "ia-missing" : "")} title={title}>
        {missing ? "未记录" : value}
      </dd>
    </dl>
  );
}

export function CopyButton({ text, label = "复制" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="ia-btn sm"
      disabled={!text}
      onClick={async () => {
        try {
          await copyText(text);
        } catch {
          toast({ severity: "error", summary: "复制失败", detail: "请手动选择文本" });
          return;
        }
        setDone(true);
        window.setTimeout(() => setDone(false), 1400);
      }}
    >
      {done ? "已复制" : label}
    </button>
  );
}

/* -------------------------------------------------------------------- hooks */

export function useAsync<T>(loader: () => Promise<T>, deps: unknown[]): {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => void;
} {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    const current = ++generation.current;
    setLoading(true);
    setError(null);
    loader()
      .then((value) => {
        if (current !== generation.current) return;
        setData(value);
      })
      .catch((reason: unknown) => {
        if (current !== generation.current) return;
        setError(reason instanceof Error ? reason.message : String(reason));
      })
      .finally(() => {
        if (current === generation.current) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((value) => value + 1), []);
  return { data, error, loading, reload };
}

export function useDebounced<T>(value: T, delay = 320): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/* ----------------------------------------------------------------- lightbox */

export function Lightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!src) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [src, onClose]);
  if (!src) return null;
  return (
    <div className="ia-lightbox" onClick={onClose}>
      <img src={src} alt="" />
    </div>
  );
}

/* ---------------------------------------------------------------- image card */

export function ImageCard({
  item,
  selected,
  selecting = false,
  onSelect,
  onOpen,
  onFavorite,
}: {
  item: ImageItem;
  selected: boolean;
  selecting?: boolean;
  onSelect: () => void;
  onOpen: () => void;
  onFavorite: () => void;
}) {
  const src = item.thumbnail_url ?? item.thumb_url ?? item.file_url ?? "";
  return (
    <div className={cx("ia-card", selected && "selected", selecting && "selecting")}>
      <div className="ia-card-media" onClick={selecting ? onSelect : onOpen}>
        <img src={src} alt={item.filename} loading="lazy" />
        <span
          className={cx("ia-check", selected && "on")}
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
          title="选择"
        >
          {selected ? "✓" : ""}
        </span>
        <span className="ia-card-hover">
          <button
            className={cx("ia-icon-btn", item.favorite && "on")}
            title={item.favorite ? "取消收藏" : "收藏"}
            onClick={(event) => {
              event.stopPropagation();
              onFavorite();
            }}
          >
            {item.favorite ? "★" : "☆"}
          </button>
        </span>
      </div>
      <div className="ia-card-body">
        <div className="ia-card-name ia-clamp1" title={item.filename}>
          {item.filename}
        </div>
        <div className="ia-card-meta">
          <span>{item.width && item.height ? `${item.width}×${item.height}` : "尺寸未记录"}</span>
          {item.sampler ? <span>{item.sampler}</span> : null}
          {item.steps ? <span>{item.steps} steps</span> : null}
        </div>
        <div className="ia-card-meta">
          <span>{fmtRelative(item.created_at ?? item.archived_at)}</span>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- node graph */

const LINK_COLORS: Record<string, string> = {
  MODEL: "#39D8F2",
  CLIP: "#9B7BFF",
  VAE: "#35C98A",
  LATENT: "#E9B65A",
  CONDITIONING: "#EF8FB5",
  IMAGE: "#91A2BB",
  MASK: "#E9B65A",
  CONTROL_NET: "#9B7BFF",
};

const NODE_COLORS: Record<string, string> = {
  loader: "#39D8F2",
  sampler: "#9B7BFF",
  text: "#35C98A",
  save: "#E9B65A",
};

function nodeTone(classType: string): string {
  const name = classType.toLowerCase();
  if (name.includes("loader")) return NODE_COLORS.loader;
  if (name.includes("sampler") || name.includes("guidance")) return NODE_COLORS.sampler;
  if (name.includes("text") || name.includes("prompt") || name.includes("cliptext")) return NODE_COLORS.text;
  if (name.includes("save") || name.includes("preview")) return NODE_COLORS.save;
  return "#91A2BB";
}

interface UiNode {
  id: number | string;
  type?: string;
  title?: string;
  pos?: [number, number] | number[];
  size?: [number, number] | number[];
}

interface UiLink extends Array<number | string> {}

export function NodeGraph({ data, height = 380 }: { data: Record<string, unknown> | null; height?: number }) {
  const layout = useMemo(() => {
    const nodes = (Array.isArray(data?.nodes) ? data?.nodes : []) as UiNode[];
    const links = (Array.isArray(data?.links) ? data?.links : []) as UiLink[];
    if (!nodes.length) return null;
    const boxes = nodes.map((node) => {
      const pos = Array.isArray(node.pos) ? node.pos : [0, 0];
      const size = Array.isArray(node.size) ? node.size : [210, 60];
      return {
        id: String(node.id),
        title: node.title || node.type || `Node ${node.id}`,
        type: node.type || "",
        x: Number(pos[0]) || 0,
        y: Number(pos[1]) || 0,
        w: Number(size[0]) || 210,
        h: Number(size[1]) || 60,
      };
    });
    const byId = new Map(boxes.map((box) => [box.id, box]));
    const edges: { from: (typeof boxes)[number]; to: (typeof boxes)[number]; color: string; key: string }[] = [];
    for (const link of links) {
      if (!Array.isArray(link) || link.length < 6) continue;
      const from = byId.get(String(link[1]));
      const to = byId.get(String(link[3]));
      if (!from || !to) continue;
      const type = String(link[5] ?? "").toUpperCase();
      edges.push({ from, to, color: LINK_COLORS[type] ?? "#4c6a8f", key: `${link[0]}` });
    }
    const minX = Math.min(...boxes.map((b) => b.x));
    const minY = Math.min(...boxes.map((b) => b.y));
    const maxX = Math.max(...boxes.map((b) => b.x + b.w));
    const maxY = Math.max(...boxes.map((b) => b.y + b.h));
    return { boxes, edges, minX, minY, maxX, maxY };
  }, [data]);

  if (!layout) return <Empty>没有可显示的 UI 工作流图</Empty>;
  const pad = 40;
  const width = Math.max(1, layout.maxX - layout.minX);
  const heightUnits = Math.max(1, layout.maxY - layout.minY);
  const viewBox = `${layout.minX - pad} ${layout.minY - pad} ${width + pad * 2} ${heightUnits + pad * 2}`;
  return (
    <svg className="ia-graph" viewBox={viewBox} style={{ height }} preserveAspectRatio="xMidYMid meet" role="img">
      {layout.edges.map((edge) => {
        const x1 = edge.from.x + edge.from.w;
        const y1 = edge.from.y + edge.from.h / 2;
        const x2 = edge.to.x;
        const y2 = edge.to.y + edge.to.h / 2;
        const bend = Math.max(30, Math.abs(x2 - x1) / 2);
        return (
          <path
            key={edge.key}
            d={`M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`}
            fill="none"
            stroke={edge.color}
            strokeWidth={2.2}
            strokeOpacity={0.72}
          />
        );
      })}
      {layout.boxes.map((box) => (
        <g key={box.id}>
          <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={8} fill="#111A2B" stroke="#2b405c" />
          <rect x={box.x} y={box.y} width={4} height={box.h} rx={2} fill={nodeTone(box.type)} />
          <text x={box.x + 14} y={box.y + 20} fill="#E8F0FC" fontSize={12}>
            {box.title.length > 26 ? `${box.title.slice(0, 25)}…` : box.title}
          </text>
          <text x={box.x + 14} y={box.y + 38} fill="#6f8bb0" fontSize={10}>
            #{box.id} · {box.type.length > 24 ? `${box.type.slice(0, 23)}…` : box.type}
          </text>
        </g>
      ))}
    </svg>
  );
}
