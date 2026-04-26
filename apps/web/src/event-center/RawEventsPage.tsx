import type { RawEventSummary } from "@autoops-iot/shared";
import { useEffect, useState } from "react";

import { EventCenterShell, PagePurposeStrip } from "../components/app-shells";
import {
  ColumnSettingsPopover,
  TablePagination,
  TableShell,
  TableToolbar,
  useTablePagination,
} from "../components/table-tools";
import { fetchRawEvents } from "./api";
import type { TenantScopeId } from "./mock-data";

const defaultVisibleColumns = [
  "index",
  "id",
  "connector",
  "source",
  "title",
  "severity",
  "receivedAt",
  "status",
];

const rawEventColumnOptions = [
  { key: "index", label: "序号" },
  { key: "id", label: "ID" },
  { key: "connector", label: "接入源" },
  { key: "source", label: "来源系统" },
  { key: "title", label: "标题" },
  { key: "severity", label: "严重度" },
  { key: "receivedAt", label: "接收时间" },
  { key: "status", label: "解析状态" },
];

const parseStatusLabels: Record<string, string> = {
  parsed: "已解析",
  pending: "待解析",
  failed: "解析失败",
};

const rawEventFieldHints = [
  "接入源与来源系统用于追溯具体平台或工厂上报链路。",
  "解析状态异常时先看字段是否缺失，再回到映射规则和调试回放排查。",
  "标题、严重度和接收时间适合用来核对外部平台与 AutoOps 的时序是否一致。",
] as const;

export const RawEventsPage = ({
  userKey,
  activeTenantScopeId,
}: {
  userKey: string;
  activeTenantScopeId: TenantScopeId;
}) => {
  const [items, setItems] = useState<RawEventSummary[]>([]);
  const [rawEventVisibleColumns, setRawEventVisibleColumns] = useState<string[]>(defaultVisibleColumns);

  useEffect(() => {
    void fetchRawEvents(userKey, activeTenantScopeId).then(setItems);
  }, [activeTenantScopeId, userKey]);

  const {
    page: rawEventTablePage,
    setPage: setRawEventTablePage,
    pageSize: rawEventTablePageSize,
    setPageSize: setRawEventTablePageSize,
    totalPages: rawEventTotalPages,
    pagedItems: pagedRawEventItems,
    pageStart: rawEventPageStart,
    pageEnd: rawEventPageEnd,
  } = useTablePagination({ items });

  return (
    <EventCenterShell
      title="事件接入治理"
      description="统一承接事件接入、标准化、映射、调试和治理，是平台底层数据进入告警分析前的治理枢纽。"
    >
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>原始事件</h2>
            <p className="muted">核对外部平台送入系统的第一手报文，适合先确认接入是否正常，再继续看规则映射和调试回放。</p>
          </div>
        </div>
        <PagePurposeStrip>
          事件中心负责承接平台底层输入，这一页用于查看未经标准化处理的原始事件，便于核对接入质量和原始报文内容。
        </PagePurposeStrip>
        <div className="info-card-grid info-card-grid-3">
          <article className="help-support-card">
            <strong>总入站事件</strong>
            <p>{items.length} 条样本正在用于当前 mock 演示，后续可平滑替换为实时接入统计。</p>
          </article>
          <article className="help-support-card">
            <strong>已解析</strong>
            <p>{items.filter((item) => item.parseStatus === "parsed").length} 条已完成字段抽取，可继续进入规则命中和资源匹配。</p>
          </article>
          <article className="help-support-card">
            <strong>推荐下一步</strong>
            <p>若原始报文正常，建议继续进入映射规则或调试回放，确认标准事件结果是否符合预期。</p>
          </article>
        </div>
        <div className="page-grid page-grid-wide">
          {rawEventFieldHints.map((item) => (
            <section className="panel settings-note-panel" key={item}>
              <h2>核对重点</h2>
              <p>{item}</p>
            </section>
          ))}
        </div>
        <TableToolbar
          columnSettings={(
            <ColumnSettingsPopover
              options={rawEventColumnOptions}
              visibleKeys={rawEventVisibleColumns}
              defaultKeys={defaultVisibleColumns}
              onToggle={(key, checked) =>
                setRawEventVisibleColumns((prev) => (checked ? [...prev, key] : prev.filter((entry) => entry !== key)))
              }
              onSelectAll={() => setRawEventVisibleColumns(rawEventColumnOptions.map((item) => item.key))}
              onReset={() => setRawEventVisibleColumns(defaultVisibleColumns)}
            />
          )}
          pageSizeValue={rawEventTablePageSize}
          onPageSizeChange={setRawEventTablePageSize}
          summary={`当前显示 ${rawEventPageStart}-${rawEventPageEnd} / ${items.length} 条，第 ${rawEventTablePage} / ${rawEventTotalPages} 页`}
        />
        <TableShell className="alert-list-table-shell">
          <table className="data-table alert-list-table table-min-1120">
            <thead>
              <tr>
                {rawEventVisibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
                {rawEventVisibleColumns.includes("id") ? <th className="table-compact-head">ID</th> : null}
                {rawEventVisibleColumns.includes("connector") ? <th className="table-compact-head">接入源</th> : null}
                {rawEventVisibleColumns.includes("source") ? <th className="table-compact-head">来源系统</th> : null}
                {rawEventVisibleColumns.includes("title") ? <th className="table-content-head">标题</th> : null}
                {rawEventVisibleColumns.includes("severity") ? <th className="table-compact-head">严重度</th> : null}
                {rawEventVisibleColumns.includes("receivedAt") ? <th>接收时间</th> : null}
                {rawEventVisibleColumns.includes("status") ? <th className="table-compact-head">解析状态</th> : null}
              </tr>
            </thead>
            <tbody>
              {pagedRawEventItems.map((item, index) => (
                <tr key={item.id}>
                  {rawEventVisibleColumns.includes("index") ? <td className="table-index-cell">{rawEventPageStart + index}</td> : null}
                  {rawEventVisibleColumns.includes("id") ? <td className="table-compact-cell">{item.id}</td> : null}
                  {rawEventVisibleColumns.includes("connector") ? <td className="table-compact-cell">{item.connectorName}</td> : null}
                  {rawEventVisibleColumns.includes("source") ? <td className="table-compact-cell">{item.sourceSystem}</td> : null}
                  {rawEventVisibleColumns.includes("title") ? <td className="table-content-cell">{item.title}</td> : null}
                  {rawEventVisibleColumns.includes("severity") ? <td className="table-compact-cell">{item.severity}</td> : null}
                  {rawEventVisibleColumns.includes("receivedAt") ? <td>{item.receivedAt}</td> : null}
                  {rawEventVisibleColumns.includes("status") ? <td className="table-compact-cell">{parseStatusLabels[item.parseStatus] ?? item.parseStatus}</td> : null}
                </tr>
              ))}
              {items.length === 0 ? (
                <tr>
                  <td className="knowledge-empty-cell" colSpan={rawEventVisibleColumns.length}>当前没有可展示的原始事件。</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </TableShell>
        <TablePagination
          summary={`显示 ${rawEventPageStart}-${rawEventPageEnd} / ${items.length}`}
          onPrevious={() => setRawEventTablePage((prev) => Math.max(1, prev - 1))}
          onNext={() => setRawEventTablePage((prev) => Math.min(rawEventTotalPages, prev + 1))}
          previousDisabled={rawEventTablePage === 1}
          nextDisabled={rawEventTablePage === rawEventTotalPages}
        />
      </section>
    </EventCenterShell>
  );
};
