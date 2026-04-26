import type {
  AlertDetail,
  AlertSummary,
  AuditLogEntry,
  ConnectorDraft,
  ConnectorSummary,
  EventDetail,
  EventSummary,
  IncidentDetail,
  IncidentSummary,
  IncidentUpdateDraft,
  MappingDebugSample,
  MappingRuleDraft,
  MappingRuleHistoryEntry,
  MappingDebugTrace,
  MappingRuleSummary,
  RawEventSummary,
  UserPreferences,
} from "@autoops-iot/shared";

import { getCmdbNameById } from "./cmdb.js";
import { getBusinessChainResourceNames } from "./core/business-chains.js";
import { getOrgById } from "./core/orgs.js";
import { getTeamById } from "./core/teams.js";
import { alertRecords } from "./domain/alerts.js";
import { eventRecords } from "./domain/events.js";
import { incidentRecords, type MockIncidentRecord } from "./domain/incidents.js";
import {
  buildAuditClues,
  buildDefaultMappingDebugTrace,
  buildIncidentDetailBase,
  buildOperatorNotes,
  buildRelatedMappingChanges,
  buildResourceMatch,
  getResolvedCmdbName,
  getResolvedOrgName,
  getResolvedTeamName,
  toAlertSummary,
  toEventSummary,
  toIncidentSummary,
} from "./view/observability/builders.js";
import {
  buildAlertDetails,
  buildEventDetails,
  buildIncidentDetails,
} from "./view/observability/details.js";
import { buildMappingDebugTraceBySample } from "./view/observability/debug-traces.js";
import {
  initialConnectors,
  initialMappingDebugSamples,
  initialMappingRuleHistory,
  initialMappingRules,
  initialRawEvents,
} from "./view/observability/static-data.js";

const omitUndefined = <T extends object>(patch: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  ) as Partial<T>;

const alertSummaryById = () =>
  Object.fromEntries(alerts.map((item) => [item.id, item] as const)) as Record<string, AlertSummary>;

const incidentSummaryById = () =>
  Object.fromEntries(incidents.map((item) => [item.id, item] as const)) as Record<string, IncidentSummary>;

const resolveCmdbName = (resourceId?: string, fallbackName?: string) =>
  getResolvedCmdbName(getCmdbNameById, resourceId, fallbackName);

const resolveOrgName = (orgId: string) =>
  getResolvedOrgName((value) => getOrgById(value)?.name, orgId);

const resolveTeamName = (teamId: string) =>
  getResolvedTeamName((value) => getTeamById(value)?.name, teamId);

const findAuditLogIdByHistoryId = (historyId: string) =>
  auditLogs.find((log) => log.relatedResourceId === historyId)?.id;

const buildResourceMatchById = (method: string, confidence: number, resourceId: string) =>
  buildResourceMatch(resolveCmdbName, method, confidence, resourceId);

const mesOrderResourceNames = getBusinessChainResourceNames("chain-mes-order-001");

export const mappingRules: MappingRuleSummary[] = initialMappingRules.map((item) => ({ ...item }));

export const connectors: ConnectorSummary[] = initialConnectors.map((item) => ({ ...item }));

export const mappingDebugTrace: MappingDebugTrace = buildDefaultMappingDebugTrace(buildResourceMatchById);

export const mappingDebugSamples: MappingDebugSample[] = initialMappingDebugSamples.map((item) => ({ ...item }));

export const mappingRuleHistory: MappingRuleHistoryEntry[] = initialMappingRuleHistory.map((item) => ({ ...item }));

export const rawEvents: RawEventSummary[] = initialRawEvents.map((item) => ({ ...item }));

export const events: EventSummary[] = eventRecords.map((record) => toEventSummary(record, resolveCmdbName));

const eventSummaryById = Object.fromEntries(events.map((item) => [item.id, item] as const)) as Record<string, EventSummary>;

export const eventDetails: Record<string, EventDetail> = buildEventDetails(eventSummaryById);

export const alerts: AlertSummary[] = alertRecords.map((record) =>
  toAlertSummary(record, resolveCmdbName, resolveOrgName, resolveTeamName),
);

export const incidents: IncidentSummary[] = incidentRecords.map((record) =>
  toIncidentSummary(record, resolveTeamName),
);

