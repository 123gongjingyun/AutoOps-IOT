import type { ConnectorSummary, EventSummary, MappingRuleSummary, RawEventSummary } from "@autoops-iot/shared";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { EventCenterShell, FlowSequenceCard } from "../components/app-shells";
import {
  ColumnSettingsPopover,
  TablePagination,
  TableShell,
  TableToolbar,
  useTablePagination,
} from "../components/table-tools";
import { fetchConnectors, fetchEvents, fetchMappingRules, fetchRawEvents } from "./api";
import {
  eventSourceLabel,
  eventSourceTone,
  eventToAlertMap,
  eventToIncidentMap,
  eventToKnowledgeMap,
  governanceFlowCards,
  governanceSourceWorkspace,
  type GovernanceSourceFilter,
} from "./constants";
import type { TenantScopeId } from "./mock-data";

const getKnowledgeDocumentLink = (id: string) => `/knowledge/library/${id}`;

const defaultVisibleColumns = [
  "index",
  "title",
  "severity",
  "category",
  "type",
  "domain",
  "resource",
  "raw",
  "links",
];

export const EventsPage = ({
  userKey,
  activeTenantScopeId,
}: {
  userKey: string;
  activeTenantScopeId: TenantScopeId;
}) => {
  const [items, setItems] = useState<EventSummary[]>([]);
  const [rawItems, setRawItems] = useState<RawEventSummary[]>([]);
  const [rules, setRules] = useState<MappingRuleSummary[]>([]);
  const [connectors, setConnectors] = useState<ConnectorSummary[]>([]);
  const [sourceFilter, setSourceFilter] = useState<GovernanceSourceFilter>("all");
  const [eventVisibleColumns, setEventVisibleColumns] = useState<string[]>(defaultVisibleColumns);

  useEffect(() => {
    void fetchEvents(userKey, activeTenantScopeId).then(setItems);
    void fetchRawEvents(userKey, activeTenantScopeId).then(setRawItems);
    void fetchMappingRules(userKey, activeTenantScopeId).then(setRules);
    void fetchConnectors(userKey, activeTenantScopeId).then(setConnectors);
  }, [activeTenantScopeId, userKey]);

  const readyEvents = items.filter((item) => Boolean(item.primaryResourceName));
  const criticalEvents = items.filter((item) => item.severity === "critical" || item.severity === "high");
  const enabledRules = rules.filter((item) => item.enabled);
  const healthyConnectors = connectors.filter((item) => item.enabled);
  const metricDerivedEvents = items.filter((item) => item.eventSourceType === "metric_derived_event");
  const externalEvents = items.filter((item) => (item.eventSourceType ?? "external_event") === "external_event");
  const compoundEvents = items.filter((item) => item.eventSourceType === "compound_event");
  const filteredItems =
    sourceFilter === "all"
      ? items
      : items.filter((item) => (item.eventSourceType ?? "external_event") === sourceFilter);
  const activeWorkspace =
    governanceSourceWorkspace.find((item) => item.key === sourceFilter) ?? governanceSourceWorkspace[0];
  const sourceCounts: Record<GovernanceSourceFilter, number> = {
    all: items.length,
    external_event: externalEvents.length,
    metric_derived_event: metricDerivedEvents.length,
    compound_event: compoundEvents.length,
  };
  const eventColumnOptions = [
    { key: "index", label: "序号" },
    { key: "title", label: "事件标题" },
    { key: "severity", label: "严重度" },
    { key: "category", label: "分类" },
    { key: "type", label: "事件类型" },
    { key: "domain", label: "资源域" },
    { key: "resource", label: "主资源" },
    { key: "raw", label: "Raw Event" },
    { key: "links", label: "联动" },
  ];
  const {
    page: eventTablePage,
    setPage: setEventTablePage,
    pageSize: eventTablePageSize,
    setPageSize: setEventTablePageSize,
    totalPages: eventTotalPages,
    pagedItems: pagedEventItems,
    pageStart: eventPageStart,
    pageEnd: eventPageEnd,
  } = useTablePagination({ items: filteredItems, resetDeps: [sourceFilter, items] });

  return (
    <EventCenterShell
      title="事件接入治理"
      description="统一承接事件接入、标准化、映射、调试和治理，是平台底层数据进入告警分析前的治理枢纽。"
    >
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>治理总览</h2>
            <p className="muted">先看接入、规则和标准事件结果，再决定往原始事件、映射还是联动详情继续下钻。</p>
          </div>
        </div>
        <FlowSequenceCard
          activeTone="cmdb"
          steps={[
            {
              index: "01",
              shortLabel: "入站",
              code: "RAW",
              title: "先确认原始事件入站",
              summary: "先从原始事件确认来源、时序和严重度是否已正常入站，再决定是接入问题还是治理问题。",
              actionLabel: "进入原始事件",
              to: "/events/raw",
              tone: "alert",
            },
            {
              index: "02",
              shortLabel: "映射",
              code: "MAPPING",
              title: "再解释资源与团队映射",
              summary: "通过映射规则和调试回放解释资源匹配、团队路由和标准事件结果，确认标准化质量。",
              actionLabel: "进入映射规则",
              to: "/events/mapping",
              tone: "cmdb",
            },
            {
              index: "03",
              shortLabel: "联动",
              code: "ALERTING",
              title: "最后下钻到后续联动",
              summary: "从标准事件继续下钻到智能告警研判、CMDB、知识库和工单处置中心，确认是否进入主链路。",
              actionLabel: "进入标准事件详情",
              to: "/events/evt-2001",
              tone: "closure",
            },
          ]}
        />
        <div className="info-card-grid info-card-grid-5">
          <article className="field-card metric-headline-card">
            <span className="field-label">接入源健康</span>
            <strong>{healthyConnectors.length}/{connectors.length || 0}</strong>
            <span className="field-help">当前启用的接入源数量，用于判断入站链路是否正常可用。</span>
          </article>
          <article className="field-card metric-headline-card">
            <span className="field-label">规则可用性</span>
            <strong>{enabledRules.length}/{rules.length || 0}</strong>
            <span className="field-help">已启用的映射规则数量，直接影响字段标准化和团队路由结果。</span>
          </article>
          <article className="field-card metric-headline-card">
            <span className="field-label">可进入研判</span>
            <strong>{readyEvents.length}</strong>
            <span className="field-help">已有主资源映射结果的标准事件数量，可继续进入智能告警分析。</span>
          </article>
          <article className="field-card metric-headline-card">
            <span className="field-label">重点关注</span>
            <strong>{criticalEvents.length}</strong>
            <span className="field-help">高危标准事件数量，适合优先确认是否需要生成或关联告警。</span>
          </article>
          <article className="field-card metric-headline-card">
            <span className="field-label">指标派生事件</span>
            <strong>{metricDerivedEvents.length}</strong>
            <span className="field-help">由动态基线、业务系统分层指标或复合指标链路生成的事件，适合优先进入业务系统联动视角。</span>
          </article>
        </div>
        <div className="governance-flow-grid">
          {governanceFlowCards.map((item) => (
            <article className="analysis-hub-card governance-flow-card" key={item.key}>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
              <Link className="ghost-button" to={item.to}>{item.action}</Link>
            </article>
          ))}
        </div>
        <div className="governance-insight-grid">
          <section className="panel settings-note-panel">
            <h2>当前治理风险</h2>
            <ul className="plain-list">
              <li>{rawItems.filter((item) => item.parseStatus !== "parsed").length || 0} 条原始事件仍需继续核对解析或字段完整性。</li>
              <li>{rules.filter((item) => !item.enabled).length || 0} 条规则当前为停用状态，可能影响样本回放和资源绑定准确性。</li>
              <li>{items.filter((item) => !item.primaryResourceName).length || 0} 条标准事件尚未确认主资源，暂不适合直接进入告警联动。</li>
              <li>{metricDerivedEvents.length || 0} 条事件来自指标链路，需优先确认业务系统模型与动态阈值是否仍可信。</li>
            </ul>
          </section>
          <section className="panel settings-note-panel">
            <h2>当前建议</h2>
            <ul className="plain-list">
              <li>接入异常先回原始事件，标准化异常先回映射规则与调试回放。</li>
              <li>指标派生事件优先回看业务系统指标链，复合事件优先确认资源影响面。</li>
              <li>资源与责任已明确后，再继续进入告警、知识或 Incident。</li>
            </ul>
          </section>
        </div>
        <div className="panel-header">
          <div>
            <h3>分类工作区</h3>
            <p className="muted">按事件来源切换治理视角，先判断这条事件是接入问题、指标问题，还是已经进入复合收敛阶段。</p>
          </div>
        </div>
        <div className="governance-workspace-grid">
          {governanceSourceWorkspace.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`governance-source-card${sourceFilter === item.key ? " governance-source-card-active" : ""}`}
              onClick={() => setSourceFilter(item.key)}
            >
              <span className="field-label">{item.title}</span>
              <strong>{sourceCounts[item.key]}</strong>
              <span className="field-help">{item.detail}</span>
              <span className="governance-source-next">{item.nextAction}</span>
            </button>
          ))}
        </div>
        <section className="panel governance-focus-panel">
          <div className="panel-header">
            <div>
              <h3>{activeWorkspace.title}</h3>
              <p className="muted">{activeWorkspace.detail}</p>
            </div>
            <span className="badge badge-info">当前显示 {filteredItems.length} 条</span>
          </div>
          <div className="governance-focus-grid">
            <article className="help-support-card">
              <strong>当前先看</strong>
              <p>{activeWorkspace.nextAction}</p>
            </article>
            <article className="help-support-card">
              <strong>继续入口</strong>
              <p>
                {sourceFilter === "compound_event"
                  ? "优先回看 CMDB 拓扑、智能告警研判和 Incident 升级路径。"
                  : sourceFilter === "metric_derived_event"
                    ? "优先回看智能指标洞察中的业务系统分层指标、动态基线和前置预警链路。"
                    : sourceFilter === "external_event"
                      ? "优先核对原始报文、字段映射和资源匹配，再判断是否需要进入上层分析。"
                      : "适合先看全量结果，再按高危或业务系统维度继续收敛。"}
              </p>
            </article>
            <article className="help-support-card">
              <strong>当前重点</strong>
              <p>
                {sourceFilter === "compound_event"
                  ? "复合事件适合优先确认业务影响范围，因为它已经代表多源异常被治理层压缩。"
                  : sourceFilter === "metric_derived_event"
                    ? "指标派生事件适合优先验证动态阈值和业务系统模型是否仍然可信。"
                    : sourceFilter === "external_event"
                      ? "原始接入事件更适合关注接入准确性，避免把错误标准化结果继续放大。"
                      : "全部视角适合值班总览、班次交接和晨会回看。"}
              </p>
            </article>
          </div>
        </section>
        <div className="panel-header">
          <div>
            <h3>标准事件结果</h3>
            <p className="muted">确认资源、团队和严重度是否已经具备继续联动条件。</p>
          </div>
        </div>
        <TableToolbar
          columnSettings={(
            <ColumnSettingsPopover
              options={eventColumnOptions}
              visibleKeys={eventVisibleColumns}
              defaultKeys={defaultVisibleColumns}
              onToggle={(key, checked) => setEventVisibleColumns((prev) => (checked ? [...prev, key] : prev.filter((entry) => entry !== key)))}
              onSelectAll={() => setEventVisibleColumns(eventColumnOptions.map((item) => item.key))}
              onReset={() => setEventVisibleColumns(defaultVisibleColumns)}
            />
          )}
          pageSizeValue={eventTablePageSize}
          onPageSizeChange={setEventTablePageSize}
          summary={`当前显示 ${eventPageStart}-${eventPageEnd} / ${filteredItems.length} 条，第 ${eventTablePage} / ${eventTotalPages} 页`}
        />
        <TableShell className="alert-list-table-shell">
          <table className="data-table alert-list-table table-min-1120">
            <thead>
              <tr>
                {eventVisibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
                {eventVisibleColumns.includes("title") ? <th className="table-content-head">事件标题</th> : null}
                {eventVisibleColumns.includes("severity") ? <th className="table-compact-head">严重度</th> : null}
                {eventVisibleColumns.includes("category") ? <th className="table-compact-head">分类</th> : null}
                {eventVisibleColumns.includes("type") ? <th>事件类型</th> : null}
                {eventVisibleColumns.includes("domain") ? <th className="table-compact-head">资源域</th> : null}
                {eventVisibleColumns.includes("resource") ? <th>主资源</th> : null}
                {eventVisibleColumns.includes("raw") ? <th className="table-compact-head">Raw Event</th> : null}
                {eventVisibleColumns.includes("links") ? <th className="table-compact-head">联动</th> : null}
              </tr>
            </thead>
            <tbody>
              {pagedEventItems.map((item, index) => (
                <tr key={item.id}>
                  {eventVisibleColumns.includes("index") ? <td className="table-index-cell">{eventPageStart + index}</td> : null}
                  {eventVisibleColumns.includes("title") ? <td className="table-content-cell"><Link to={`/events/${item.id}`}>{item.title}</Link></td> : null}
                  {eventVisibleColumns.includes("severity") ? <td className="table-compact-cell">{item.severity}</td> : null}
                  {eventVisibleColumns.includes("category") ? <td className="table-compact-cell">{item.category}</td> : null}
                  {eventVisibleColumns.includes("type") ? (
                    <td>
                      <div className="cmdb-list-cell-stack">
                        <span className={`badge ${eventSourceTone[item.eventSourceType ?? "external_event"] ?? "badge-info"}`}>
                          {eventSourceLabel[item.eventSourceType ?? "external_event"] ?? item.eventSourceType ?? "外部事件"}
                        </span>
                        {item.businessSystemName ? <span>{item.businessSystemName}</span> : null}
                      </div>
                    </td>
                  ) : null}
                  {eventVisibleColumns.includes("domain") ? <td className="table-compact-cell">{item.resourceDomain}</td> : null}
                  {eventVisibleColumns.includes("resource") ? <td>{item.primaryResourceName}</td> : null}
                  {eventVisibleColumns.includes("raw") ? <td className="table-compact-cell">{item.rawEventId}</td> : null}
                  {eventVisibleColumns.includes("links") ? (
                    <td className="table-compact-cell">
                      <div className="table-row-actions">
                        {eventToAlertMap[item.id] ? <Link className="ghost-button" to={`/alerts/${eventToAlertMap[item.id]}`}>告警</Link> : null}
                        {eventToIncidentMap[item.id] ? <Link className="ghost-button" to={`/incidents/${eventToIncidentMap[item.id]}`}>工单</Link> : null}
                        {eventToKnowledgeMap[item.id] ? <Link className="ghost-button" to={getKnowledgeDocumentLink(eventToKnowledgeMap[item.id])}>知识</Link> : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
              {filteredItems.length === 0 ? (
                <tr>
                  <td className="knowledge-empty-cell" colSpan={eventVisibleColumns.length}>当前筛选下没有标准事件结果。</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </TableShell>
        <TablePagination
          summary={`显示 ${eventPageStart}-${eventPageEnd} / ${filteredItems.length}`}
          onPrevious={() => setEventTablePage((prev) => Math.max(1, prev - 1))}
          onNext={() => setEventTablePage((prev) => Math.min(eventTotalPages, prev + 1))}
          previousDisabled={eventTablePage === 1}
          nextDisabled={eventTablePage === eventTotalPages}
        />
      </section>
    </EventCenterShell>
  );
};
