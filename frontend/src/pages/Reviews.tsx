import { useCallback, useMemo, useState } from "react";

import { api, type Paged, type ReviewItem } from "../api";
import { toast } from "../comfy";
import { Chip, Empty, ErrorBox, Spinner, cx, fmtDate, useAsync } from "../ui";

const FIELD_LABELS: Record<string, string> = {
  seed: "Seed", steps: "Steps", cfg: "CFG", sampler: "Sampler",
  scheduler: "Scheduler", denoise: "Denoise", sampling: "采样参数",
};

export function Reviews({ onOpenImage }: { onOpenImage: (id: number) => void }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const list = useAsync<Paged<ReviewItem>>(() => api.reviews(status || undefined), [status]);

  const resolve = useCallback(
    async (item: ReviewItem, decision: "confirmed" | "irrecoverable" | "ignored", value?: string) => {
      setBusy(item.id);
      try {
        const body: Record<string, unknown> = { status: decision };
        if (decision === "confirmed" && value !== undefined && value !== "") body.value = value;
        await api.resolveReview(item.id, body);
        toast({
          severity: "success",
          summary: decision === "confirmed" ? "已确认并锁定" : decision === "ignored" ? "已忽略" : "已标记不可恢复",
        });
        list.reload();
      } catch (error) {
        toast({
          severity: "error",
          summary: "处理失败",
          detail: error instanceof Error ? error.message : String(error),
        });
      } finally {
        setBusy(null);
      }
    },
    [list],
  );

  const pending = useMemo(() => list.data?.items.filter((item) => item.status === "pending") ?? [], [list.data]);

  if (list.loading && !list.data) return <Spinner label="读取审核队列…" />;
  if (list.error) return <ErrorBox error={list.error} onRetry={list.reload} />;
  if (!list.data || list.data.items.length === 0) {
    return (
      <div>
        <div className="ia-page-head">
          <div>
            <div className="ia-page-title">待审核</div>
            <div className="ia-page-sub">自动解析无法确定的字段会出现在这里，由你确认或忽略</div>
          </div>
        </div>
        <Empty hint="只有多采样节点歧义这类真正无法裁决的情况才会进审核，普通缺失不会打扰你">
          没有待审核项
        </Empty>
      </div>
    );
  }

  return (
    <div>
      <div className="ia-page-head">
        <div>
          <div className="ia-page-title">待审核</div>
          <div className="ia-page-sub">
            共 {list.data.total} 项{pending.length ? `，其中 ${pending.length} 项待处理` : ""}
          </div>
        </div>
        <div className="ia-page-actions">
          <select className="ia-select" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">全部状态</option>
            <option value="pending">待处理</option>
            <option value="confirmed">已确认</option>
            <option value="ignored">已忽略</option>
            <option value="irrecoverable">不可恢复</option>
          </select>
        </div>
      </div>

      <ErrorBox error={list.error} onRetry={list.reload} />

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {list.data.items.map((item) => {
          const candidates = Array.isArray(item.evidence?.candidates) ? (item.evidence.candidates as string[]) : [];
          const nodeIds = Array.isArray(item.evidence?.node_ids) ? (item.evidence.node_ids as string[]) : [];
          return (
            <div key={item.id} className="ia-section" style={{ marginBottom: 0 }}>
              <div className="ia-section-head">
                <span className="ia-section-title">
                  {FIELD_LABELS[item.field] ?? item.field} · #{item.id}
                </span>
                <Chip tone={item.status === "pending" ? "warn" : item.status === "confirmed" ? "good" : "bad"}>
                  {item.status === "pending" ? "待处理" : item.status === "confirmed" ? "已确认" : item.status === "ignored" ? "已忽略" : "不可恢复"}
                </Chip>
              </div>
              <div className="ia-kv-grid">
                <div className="ia-field">
                  <dt>图片</dt>
                  <dd>
                    <button className="ia-link" onClick={() => onOpenImage(item.image_id)}>
                      {item.filename ?? `图片 ${item.image_id}`}
                    </button>
                  </dd>
                </div>
                <div className="ia-field">
                  <dt>字段</dt>
                  <dd>{FIELD_LABELS[item.field] ?? item.field}</dd>
                </div>
                <div className="ia-field">
                  <dt>自动值</dt>
                  <dd className={cx(!item.auto_value && "ia-missing")}>{item.auto_value ?? "未确定"}</dd>
                </div>
                {item.after_value ? (
                  <div className="ia-field">
                    <dt>确认值</dt>
                    <dd>{item.after_value}</dd>
                  </div>
                ) : null}
              </div>
              {candidates.length ? (
                <div className="ia-card-meta" style={{ marginTop: 4 }}>
                  <span>候选采样节点</span>
                  <span className="ia-source-tag">{candidates.join("、")}</span>
                </div>
              ) : null}
              {nodeIds.length ? (
                <div className="ia-card-meta">
                  <span>涉及节点</span>
                  <span className="ia-source-tag">{nodeIds.join("、")}</span>
                </div>
              ) : null}
              <div className="ia-card-meta">
                <span>创建</span>
                <span>{fmtDate(item.created_at)}</span>
              </div>
              {item.review_reason ? (
                <div className="ia-card-meta">
                  <span>说明</span>
                  <span>{item.review_reason}</span>
                </div>
              ) : null}
              {item.status === "pending" ? (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                  <input
                    className="ia-input"
                    style={{ flex: 1, minWidth: 160 }}
                    placeholder="确认值（如 123 或 euler）"
                    id={`ia-review-value-${item.id}`}
                  />
                  <button
                    className="ia-btn sm primary"
                    disabled={busy === item.id}
                    onClick={() => {
                      const input = document.getElementById(`ia-review-value-${item.id}`) as HTMLInputElement | null;
                      void resolve(item, "confirmed", input?.value ?? "");
                    }}
                  >
                    {busy === item.id ? "处理中…" : "确认"}
                  </button>
                  <button className="ia-btn sm" disabled={busy === item.id} onClick={() => void resolve(item, "ignored")}>
                    忽略
                  </button>
                  <button
                    className="ia-btn sm ghost"
                    disabled={busy === item.id}
                    onClick={() => void resolve(item, "irrecoverable")}
                  >
                    标记不可恢复
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
