import type {
  EventSummary,
  MappingDebugSample,
  MappingRuleDraft,
  MappingRuleHistoryEntry,
  MappingRuleSummary,
} from "@autoops-iot/shared";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { EventCenterShell, PagePurposeStrip, PlaceholderPage } from "../components/app-shells";
import {
  fetchEvents,
  fetchMappingDebugSamples,
  fetchMappingRuleHistory,
  fetchMappingRules,
  updateMappingRuleRequest,
} from "./api";
import {
  correlationRuleConfigMap,
  mappingRuleActionHints,
  mappingRuleTypeDescriptions,
  mappingRuleTypeLabels,
} from "./mapping-config";
import {
  fallbackCompoundRule,
  fallbackRouteRule,
  isMappingRuleVisibleInTenantScope,
  mappingRuleToSampleMap,
  type TenantScopeId,
} from "./mock-data";

const defaultDraft: MappingRuleDraft = {
  profileName: "New Mapping Profile",
  ruleType: "field_mapping",
  priority: 150,
  matchExpr: "labels.env -> tags.env",
  transformExpr: "normalize severity + map team",
  enabled: true,
};

export const MappingRuleDetailPage = ({
  userKey,
  activeTenantScopeId,
  activeTenantScopeLabel,
}: {
  userKey: string;
  activeTenantScopeId: TenantScopeId;
  activeTenantScopeLabel: string;
}) => {
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const [rules, setRules] = useState<MappingRuleSummary[]>([]);
  const [historyItems, setHistoryItems] = useState<MappingRuleHistoryEntry[]>([]);
  const [samples, setSamples] = useState<MappingDebugSample[]>([]);
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [draft, setDraft] = useState<MappingRuleDraft>(defaultDraft);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("rule-overview");

  useEffect(() => {
    void fetchMappingRules(userKey, activeTenantScopeId).then(setRules);
    void fetchMappingDebugSamples(userKey, activeTenantScopeId).then(setSamples);
    void fetchEvents(userKey, activeTenantScopeId).then(setEvents);
  }, [activeTenantScopeId, userKey]);

  useEffect(() => {
    if (!id) {
      return;
    }
    void fetchMappingRuleHistory(id, userKey, activeTenantScopeId).then(setHistoryItems);
  }, [activeTenantScopeId, id, userKey]);

  const selectedRule =
    rules.find((item) => item.id === id) ??
    (id === fallbackRouteRule.id ? fallbackRouteRule : id === fallbackCompoundRule.id ? fallbackCompoundRule : null);

  const selectedCorrelationConfig =
    selectedRule?.ruleType === "event_correlation"
      ? correlationRuleConfigMap[selectedRule.id as keyof typeof correlationRuleConfigMap]
      : null;

  const affectedSamples = selectedRule
    ? samples.filter((item) =>
        selectedRule.ruleType === "field_mapping"
          ? item.connectorName.includes("Prometheus") || item.sourceSystem.includes("prometheus")
          : selectedRule.ruleType === "resource_match"
            ? item.connectorName.includes("MES") || item.sourceSystem.includes("mes")
            : selectedRule.ruleType === "event_correlation"
              ? item.id === "sample-003" || item.scenario.includes("复合")
              : item.label.includes("Prometheus") || item.scenario.includes("critical"),
      )
    : [];

  const relatedEvents = selectedRule
    ? events.filter((item) =>
        selectedRule.ruleType === "field_mapping"
          ? item.resourceDomain === "service"
          : selectedRule.ruleType === "resource_match"
            ? item.resourceDomain === "database"
            : selectedRule.ruleType === "event_correlation"
              ? item.eventSourceType === "compound_event"
              : item.severity === "critical" || item.category === "application",
      )
    : [];

  const openDebugForRule = (ruleId: string) => {
    const sampleId = mappingRuleToSampleMap[ruleId];
    navigate(sampleId ? `/events/debug?sample=${encodeURIComponent(sampleId)}&rule=${encodeURIComponent(ruleId)}` : "/events/debug");
  };

  const detailSections = [
    { key: "rule-overview", title: "基础概览", description: "先确认规则类型、命中条件和当前作用。" },
    { key: "rule-config", title: "参数策略", description: "再看收敛阈值、保留入口和升级策略。" },
    { key: "rule-relations", title: "关联对象", description: "最后核对会影响哪些样本和标准事件。" },
    { key: "rule-history", title: "变更审计", description: "确认近期改动是否影响当前回放结果。" },
  ] as const;

  useEffect(() => {
    const sectionIds = detailSections.map((item) => item.key);
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
        if (visibleEntry?.target.id) {
          setActiveSection(visibleEntry.target.id);
        }
      },
      { rootMargin: "-18% 0px -54% 0px", threshold: [0.2, 0.45, 0.7] },
    );

    sectionIds.forEach((sectionId) => {
      const element = document.getElementById(sectionId);
      if (element) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, []);

  const scrollToDetailSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (!element) {
      return;
    }

    const top = window.scrollY + element.getBoundingClientRect().top - 108;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  };

  const startEdit = (rule: MappingRuleSummary) => {
    setEditingRuleId(rule.id);
    setDraft({
      profileName: rule.profileName,
      ruleType: rule.ruleType,
      priority: rule.priority,
      matchExpr: rule.matchExpr,
      transformExpr: rule.transformExpr,
      enabled: rule.enabled,
    });
    setStatusMessage(`正在编辑 ${rule.id}`);
    setEditorOpen(true);
  };

  const closeEditorPanel = () => {
    setEditorOpen(false);
    setEditingRuleId(null);
  };

  const submitDraft = async () => {
    if (!editingRuleId) {
      return;
    }
    const updated = await updateMappingRuleRequest(editingRuleId, draft);
    setRules((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setHistoryItems(await fetchMappingRuleHistory(updated.id, userKey, activeTenantScopeId));
    setStatusMessage(`已更新规则 ${updated.id}`);
    setEditingRuleId(null);
    setEditorOpen(false);
  };

  if (id && !isMappingRuleVisibleInTenantScope(id, activeTenantScopeId)) {
    return <PlaceholderPage title="当前视角无权查看该映射规则" description={`该规则不在 ${activeTenantScopeLabel} 的多租户 mock 可见范围内。`} />;
  }

  if (!selectedRule) {
    return <section className="panel"><h2>加载中</h2></section>;
  }

  return (
    <EventCenterShell
      title="事件接入治理"
      description="统一承接事件接入、标准化、映射、调试和治理，是平台底层数据进入告警分析前的治理枢纽。"
    >
      <section className="panel panel-highlight incident-detail-full-span incident-hero-panel">
        <div className="panel-header">
          <div>
            <h2>{selectedRule.profileName}</h2>
            <p className="muted">规则详情页集中承接参数、影响面、调试入口和变更历史，避免首页堆叠重内容。</p>
          </div>
          <div className="inline-actions">
            {statusMessage ? <span className="badge badge-success">{statusMessage}</span> : null}
            <span className={`badge ${selectedRule.enabled ? "badge-success" : "badge-muted"}`}>{selectedRule.enabled ? "启用中" : "已停用"}</span>
          </div>
        </div>
        <PagePurposeStrip>
          规则详情页用于深入查看单条映射规则的命中条件、参数配置、影响范围、调试入口和变更历史，是规则治理的详情承载层。
        </PagePurposeStrip>
        <div className="inline-actions">
          <Link className="ghost-button" to="/events/mapping">返回规则工作台</Link>
          <button className="ghost-button" type="button" onClick={() => openDebugForRule(selectedRule.id)}>进入调试回放</button>
          <button className="ghost-button" type="button" onClick={() => startEdit(selectedRule)}>编辑当前规则</button>
        </div>
        <div className="detail-reading-strip">
          <article className="detail-reading-card">
            <span className="detail-reading-index">01</span>
            <div>
              <strong>先看基础概览</strong>
              <p>确认这条规则在治理链路里的位置，以及当前命中条件是否合理。</p>
            </div>
          </article>
          <article className="detail-reading-card">
            <span className="detail-reading-index">02</span>
            <div>
              <strong>再看参数策略</strong>
              <p>复合收敛类规则优先检查时间窗、最少信号数和拓扑约束。</p>
            </div>
          </article>
          <article className="detail-reading-card">
            <span className="detail-reading-index">03</span>
            <div>
              <strong>最后看关联对象</strong>
              <p>通过样本和标准事件确认这条规则是否会放大、抑制或改变后续告警结果。</p>
            </div>
          </article>
        </div>
      </section>

      <div className="mapping-detail-layout">
        <section className="mapping-detail-main">
          <section className="panel" id="rule-overview">
            <div className="field-grid">
              <article className="field-card">
                <span className="field-label">规则 ID</span>
                <strong>{selectedRule.id}</strong>
              </article>
              <article className="field-card">
                <span className="field-label">治理层</span>
                <strong>{mappingRuleTypeLabels[selectedRule.ruleType]}</strong>
              </article>
              <article className="field-card">
                <span className="field-label">优先级</span>
                <strong>{selectedRule.priority}</strong>
              </article>
              <article className="field-card">
                <span className="field-label">当前作用</span>
                <strong>{selectedRule.transformExpr}</strong>
              </article>
            </div>
            <div className="page-grid page-grid-wide">
              <section className="panel settings-note-panel">
                <h2>命中条件说明</h2>
                <p>{selectedRule.matchExpr}</p>
              </section>
              <section className="panel settings-note-panel">
                <h2>治理影响</h2>
                <p>{mappingRuleTypeDescriptions[selectedRule.ruleType]}</p>
              </section>
            </div>
          </section>

          {selectedCorrelationConfig ? (
            <section className="panel" id="rule-config">
              <div className="panel-header">
                <div>
                  <h2>复合收敛规则详情</h2>
                  <p className="muted">用于明确复合事件何时生成、保留哪些下钻入口，以及何时建议继续升级 Incident。</p>
                </div>
                <span className="badge badge-danger">事件收敛参数</span>
              </div>
              <div className="field-grid">
                <article className="field-card">
                  <span className="field-label">业务系统范围</span>
                  <strong>{selectedCorrelationConfig.businessScope}</strong>
                </article>
                <article className="field-card">
                  <span className="field-label">收敛时间窗</span>
                  <strong>{selectedCorrelationConfig.correlationWindow}</strong>
                </article>
                <article className="field-card">
                  <span className="field-label">最少信号数</span>
                  <strong>{selectedCorrelationConfig.minimumSignals}</strong>
                </article>
                <article className="field-card">
                  <span className="field-label">拓扑约束</span>
                  <strong>{selectedCorrelationConfig.topologyConstraint}</strong>
                </article>
              </div>
              <div className="correlation-rule-grid">
                <section className="panel correlation-rule-panel">
                  <h3>必需信号</h3>
                  <ul className="plain-list">
                    {selectedCorrelationConfig.requiredSignals.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
                <section className="panel correlation-rule-panel">
                  <h3>保留入口策略</h3>
                  <ul className="plain-list">
                    {selectedCorrelationConfig.preserveLinks.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              </div>
              <div className="correlation-rule-grid">
                <section className="panel correlation-rule-panel">
                  <h3>抑制与并入策略</h3>
                  <ul className="plain-list">
                    {selectedCorrelationConfig.suppressionPolicy.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
                <section className="panel correlation-rule-panel">
                  <h3>升级建议策略</h3>
                  <ul className="plain-list">
                    {selectedCorrelationConfig.escalationPolicy.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              </div>
            </section>
          ) : (
            <section className="panel" id="rule-config">
              <div className="panel-header">
                <div>
                  <h2>参数配置</h2>
                  <p className="muted">当前规则不属于复合收敛类型，因此这里重点说明命中规则的治理方向和使用边界。</p>
                </div>
                <span className="badge badge-info">基础映射参数</span>
              </div>
              <div className="page-grid page-grid-wide">
                <section className="panel settings-note-panel">
                  <h3>当前转换逻辑</h3>
                  <p>{selectedRule.transformExpr}</p>
                </section>
                <section className="panel settings-note-panel">
                  <h3>适用边界</h3>
                  <p>{mappingRuleActionHints[selectedRule.ruleType][0]}</p>
                </section>
              </div>
            </section>
          )}

          <section className="panel" id="rule-relations">
            <div className="detail-section-topline">
              <div>
                <h2>关联对象</h2>
                <p className="muted">只保留和当前规则直接相关的样本与标准事件，避免把所有治理对象一次性铺开。</p>
              </div>
              <div className="detail-inline-stats">
                <span className="badge badge-info">关联样本 {affectedSamples.length}</span>
                <span className="badge badge-muted">标准事件 {relatedEvents.length}</span>
              </div>
            </div>
            <section className="panel-inline-tip">
              <strong>当前建议</strong>
              <span>先看样本是否能稳定复现，再看标准事件是否与规则作用方向一致，最后才判断要不要改规则本身。</span>
            </section>
            <div className="page-grid page-grid-wide">
              <section className="panel settings-note-panel">
                <h3>关联样本</h3>
                <div className="compact-entity-list">
                  {affectedSamples.map((sample) => (
                    <article className="compact-entity-card" key={sample.id}>
                      <div className="compact-entity-main">
                        <span className="field-label">{sample.connectorName}</span>
                        <strong>{sample.label}</strong>
                        <p>{sample.scenario}</p>
                      </div>
                      <div className="inline-actions">
                        <Link className="ghost-button" to={`/events/debug?sample=${encodeURIComponent(sample.id)}&rule=${encodeURIComponent(selectedRule.id)}`}>去调试回放</Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
              <section className="panel settings-note-panel">
                <h3>关联标准事件</h3>
                <div className="compact-entity-list">
                  {relatedEvents.map((item) => (
                    <article className="compact-entity-card" key={item.id}>
                      <div className="compact-entity-main">
                        <span className="field-label">{item.id}</span>
                        <strong>{item.title}</strong>
                        <p>{item.category} · {item.resourceDomain} · {item.severity}</p>
                      </div>
                      <div className="inline-actions">
                        <Link className="ghost-button" to={`/events/${item.id}`}>进入标准事件详情</Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          </section>

          <section className="panel">
            <h2>下一步动作建议</h2>
            <ul className="plain-list">
              {mappingRuleActionHints[selectedRule.ruleType].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="panel settings-note-panel" id="rule-history">
            <h2>{selectedRule.id} 变更历史</h2>
            <p className="muted">当前展示最近与这条规则相关的创建、启停和修改记录，后续将继续接审计 traceId。</p>
            <div className="compact-history-list">
              {historyItems.map((item) => (
                <article className="compact-history-card" key={item.id}>
                  <div className="compact-history-meta">
                    <span className="badge badge-muted">{item.action}</span>
                    <span>{item.changedAt}</span>
                    <span>{item.actorDisplayName}</span>
                  </div>
                  <strong>{item.summary}</strong>
                  <div className="field-help">规则 ID：{item.ruleId} · 历史记录：{item.id}</div>
                </article>
              ))}
            </div>
          </section>
        </section>

        <aside className="panel mapping-detail-side">
          <section className="mapping-detail-side-section">
            <div className="panel-header">
              <div>
                <h2>页内导航</h2>
                <p className="muted">按“概览、参数、关联、审计”四段阅读，避免来回找重点。</p>
              </div>
            </div>
            <div className="detail-anchor-grid">
              {detailSections.map((section, index) => (
                <button
                  key={section.key}
                  type="button"
                  className={`detail-anchor-button${activeSection === section.key ? " detail-anchor-button-active" : ""}`}
                  onClick={() => scrollToDetailSection(section.key)}
                >
                  <span className="detail-anchor-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="detail-anchor-copy">
                    <strong>{section.title}</strong>
                    <span>{section.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
          <section className="mapping-detail-side-section">
            <h3>当前规则摘要</h3>
            <div className="mapping-detail-summary-grid">
              <article className="field-card">
                <span className="field-label">规则状态</span>
                <strong>{selectedRule.enabled ? "启用中" : "已停用"}</strong>
              </article>
              <article className="field-card">
                <span className="field-label">影响样本</span>
                <strong>{affectedSamples.length}</strong>
              </article>
              <article className="field-card">
                <span className="field-label">关联标准事件</span>
                <strong>{relatedEvents.length}</strong>
              </article>
              <article className="field-card">
                <span className="field-label">最近变更数</span>
                <strong>{historyItems.length}</strong>
              </article>
            </div>
          </section>
          <section className="mapping-detail-side-section">
            <h3>建议阅读顺序</h3>
            <ul className="plain-list">
              <li>先确认命中条件是否稳定，再判断是否值得继续调试回放。</li>
              <li>如果是复合收敛规则，优先检查时间窗、必需信号和拓扑约束是否同时满足。</li>
              <li>若结果异常，最后回看变更历史，确认近期改动是否改变了事件进入告警链路的方式。</li>
            </ul>
          </section>
        </aside>
      </div>

      {editorOpen ? (
        <div className="rule-editor-overlay" role="dialog" aria-modal="true" aria-labelledby="rule-editor-title">
          <button
            type="button"
            className="rule-editor-backdrop"
            aria-label="关闭规则编辑面板"
            onClick={closeEditorPanel}
          />
          <section className="panel rule-editor-panel">
            <div className="panel-header">
              <div>
                <h2 id="rule-editor-title">编辑规则 {editingRuleId}</h2>
                <p className="muted">规则编辑通过弹层完成，详情页继续保持主线阅读结构。</p>
              </div>
              <button className="ghost-button" type="button" onClick={closeEditorPanel}>关闭</button>
            </div>
            <div className="mapping-editor-hints">
              <span className="badge badge-info">字段映射先保证字段稳定归一</span>
              <span className="badge badge-info">资源匹配优先使用稳定资产标识</span>
              <span className="badge badge-info">团队路由避免直接落到个人</span>
              <span className="badge badge-danger">复合收敛要同时看时间窗和拓扑闭合</span>
            </div>
            <div className="editor-grid">
              <label className="field">
                <span>Profile 名称</span>
                <input value={draft.profileName} onChange={(event) => setDraft((current) => ({ ...current, profileName: event.target.value }))} />
              </label>
              <label className="field">
                <span>规则类型</span>
                <select value={draft.ruleType} onChange={(event) => setDraft((current) => ({ ...current, ruleType: event.target.value as MappingRuleDraft["ruleType"] }))}>
                  <option value="field_mapping">field_mapping</option>
                  <option value="resource_match">resource_match</option>
                  <option value="route_assignment">route_assignment</option>
                  <option value="event_correlation">event_correlation</option>
                </select>
              </label>
              <label className="field">
                <span>优先级</span>
                <input
                  type="number"
                  value={draft.priority}
                  onChange={(event) => setDraft((current) => ({ ...current, priority: Number(event.target.value) }))}
                />
              </label>
              <label className="field field-span-full">
                <span>匹配表达式</span>
                <input value={draft.matchExpr} onChange={(event) => setDraft((current) => ({ ...current, matchExpr: event.target.value }))} />
              </label>
              <label className="field field-span-full">
                <span>转换表达式</span>
                <input value={draft.transformExpr} onChange={(event) => setDraft((current) => ({ ...current, transformExpr: event.target.value }))} />
              </label>
              <label className="field-card checkbox-card">
                <span className="field-label">启用状态</span>
                <strong>{draft.enabled ? "启用" : "停用"}</strong>
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(event) => setDraft((current) => ({ ...current, enabled: event.target.checked }))}
                />
              </label>
            </div>
            <div className="inline-actions">
              <button className="primary-button" onClick={() => void submitDraft()}>保存规则</button>
              <button className="ghost-button" onClick={closeEditorPanel}>取消</button>
            </div>
          </section>
        </div>
      ) : null}
    </EventCenterShell>
  );
};
