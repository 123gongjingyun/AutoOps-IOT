import type { MappingRuleDraft, MappingRuleHistoryEntry, MappingRuleSummary } from "@autoops-iot/shared";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { EventCenterShell, PagePurposeStrip } from "../components/app-shells";
import {
  createMappingRuleRequest,
  fetchMappingRuleHistory,
  fetchMappingRules,
  updateMappingRuleRequest,
} from "./api";
import { mappingRuleTypeDescriptions, mappingRuleTypeLabels } from "./mapping-config";
import { mappingRuleToSampleMap, type TenantScopeId } from "./mock-data";

const defaultDraft: MappingRuleDraft = {
  profileName: "New Mapping Profile",
  ruleType: "field_mapping",
  priority: 150,
  matchExpr: "labels.env -> tags.env",
  transformExpr: "normalize severity + map team",
  enabled: true,
};

export const MappingRulesPage = ({
  userKey,
  activeTenantScopeId,
}: {
  userKey: string;
  activeTenantScopeId: TenantScopeId;
}) => {
  const navigate = useNavigate();
  const [rules, setRules] = useState<MappingRuleSummary[]>([]);
  const [historyItems, setHistoryItems] = useState<MappingRuleHistoryEntry[]>([]);
  const [draft, setDraft] = useState<MappingRuleDraft>(defaultDraft);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);

  useEffect(() => {
    void fetchMappingRules(userKey, activeTenantScopeId).then(setRules);
    void fetchMappingRuleHistory(undefined, userKey, activeTenantScopeId).then(setHistoryItems);
  }, [activeTenantScopeId, userKey]);

  const resetDraft = () => {
    setDraft(defaultDraft);
  };

  const submitDraft = async () => {
    if (editingRuleId) {
      const updated = await updateMappingRuleRequest(editingRuleId, draft);
      setRules((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setHistoryItems(await fetchMappingRuleHistory(updated.id, userKey, activeTenantScopeId));
      setStatusMessage(`已更新规则 ${updated.id}`);
      setEditingRuleId(null);
      setEditorOpen(false);
      return;
    }

    const created = await createMappingRuleRequest(draft);
    setRules((current) => [created, ...current]);
    setHistoryItems(await fetchMappingRuleHistory(created.id, userKey, activeTenantScopeId));
    setStatusMessage(`已新增规则 ${created.id}`);
    setEditorOpen(false);
    navigate(`/events/mapping/${created.id}`);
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
    void fetchMappingRuleHistory(rule.id, userKey, activeTenantScopeId).then(setHistoryItems);
    setStatusMessage(`正在编辑 ${rule.id}`);
    setEditorOpen(true);
  };

  const openCreateRulePanel = () => {
    setEditingRuleId(null);
    resetDraft();
    setStatusMessage("准备新增规则");
    setEditorOpen(true);
  };

  const closeEditorPanel = () => {
    setEditorOpen(false);
    setEditingRuleId(null);
  };

  const toggleRule = async (rule: MappingRuleSummary) => {
    const updated = await updateMappingRuleRequest(rule.id, {
      enabled: !rule.enabled,
    });
    setRules((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setHistoryItems(await fetchMappingRuleHistory(updated.id, userKey, activeTenantScopeId));
    setStatusMessage(`${updated.id} 已${updated.enabled ? "启用" : "停用"}`);
  };

  const groupedRules = {
    field_mapping: rules.filter((item) => item.ruleType === "field_mapping"),
    resource_match: rules.filter((item) => item.ruleType === "resource_match"),
    route_assignment: rules.filter((item) => item.ruleType === "route_assignment"),
    event_correlation: rules.filter((item) => item.ruleType === "event_correlation"),
  } as const;

  const openDebugForRule = (ruleId: string) => {
    const sampleId = mappingRuleToSampleMap[ruleId];
    navigate(sampleId ? `/events/debug?sample=${encodeURIComponent(sampleId)}&rule=${encodeURIComponent(ruleId)}` : "/events/debug");
  };

  return (
    <EventCenterShell
      title="事件接入治理"
      description="统一承接事件接入、标准化、映射、调试和治理，是平台底层数据进入告警分析前的治理枢纽。"
    >
      <section className="panel settings-primary-panel">
        <div className="panel-header">
          <div>
            <h2>映射规则治理</h2>
            <p className="muted">先看规则层，再点规则看详情；只有需要新增或编辑时，才打开规则面板。</p>
          </div>
          <div className="inline-actions mapping-header-actions">
            {statusMessage ? <span className="badge badge-success">{statusMessage}</span> : null}
            <button className="primary-button" type="button" onClick={openCreateRulePanel}>新增映射规则</button>
          </div>
        </div>
        <PagePurposeStrip>
          事件接入治理负责接入、标准化、映射和调试，这一页用于维护事件如何被转换成可分析、可路由的标准事件与资源关系。
        </PagePurposeStrip>
        <div className="mapping-usage-strip">
          <article className="field-card mapping-usage-step">
            <span className="field-label">01 先看规则层</span>
            <strong>从字段映射到复合收敛</strong>
            <span className="field-help">先判断问题处于标准化、资源绑定、团队路由，还是复合收敛层。</span>
          </article>
          <article className="field-card mapping-usage-step">
            <span className="field-label">02 再点规则详情</span>
            <strong>进入规则详情页</strong>
            <span className="field-help">参数、影响面、调试入口和变更历史统一放到详情页承接，不再堆在首页。</span>
          </article>
          <article className="field-card mapping-usage-step">
            <span className="field-label">03 需要新增时再打开</span>
            <strong>新增/编辑使用弹层</strong>
            <span className="field-help">创建规则不再常驻占屏，按需打开即可。</span>
          </article>
        </div>
      </section>

      <div className="mapping-workspace">
        <section className="panel settings-primary-panel">
          <div className="info-card-grid info-card-grid-5">
            <article className="field-card metric-headline-card">
              <span className="field-label">规则总数</span>
              <strong>{rules.length}</strong>
              <span className="field-help">当前 mock 规则总量，后续可接真实规则库与租户级配置。</span>
            </article>
            <article className="field-card metric-headline-card">
              <span className="field-label">已启用</span>
              <strong>{rules.filter((item) => item.enabled).length}</strong>
              <span className="field-help">已生效的规则将直接影响标准事件结果与调试回放解释。</span>
            </article>
            <article className="field-card metric-headline-card">
              <span className="field-label">资源匹配层</span>
              <strong>{groupedRules.resource_match.length}</strong>
              <span className="field-help">这层规则决定事件是否能稳定绑定到 CMDB 主资源。</span>
            </article>
            <article className="field-card metric-headline-card">
              <span className="field-label">团队路由层</span>
              <strong>{groupedRules.route_assignment.length}</strong>
              <span className="field-help">这层规则决定通知组、值班角色和 Incident 归属边界。</span>
            </article>
            <article className="field-card metric-headline-card">
              <span className="field-label">复合收敛层</span>
              <strong>{groupedRules.event_correlation.length}</strong>
              <span className="field-help">这层规则决定多源异常何时压缩为复合事件，影响后续研判面大小。</span>
            </article>
          </div>
          <div className="mapping-rule-group-list">
            {(Object.entries(groupedRules) as Array<[MappingRuleSummary["ruleType"], MappingRuleSummary[]]>).map(([ruleType, items]) => (
              <section className="panel mapping-rule-group-panel" key={ruleType}>
                <div className="panel-header">
                  <div>
                    <h3>{mappingRuleTypeLabels[ruleType]}</h3>
                    <p className="muted">{mappingRuleTypeDescriptions[ruleType]}</p>
                  </div>
                  <span className="badge badge-muted">{items.length} 条</span>
                </div>
                <div className="mapping-rule-card-list">
                  {items.map((rule) => (
                    <article className="analysis-hub-card mapping-rule-card" key={rule.id}>
                      <span className="field-label">{rule.id}</span>
                      <strong>{rule.profileName}</strong>
                      <p>{rule.matchExpr}</p>
                      <div className="field-help">优先级 {rule.priority} · {rule.transformExpr}</div>
                      <div className="mapping-rule-card-meta">
                        <span className={`badge ${rule.enabled ? "badge-success" : "badge-muted"}`}>{rule.enabled ? "启用" : "停用"}</span>
                        <span className="badge badge-info">{mappingRuleTypeLabels[rule.ruleType]}</span>
                      </div>
                      <div className="inline-actions">
                        <Link className="ghost-button" to={`/events/mapping/${rule.id}`}>查看详情</Link>
                        <button className="ghost-button" type="button" onClick={() => openDebugForRule(rule.id)}>调试关联样本</button>
                        <button className="ghost-button" type="button" onClick={() => startEdit(rule)}>编辑</button>
                        <button className="ghost-button" type="button" onClick={() => void toggleRule(rule)}>
                          {rule.enabled ? "停用" : "启用"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
        <aside className="panel settings-note-panel mapping-side-panel">
          <section className="mapping-rule-focus-panel">
            <div className="panel-header">
              <div>
                <h2>本页使用建议</h2>
                <p className="muted">列表页只负责看规则分组、状态和入口，不承载重详情。</p>
              </div>
            </div>
            <div className="settings-readable-grid">
              <article className="help-support-card">
                <strong>先看规则层</strong>
                <p>优先判断问题在字段映射、资源匹配、团队路由还是复合收敛，再决定进入哪条规则。</p>
              </article>
              <article className="help-support-card">
                <strong>详情单独展开</strong>
                <p>点击 `查看详情` 后进入规则详情页，继续看参数、样本、事件、历史和调试入口。</p>
              </article>
              <article className="help-support-card">
                <strong>新增按需打开</strong>
                <p>创建或编辑规则时再打开弹层，首页保持轻量，避免同时平铺过多内容。</p>
              </article>
            </div>
            <section className="panel settings-note-panel">
              <h2>最近变更</h2>
              <ul className="plain-list">
                {historyItems.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    {item.changedAt} · {item.ruleId} · {item.summary}
                  </li>
                ))}
              </ul>
            </section>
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
                <h2 id="rule-editor-title">{editingRuleId ? `编辑规则 ${editingRuleId}` : "新增映射规则"}</h2>
                <p className="muted">规则创建与编辑仅在需要时打开，减少主页面干扰。</p>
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
              <button className="primary-button" onClick={() => void submitDraft()}>
                {editingRuleId ? "保存规则" : "新增规则"}
              </button>
              <button className="ghost-button" onClick={closeEditorPanel}>取消</button>
            </div>
          </section>
        </div>
      ) : null}
    </EventCenterShell>
  );
};
