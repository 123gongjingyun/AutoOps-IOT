import type { MappingDebugSample, MappingDebugTrace } from "@autoops-iot/shared";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { EventCenterShell, PagePurposeStrip } from "../components/app-shells";
import { runMappingDebug, fetchMappingDebugSamples } from "./api";
import type { TenantScopeId } from "./mock-data";

const getKnowledgeDocumentLink = (id: string) => `/knowledge/library/${id}`;

export const MappingDebugPage = ({
  userKey,
  activeTenantScopeId,
}: {
  userKey: string;
  activeTenantScopeId: TenantScopeId;
}) => {
  const location = useLocation();
  const [samples, setSamples] = useState<MappingDebugSample[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState<string>("sample-001");
  const [trace, setTrace] = useState<MappingDebugTrace | null>(null);
  const [activeSection, setActiveSection] = useState("debug-overview");

  const debugSearchParams = new URLSearchParams(location.search);
  const requestedSampleId = debugSearchParams.get("sample") || "";
  const requestedRuleId = debugSearchParams.get("rule") || "";

  useEffect(() => {
    void fetchMappingDebugSamples(userKey, activeTenantScopeId).then(setSamples);
  }, [activeTenantScopeId, userKey]);

  useEffect(() => {
    if (samples.length === 0) {
      setTrace(null);
      return;
    }

    if (!samples.some((item) => item.id === selectedSampleId)) {
      setSelectedSampleId(samples[0]?.id ?? "");
    }
  }, [samples, selectedSampleId]);

  useEffect(() => {
    if (!requestedSampleId || samples.length === 0) {
      return;
    }

    const matchedSample = samples.find((item) => item.id === requestedSampleId);
    if (matchedSample && matchedSample.id !== selectedSampleId) {
      setSelectedSampleId(matchedSample.id);
    }
  }, [requestedSampleId, samples, selectedSampleId]);

  useEffect(() => {
    if (!selectedSampleId) {
      setTrace(null);
      return;
    }

    void runMappingDebug(selectedSampleId, userKey, activeTenantScopeId).then(setTrace);
  }, [activeTenantScopeId, selectedSampleId, userKey]);

  const selectedSample =
    samples.find((item) => item.id === selectedSampleId) ?? samples[0] ?? null;

  const resolveCompoundReplayLink = (item: NonNullable<MappingDebugTrace["compoundReplay"]>["downstreamLinks"][number]) => {
    switch (item.targetType) {
      case "cmdb":
        return `/cmdb/instances/${item.targetId}`;
      case "alert":
        return `/alerts/${item.targetId}`;
      case "incident":
        return `/incidents/${item.targetId}`;
      case "knowledge":
        return getKnowledgeDocumentLink(item.targetId);
      default:
        return "/events";
    }
  };

  const debugSections = [
    { key: "debug-overview", title: "结果概览", description: "先确认这条样本最终变成了什么标准事件。" },
    { key: "debug-replay", title: "规则回放", description: "看每一步是如何命中、匹配和路由的。" },
    { key: "debug-derived", title: "指标链路", description: "若来自指标派生，继续看动态基线和异常步骤。" },
    { key: "debug-compound", title: "复合收敛", description: "若为复合事件，再看上游信号和下游联动。" },
    { key: "debug-history", title: "变更影响", description: "最后确认近期规则调整是否改变了解释结果。" },
  ] as const;

  useEffect(() => {
    const sectionIds = debugSections.map((item) => item.key);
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
  }, [selectedSampleId, trace]);

  const scrollToDebugSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (!element) {
      return;
    }

    const top = window.scrollY + element.getBoundingClientRect().top - 108;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  };

  return (
    <EventCenterShell
      title="事件接入治理"
      description="统一承接事件接入、标准化、映射、调试和治理，是平台底层数据进入告警分析前的治理枢纽。"
    >
      <div className="debug-workspace">
        <section className="panel debug-sample-panel">
          <div className="panel-header">
            <div>
              <h2>调试样本</h2>
              <p className="muted">上方用于挑选样本，下方解释一条事件从接入到标准化结果的全过程。</p>
            </div>
            <label className="field debug-sample-select">
              <span>快速切换</span>
              <select value={selectedSampleId} onChange={(event) => setSelectedSampleId(event.target.value)}>
                {samples.map((sample) => (
                  <option key={sample.id} value={sample.id}>
                    {sample.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <PagePurposeStrip>
            事件接入治理的调试台用于回答“为什么这条事件会变成现在这个结果”，适合做接入核对、规则回放和归因解释。
          </PagePurposeStrip>
          {requestedRuleId ? (
            <section className="panel-inline-tip">
              <strong>当前来源规则</strong>
              <span>{requestedRuleId} 已定向打开关联样本，便于直接验证这条规则的解释结果。</span>
            </section>
          ) : null}
          <div className="debug-sample-topline">
            <div className="debug-sample-topline-copy">
              <strong>样本导航</strong>
              <span>先在这里切换事件样本，再进入下方解释链核对标准化结果。</span>
            </div>
            <div className="debug-sample-topline-stats">
              <span className="badge badge-info">全部样本 {samples.length}</span>
              <span className="badge badge-success">当前 {selectedSample?.label ?? "--"}</span>
            </div>
          </div>
          <div className="debug-sample-list">
            {samples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className={`debug-sample-card${sample.id === selectedSampleId ? " debug-sample-card-active" : ""}`}
                onClick={() => setSelectedSampleId(sample.id)}
              >
                <div className="debug-sample-card-main">
                  <span className="field-label">{sample.connectorName}</span>
                  <strong>{sample.label}</strong>
                  <p>{sample.scenario}</p>
                  <div className="field-help">
                    {sample.sourceSystem} · {sample.rawEventId}
                  </div>
                </div>
                <div className="debug-sample-card-side">
                  <span className={`badge ${sample.id === selectedSampleId ? "badge-success" : "badge-muted"}`}>
                    {sample.id === selectedSampleId ? "当前样本" : "点击切换"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
        {trace && selectedSample ? (
          <section className="panel debug-detail-panel">
            <div className="panel-header">
              <div>
                <h2>{selectedSample.label}</h2>
                <p className="muted">{selectedSample.scenario}</p>
              </div>
              <div className="debug-detail-badges">
                <span className="badge badge-info">{trace.connectorName}</span>
                <span className="badge badge-muted">{trace.rawEventId}</span>
              </div>
            </div>
            <div className="detail-reading-strip detail-reading-strip-compact">
              <article className="detail-reading-card">
                <span className="detail-reading-index">01</span>
                <div>
                  <strong>先看最终结果</strong>
                  <p>确认主资源、责任团队和标准事件是否符合预期。</p>
                </div>
              </article>
              <article className="detail-reading-card">
                <span className="detail-reading-index">02</span>
                <div>
                  <strong>再读解释链</strong>
                  <p>依次看回放步骤、指标派生或复合收敛链，回答“为什么变成这样”。</p>
                </div>
              </article>
              <article className="detail-reading-card">
                <span className="detail-reading-index">03</span>
                <div>
                  <strong>最后核对变更影响</strong>
                  <p>若近期规则改动较多，优先用这里判断是不是规则变更带来的结果偏差。</p>
                </div>
              </article>
            </div>
            <div className="info-card-grid info-card-grid-4 debug-summary-grid">
              <article className="field-card">
                <span className="field-label">命中规则</span>
                <strong>{trace.matchedRules.length}</strong>
                <span className="field-help">{trace.matchedRules.join(" / ")}</span>
              </article>
              <article className="field-card">
                <span className="field-label">主资源</span>
                <strong>{trace.resourceMatch.resourceName}</strong>
                <span className="field-help">{trace.resourceMatch.method} · 置信度 {trace.resourceMatch.confidence}</span>
              </article>
              <article className="field-card">
                <span className="field-label">责任团队</span>
                <strong>{trace.routingResult.supportGroup}</strong>
                <span className="field-help">{trace.routingResult.assigneeHint}</span>
              </article>
              <article className="field-card">
                <span className="field-label">进入告警条件</span>
                <strong>{trace.resourceMatch.confidence >= 0.9 ? "已具备" : "待确认"}</strong>
                <span className="field-help">资源已匹配、规则已命中，可继续进入标准事件和告警链路。</span>
              </article>
            </div>
            <div className="debug-detail-layout">
              <section className="debug-detail-main">
                <section className="panel debug-detail-section" id="debug-overview">
                  <div className="detail-section-topline">
                    <div>
                      <h3>结果概览</h3>
                      <p className="muted">先确认样本来源、标准事件结果和下钻入口是否符合预期。</p>
                    </div>
                    <span className="badge badge-info">先读这里</span>
                  </div>
                  <div className="settings-readable-grid">
                    <article className="help-support-card">
                      <strong>来源系统</strong>
                      <p>{selectedSample.sourceSystem}</p>
                    </article>
                    <article className="help-support-card">
                      <strong>接入源</strong>
                      <p>{selectedSample.connectorName}</p>
                    </article>
                    <article className="help-support-card">
                      <strong>Raw Event</strong>
                      <p>{selectedSample.rawEventId}</p>
                    </article>
                  </div>
                  <div className="settings-readable-grid">
                    <article className="help-support-card">
                      <strong>事件标题</strong>
                      <p>{trace.canonicalEvent.title}</p>
                    </article>
                    <article className="help-support-card">
                      <strong>分类与域</strong>
                      <p>{trace.canonicalEvent.category} · {trace.canonicalEvent.resourceDomain}</p>
                    </article>
                    <article className="help-support-card">
                      <strong>严重度</strong>
                      <p>{trace.canonicalEvent.severity}</p>
                    </article>
                  </div>
                  <div className="inline-actions">
                    <Link className="ghost-button" to={`/events/${trace.canonicalEvent.eventId}`}>进入标准事件详情</Link>
                    <Link className="ghost-button" to={`/cmdb/instances/${trace.resourceMatch.resourceId}`}>进入资源影响链</Link>
                  </div>
                </section>
                <section className="panel debug-detail-section" id="debug-replay">
                  <div className="detail-section-topline">
                    <div>
                      <h3>调试回放步骤</h3>
                      <p className="muted">按接入、标准化、资源匹配、路由和收敛顺序解释本次结果。</p>
                    </div>
                  </div>
                  <div className="debug-step-list">
                    {(trace.replaySteps ?? []).map((step, index) => (
                      <article className="debug-step-card" key={`${step.stage}-${index}`}>
                        <span className={`badge ${step.status === "success" ? "badge-success" : step.status === "warning" ? "badge-warning" : "badge-info"}`}>
                          {step.stage}
                        </span>
                        <p>{step.summary}</p>
                      </article>
                    ))}
                  </div>
                </section>
                {trace.derivedMetricReplay ? (
                  <section className="panel debug-detail-section" id="debug-derived">
                    <div className="detail-section-topline">
                      <div>
                        <h3>指标派生解释链</h3>
                        <p className="muted">只在样本确实来自指标派生时显示，避免无关信息干扰主线。</p>
                      </div>
                    </div>
                    <section className="panel-inline-tip">
                      <strong>{trace.derivedMetricReplay.businessSystemName}</strong>
                      <span>{trace.derivedMetricReplay.sourceSummary}</span>
                      <div className="inline-actions">
                        {trace.derivedMetricReplay.generatedAlertId ? (
                          <Link className="ghost-button" to={`/alerts/${trace.derivedMetricReplay.generatedAlertId}`}>进入关联告警判断</Link>
                        ) : null}
                        <Link className="ghost-button" to="/integrations/connectors?system=mes-order-system#metric-business-system">进入业务系统指标链</Link>
                      </div>
                    </section>
                    <div className="debug-derived-grid">
                      {trace.derivedMetricReplay.metricSignals.map((item) => (
                        <article className="field-card debug-derived-card" key={`${item.layer}-${item.metric}`}>
                          <span className="field-label">{item.layer}</span>
                          <strong>{item.metric}</strong>
                          <span className="field-help">当前值：{item.value}</span>
                          <span className="field-help">动态基线：{item.baseline}</span>
                          <span className="field-help">趋势：{item.trend}</span>
                        </article>
                      ))}
                    </div>
                    <div className="debug-step-list">
                      {trace.derivedMetricReplay.steps.map((step, index) => (
                        <article className="debug-step-card" key={`derived-${step.stage}-${index}`}>
                          <span className={`badge ${step.status === "success" ? "badge-success" : step.status === "warning" ? "badge-warning" : "badge-info"}`}>
                            {step.stage}
                          </span>
                          <p>{step.summary}</p>
                        </article>
                      ))}
                    </div>
                  </section>
                ) : null}
                {trace.compoundReplay ? (
                  <section className="panel debug-detail-section" id="debug-compound">
                    <div className="detail-section-topline">
                      <div>
                        <h3>复合收敛解释链</h3>
                        <p className="muted">聚焦上游信号是否闭合、时间窗是否满足，以及下游联动入口是否保留。</p>
                      </div>
                      <span className="badge badge-danger">复合事件专用</span>
                    </div>
                    <section className="panel-inline-tip">
                      <strong>{trace.compoundReplay.businessSystemName}</strong>
                      <span>{trace.compoundReplay.sourceSummary}</span>
                      <div className="inline-actions">
                        <Link className="ghost-button" to={`/events/${trace.compoundReplay.generatedEventId}`}>查看复合事件</Link>
                        <Link className="ghost-button" to="/events">回治理总览</Link>
                      </div>
                    </section>
                    <div className="debug-correlation-grid">
                      {trace.compoundReplay.upstreamSignals.map((item, index) => (
                        <article className="field-card debug-correlation-card" key={`${item.source}-${index}`}>
                          <span className="field-label">{item.source}</span>
                          <strong>{item.status === "warning" ? "需重点关注" : item.status === "success" ? "已满足条件" : "补充线索"}</strong>
                          <span className="field-help">{item.summary}</span>
                        </article>
                      ))}
                    </div>
                    <div className="debug-step-list">
                      {trace.compoundReplay.correlationSteps.map((step, index) => (
                        <article className="debug-step-card" key={`compound-${step.stage}-${index}`}>
                          <span className={`badge ${step.status === "success" ? "badge-success" : step.status === "warning" ? "badge-warning" : "badge-info"}`}>
                            {step.stage}
                          </span>
                          <p>{step.summary}</p>
                        </article>
                      ))}
                    </div>
                    <div className="inline-actions">
                      {trace.compoundReplay.downstreamLinks.map((item) => (
                        <Link className="ghost-button" key={`${item.targetType}-${item.targetId}`} to={resolveCompoundReplayLink(item)}>
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </section>
                ) : null}
                <section className="panel debug-detail-section" id="debug-history">
                  <div className="detail-section-topline">
                    <div>
                      <h3>近期规则变更影响</h3>
                      <p className="muted">只看和当前解释结果直接相关的最近规则变更，避免把审计日志整页搬过来。</p>
                    </div>
                  </div>
                  <div className="compact-history-list">
                    {(trace.relatedChanges ?? []).map((item) => (
                      <article className="compact-history-card" key={item.historyId}>
                        <div className="compact-history-meta">
                          <span className="badge badge-muted">{item.ruleId}</span>
                          <span>{item.changedAt}</span>
                          {item.auditLogId ? <span>审计 {item.auditLogId}</span> : null}
                        </div>
                        <strong>{item.summary}</strong>
                        <div className="field-help">
                          历史记录：{item.historyId}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </section>

              <aside className="panel debug-detail-side">
                <section className="mapping-detail-side-section">
                  <div className="panel-header">
                    <div>
                      <h3>页内导航</h3>
                      <p className="muted">按“结果、回放、指标、复合、变更”顺序阅读最清晰。</p>
                    </div>
                  </div>
                  <div className="detail-anchor-grid">
                    {debugSections
                      .filter((item) => item.key !== "debug-derived" || trace.derivedMetricReplay)
                      .filter((item) => item.key !== "debug-compound" || trace.compoundReplay)
                      .map((section, index) => (
                        <button
                          key={section.key}
                          type="button"
                          className={`detail-anchor-button${activeSection === section.key ? " detail-anchor-button-active" : ""}`}
                          onClick={() => scrollToDebugSection(section.key)}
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
                  <h3>当前结论</h3>
                  <div className="mapping-detail-summary-grid">
                    <article className="field-card">
                      <span className="field-label">命中规则数</span>
                      <strong>{trace.matchedRules.length}</strong>
                    </article>
                    <article className="field-card">
                      <span className="field-label">资源置信度</span>
                      <strong>{trace.resourceMatch.confidence}</strong>
                    </article>
                    <article className="field-card">
                      <span className="field-label">下游标准事件</span>
                      <strong>{trace.canonicalEvent.eventId}</strong>
                    </article>
                    <article className="field-card">
                      <span className="field-label">关联变更数</span>
                      <strong>{trace.relatedChanges?.length ?? 0}</strong>
                    </article>
                  </div>
                </section>
                <section className="mapping-detail-side-section">
                  <h3>建议操作</h3>
                  <ul className="plain-list">
                    <li>若主资源匹配置信度不足 0.9，先回看资源匹配规则，不要直接相信告警归属。</li>
                    <li>若来源是指标派生事件，优先核对动态基线和分层指标绑定是否正确。</li>
                    <li>若来源是复合事件，重点检查上游信号是否完整以及下游联动入口是否保留。</li>
                  </ul>
                </section>
              </aside>
            </div>
          </section>
        ) : null}
      </div>
    </EventCenterShell>
  );
};
