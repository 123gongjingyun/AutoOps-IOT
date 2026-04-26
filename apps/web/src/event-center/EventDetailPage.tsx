import type { EventDetail } from "@autoops-iot/shared";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { PagePurposeStrip } from "../components/app-shells";
import { fetchEventDetail } from "./api";
import {
  eventSourceLabel,
  eventSourceTone,
  eventToAlertMap,
  eventToCmdbMap,
  eventToIncidentMap,
  eventToKnowledgeMap,
} from "./constants";
import type { TenantScopeId } from "./mock-data";

const getKnowledgeDocumentLink = (id: string) => `/knowledge/library/${id}`;
const getKnowledgeBindingsLink = (id: string) => `/knowledge/library?mode=bindings#${id}`;

export const EventDetailPage = ({
  userKey,
  activeTenantScopeId,
}: {
  userKey: string;
  activeTenantScopeId: TenantScopeId;
}) => {
  const { id = "" } = useParams();
  const [detail, setDetail] = useState<EventDetail | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    void fetchEventDetail(id, userKey, activeTenantScopeId).then(setDetail);
  }, [activeTenantScopeId, id, userKey]);

  if (!detail) {
    return <section className="panel"><h2>加载中</h2></section>;
  }

  const alertId = eventToAlertMap[id];
  const cmdbId = eventToCmdbMap[id];
  const incidentId = eventToIncidentMap[id];
  const knowledgeId = eventToKnowledgeMap[id];
  const incidentCreateLink = `/incidents/create?fromEvent=${encodeURIComponent(id)}`;
  const cmdbCreateLink = `/cmdb/instances?fromEvent=${encodeURIComponent(id)}&mode=create`;
  const cmdbBindLink = cmdbId ? `/cmdb/instances/${cmdbId}` : `/cmdb/models?fromEvent=${encodeURIComponent(id)}`;

  return (
    <div className="event-detail-layout">
      <section className="panel panel-highlight incident-detail-full-span incident-hero-panel">
        <div className="panel-header">
          <div>
            <h2>{detail.title}</h2>
            <p className="muted">Fingerprint: {detail.fingerprint}</p>
          </div>
          <div className="inline-actions">
            <span className={`badge ${detail.severity === "critical" ? "badge-danger" : "badge-warning"}`}>{detail.severity}</span>
            <span className={`badge ${eventSourceTone[detail.eventSourceType ?? "external_event"] ?? "badge-info"}`}>
              {eventSourceLabel[detail.eventSourceType ?? "external_event"] ?? detail.eventSourceType ?? "外部事件"}
            </span>
          </div>
        </div>
        <PagePurposeStrip>
          标准事件详情用于确认一条事件在进入智能告警分析前是否已经具备完整的资源、规则和证据上下文，同时提供继续下钻到告警、CMDB、知识和工单的入口。
        </PagePurposeStrip>
        <div className="info-card-grid info-card-grid-4">
          <article className="field-card">
            <span className="field-label">来源链路</span>
            <strong>{detail.sourceLabel ?? "事件接入治理"}</strong>
            <span className="field-help">{detail.businessSystemName ?? "当前未绑定业务系统"}</span>
          </article>
          <article className="field-card">
            <span className="field-label">分类</span>
            <strong>{detail.category}</strong>
          </article>
          <article className="field-card">
            <span className="field-label">资源域</span>
            <strong>{detail.resourceDomain}</strong>
          </article>
          <article className="field-card">
            <span className="field-label">主资源</span>
            <strong>{detail.primaryResourceName}</strong>
          </article>
          <article className="field-card">
            <span className="field-label">命中规则</span>
            <strong>{detail.matchedRules.length}</strong>
            <span className="field-help">{detail.matchedRules.join(" / ")}</span>
          </article>
        </div>
        {detail.governanceContext ? (
          <section className="panel-inline-tip">
            <strong>{detail.governanceContext.stageLabel}</strong>
            <span>{detail.governanceContext.sourceSummary} {detail.governanceContext.nextAction}</span>
          </section>
        ) : null}
      </section>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>治理联动</h2>
            <p className="muted">从这里继续进入告警、CMDB、知识和 Incident。</p>
          </div>
        </div>
        <div className="analysis-hub-grid">
          <article className="analysis-hub-card">
            <strong>回到原始事件与规则</strong>
            <p>排查字段抽取、接入差异和规则命中是否正确。</p>
            <div className="inline-actions">
              <Link className="ghost-button" to="/events/raw">进入原始事件</Link>
              <Link className="ghost-button" to="/events/mapping">进入映射规则</Link>
              <Link className="ghost-button" to="/events/debug">进入调试回放</Link>
            </div>
          </article>
          <article className="analysis-hub-card">
            <strong>进入分析与闭环</strong>
            <p>资源已明确后，直接继续下钻与闭环。</p>
            <div className="inline-actions">
              <Link className="ghost-button" to={cmdbId ? `/cmdb/instances/${cmdbId}` : "/cmdb/instances"}>进入资源影响链</Link>
              {alertId ? <Link className="ghost-button" to={`/alerts/${alertId}`}>进入告警判断</Link> : null}
              {incidentId ? <Link className="ghost-button" to={`/incidents/${incidentId}`}>进入工单闭环</Link> : null}
              {knowledgeId ? <Link className="ghost-button" to={getKnowledgeDocumentLink(knowledgeId)}>进入知识预案</Link> : null}
              {knowledgeId ? <Link className="ghost-button" to={getKnowledgeBindingsLink(knowledgeId)}>治理知识命中</Link> : null}
            </div>
          </article>
          {detail.eventSourceType === "metric_derived_event" ? (
            <article className="analysis-hub-card">
              <strong>回到指标派生链路</strong>
              <p>这条事件来自业务系统指标链，优先回看动态阈值与分层信号。</p>
              <div className="inline-actions">
                <Link className="ghost-button" to={`/integrations/connectors?system=mes-order-system${alertId ? `&fromAlert=${alertId}` : ""}#metric-business-system`}>进入业务系统指标链</Link>
                <Link className="ghost-button" to="/events">返回治理总览</Link>
              </div>
            </article>
          ) : null}
          {detail.eventSourceType === "compound_event" ? (
            <article className="analysis-hub-card">
              <strong>回到复合收敛链路</strong>
              <p>这条事件由多源异常收敛而来，优先回看资源影响、告警和升级路径。</p>
              <div className="inline-actions">
                <Link className="ghost-button" to={cmdbId ? `/cmdb/instances/${cmdbId}` : "/cmdb/instances"}>进入资源影响链</Link>
                {alertId ? <Link className="ghost-button" to={`/alerts/${alertId}`}>进入关联告警判断</Link> : null}
                <Link className="ghost-button" to="/events">返回治理总览</Link>
              </div>
            </article>
          ) : null}
        </div>
      </section>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>原生补录动作</h2>
            <p className="muted">当标准事件已经可信，但资源模型或工单闭环还没补齐时，直接在这里继续补录和关联。</p>
          </div>
        </div>
        <div className="analysis-hub-grid">
          <article className="analysis-hub-card">
            <strong>资源与模型</strong>
            <p>{cmdbId ? "当前已存在主资源，适合继续核对关系、责任归属和字段完整性；如果模型不完整，可继续补字段和关系模板。" : "当前还没有稳定主资源时，先补资源实例，再回模型目录确认字段、主键和关系模板。"}</p>
            <div className="inline-actions">
              <Link className="ghost-button" to={cmdbCreateLink}>新建资源实例 ↗</Link>
              <Link className="ghost-button" to={cmdbBindLink}>{cmdbId ? "关联现有资源 ↗" : "绑定模型 ↗"}</Link>
            </div>
          </article>
          <article className="analysis-hub-card">
            <strong>工单闭环</strong>
            <p>{incidentId ? "当前事件已经进入 Incident 链路，可直接回看执行与回写；如果需要拆分处理，也可以从这里继续生成新的工单草稿。" : "当前事件已具备标准化上下文，可直接生成 Incident 草稿，把资源、责任组和规则线索一起带入。"}</p>
            <div className="inline-actions">
              <Link className="ghost-button" to={incidentCreateLink}>生成工单 ↗</Link>
              <Link className="ghost-button" to={incidentId ? `/incidents/${incidentId}` : "/incidents"}>{incidentId ? "进入当前工单 ↗" : "查看工单列表 ↗"}</Link>
            </div>
          </article>
        </div>
      </section>
      {detail.derivedFromMetric ? (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>指标派生说明</h2>
              <p className="muted">解释这条标准事件为什么会从指标层进入治理。</p>
            </div>
          </div>
          <div className="panel-inline-tip">
            <strong>{detail.derivedFromMetric.businessSystemName}</strong>
            <span>当前标准事件来自业务系统分层指标链路，而不是单一原始告警直接翻译。</span>
            <div className="inline-actions">
              {detail.derivedFromMetric.generatedAlertId ? (
                <Link className="ghost-button" to={`/alerts/${detail.derivedFromMetric.generatedAlertId}`}>进入关联告警判断</Link>
              ) : null}
              <Link className="ghost-button" to="/integrations/connectors?system=mes-order-system#metric-business-system">进入业务系统指标链</Link>
            </div>
          </div>
          <div className="alert-metric-layer-grid">
            {detail.derivedFromMetric.metricSignals.map((item) => (
              <article className="field-card alert-metric-layer-card" key={`${detail.id}-${item.layer}-${item.metric}`}>
                <span className="field-label">{item.layer}</span>
                <strong>{item.metric}</strong>
                <div className="field-help">当前值：{item.value}</div>
                <div className="field-help">动态基线：{item.baseline}</div>
                <div className="field-help">趋势：{item.trend}</div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      <section className="panel">
        <h2>映射结果</h2>
        <div className="settings-readable-grid">
          <article className="help-support-card">
            <strong>命中规则</strong>
            <p>{detail.matchedRules.join(" / ")}</p>
          </article>
          <article className="help-support-card">
            <strong>资源匹配方式</strong>
            <p>{detail.resourceMatch.method}</p>
          </article>
          <article className="help-support-card">
            <strong>资源匹配置信度</strong>
            <p>{detail.resourceMatch.confidence}</p>
          </article>
        </div>
      </section>
      <section className="panel">
        <h2>证据链</h2>
        <div className="debug-change-list">
          {detail.evidence.map((item, index) => (
            <article className="help-support-card" key={`${item.source}-${index}`}>
              <strong>{item.source}</strong>
              <p>{item.summary}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
