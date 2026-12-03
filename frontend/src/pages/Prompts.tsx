import { useCallback, useMemo, useState } from "react";

import { api, type Paged, type PromptItem } from "../api";
import { toast } from "../comfy";
import { Chip, CopyButton, Empty, ErrorBox, Spinner, cx, fmtRelative, useAsync, useDebounced } from "../ui";

const PAGE_SIZE = 24;

const SORTS = [
  { value: "last_used_at", label: "最近使用" },
  { value: "usage_count", label: "使用次数" },
  { value: "image_count", label: "关联图片" },
  { value: "id", label: "入库顺序" },
];

export function Prompts({ onOpenImage }: { onOpenImage: (id: number) => void }) {
  const [q, setQ] = useState("");
  const [field, setField] = useState<"both" | "positive" | "negative">("both");
  const [sort, setSort] = useState("last_used_at");
  const [onlyFavorite, setOnlyFavorite] = useState(false);
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState<number | null>(null);
  const [titleDraft, setTitleDraft] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const debouncedQ = useDebounced(q, 320);

  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      q: debouncedQ.trim() || undefined,
      field,
      sort,
      order: "desc",
      favorite: onlyFavorite ? true : undefined,
    }),
    [page, debouncedQ, field, sort, onlyFavorite],
  );

  const list = useAsync<Paged<PromptItem>>(() => api.prompts(params), [JSON.stringify(params)]);

  const toggleFavorite = useCallback(
    async (item: PromptItem) => {
      setBusy(item.id);
      try {
        await api.annotatePrompt(item.id, !item.favorite);
        list.reload();
      } catch (error) {
        toast({
          severity: "error",
          summary: "收藏失败",
          detail: error instanceof Error ? error.message : String(error),
        });
      } finally {
        setBusy(null);
      }
    },
    [list],
  );

  const saveTitle = useCallback(
    async (item: PromptItem) => {
      setBusy(item.id);
      try {
        await api.renamePrompt(item.id, titleDraft);
        toast({ severity: "success", summary: titleDraft.trim() ? "标题已保存" : "已恢复为无标题" });
        setEditingTitle(null);
        list.reload();
      } catch (error) {
        toast({
          severity: "error",
          summary: "标题保存失败",
          detail: error instanceof Error ? error.message : String(error),
        });
      } finally {
        setBusy(null);
      }
    },
    [list, titleDraft],
  );

  const total = list.data?.total ?? 0;
  const pages = list.data?.pages ?? 1;

  return (
    <div>
      <div className="ia-page-head">
        <div>
          <div className="ia-page-title">提示词库</div>
          <div className="ia-page-sub">
            按正向 + 反向文本组合去重，共 {total} 组；复制内容与原始归档完全一致
          </div>
        </div>
        <div className="ia-page-actions">
          <input
            className="ia-input search"
            placeholder="搜索标题或原始提示词"
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              setPage(1);
            }}
          />
          <select
            className="ia-select"
            value={field}
            onChange={(event) => {
              setField(event.target.value as "both" | "positive" | "negative");
              setPage(1);
            }}
          >
            <option value="both">正向 + 反向</option>
            <option value="positive">只搜正向</option>
            <option value="negative">只搜反向</option>
          </select>
          <select className="ia-select" value={sort} onChange={(event) => setSort(event.target.value)}>
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <button
            className={cx("ia-btn sm", onlyFavorite && "primary")}
            onClick={() => {
              setOnlyFavorite((value) => !value);
              setPage(1);
            }}
          >
            {onlyFavorite ? "只看收藏" : "全部"}
          </button>
        </div>
      </div>

      <ErrorBox error={list.error} onRetry={list.reload} />

      {list.loading && !list.data ? (
        <Spinner label="读取提示词…" />
      ) : !list.data || list.data.items.length === 0 ? (
        <Empty hint="提示词来自归档图片的元数据解析结果">没有匹配的提示词</Empty>
      ) : (
        <div className="ia-prompt-masonry">
          {list.data.items.map((item) => {
            const open = expanded === item.id;
            const combined = [item.positive_text, item.negative_text].filter(Boolean).join("\n\n---\n\n");
            return (
              <div key={item.id} className="ia-prompt-card">
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span className="ia-badge-count">#{item.id}</span>
                  <Chip>{item.usage_count} 次使用</Chip>
                  <Chip>{item.image_count} 张图</Chip>
                  <button
                    className={cx("ia-icon-btn", item.favorite && "on")}
                    style={{ marginLeft: "auto", width: 26, height: 26 }}
                    disabled={busy === item.id}
                    title={item.favorite ? "取消收藏" : "收藏"}
                    onClick={() => void toggleFavorite(item)}
                  >
                    {item.favorite ? "★" : "☆"}
                  </button>
                </div>

                {editingTitle === item.id ? (
                  <div className="ia-prompt-title-edit">
                    <input
                      className="ia-input"
                      aria-label="提示词标题"
                      placeholder="给这组提示词起个名字"
                      value={titleDraft}
                      autoFocus
                      onChange={(event) => setTitleDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") void saveTitle(item);
                        if (event.key === "Escape") setEditingTitle(null);
                      }}
                    />
                    <button className="ia-btn sm primary" disabled={busy === item.id} onClick={() => void saveTitle(item)}>
                      保存
                    </button>
                  </div>
                ) : (
                  <button
                    className="ia-link ia-prompt-title"
                    title="编辑标题；不会改动原始提示词"
                    onClick={() => {
                      setEditingTitle(item.id);
                      setTitleDraft(item.title ?? "");
                    }}
                  >
                    {item.title || "+ 添加标题"}
                  </button>
                )}

                {item.thumb_url ? (
                  <button className="ia-prompt-cover" title="打开这组提示词的代表图片" onClick={() => void openImages(item.id, onOpenImage)}>
                    <img src={item.thumb_url} alt={item.title || "提示词代表作品"} loading="lazy" />
                  </button>
                ) : null}

                <div
                  className={cx("ia-prompt-text", !open && "ia-clamp4")}
                  style={{ cursor: "pointer" }}
                  onClick={() => setExpanded(open ? null : item.id)}
                  title={open ? "点击收起" : "点击展开全文"}
                >
                  {item.positive_text || "（空正向提示词）"}
                </div>
                {item.negative_text ? (
                  <div className={cx("ia-prompt-text ia-prompt-neg", !open && "ia-clamp2")}>
                    {item.negative_text}
                  </div>
                ) : null}

                <div className="ia-wf-meta">
                  <span>{fmtRelative(item.last_used_at)}</span>
                  <span>首次 {fmtRelative(item.first_seen_at)}</span>
                </div>

                <div className="ia-wf-actions" style={{ flexWrap: "wrap" }}>
                  <CopyButton text={item.positive_text} label="复制正向" />
                  <CopyButton text={item.negative_text} label="复制反向" />
                  <CopyButton text={combined} label="复制组合" />
                  <button className="ia-btn sm" onClick={() => void openImages(item.id, onOpenImage)}>
                    关联图片
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="ia-pager">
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
    </div>
  );
}

async function openImages(promptId: number, onOpenImage: (id: number) => void): Promise<void> {
  try {
    const detail = await api.prompt(promptId);
    if (!detail.images.length) {
      toast({ severity: "info", summary: "该提示词没有关联图片" });
      return;
    }
    onOpenImage(detail.images[0]);
  } catch (error) {
    toast({
      severity: "error",
      summary: "读取关联图片失败",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}
