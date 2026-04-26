import type {
  AlertDetail,
  AlertSummary,
  CmdbInstanceDetail,
  CmdbRecentChange,
  CmdbResourceContext,
  FieldVisibilityState,
  IncidentSummary,
} from "@autoops-iot/shared";

import { getCmdbDetail, getCmdbSummaries } from "../../cmdb.js";
import {
  getBusinessChainByResourceId,
  getBusinessChainResourceIds,
  getBusinessChainTeamLabels,
} from "../../core/business-chains.js";
import { getTeamById, getTeamByName } from "../../core/teams.js";

const sortByDescTime = <T extends { happenedAt?: string; openedAt?: string }>(items: T[]) =>
  [...items].sort((left, right) =>
    String(right.happenedAt ?? right.openedAt ?? "").localeCompare(String(left.happenedAt ?? left.openedAt ?? "")),
  );

const getOwnerRoleLabel = (resourceType: string) => {
  switch (resourceType) {
    case "business_system":
      return "业务系统责任团队";
    case "service":
      return "应用服务责任团队";
    case "host":
      return "主机承载责任团队";
    case "middleware":
      return "中间件责任团队";
    case "database":
      return "数据库责任团队";
    case "job":
      return "批处理保障团队";
    default:
      return "资源责任团队";
  }
};

const normalizeRiskLevel = (riskLevel?: string): CmdbRecentChange["riskLevel"] => {
  if (riskLevel === "high" || riskLevel === "medium") {
    return riskLevel;
  }
  return "low";
};

const buildFieldAccessNotes = (
  fields: CmdbInstanceDetail["fields"],
  resourceName: string,
  ownerTeamName: string,
  escalationPath: string,
) => {
  const maskedFields = fields.filter((field) => field.visibility === "masked");
  const hiddenFields = fields.filter((field) => field.visibility === "hidden");
  const sensitiveLabels = [...maskedFields, ...hiddenFields]
    .map((field) => field.label)
    .slice(0, 3);
  const notes: string[] = [];

  if (maskedFields.length > 0 || hiddenFields.length > 0) {
    notes.push(
      `${resourceName} 当前有 ${maskedFields.length} 个字段脱敏、${hiddenFields.length} 个字段隐藏，默认按 ${ownerTeamName} 与治理角色边界开放。`,
    );
  }

  if (sensitiveLabels.length > 0) {
    notes.push(`当前受控字段包括 ${sensitiveLabels.join("、")}，跨团队查看需要走升级路径。`);
  }

  if (notes.length === 0) {
    notes.push(`${resourceName} 当前未命中额外字段脱敏规则，后续建议继续按模型字段和团队范围细化可见性。`);
  }

  notes.push(`如需查看完整敏感信息，当前建议按 ${escalationPath} 发起字段查看申请。`);
  return notes;
};

const buildTopologyRisk = (
  status: string,
  relatedAlerts: AlertSummary[],
  relatedIncidents: IncidentSummary[],
  recentChanges: CmdbRecentChange[],
): CmdbResourceContext["topologyRisk"] => {
  const hasCriticalAlert = relatedAlerts.some((alert) => alert.severity === "critical");
  const hasHighAlert = relatedAlerts.some((alert) => alert.severity === "high");
  const hasHighChange = recentChanges.some((change) => change.riskLevel === "high");

  if (status === "critical" || hasCriticalAlert || relatedIncidents.length > 0 || hasHighChange) {
    return "critical";
  }

  if (
    status === "warning" ||
    status === "degraded" ||
    hasHighAlert ||
    relatedAlerts.length > 0 ||
    recentChanges.length > 0
  ) {
    return "warning";
  }

  return "none";
};

const buildTopologyHint = (
  resourceName: string,
  chainName: string | null,
  relatedAlerts: AlertSummary[],
  relatedIncidents: IncidentSummary[],
  recentChanges: CmdbRecentChange[],
) => {
  if (relatedAlerts.length > 0) {
    return `${resourceName} 当前已关联 ${relatedAlerts.length} 条告警，建议优先沿 ${chainName ?? "当前资源"} 主链确认上下游影响面。`;
  }

  if (relatedIncidents.length > 0) {
    return `${resourceName} 当前已有 ${relatedIncidents.length} 条 Incident 挂接，建议先核对责任边界和升级路径。`;
  }

  if (recentChanges.length > 0) {
    return `${resourceName} 最近出现配置或发布变更，建议结合变更记录回看当前链路波动。`;
  }

  if (chainName) {
    return `${resourceName} 已接入 ${chainName} 主链，可继续沿业务系统链展开上下游判断。`;
  }

  return "当前未发现拓扑侧高风险联动。";
};