export const incidentDetails: Record<string, IncidentDetail> = buildIncidentDetails(
  incidentSummaryById(),
  resolveCmdbName,
  Object.fromEntries(incidentRecords.map((item) => [item.id, item.primaryResourceId] as const)) as Record<string, string>,
);

export const auditLogs: AuditLogEntry[] = [
  {
    id: "audit-001",
    action: "auth.login",
    actorDisplayName: "总部运维经理",
    actorUsername: "hq_admin",
    actorOrgName: "汽车集团总部",
    targetType: "session",
    targetName: "AutoOps-IOT Console",
    targetId: "session-hq-admin",
    result: "success",
    happenedAt: "2026-04-14 16:05",
    detail: "使用 demo 账号登录平台并进入总部视角。",
  },
  {
    id: "audit-002",
    action: "cmdb.field.view",
    actorDisplayName: "一厂值班工程师",
    actorUsername: "plant_operator",
    actorOrgName: "一厂",
    targetType: "cmdb_instance",
    targetName: mesOrderResourceNames?.databaseName ?? "MES 交易库主实例",
    targetId: "cmdb-db-001",
    result: "denied",
    happenedAt: "2026-04-14 16:18",
    detail: "尝试查看供应商名称字段，被字段级权限策略拒绝。",
  },
  {
    id: "audit-003",
    action: "incident.create",
    actorDisplayName: "总部运维经理",
    actorUsername: "hq_admin",
    actorOrgName: "汽车集团总部",
    targetType: "alert",
    targetName: "MES 网关应用响应时间异常升高",
    targetId: "alert-001",
    result: "success",
    happenedAt: "2026-04-14 16:40",
    detail: "从告警分析页一键创建 Incident。",
  },
];

const userPreferences: Record<string, UserPreferences> = {
  hq_admin: {
    themePreference: "dark",
    defaultLandingPage: "/dashboard",
    useCompactTables: false,
  },
  plant_operator: {
    themePreference: "light",
    defaultLandingPage: "/alerts",
    useCompactTables: true,
  },
};

export const alertDetails: Record<string, AlertDetail> = buildAlertDetails(
  alertSummaryById(),
  findAuditLogIdByHistoryId,
);

export const getAlertDetail = (id: string) => alertDetails[id] ?? null;

export const getEventDetail = (id: string) => eventDetails[id] ?? null;

export const getIncidentDetail = (id: string) => incidentDetails[id] ?? null;

const nextAuditId = () => `audit-${String(auditLogs.length + 1).padStart(3, "0")}`;

const getAlertSummary = (alertId: string) => alerts.find((item) => item.id === alertId) ?? null;

const pushAlertAuditClue = (
  alertId: string,
  action: string,
  happenedAt: string,
  detail: string,
  relatedResourceId?: string,
) => {
  const targetAlert = getAlertSummary(alertId);
  const targetDetail = alertDetails[alertId];
  if (!targetAlert || !targetDetail) {
    return null;
  }

  const auditId = nextAuditId();
  auditLogs.unshift({
    id: auditId,
    action,
    actorDisplayName: "总部运维经理",
    actorUsername: "hq_admin",
    actorOrgName: "汽车集团总部",
    targetType: "alert",
    targetName: targetAlert.title,
    targetId: alertId,
    relatedResourceId,
    result: "success",
    happenedAt,
    detail,
  });

  targetDetail.auditClues.unshift({
    auditLogId: auditId,
    action,
    happenedAt,
    detail,
  });

  return auditId;
};

const mapIncidentStatusToAlertStatus = (incidentStatus: string): string => {
  switch (incidentStatus) {
    case "待验证":
      return "monitoring";
    case "已解决":
      return "resolved";
    case "新建":
    case "处理中":
    default:
      return "acknowledged";
  }
};

