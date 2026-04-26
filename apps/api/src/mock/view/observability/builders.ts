import type {
  AlertDetail,
  AlertSummary,
  EventSummary,
  IncidentDetail,
  IncidentSummary,
  MappingDebugTrace,
  MappingRuleHistoryEntry,
} from "@autoops-iot/shared";

import {
  getBusinessChainById,
  getBusinessChainTeamLabels,
} from "../../core/business-chains.js";
import type { MockAlertRecord } from "../../domain/alerts.js";
import type { MockEventRecord } from "../../domain/events.js";
import type { MockIncidentRecord } from "../../domain/incidents.js";

const mesOrderChain = getBusinessChainById("chain-mes-order-001");
const mesOrderTeamLabels = getBusinessChainTeamLabels("chain-mes-order-001");

export const getResolvedCmdbName = (
  getCmdbNameById: (resourceId: string) => string,
  resourceId?: string,
  fallbackName?: string,
) => (resourceId ? getCmdbNameById(resourceId) : undefined) ?? fallbackName ?? "未命名资源";

export const getResolvedOrgName = (
  getOrgNameById: (orgId: string) => string | undefined,
  orgId: string,
) => getOrgNameById(orgId) ?? orgId;

export const getResolvedTeamName = (
  getTeamNameById: (teamId: string) => string | undefined,
  teamId: string,
) => getTeamNameById(teamId) ?? teamId;

export const toAlertSummary = (
  record: MockAlertRecord,
  resolveCmdbName: (resourceId?: string, fallbackName?: string) => string,
  resolveOrgName: (orgId: string) => string,
  resolveTeamName: (teamId: string) => string,
): AlertSummary => ({
  id: record.id,
  title: record.title,
  severity: record.severity,
  status: record.status,
  sourceType: record.sourceType,
  rootResourceId: record.rootResourceId,
  rootResourceName: resolveCmdbName(record.rootResourceId),
  orgName: resolveOrgName(record.orgId),
  resourceDomain: record.resourceDomain,
  assignedTeamName: resolveTeamName(record.assignmentTeamId),
  openedAt: record.openedAt,
  incidentStatus: record.incidentStatus,
  linkedIncidentId: record.linkedIncidentId,
});

export const toIncidentSummary = (
  record: MockIncidentRecord,
  resolveTeamName: (teamId: string) => string,
): IncidentSummary => ({
  id: record.id,
  sourceAlertId: record.sourceAlertId,
  sourceAlertStatus: record.sourceAlertStatus,
  title: record.title,
  priority: record.priority,
  status: record.status,
  assignmentGroup: resolveTeamName(record.assignmentTeamId),
  assignee: record.assignee,
  openedAt: record.openedAt,
  resolutionSummary: record.resolutionSummary,
  rootCauseHint: record.rootCauseHint,
  recommendedAction: record.recommendedAction,
  relatedChangeCount: record.relatedChangeCount,
  auditClueCount: record.auditClueCount,
});

export const toEventSummary = (
  record: MockEventRecord,
  resolveCmdbName: (resourceId?: string, fallbackName?: string) => string,
): EventSummary => ({
  id: record.id,
  rawEventId: record.rawEventId,
  title: record.title,
  severity: record.severity,
  category: record.category,
  resourceDomain: record.resourceDomain,
  primaryResourceName: resolveCmdbName(record.primaryResourceId, record.primaryResourceName),
  eventSourceType: record.eventSourceType,
  sourceLabel: record.sourceLabel,
  businessSystemName: resolveCmdbName(record.businessSystemId, record.businessSystemName),
});

export const buildAlertDetailBase = (
  summary: AlertSummary,
): AlertDetail => ({
  ...summary,
  description: "",
  recommendedRunbook: [],
  topology: [],
  metrics: [],
  logs: [],
  changes: [],
  evidence: [],
  relatedMappingChanges: [],
  auditClues: [],
  aiSuggestion: {
    rootCauseHint: "",
    recommendedAction: "",
    confidence: "",
  },
});

export const buildIncidentDetailBase = (
  summary: IncidentSummary,
  resolveCmdbName: (resourceId?: string, fallbackName?: string) => string,
  rootResourceId: string,
): IncidentDetail => ({
  ...summary,
  rootResourceName: resolveCmdbName(rootResourceId),
  description: "",
  relatedMappingChanges: [],
  auditClues: [],
  operatorNotes: [],
});

