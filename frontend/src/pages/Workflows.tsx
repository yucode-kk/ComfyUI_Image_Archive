import { useCallback, useEffect, useMemo, useState } from "react";

import { api, type Paged, type WorkflowDetail, type WorkflowItem } from "../api";
import { downloadWorkflow, loadWorkflowToCanvas } from "../actions";
import { toast } from "../comfy";
import {
  Chip,
  Empty,
  ErrorBox,
  Field,
  NodeGraph,
  Spinner,
  fmtRelative,
  shortName,
  useAsync,
  useDebounced,
} from "../ui";

const PAGE_SIZE = 30;

const SORTS = [
  { value: "last_used_at", label: "最近使用" },
  { value: "usage_count", label: "使用次数" },
  { value: "image_count", label: "关联图片" },
  { value: "node_count", label: "节点数量" },
  { value: "name", label: "名称" },
];

export function Workflows({ onOpenImage }: { onOpenImage: (id: number) => void }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("last_used_at");
  const [availability, setAvailability] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingAlias, setEditingAlias] = useState(false);
  const [aliasDraft, setAliasDraft] = useState("");
  const debouncedQ = useDebounced(q, 320);

  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      q: debouncedQ.trim() || undefined,
      sort,
      order: "desc",
      availability: availability || undefined,
    }),
    [page, debouncedQ, sort, availability],
  );

  const list = useAsync<Paged<WorkflowItem>>(() => api.workflows(params), [JSON.stringify(params)]);

  useEffect(() => {
    const handler = (event: Event) => {
      const id = (event as CustomEvent<number>).detail;
      if (typeof id === "number") setSelectedId(id);
    };
    window.addEventListener("ia:open-workflow", handler);
    return () => window.removeEventListener("ia:open-workflow", handler);
  }, []);

  useEffect(() => {
    if (selectedId === null && list.data?.items.length) setSelectedId(list.data.items[0].id);
  }, [list.data, selectedId]);

  const detail = useAsync<WorkflowDetail | null>(
    () => (selectedId === null ? Promise.resolve(null) : api.workflow(selectedId)),
    [selectedId],
  );

  const graph = useAsync<Record<string, unknown> | null>(
    () =>
      detail.data && detail.data.availability === "available"
        ? api.workflowFile(detail.data.default_version_id ?? detail.data.id, "ui")
        : Promise.resolve(null),
    [detail.data?.id, detail.data?.default_version_id, detail.data?.availability],
  );

  const load = useCallback(async (workflowId: number) => {
    setBusy(true);
    await loadWorkflowToCanvas(workflowId);
    setBusy(false);
  }, []);

  const saveAlias = useCallback(async () => {
    if (!detail.data) return;
    setBusy(true);
    try {
      await api.renameWorkflow(detail.data.id, aliasDraft);
      toast({ severity: "success", summary: aliasDraft.trim() ? "别名已保存" : "已恢复原名" });
      setEditingAlias(false);
      detail.reload();
      list.reload();
    } catch (error) {
      toast({
        severity: "error",
        summary: "别名保存失败",
        detail: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setBusy(false);
    }
  }, [aliasDraft, detail, list]);

  const total = list.data?.total ?? 0;
  const pages = list.data?.pages ?? 1;

  return (
    <div>
      <div className="ia-page-head">
        <div>
          <div className="ia-page-title">工作流库</div>
          <div className="ia-page-sub">
            按逻辑工作流主项去重，共 {total} 个；每个主项含版本历史与代表作品
          </div>
        </div>
        <div className="ia-page-actions">
          <input
            className="ia-input search"
            placeholder="搜索名称、节点类型或模型"
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              setPage(1);
            }}
          />
          <select className="ia-select" value={sort} onChange={(event) => setSort(event.target.value)}>
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <select className="ia-select" value={availability} onChange={(event) => setAvailability(event.target.value)}>
            <option value="">全部状态</option>
            <option value="available">可用</option>
            <option value="missing">缺失</option>
            <option value="invalid">损坏</option>
          </select>
        </div>
      </div>

      <ErrorBox error={list.error} onRetry={list.reload} />

      <div className="ia-split">
        <div>
          {list.loading && !list.data ? (
            <Spinner label="读取工作流…" />
          ) : !list.data || list.data.items.length === 0 ? (
            <Empty hint="归档目录里的 workflow.json 会被去重聚合到这里">没有匹配的工作流</Empty>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {list.data.items.map((item) => (
                <div
                  key={item.id}
                  className="ia-wf-card"
                  style={{
                    cursor: "pointer",
                    minHeight: 0,
                    borderColor: selectedId === item.id ? "#2c6b83" : undefined,
                    boxShadow: selectedId === item.id ? "inset 2px 0 0 #39D8F2" : undefined,
                  }}
                  onClick={() => setSelectedId(item.id)}
                >
                  <div className="ia-wf-name ia-clamp2" title={item.name}>
                    {shortName(item.name, 52)}
                  </div>
                  <div className="ia-wf-meta">
                    <Chip tone={item.availability === "available" ? "good" : "warn"}>
                      {item.availability === "available" ? "UI 可用" : item.availability}
                    </Chip>
                    <span>{item.node_count} 节点</span>
                    <span>{item.usage_count} 次使用</span>
                    <span>{item.image_count} 张图</span>
                  </div>
                  {item.cover_image_id ? (
                    <button
                      className="ia-wf-cover"
                      title="打开代表作品"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenImage(item.cover_image_id as number);
                      }}
                    >
                      <img
                        src={`/image-archive/api/v1/images/${item.cover_image_id}/thumbnail`}
                        alt={item.name}
                        loading="lazy"
                      />
                    </button>
                  ) : null}
                  <div className="ia-wf-meta">
                    <span>{item.version_count} 个版本</span>
                    {item.original_name && item.alias ? <span>原名 {item.original_name}</span> : null}
                  </div>
                  <div className="ia-wf-meta ia-clamp1" title={item.node_types.join(", ")}>
                    {item.node_types.slice(0, 5).join(" · ") || "节点类型未记录"}
                  </div>
                  <div className="ia-wf-meta">
                    <span>{fmtRelative(item.last_used_at)}</span>
                    <span className="ia-mono">{item.content_hash.slice(0, 10)}</span>
                  </div>
                </div>
              ))}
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

        <div>
          {detail.loading && !detail.data ? (
            <Spinner label="读取工作流详情…" />
          ) : detail.error ? (
            <ErrorBox error={detail.error} onRetry={detail.reload} />
          ) : !detail.data ? (
            <Empty>从左侧选择一个工作流</Empty>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="ia-section" style={{ marginBottom: 0 }}>
                <div className="ia-section-head">
                  <span className="ia-section-title ia-clamp1" title={detail.data.name}>
                    {detail.data.name}
                  </span>
                  <button
                    className="ia-btn sm ghost"
                    disabled={busy}
                    onClick={() => {
                      setEditingAlias(true);
                      setAliasDraft(detail.data!.alias ?? "");
                    }}
                  >
                    改别名
                  </button>
                  <Chip tone={detail.data.availability === "available" ? "good" : "warn"}>
                    {detail.data.availability === "available" ? "可加载" : detail.data.availability}
                  </Chip>
                </div>
                {editingAlias ? (
                  <div className="ia-wf-meta" style={{ marginBottom: 8 }}>
                    <input
                      className="ia-input"
                      aria-label="工作流别名"
                      placeholder="给工作流起个名字；原 JSON 名不会改"
                      value={aliasDraft}
                      autoFocus
                      onChange={(event) => setAliasDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") void saveAlias();
                        if (event.key === "Escape") setEditingAlias(false);
                      }}
                    />
                    <button className="ia-btn sm primary" disabled={busy} onClick={() => void saveAlias()}>
                      保存
                    </button>
                  </div>
                ) : null}
                <div className="ia-wf-meta" style={{ marginBottom: 8 }}>
                  <span>{detail.data.version_count} 个版本</span>
                  <span>{detail.data.image_count} 张关联图</span>
                  {detail.data.original_name ? <span>原 JSON 名：{detail.data.original_name}</span> : null}
                </div>
                <div className="ia-kv-grid">
                  <Field label="节点数量" value={String(detail.data.node_count)} />
                  <Field label="使用任务" value={`${detail.data.usage_count} 个`} />
                  <Field label="关联图片" value={`${detail.data.images.length} 张`} />
                  <Field
                    label="API Graph"
                    value={detail.data.api_availability === "available" ? "可用" : detail.data.api_availability}
                  />
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  <button
                    className="ia-btn sm primary"
                    disabled={busy || detail.data.availability !== "available"}
                    onClick={() => void load(detail.data!.default_version_id ?? detail.data!.id)}
                  >
                    {busy ? "加载中…" : "加载到画布"}
                  </button>
                  <button
                    className="ia-btn sm"
                    disabled={detail.data.availability !== "available"}
                    onClick={() => void downloadWorkflow(detail.data!.default_version_id ?? detail.data!.id, "ui", detail.data!.name)}
                  >
                    下载 UI JSON
                  </button>
                  <button
                    className="ia-btn sm"
                    disabled={detail.data.api_availability !== "available"}
                    onClick={() => void downloadWorkflow(detail.data!.default_version_id ?? detail.data!.id, "api", detail.data!.name)}
                  >
                    下载 API JSON
                  </button>
                </div>
                {detail.data.availability !== "available" ? (
                  <div className="ia-error" style={{ marginTop: 8, marginBottom: 0 }}>
                    该工作流不可加载：{detail.data.availability}
                  </div>
                ) : null}
              </div>

              <div className="ia-section" style={{ marginBottom: 0 }}>
                <div className="ia-section-head">
                  <span className="ia-section-title">只读节点图</span>
                </div>
                {graph.loading ? (
                  <Spinner label="读取 workflow.json…" />
                ) : graph.error ? (
                  <ErrorBox error={graph.error} onRetry={graph.reload} />
                ) : (
                  <NodeGraph data={graph.data} height={340} />
                )}
              </div>

              <div className="ia-section" style={{ marginBottom: 0 }}>
                <div className="ia-section-head">
                  <span className="ia-section-title">节点类型</span>
                </div>
                <div className="ia-node-list">
                  {detail.data.node_types.map((type) => (
                    <div key={type} className="ia-node">
                      {type}
                    </div>
                  ))}
                </div>
              </div>

              <div className="ia-section" style={{ marginBottom: 0 }}>
                <div className="ia-section-head">
                  <span className="ia-section-title">模型依赖 ({detail.data.dependencies.length})</span>
                </div>
                {detail.data.dependencies.length === 0 ? (
                  <Empty>未记录模型依赖</Empty>
                ) : (
                  detail.data.dependencies.map((dep) => (
                    <Field
                      key={`${dep.role}-${dep.name}`}
                      label={`${dep.category ?? dep.role}`}
                      value={dep.name}
                      title={dep.sha256 ?? undefined}
                    />
                  ))
                )}
              </div>

              <div className="ia-section" style={{ marginBottom: 0 }}>
                <div className="ia-section-head">
                  <span className="ia-section-title">版本历史 ({detail.data.versions.length})</span>
                </div>
                {detail.data.versions.map((version) => (
                  <div key={version.id} className="ia-field">
                    <dt style={{ minWidth: 0 }}>
                      <div>v{version.version_no} · {version.node_count} 节点</div>
                      <div className="ia-mono" style={{ fontSize: 10 }}>
                        {version.normalized_hash ? version.normalized_hash.slice(0, 10) : "—"}
                      </div>
                    </dt>
                    <dd>
                      <Chip tone={version.availability === "available" ? "good" : "warn"}>
                        {version.availability === "available" ? "可用" : version.availability}
                      </Chip>
                    </dd>
                  </div>
                ))}
              </div>

              <div className="ia-section" style={{ marginBottom: 0 }}>
                <div className="ia-section-head">
                  <span className="ia-section-title">来源任务 ({detail.data.sources.length})</span>
                </div>
                {detail.data.sources.map((source) => (
                  <div key={`${source.archive_id}-${source.kind}`} className="ia-field">
                    <dt style={{ minWidth: 0 }}>
                      <div className="ia-mono ia-clamp1" title={source.prompt_id}>
                        {source.prompt_id.slice(0, 8)}
                      </div>
                      <div style={{ fontSize: 10, color: "#6f8bb0" }}>{source.archive_relpath}</div>
                    </dt>
                    <dd>
                      {source.cover_image_id ? (
                        <button className="ia-link" onClick={() => onOpenImage(source.cover_image_id as number)}>
                          查看图片
                        </button>
                      ) : (
                        "无图片"
                      )}
                    </dd>
                  </div>
                ))}
              </div>

              <div className="ia-section" style={{ marginBottom: 0 }}>
                <div className="ia-section-head">
                  <span className="ia-section-title">关联图片 ({detail.data.images.length})</span>
                </div>
                {detail.data.images.length === 0 ? (
                  <Empty>没有关联图片</Empty>
                ) : (
                  <div className="ia-thumb-grid">
                    {detail.data.images.slice(0, 12).map((id) => (
                      <div key={id} className="ia-thumb" onClick={() => onOpenImage(id)}>
                        <img
                          src={`/image-archive/api/v1/images/${id}/thumbnail`}
                          alt={`图片 ${id}`}
                          loading="lazy"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