const syncAlertWithIncident = (incident: IncidentSummary) => {
  const targetAlert = alerts.find((item) => item.id === incident.sourceAlertId);
  const targetAlertDetail = alertDetails[incident.sourceAlertId];
  const nextAlertStatus = mapIncidentStatusToAlertStatus(incident.status);

  if (targetAlert) {
    targetAlert.status = nextAlertStatus;
    targetAlert.incidentStatus = incident.status;
    targetAlert.linkedIncidentId = incident.id;
  }

  if (targetAlertDetail) {
    targetAlertDetail.status = nextAlertStatus;
    targetAlertDetail.incidentStatus = incident.status;
    targetAlertDetail.linkedIncidentId = incident.id;
    if (incident.resolutionSummary) {
      targetAlertDetail.latestIncidentConclusion = {
        incidentId: incident.id,
        summary: incident.resolutionSummary,
        updatedAt: "2026-04-14 17:42",
      };
    }
  }

  incident.sourceAlertStatus = nextAlertStatus;
  const targetIncidentDetail = incidentDetails[incident.id];
  if (targetIncidentDetail) {
    targetIncidentDetail.sourceAlertStatus = nextAlertStatus;
  }

  return {
    linkedIncidentId: incident.id,
    sourceAlertId: incident.sourceAlertId,
    sourceAlertStatus: nextAlertStatus,
  };
};

export const updateIncident = (
  incidentId: string,
  patch: IncidentUpdateDraft,
): IncidentDetail | null => {
  const summary = incidents.find((item) => item.id === incidentId);
  const detail = incidentDetails[incidentId];
  if (!summary || !detail) {
    return null;
  }

  const sanitizedPatch = omitUndefined(patch);

  if (typeof sanitizedPatch.status === "string") {
    summary.status = sanitizedPatch.status;
    detail.status = sanitizedPatch.status;
    const synced = syncAlertWithIncident(summary);
    auditLogs.unshift({
      id: nextAuditId(),
      action: "incident.status.update",
      actorDisplayName: "总部运维经理",
      actorUsername: "hq_admin",
      actorOrgName: "汽车集团总部",
      targetType: "incident",
      targetName: detail.title,
      targetId: detail.id,
      result: "success",
      happenedAt: "2026-04-14 17:22",
      detail: `将工单 ${detail.id} 状态更新为 ${sanitizedPatch.status}。`,
    });
    auditLogs.unshift({
      id: nextAuditId(),
      action: "incident.alert.sync",
      actorDisplayName: "总部运维经理",
      actorUsername: "hq_admin",
      actorOrgName: "汽车集团总部",
      targetType: "alert",
      targetName: detail.title,
      targetId: synced.sourceAlertId,
      relatedResourceId: detail.id,
      result: "success",
      happenedAt: "2026-04-14 17:22",
      detail: `工单 ${detail.id} 状态变更后，联动来源告警 ${synced.sourceAlertId} 为 ${synced.sourceAlertStatus} / ${sanitizedPatch.status}。`,
    });
  }

  if (typeof sanitizedPatch.note === "string" && sanitizedPatch.note.trim()) {
    detail.operatorNotes.unshift(sanitizedPatch.note.trim());
    auditLogs.unshift({
      id: nextAuditId(),
      action: "incident.note.add",
      actorDisplayName: "总部运维经理",
      actorUsername: "hq_admin",
      actorOrgName: "汽车集团总部",
      targetType: "incident",
      targetName: detail.title,
      targetId: detail.id,
      result: "success",
      happenedAt: "2026-04-14 17:24",
      detail: `为工单 ${detail.id} 追加处理备注：${sanitizedPatch.note.trim()}`,
    });
  }

  if (typeof sanitizedPatch.conclusion === "string" && sanitizedPatch.conclusion.trim()) {
    const conclusion = sanitizedPatch.conclusion.trim();
    summary.resolutionSummary = conclusion;
    detail.resolutionSummary = conclusion;

    const synced = syncAlertWithIncident(summary);
    auditLogs.unshift({
      id: nextAuditId(),
      action: "incident.conclusion.update",
      actorDisplayName: "总部运维经理",
      actorUsername: "hq_admin",
      actorOrgName: "汽车集团总部",
      targetType: "incident",
      targetName: detail.title,
      targetId: detail.id,
      result: "success",
      happenedAt: "2026-04-14 17:42",
      detail: `已为工单 ${detail.id} 回写处置结论：${conclusion}`,
    });
    pushAlertAuditClue(
      synced.sourceAlertId,
      "incident.conclusion.sync",
      "2026-04-14 17:42",
      `工单 ${detail.id} 已回写处置结论：${conclusion}`,
      detail.id,
    );
  }

  return detail;
};