export const buildRelatedMappingChanges = (
  items: MappingRuleHistoryEntry[],
  findAuditLogIdByHistoryId: (historyId: string) => string | undefined,
) =>
  items.map((item) => ({
    ruleId: item.ruleId,
    historyId: item.id,
    changedAt: item.changedAt,
    summary: item.summary,
    auditLogId: findAuditLogIdByHistoryId(item.id),
  }));

export const buildResourceMatch = (
  resolveCmdbName: (resourceId?: string, fallbackName?: string) => string,
  method: string,
  confidence: number,
  resourceId: string,
) => ({
  method,
  confidence,
  resourceId,
  resourceName: resolveCmdbName(resourceId),
});

export const buildEventEvidence = (
  items: Array<{ source: string; summary: string }>,
) => items;

export const buildAlertEvidence = (
  items: Array<{ source: string; summary: string }>,
) => items;

export const buildAlertTopology = (
  items: AlertDetail["topology"],
) => items;

export const buildAlertRunbook = (
  items: AlertDetail["recommendedRunbook"],
) => items;

export const buildAuditClues = (
  items: Array<{ auditLogId: string; action: string; happenedAt: string; detail: string }>,
) => items;

export const buildOperatorNotes = (items: string[]) => items;

export const buildDefaultMappingDebugTrace = (
  buildResourceMatchById: (method: string, confidence: number, resourceId: string) => {
    method: string;
    confidence: number;
    resourceId: string;
    resourceName: string;
  },
): MappingDebugTrace => ({
  traceId: "trace-map-001",
  sampleId: "sample-001",
  sampleLabel: "Prometheus 延迟异常",
  connectorName: "Prometheus Alertmanager",
  rawEventId: "raw-evt-1001",
  matchedRules: ["map-rule-001", "route-rule-service-critical"],
  replaySteps: [
    {
      stage: "接入解析",
      summary: "已从 webhook 载荷提取 labels.instance、severity、service 标签。",
      status: "success",
    },
    {
      stage: "字段映射",
      summary: "命中 map-rule-001，将主机与严重度归一到标准事件模型。",
      status: "success",
    },
    {
      stage: "资源匹配",
      summary: "通过 hostname 命中 CMDB 主机，置信度 0.96。",
      status: "success",
    },
    {
      stage: "责任路由",
      summary: `根据服务域和组织策略路由到 ${mesOrderTeamLabels?.primaryTeamName ?? "MES 平台组"}。`,
      status: "info",
    },
  ],
  canonicalEvent: {
    eventId: "evt-2001",
    title: "MES 网关应用响应时间异常升高",
    severity: "critical",
    category: "application",
    resourceDomain: "service",
  },
  resourceMatch: buildResourceMatchById("hostname", 0.96, "cmdb-host-001"),
  routingResult: {
    supportGroup: mesOrderTeamLabels?.primaryTeamName ?? "MES 平台组",
    assigneeHint: `值班负责人：${mesOrderTeamLabels?.primaryOncallDisplayName ?? "刘工"}`,
  },
  derivedMetricReplay: {
    businessSystemName: mesOrderChain?.name ?? "MES 订单履约系统",
    eventSourceType: "metric_derived_event",
    sourceSummary: "这条事件先由业务系统分层指标模型识别，再经事件治理标准化后进入智能告警研判。",
    generatedAlertId: "alert-001",
    generatedAlertTitle: "MES 网关应用响应时间异常升高",
    steps: [
      {
        stage: "业务系统层",
        summary: "订单履约耗时连续 4 个周期高于班次基线，判定为业务链路前置信号。",
        status: "success",
      },
      {
        stage: "应用层",
        summary: "MES 网关 P95 响应时间持续抬升 27 分钟，形成应用侧高偏移。",
        status: "success",
      },
      {
        stage: "数据库层",
        summary: "交易库连接使用率逼近上沿，并与应用延迟形成同源抬升。",
        status: "warning",
      },
      {
        stage: "事件派生",
        summary: "平台将分层指标异常压缩为标准事件 evt-2001，再进入智能告警研判。",
        status: "info",
      },
    ],
    metricSignals: [
      { layer: "业务系统层", metric: "订单履约耗时", value: "1840 ms", baseline: "980 ms", trend: "连续 4 个周期高于班次上沿" },
      { layer: "应用层", metric: "P95 响应时间", value: "842 ms", baseline: "340 ms", trend: "持续抬升 27 分钟" },
      { layer: "数据库层", metric: "连接使用率", value: "91%", baseline: "62%", trend: "15 分钟快速拉升" },
    ],
  },
});