export const buildCmdbResourceContext = ({
  instanceId,
  states,
  alerts,
  incidents,
  getAlertDetail,
}: {
  instanceId: string;
  states: FieldVisibilityState[];
  alerts: AlertSummary[];
  incidents: IncidentSummary[];
  getAlertDetail: (alertId: string) => AlertDetail | null;
}): CmdbResourceContext | null => {
  const detail = getCmdbDetail(instanceId, states);
  if (!detail) {
    return null;
  }

  const relatedResourceIds = new Set(getBusinessChainResourceIds(instanceId));
  const relatedAlerts = sortByDescTime(
    alerts.filter((alert) => relatedResourceIds.has(alert.rootResourceId)),
  );
  const relatedAlertIds = new Set(relatedAlerts.map((alert) => alert.id));
  const relatedIncidents = sortByDescTime(
    incidents.filter((incident) => relatedAlertIds.has(incident.sourceAlertId)),
  );

  const recentChanges = sortByDescTime(
    relatedAlerts.flatMap((alert) =>
      (getAlertDetail(alert.id)?.changes ?? []).map((change) => ({
        title: change.title,
        happenedAt: change.happenedAt,
        owner: change.owner,
        riskLevel: normalizeRiskLevel(change.riskLevel),
      })),
    ),
  ).filter(
    (change, index, list) =>
      list.findIndex(
        (item) =>
          item.title === change.title &&
          item.happenedAt === change.happenedAt &&
          item.owner === change.owner,
      ) === index,
  );

  const chain = getBusinessChainByResourceId(instanceId);
  const chainTeamLabels = chain ? getBusinessChainTeamLabels(chain.id) : null;
  const escalationPath = chainTeamLabels
    ? `${detail.ownerTeamName} -> ${chainTeamLabels.primaryTeamName} -> ${chainTeamLabels.databaseTeamName}`
    : `${detail.ownerTeamName} -> 总部值班经理`;
  const supportWindow = getTeamById(chain?.primaryTeamId ?? "")?.supportWindow ??
    getTeamById(chain?.plantAppTeamId ?? "")?.supportWindow ??
    getTeamById(chain?.databaseTeamId ?? "")?.supportWindow ??
    getTeamByName(detail.ownerTeamName)?.supportWindow ??
    "待补充";

  const fieldAccessNotes = buildFieldAccessNotes(
    detail.fields,
    detail.name,
    detail.ownerTeamName,
    escalationPath,
  );

  const topologyRisk = buildTopologyRisk(detail.status, relatedAlerts, relatedIncidents, recentChanges);

  return {
    ownerSummary: {
      ownerTeam: detail.ownerTeamName,
      ownerRole: getOwnerRoleLabel(detail.resourceType),
      escalationPath,
      supportWindow,
    },
    relatedAlerts: relatedAlerts.map((alert) => ({
      id: alert.id,
      title: alert.title,
      severity: alert.severity,
      status: alert.status,
    })),
    relatedIncidents: relatedIncidents.map((incident) => ({
      id: incident.id,
      title: incident.title,
      status: incident.status,
      assignee: incident.assignee,
    })),
    recentChanges,
    fieldAccessNotes,
    latestChange: recentChanges[0] ?? null,
    topologyRisk,
    topologyHint: buildTopologyHint(detail.name, chain?.name ?? null, relatedAlerts, relatedIncidents, recentChanges),
  };
};

export const buildCmdbResourceContextMap = ({
  states,
  primaryOrgName,
  alerts,
  incidents,
  getAlertDetail,
}: {
  states: FieldVisibilityState[];
  primaryOrgName?: string;
  alerts: AlertSummary[];
  incidents: IncidentSummary[];
  getAlertDetail: (alertId: string) => AlertDetail | null;
}) =>
  Object.fromEntries(
    getCmdbSummaries(states, primaryOrgName)
      .map((item) => [
        item.id,
        buildCmdbResourceContext({
          instanceId: item.id,
          states,
          alerts,
          incidents,
          getAlertDetail,
        }),
      ])
      .filter((entry): entry is [string, CmdbResourceContext] => Boolean(entry[1])),
  ) as Record<string, CmdbResourceContext>;