export const notifyAlertTeam = (alertId: string): AlertDetail | null => {
  const targetDetail = alertDetails[alertId];
  const targetAlert = getAlertSummary(alertId);
  if (!targetDetail || !targetAlert) {
    return null;
  }

  pushAlertAuditClue(
    alertId,
    "alert.team.notify",
    "2026-04-14 17:36",
    `已向 ${targetAlert.assignedTeamName} 发送处置通知，并要求在当前班次内确认处理动作。`,
    targetAlert.assignedTeamName,
  );

  return targetDetail;
};

export const updateAlertRunbookStep = (
  alertId: string,
  stepId: string,
  status: "pending" | "in_progress" | "ready",
): AlertDetail | null => {
  const targetDetail = alertDetails[alertId];
  if (!targetDetail) {
    return null;
  }

  const targetStep = targetDetail.recommendedRunbook.find((item) => item.id === stepId);
  if (!targetStep) {
    return null;
  }

  targetStep.status = status;
  pushAlertAuditClue(
    alertId,
    "alert.runbook.step.update",
    "2026-04-14 17:38",
    `处置步骤 ${targetStep.title} 已更新为 ${status}，责任建议 ${targetStep.ownerHint}。`,
    stepId,
  );

  return targetDetail;
};

export const createConnector = (draft: ConnectorDraft): ConnectorSummary => {
  const nextConnector: ConnectorSummary = {
    id: `conn-${String(connectors.length + 1).padStart(3, "0")}`,
    ...draft,
    lastHeartbeatAt: draft.enabled ? "等待首个心跳" : "未启用",
  };
  connectors.unshift(nextConnector);
  return nextConnector;
};

export const updateConnector = (
  connectorId: string,
  patch: Partial<ConnectorDraft>,
): ConnectorSummary | null => {
  const target = connectors.find((item) => item.id === connectorId);
  if (!target) {
    return null;
  }

  const sanitizedPatch = omitUndefined(patch);

  Object.assign(target, sanitizedPatch);
  if (typeof sanitizedPatch.enabled === "boolean" && sanitizedPatch.enabled === false) {
    target.lastHeartbeatAt = "已停用";
  }
  return target;
};

export const createMappingRule = (draft: MappingRuleDraft): MappingRuleSummary => {
  const nextRule: MappingRuleSummary = {
    id: `map-rule-${String(mappingRules.length + 1).padStart(3, "0")}`,
    ...draft,
  };
  mappingRules.unshift(nextRule);
  const nextHistoryId = `mrh-${String(mappingRuleHistory.length + 1).padStart(3, "0")}`;
  mappingRuleHistory.unshift({
    id: nextHistoryId,
    ruleId: nextRule.id,
    changedAt: "2026-04-14 17:05",
    actorDisplayName: "总部运维经理",
    action: "created",
    summary: `创建规则 ${nextRule.profileName}，类型 ${nextRule.ruleType}。`,
  });
  auditLogs.unshift({
    id: `audit-${String(auditLogs.length + 1).padStart(3, "0")}`,
    action: "mapping.rule.create",
    actorDisplayName: "总部运维经理",
    actorUsername: "hq_admin",
    actorOrgName: "汽车集团总部",
    targetType: "mapping_rule",
    targetName: nextRule.profileName,
    targetId: nextRule.id,
    relatedResourceId: nextHistoryId,
    result: "success",
    happenedAt: "2026-04-14 17:05",
    detail: `创建映射规则 ${nextRule.id}，后续可用于调试回放和告警标准化。`,
  });
  return nextRule;
};

