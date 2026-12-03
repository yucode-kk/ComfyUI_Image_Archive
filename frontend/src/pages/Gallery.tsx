import { useCallback, useMemo, useState } from "react";

import { api, type DeletionPreview, type ImageFilters, type ImageItem, type Paged } from "../api";
import { toast } from "../comfy";
import {
  Chip,
  Empty,
  ErrorBox,
  ImageCard,
  Spinner,
  cx,
  fmtBytes,
  fmtDate,
  sourceLabel,
  useAsync,
  useDebounced,
} from "../ui";

const PAGE_SIZE = 60;

function dayKey(value: string | null): string {
  if (!value) return "未知日期";
  const stamp = Date.parse(value.includes("T") ? value : value.replace(" ", "T"));
  if (Number.isNaN(stamp)) return "未知日期";
  const date = new Date(stamp);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function TimelineView({
  items,
  selected,
  selecting,
  onSelect,
  onOpen,
}: {
  items: ImageItem[];
  selected: number[];
  selecting: boolean;
  onSelect: (id: number) => void;
  onOpen: (id: number) => void;
}) {
  const groups = useMemo(() => {
    const map = new Map<string, ImageItem[]>();
    for (const item of items) {
      const key = dayKey(item.created_at ?? item.archived_at);
      const bucket = map.get(key);
      if (bucket) bucket.push(item);
      else map.set(key, [item]);
    }
    return Array.from(map.entries());
  }, [items]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {groups.map(([day, group]) => (
        <div key={day} className="ia-timeline-day">
          <div className="ia-timeline-head">
            <span className="ia-timeline-dot" />
            <span className="ia-timeline-label">{day}</span>
            <span className="ia-card-meta">{group.length} 张</span>
          </div>
          <div className="ia-grid">
            {group.map((item) => (
              <ImageCard
                key={item.id}
                item={item}
                selected={selected.includes(item.id)}
                selecting={selecting}
                onSelect={() => onSelect(item.id)}
                onOpen={() => onOpen(item.id)}
                onFavorite={() => onOpen(item.id)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const SORTS: { value: string; label: string }[] = [
  { value: "created_at", label: "生成时间" },
  { value: "archived_at", label: "归档时间" },
  { value: "filename", label: "文件名" },
  { value: "size_bytes", label: "文件大小" },
  { value: "id", label: "入库顺序" },
];

export function Gallery({ onOpenImage }: { onOpenImage: (id: number, navIds: number[]) => void }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("created_at");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [view, setView] = useState<"grid" | "list" | "timeline">("grid");
  const [page, setPage] = useState(1);
  const [model, setModel] = useState("");
  const [sampler, setSampler] = useState("");
  const [tag, setTag] = useState("");
  const [folderId, setFolderId] = useState("");
  const [source, setSource] = useState("");
  const [onlyFavorite, setOnlyFavorite] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [selecting, setSelecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deletePreview, setDeletePreview] = useState<DeletionPreview | null>(null);

  const debouncedQ = useDebounced(q, 320);
  const filters = useAsync<ImageFilters>(() => api.filters(), []);

  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      q: debouncedQ.trim() || undefined,
      sort,
      order,
      model: model || undefined,
      sampler: sampler || undefined,
      tag: tag || undefined,
      folder_id: folderId || undefined,
      metadata_source: source || undefined,
      favorite: onlyFavorite ? true : undefined,
    }),
    [page, debouncedQ, sort, order, model, sampler, tag, folderId, source, onlyFavorite],
  );

  const list = useAsync<Paged<ImageItem>>(() => api.images(params), [JSON.stringify(params)]);

  const openWithNav = useCallback(
    async (id: number) => {
      try {
        const nav = await api.imageIds(params);
        onOpenImage(id, nav.ids);
      } catch {
        onOpenImage(id, []);
      }
    },
    [params, onOpenImage],
  );

  const resetPage = useCallback(<T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  }, []);

  const toggleSelect = useCallback((id: number) => {
    setSelecting(true);
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }, []);

  const selectPage = useCallback(() => {
    setSelecting(true);
    setSelected((current) => Array.from(new Set([...current, ...(list.data?.items ?? []).map((item) => item.id)])));
  }, [list.data]);

  const clearSelection = useCallback(() => {
    setSelected([]);
    setSelecting(false);
  }, []);

  const toggleFavorite = useCallback(
    async (item: ImageItem) => {
      try {
        await api.annotateImage(item.id, { favorite: !item.favorite });
        list.reload();
      } catch (error) {
        toast({
          severity: "error",
          summary: "收藏失败",
          detail: error instanceof Error ? error.message : String(error),
        });
      }
    },
    [list],
  );

  const batch = useCallback(
    async (body: Record<string, unknown>, label: string) => {
      if (!selected.length) return;
      setBusy(true);
      try {
        await api.annotateBatch({ ids: selected, ...body });
        toast({ severity: "success", summary: `${label}：${selected.length} 张` });
        setSelected([]);
        setSelecting(false);
        list.reload();
        filters.reload();
      } catch (error) {
        toast({
          severity: "error",
          summary: `${label}失败`,
          detail: error instanceof Error ? error.message : String(error),
        });
      } finally {
        setBusy(false);
      }
    },
    [selected, list, filters],
  );

  const applyTagToSelection = useCallback(async () => {
    const name = window.prompt("给选中图片添加标签（留空取消）");
    if (!name?.trim()) return;
    await batch({ tags: [name.trim()], tags_mode: "add" }, "添加标签");
  }, [batch]);

  const moveToFolder = useCallback(async () => {
    const options = (filters.data?.folders ?? []).map((item) => `${item.id}: ${item.name}`).join("\n");
    const answer = window.prompt(
      `输入目标文件夹 ID（留空移出文件夹）\n\n已有文件夹：\n${options || "（还没有文件夹）"}`,
    );
    if (answer === null) return;
    const trimmed = answer.trim();
    await batch({ folder_id: trimmed === "" ? null : Number(trimmed) }, "移动到文件夹");
  }, [batch, filters.data]);

  const prepareDelete = useCallback(async () => {
    if (!selected.length) return;
    setBusy(true);
    try {
      const preview = await api.deletionPreview(selected);
      setDeletePreview(preview);
    } catch (error) {
      toast({
        severity: "error",
        summary: "删除预检失败",
        detail: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setBusy(false);
    }
  }, [selected]);

  const executeDelete = useCallback(async () => {
    if (!deletePreview) return;
    setBusy(true);
    try {
      const result = await api.deleteExecute(deletePreview.job_id);
      const skipped = result.skipped ?? 0;
      const failed = result.failed ?? 0;
      const success = result.success ?? 0;
      toast({
        severity: failed > 0 ? "error" : "success",
        summary: `删除完成：${success} 成功${skipped ? `，${skipped} 跳过` : ""}${failed ? `，${failed} 失败` : ""}`,
        detail: failed > 0 ? "部分文件删除失败，详见删除任务日志" : undefined,
      });
      setDeletePreview(null);
      setSelected([]);
      setSelecting(false);
      list.reload();
      filters.reload();
    } catch (error) {
      toast({
        severity: "error",
        summary: "删除失败",
        detail: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setBusy(false);
    }
  }, [deletePreview, list, filters]);

  const clearFilters = useCallback(() => {
    setModel("");
    setSampler("");
    setTag("");
    setFolderId("");
    setSource("");
    setOnlyFavorite(false);
    setQ("");
    setPage(1);
  }, []);

  const total = list.data?.total ?? 0;
  const pages = list.data?.pages ?? 1;
  const activeFilters = [model, sampler, tag, folderId, source].filter(Boolean).length + (onlyFavorite ? 1 : 0);

  return (
    <div>
      <div className="ia-page-head">
        <div>
          <div className="ia-page-title">图片库</div>
          <div className="ia-page-sub">
            {list.loading ? "读取中…" : `共 ${total} 张，第 ${page} / ${pages} 页`}
            {activeFilters ? ` · ${activeFilters} 个筛选生效` : ""}
          </div>
        </div>
        <div className="ia-page-actions">
          <div className="ia-view-switch" role="group" aria-label="视图切换">
            <button
              className={cx("ia-btn sm", view === "grid" && "primary")}
              onClick={() => setView("grid")}
            >
              网格
            </button>
            <button
              className={cx("ia-btn sm", view === "list" && "primary")}
              onClick={() => setView("list")}
            >
              列表
            </button>
            <button
              className={cx("ia-btn sm", view === "timeline" && "primary")}
              onClick={() => setView("timeline")}
            >
              时间轴
            </button>
          </div>
          <button
            className={cx("ia-btn sm", selecting && "primary")}
            onClick={() => (selecting ? clearSelection() : setSelecting(true))}
          >
            {selecting ? "退出选择" : "选择图片"}
          </button>
        </div>
      </div>

      <div className="ia-filterbar">
        <input
          className="ia-input search"
          placeholder="搜索提示词或文件名"
          value={q}
          onChange={(event) => {
            setQ(event.target.value);
            setPage(1);
          }}
        />
        <label>
          排序
          <select className="ia-select" value={sort} onChange={(event) => resetPage(setSort)(event.target.value)}>
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          方向
          <select
            className="ia-select"
            value={order}
            onChange={(event) => resetPage(setOrder)(event.target.value as "asc" | "desc")}
          >
            <option value="desc">降序</option>
            <option value="asc">升序</option>
          </select>
        </label>
        <label>
          模型
          <select className="ia-select" value={model} onChange={(event) => resetPage(setModel)(event.target.value)}>
            <option value="">全部</option>
            {(filters.data?.models ?? []).map((item) => (
              <option key={`${item.role}-${item.name}`} value={item.name}>
                {item.name} ({item.image_count})
              </option>
            ))}
          </select>
        </label>
        <label>
          Sampler
          <select className="ia-select" value={sampler} onChange={(event) => resetPage(setSampler)(event.target.value)}>
            <option value="">全部</option>
            {(filters.data?.samplers ?? []).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label>
          标签
          <select className="ia-select" value={tag} onChange={(event) => resetPage(setTag)(event.target.value)}>
            <option value="">全部</option>
            {(filters.data?.tags ?? []).map((item) => (
              <option key={item.name} value={item.name}>
                {item.name} ({item.image_count})
              </option>
            ))}
          </select>
        </label>
        <label>
          文件夹
          <select
            className="ia-select"
            value={folderId}
            onChange={(event) => resetPage(setFolderId)(event.target.value)}
          >
            <option value="">全部</option>
            {(filters.data?.folders ?? []).map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.name} ({item.image_count})
              </option>
            ))}
          </select>
        </label>
        <label>
          字段来源
          <select className="ia-select" value={source} onChange={(event) => resetPage(setSource)(event.target.value)}>
            <option value="">全部</option>
            {(filters.data?.metadata_sources ?? []).map((item) => (
              <option key={item} value={item}>
                {sourceLabel(item)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={onlyFavorite}
            onChange={(event) => {
              setOnlyFavorite(event.target.checked);
              setPage(1);
            }}
          />
          只看收藏
        </label>
        <button className="ia-btn sm ghost" onClick={clearFilters}>
          清除筛选
        </button>
      </div>

      {selecting ? (
        <div className="ia-bulkbar">
          <span className="ia-bulk-count">已选 {selected.length} 张</span>
          <button className="ia-btn sm" onClick={selectPage}>
            全选本页
          </button>
          <button className="ia-btn sm ghost" disabled={!selected.length} onClick={() => setSelected([])}>
            清空
          </button>
          <span className="ia-bulk-sep" />
          <div className="ia-bulk-group">
            <button
              className="ia-btn sm"
              disabled={busy || !selected.length}
              onClick={() => void batch({ favorite: true }, "批量收藏")}
            >
              收藏
            </button>
            <button
              className="ia-btn sm"
              disabled={busy || !selected.length}
              onClick={() => void batch({ favorite: false }, "批量取消收藏")}
            >
              取消收藏
            </button>
            <button className="ia-btn sm" disabled={busy || !selected.length} onClick={() => void applyTagToSelection()}>
              标签
            </button>
            <button className="ia-btn sm" disabled={busy || !selected.length} onClick={() => void moveToFolder()}>
              移动到文件夹
            </button>
          </div>
          <div className="ia-bulk-right">
            <button className="ia-btn sm danger" disabled={busy || !selected.length} onClick={() => void prepareDelete()}>
              删除…
            </button>
            <button className="ia-btn sm ghost" onClick={clearSelection}>
              完成
            </button>
          </div>
        </div>
      ) : null}

      <ErrorBox error={list.error} onRetry={list.reload} />

      {list.loading && !list.data ? (
        <Spinner label="读取图片列表…" />
      ) : !list.data || list.data.items.length === 0 ? (
        <Empty hint="归档 Worker 抓到新任务后会自动索引；也可以手动重新索引">
          {activeFilters || debouncedQ ? "没有符合筛选条件的图片" : "还没有归档图片"}
        </Empty>
      ) : view === "grid" ? (
        <div className="ia-grid">
          {list.data.items.map((item) => (
            <ImageCard
              key={item.id}
              item={item}
              selected={selected.includes(item.id)}
              selecting={selecting}
              onSelect={() => toggleSelect(item.id)}
              onOpen={() => void openWithNav(item.id)}
              onFavorite={() => void toggleFavorite(item)}
            />
          ))}
        </div>
      ) : view === "timeline" ? (
        <TimelineView
          items={list.data.items}
          selected={selected}
          selecting={selecting}
          onSelect={toggleSelect}
          onOpen={(id) => void openWithNav(id)}
        />
      ) : (
        <table className="ia-table">
          <thead>
            <tr>
              <th style={{ width: 34 }} />
              <th>文件名</th>
              <th>尺寸</th>
              <th>大小</th>
              <th>Sampler</th>
              <th>Steps</th>
              <th>字段来源</th>
              <th>生成时间</th>
            </tr>
          </thead>
          <tbody>
            {list.data.items.map((item) => (
              <tr
                key={item.id}
                className={cx(selecting && "selecting", selected.includes(item.id) && "selected")}
                onClick={selecting ? () => toggleSelect(item.id) : undefined}
              >
                <td>
                  <span
                    className={cx("ia-check", selected.includes(item.id) && "on")}
                    style={{ position: "static", display: "grid" }}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleSelect(item.id);
                    }}
                  >
                    {selected.includes(item.id) ? "✓" : ""}
                  </span>
                </td>
                <td>
                  <button
                    className="ia-link"
                    onClick={() => (selecting ? toggleSelect(item.id) : void openWithNav(item.id))}
                  >
                    {item.filename}
                  </button>
                </td>
                <td>{item.width && item.height ? `${item.width}×${item.height}` : "未记录"}</td>
                <td>{fmtBytes(item.size_bytes)}</td>
                <td>{item.sampler ?? "未记录"}</td>
                <td>{item.steps ?? "未记录"}</td>
                <td>
                  <span className="ia-source-tag">{sourceLabel(item.metadata_source)}</span>
                </td>
                <td>{fmtDate(item.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="ia-pager">
        <Chip>
          {total} 张 · 每页 {PAGE_SIZE}
        </Chip>
        <button className="ia-btn sm" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
          上一页
        </button>
        <span>
          {page} / {pages}
        </span>
        <button
          className="ia-btn sm"
          disabled={page >= pages}
          onClick={() => setPage((value) => Math.min(pages, value + 1))}
        >
          下一页
        </button>
      </div>

      {deletePreview ? (
        <div className="ia-lightbox" onClick={() => setDeletePreview(null)}>
          <div
            className="ia-dialog"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="ia-section-title">删除预览 · {deletePreview.total_items} 项</div>
            <div className="ia-dialog-body">
              {deletePreview.items.map((item, index) => (
                <div key={`${item.kind}-${item.target_path}-${index}`} className="ia-field">
                  <dt style={{ minWidth: 0 }}>
                    <div>
                      <Chip tone={item.kind === "archive_copy" ? "warn" : "good"}>{item.kind}</Chip>
                      <span className="ia-mono" style={{ marginLeft: 6 }}>{item.image_relpath}</span>
                    </div>
                    <div style={{ fontSize: 10, color: "#6f8bb0" }}>{item.target_path}</div>
                  </dt>
                  <dd>
                    {item.image_id ? (
                      <img
                        className="ia-dialog-thumb"
                        src={`/image-archive/api/v1/images/${item.image_id}/thumbnail`}
                        alt={`图片 ${item.image_id}`}
                        loading="lazy"
                      />
                    ) : null}
                  </dd>
                </div>
              ))}
            </div>
            <div className="ia-wf-meta" style={{ marginTop: 8 }}>
              <span>此操作永久删除档案馆副本、对应原始 output 与直接关联 temp，不可撤销。</span>
            </div>
            <div className="ia-wf-actions" style={{ marginTop: 8, justifyContent: "flex-end" }}>
              <button className="ia-btn sm ghost" disabled={busy} onClick={() => setDeletePreview(null)}>
                取消
              </button>
              <button className="ia-btn sm" disabled={busy} onClick={() => void executeDelete()}>
                {busy ? "删除中…" : "永久删除"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
