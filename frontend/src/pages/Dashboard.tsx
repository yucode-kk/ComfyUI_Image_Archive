import { useCallback, useState } from "react";

import { api, type Coverage, type DashboardData } from "../api";
import { loadWorkflowToCanvas } from "../actions";
import { toast } from "../comfy";
import {
  Chip,
  CopyButton,
  Empty,
  ErrorBox,
  Spinner,
  cx,
  fmtBytes,
  fmtDate,
  fmtRelative,
  shortName,
  useAsync,
} from "../ui";
import type { Module } from "../App";

function StatBlock({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="ia-stat">
      <div className="ia-stat-label">{label}</div>
      <div className="ia-stat-value">{value}</div>
      <div className="ia-stat-hint">{hint}</div>
    </div>
  );
}

function CoverageBlock({ coverage, error }: { coverage: Coverage | null; error: string | null }) {
  if (error) {
    return (
      <div className="ia-empty" style={{ textAlign: "left" }}>
        覆盖范围暂不可核对：{error}
      </div>
    );
  }
  if (!coverage) return <Spinner label="核对覆盖范围…" />;
  if (!coverage.available) {
    return (
      <div className="ia-empty" style={{ textAlign: "left" }}>
        <div>
          <Chip tone="warn" dot>
            暂不可核对
          </Chip>
        </div>
        <div style={{ marginTop: 6 }}>{coverage.note}</div>
        <div style={{ marginTop: 4, color: "#6f7f99" }}>{coverage.error}</div>
      </div>
    );
  }
  const partial = (coverage.unarchived_count ?? 0) > 0;
  return (
    <div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <Chip tone={partial ? "warn" : "good"} dot>
          {partial ? "覆盖不全" : "已覆盖当前 history"}
        </Chip>
        <span className="ia-card-meta">
          当前 history {coverage.history_total} 条 / 未入库 {coverage.unarchived_count} 条
        </span>
        <span className="ia-card-meta">核对时间 {fmtDate(coverage.checked_at)}</span>
      </div>
      <div style={{ marginTop: 6, color: "#8fa4c2", fontSize: 11.5 }}>{coverage.note}</div>
      {partial && coverage.unarchived.length ? (
        <div className="ia-pre" style={{ marginTop: 6, maxHeight: 92 }}>
          {coverage.unarchived.join("\n")}
        </div>
      ) : null}
    </div>
  );
}