export const updateMappingRule = (
  ruleId: string,
  patch: Partial<MappingRuleDraft>,
): MappingRuleSummary | null => {
  const target = mappingRules.find((item) => item.id === ruleId);
  if (!target) {
    return null;
  }

  const sanitizedPatch = omitUndefined(patch);

  Object.assign(target, sanitizedPatch);
  const nextHistoryId = `mrh-${String(mappingRuleHistory.length + 1).padStart(3, "0")}`;
  const action =
    typeof sanitizedPatch.enabled === "boolean"
      ? sanitizedPatch.enabled
        ? "enabled"
        : "disabled"
      : "updated";
  const summary =
    typeof sanitizedPatch.enabled === "boolean"
      ? `${sanitizedPatch.enabled ? "启用" : "停用"}规则 ${target.profileName}。`
      : `更新规则 ${target.profileName} 的匹配或转换表达式。`;

  mappingRuleHistory.unshift({
    id: nextHistoryId,
    ruleId: target.id,
    changedAt: "2026-04-14 17:08",
    actorDisplayName: "总部运维经理",
    action,
    summary,
  });
  auditLogs.unshift({
    id: `audit-${String(auditLogs.length + 1).padStart(3, "0")}`,
    action: `mapping.rule.${action}`,
    actorDisplayName: "总部运维经理",
    actorUsername: "hq_admin",
    actorOrgName: "汽车集团总部",
    targetType: "mapping_rule",
    targetName: target.profileName,
    targetId: target.id,
    relatedResourceId: nextHistoryId,
    result: "success",
    happenedAt: "2026-04-14 17:08",
    detail: `${summary} 该变更已记录到规则历史并可影响后续调试回放。`,
  });
  return target;
};

export const getMappingRuleHistory = (ruleId?: string): MappingRuleHistoryEntry[] =>
  ruleId
    ? mappingRuleHistory.filter((item) => item.ruleId === ruleId)
    : mappingRuleHistory;

export const runMappingDebugBySample = (sampleId?: string): MappingDebugTrace =>
  buildMappingDebugTraceBySample(
    sampleId,
    getMappingRuleHistory,
    findAuditLogIdByHistoryId,
    buildResourceMatchById,
  );

export const createIncidentFromAlert = (alertId: string): IncidentSummary | null => {
  const targetAlert = alerts.find((item) => item.id === alertId);
  const targetAlertRecord = alertRecords.find((item) => item.id === alertId);
  if (!targetAlert) {
    return null;
  }

  const existing = incidents.find((item) => item.sourceAlertId === alertId);
  if (existing) {
    return existing;
  }

  const nextIncidentRecord: MockIncidentRecord = {
    id: `inc-${3000 + incidents.length + 1}`,
    sourceAlertId: alertId,
    sourceAlertStatus: "acknowledged",
    title: targetAlert.title,
    priority: targetAlert.severity === "critical" ? "P1" : "P2",
    status: "新建",
    assignmentTeamId: targetAlertRecord?.assignmentTeamId ?? "team-mes-platform",
    assignee: "待指派",
    openedAt: "2026-04-14 16:40",
    rootCauseHint: alertDetails[alertId]?.aiSuggestion.rootCauseHint,
    recommendedAction: alertDetails[alertId]?.aiSuggestion.recommendedAction,
    relatedChangeCount: alertDetails[alertId]?.relatedMappingChanges.length ?? 0,
    auditClueCount: alertDetails[alertId]?.auditClues.length ?? 0,
    primaryResourceId: targetAlert.rootResourceId,
    orgId: targetAlertRecord?.orgId ?? "org-hq",
  };
  incidentRecords.push(nextIncidentRecord);
  const nextIncident = toIncidentSummary(nextIncidentRecord, resolveTeamName);

  incidents.push(nextIncident);
  incidentDetails[nextIncident.id] = {
    ...buildIncidentDetailBase(nextIncident, resolveCmdbName, nextIncidentRecord.primaryResourceId),
    description: `${targetAlert.title} 已从告警分析页转为 Incident，需结合配置变更和审计线索安排处置。`,
    relatedMappingChanges: alertDetails[alertId]?.relatedMappingChanges ?? [],
    auditClues: alertDetails[alertId]?.auditClues ?? [],
    operatorNotes: [
      "先确认相关规则变更是否改变了事件映射或责任路由。",
      "处理工单时将关键结论回写到 Problem 或知识库条目。",
    ],
  };
  syncAlertWithIncident(nextIncident);
  return nextIncident;
};

export const getUserPreferences = (userKey: string): UserPreferences =>
  userPreferences[userKey] ?? userPreferences.plant_operator;

export const updateUserPreferences = (
  userKey: string,
  patch: Partial<UserPreferences>,
): UserPreferences => {
  const previous = getUserPreferences(userKey);
  const nextPreference: UserPreferences = {
    ...previous,
    ...patch,
  };
  userPreferences[userKey] = nextPreference;
  return nextPreference;
};