function BackupBlock() {
  const backups = useAsync<{ items: import("../api").BackupItem[] }>(() => api.backups(), []);
  const [busy, setBusy] = useState<string | null>(null);

  const create = useCallback(async () => {
    setBusy("create");
    try {
      await api.createBackup();
      toast({ severity: "success", summary: "已创建备份" });
      backups.reload();
    } catch (error) {
      toast({
        severity: "error",
        summary: "备份失败",
        detail: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setBusy(null);
    }
  }, [backups]);

  const restore = useCallback(
    async (id: number) => {
      if (!window.confirm("恢复到该备份？当前 Catalog 会先被自动备份，恢复后索引可能需要重新扫描。")) return;
      setBusy(`restore-${id}`);
      try {
        await api.restoreBackup(id);
        toast({ severity: "success", summary: "已恢复，正在重新扫描引用" });
        backups.reload();
      } catch (error) {
        toast({
          severity: "error",
          summary: "恢复失败",
          detail: error instanceof Error ? error.message : String(error),
        });
      } finally {
        setBusy(null);
      }
    },
    [backups],
  );

  if (backups.loading && !backups.data) return <Spinner label="读取备份…" />;
  if (backups.error) return <ErrorBox error={backups.error} onRetry={backups.reload} />;
  const items = backups.data?.items ?? [];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div className="ia-card-meta">
        <span>{items.length ? `共 ${items.length} 份备份` : "还没有备份"}</span>
        <button className="ia-btn sm primary" disabled={busy === "create"} onClick={() => void create()}>
          {busy === "create" ? "备份中…" : "立即备份"}
        </button>
      </div>
      {items.length === 0 ? (
        <Empty hint="Catalog 轻量备份不含原图，只含索引与管理数据">没有备份记录</Empty>
      ) : (
        items.slice(0, 5).map((item) => (
          <div key={item.id} className="ia-field">
            <dt style={{ minWidth: 0 }}>
              <div className="ia-clamp1" title={item.path}>
                {item.kind} · {fmtDate(item.created_at)}
              </div>
              <div style={{ fontSize: 10, color: "#6f8bb0" }}>
                {fmtBytes(item.size_bytes)} · {item.integrity_ok ? "校验通过" : "校验失败"}
              </div>
            </dt>
            <dd>
              <button
                className="ia-btn sm"
                disabled={busy === `restore-${item.id}` || !item.integrity_ok}
                onClick={() => void restore(item.id)}
              >
                {busy === `restore-${item.id}` ? "恢复中…" : "恢复"}
              </button>
            </dd>
          </div>
        ))
      )}
    </div>
  );
}

export function Dashboard({
  onOpenImage,
  onGoto,
}: {
  onOpenImage: (id: number) => void;
  onGoto: (module: Module) => void;
}) {
  const data = useAsync<DashboardData>(() => api.dashboard(), []);
  const coverage = useAsync<Coverage>(() => api.coverage(), []);
  const [loadingWorkflow, setLoadingWorkflow] = useState<number | null>(null);

  const load = useCallback(async (workflowId: number) => {
    setLoadingWorkflow(workflowId);
    const ok = await loadWorkflowToCanvas(workflowId);
    setLoadingWorkflow(null);
    if (ok) window.dispatchEvent(new CustomEvent("ia:workflow-loaded"));
  }, []);

  const favoritePrompt = useCallback(
    async (promptId: number, favorite: boolean) => {
      try {
        await api.annotatePrompt(promptId, favorite);
        toast({ severity: "success", summary: favorite ? "已收藏提示词" : "已取消收藏" });
        data.reload();
      } catch (error) {
        toast({
          severity: "error",
          summary: "收藏失败",
          detail: error instanceof Error ? error.message : String(error),
        });
      }
    },
    [data],
  );

  if (data.loading && !data.data) return <Spinner label="读取档案馆…" />;
  if (data.error) return <ErrorBox error={data.error} onRetry={data.reload} />;
  const summary = data.data;
  if (!summary) return <Empty>档案馆暂无数据</Empty>;

  const overview = summary.overview;

  return (
    <div>
      <div className="ia-page-head">
        <div>
          <div className="ia-page-title">创作工作台</div>
          <div className="ia-page-sub">接着用上次的工作流和提示词，而不是从零开始</div>
        </div>
        <div className="ia-page-actions">
          <button className="ia-btn" onClick={() => onGoto("gallery")}>
            打开图片库
          </button>
          <button className="ia-btn primary" onClick={() => onGoto("workflows")}>
            打开工作流库
          </button>
        </div>
      </div>

      <div className="ia-dash-grid">
        <div>
          <div className="ia-section">
            <div className="ia-section-head">
              <span className="ia-section-title">最近可用的 UI Workflow</span>
              <button className="ia-btn ghost sm" onClick={() => onGoto("workflows")}>
                全部 →
              </button>
            </div>
            {summary.recent_workflows.length === 0 ? (
              <Empty hint="归档里还没有可用 UI Workflow">没有可加载的历史工作流</Empty>
            ) : (
              <div className="ia-wf-grid">
                {summary.recent_workflows.map((item) => (
                  <div key={item.id} className="ia-wf-card">
                    <div className="ia-wf-name ia-clamp2" title={item.name}>
                      {shortName(item.name, 46)}
                    </div>
                    <div className="ia-wf-meta">
                      <span>{item.node_count} 节点</span>
                      <span>{item.usage_count} 次使用</span>
                    </div>
                    <div className="ia-wf-meta ia-clamp1" title={item.node_types.join(", ")}>
                      {item.node_types.slice(0, 4).join(" · ") || "节点类型未记录"}
                    </div>
                    <div className="ia-wf-meta">
                      <span>{fmtRelative(item.last_used_at)}</span>
                    </div>
                    <div className="ia-wf-actions">
                      <button
                        className="ia-btn sm primary"
                        disabled={loadingWorkflow === item.id}
                        onClick={() => void load(item.id)}
                      >
                        {loadingWorkflow === item.id ? "加载中…" : "加载到画布"}
                      </button>
                      {item.cover_image_id ? (
                        <button className="ia-btn sm" onClick={() => onOpenImage(item.cover_image_id as number)}>
                          关联图片
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="ia-section">
            <div className="ia-section-head">
              <span className="ia-section-title">收藏的提示词</span>
              <button className="ia-btn ghost sm" onClick={() => onGoto("prompts")}>
                全部 →
              </button>
            </div>
            {summary.favorite_prompts.length === 0 ? (
              <Empty hint="在提示词库里点星标即可收藏">还没有收藏提示词</Empty>
            ) : (
              <div className="ia-cols" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
                {summary.favorite_prompts.map((item) => (
                  <div key={item.id} className="ia-prompt-card">
                    <div className="ia-prompt-text ia-clamp4">{item.positive_text || "（空正向提示词）"}</div>
                    {item.negative_text ? (
                      <div className="ia-prompt-text ia-prompt-neg ia-clamp2">{item.negative_text}</div>
                    ) : null}
                    <div className="ia-wf-meta">
                      <span>{item.usage_count} 次使用</span>
                      <span>{item.image_count} 张图</span>
                    </div>
                    <div className="ia-wf-actions">
                      <CopyButton text={item.positive_text} label="复制正向" />
                      <button className="ia-btn sm" onClick={() => void favoritePrompt(item.id, false)}>
                        取消收藏
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="ia-section">
            <div className="ia-section-head">
              <span className="ia-section-title">最近归档图片</span>
              <button className="ia-btn ghost sm" onClick={() => onGoto("gallery")}>
                全部 →
              </button>
            </div>
            {summary.recent_images.length === 0 ? (
              <Empty hint="归档 Worker 抓到新任务后会自动出现在这里">还没有归档图片</Empty>
            ) : (
              <div className="ia-thumb-grid">
                {summary.recent_images.map((item) => (
                  <div
                    key={item.id}
                    className="ia-thumb"
                    onClick={() => onOpenImage(item.id)}
                    title={`${item.filename}\n${item.width}×${item.height} · ${fmtBytes(item.size_bytes)}`}
                  >
                    <img src={item.thumbnail_url ?? item.thumb_url ?? ""} alt={item.filename} loading="lazy" />
                    <div className="ia-thumb-badge ia-clamp1">{item.filename}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="ia-section">
            <div className="ia-section-head">
              <span className="ia-section-title">资产概览</span>
            </div>
            <div className="ia-stats" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
              <StatBlock label="归档任务" value={overview.archives} hint="一个 prompt_id 一个任务" />
              <StatBlock label="图片" value={overview.images} hint="任务输出图片总数" />
              <StatBlock
                label="工作流记录"
                value={overview.workflow_records}
                hint="UI + API 记录条数"
              />
              <StatBlock
                label="有效 UI Workflow"
                value={overview.ui_workflows}
                hint="可加载到画布的去重数"
              />
              <StatBlock label="去重提示词" value={overview.prompts} hint="正/负文本组合去重" />
              <StatBlock label="收藏图片" value={overview.favorites} hint="本机标注" />
            </div>
          </div>

          <div className="ia-section">
            <div className="ia-section-head">
              <span className="ia-section-title">档案覆盖范围</span>
            </div>
            <CoverageBlock coverage={coverage.data} error={coverage.error} />
          </div>

          <div className="ia-section">
            <div className="ia-section-head">
              <span className="ia-section-title">索引状态</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 11.5 }}>
              <div className="ia-field">
                <dt>最近扫描</dt>
                <dd>{summary.index.last_scan ? fmtDate(summary.index.last_scan) : "尚未扫描"}</dd>
              </div>
              <div className="ia-field">
                <dt>扫描结果</dt>
                <dd className="ia-clamp2" title={summary.index.last_scan_stats ?? ""}>
                  {summary.index.last_scan_stats ?? "未记录"}
                </dd>
              </div>
              <div className="ia-field">
                <dt>最近错误</dt>
                <dd>{summary.recent_errors.length ? `${summary.recent_errors.length} 条` : "无"}</dd>
              </div>
            </div>
            {summary.recent_errors.length ? (
              <div className="ia-pre" style={{ marginTop: 8, maxHeight: 120 }}>
                {summary.recent_errors
                  .map((item) => `${item.archive_relpath} · ${item.index_status}${item.index_error ? ` · ${item.index_error}` : ""}`)
                  .join("\n")}
              </div>
            ) : null}
            <div style={{ marginTop: 10 }}>
              <button className={cx("ia-btn sm")} onClick={() => void data.reload()}>
                刷新
              </button>
            </div>
          </div>

          <div className="ia-section">
            <div className="ia-section-head">
              <span className="ia-section-title">备份与恢复</span>
            </div>
            <BackupBlock />
          </div>
        </div>
      </div>
    </div>
  );
}
