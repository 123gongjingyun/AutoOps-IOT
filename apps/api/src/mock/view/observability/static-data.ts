import type {
  ConnectorSummary,
  MappingDebugSample,
  MappingRuleHistoryEntry,
  MappingRuleSummary,
  RawEventSummary,
} from "@autoops-iot/shared";

import {
  getBusinessChainById,
  getBusinessChainTeamLabels,
} from "../../core/business-chains.js";

const mesOrderChain = getBusinessChainById("chain-mes-order-001");
const mesOrderTeamLabels = getBusinessChainTeamLabels("chain-mes-order-001");
const qmsTraceChain = getBusinessChainById("chain-qms-trace-001");

export const initialMappingRules: MappingRuleSummary[] = [
  {
    id: "map-rule-001",
    profileName: "Prometheus Alertmanager",
    ruleType: "field_mapping",
    priority: 100,
    matchExpr: "labels.instance -> resource.hostname",
    transformExpr: "normalize host + severity",
    enabled: true,
  },
  {
    id: "map-rule-002",
    profileName: "MES Webhook",
    ruleType: "resource_match",
    priority: 120,
    matchExpr: "assetCode -> cmdb.code",
    transformExpr: `match asset + route ${mesOrderTeamLabels?.primaryTeamName ?? "MES 平台组"}`,
    enabled: true,
  },
  {
    id: "map-rule-003",
    profileName: "Critical Service Route",
    ruleType: "route_assignment",
    priority: 160,
    matchExpr: "severity=critical + resourceDomain=service + orgScope=plant-a",
    transformExpr: `route to ${mesOrderTeamLabels?.primaryTeamName ?? "MES 平台组"} + oncall ${mesOrderTeamLabels?.primaryOncallDisplayName ?? "刘工"} + incident bridge`,
    enabled: true,
  },
  {
    id: "map-rule-004",
    profileName: "MES Compound Correlation",
    ruleType: "event_correlation",
    priority: 220,
    matchExpr: "businessSystem=mes-order-system + app_latency + db_pressure + topology_same_chain",
    transformExpr: "compress to compound event + keep alert/incident drill-down",
    enabled: true,
  },
];

export const initialConnectors: ConnectorSummary[] = [
  {
    id: "conn-001",
    name: "Prometheus 华东生产集群",
    connectorType: "prometheus_alertmanager",
    sourceSystem: "prometheus-prod",
    ownerTeamName: "平台可观测组",
    orgName: "汽车集团总部",
    inboundMode: "webhook",
    lastHeartbeatAt: "2026-04-14 16:42",
    enabled: true,
    mappingProfileName: "Prometheus Alertmanager",
  },
  {
    id: "conn-002",
    name: "一厂 MES 事件推送",
    connectorType: "mes_webhook",
    sourceSystem: "mes-core",
    ownerTeamName: mesOrderTeamLabels?.primaryTeamName ?? "MES 平台组",
    orgName: "一厂",
    inboundMode: "webhook",
    lastHeartbeatAt: "2026-04-14 16:36",
    enabled: true,
    mappingProfileName: "MES Webhook",
  },
];

export const initialMappingDebugSamples: MappingDebugSample[] = [
  {
    id: "sample-001",
    label: "Prometheus 延迟异常",
    connectorName: "Prometheus Alertmanager",
    sourceSystem: "prometheus-prod",
    rawEventId: "raw-evt-1001",
    scenario: "MES 网关延迟升高并触发 critical 告警",
  },
  {
    id: "sample-002",
    label: "MES 数据库连接告警",
    connectorName: "MES Webhook",
    sourceSystem: "mes-core",
    rawEventId: "raw-evt-1002",
    scenario: "MES 交易库活动连接数逼近上限",
  },
  {
    id: "sample-003",
    label: "MES 复合收敛样本",
    connectorName: "Prometheus + MES Webhook",
    sourceSystem: mesOrderChain?.code.toLowerCase() ?? "mes-order-system",
    rawEventId: "raw-evt-1001 / raw-evt-1002",
    scenario: "应用延迟、数据库压力与业务系统层指标同时抬升，触发复合事件压缩",
  },
  {
    id: "sample-004",
    label: "QMS 查询延迟样本",
    connectorName: "Prometheus Alertmanager",
    sourceSystem: qmsTraceChain?.code.toLowerCase() ?? "qms-traceability",
    rawEventId: "raw-evt-1010",
    scenario: "QMS 追溯应用查询延迟持续升高，触发质量链路预警",
  },
];

export const initialMappingRuleHistory: MappingRuleHistoryEntry[] = [
  {
    id: "mrh-004",
    ruleId: "map-rule-004",
    changedAt: "2026-04-14 16:18",
    actorDisplayName: "总部运维经理",
    action: "created",
    summary: "新增 MES Compound Correlation，承接业务系统多源异常复合收敛。",
  },
  {
    id: "mrh-003",
    ruleId: "map-rule-003",
    changedAt: "2026-04-14 16:02",
    actorDisplayName: "总部运维经理",
    action: "created",
    summary: `新增 Critical Service Route，承接一厂 service critical 事件到 ${mesOrderTeamLabels?.primaryTeamName ?? "MES 平台组"}。`,
  },
  {
    id: "mrh-001",
    ruleId: "map-rule-001",
    changedAt: "2026-04-14 15:20",
    actorDisplayName: "总部运维经理",
    action: "updated",
    summary: "将 Prometheus hostname 映射规则优先级调整为 100。",
  },
  {
    id: "mrh-002",
    ruleId: "map-rule-002",
    changedAt: "2026-04-14 15:48",
    actorDisplayName: "总部运维经理",
    action: "enabled",
    summary: "启用 MES Webhook 资源匹配规则，承接一厂事件接入。",
  },
];

export const initialRawEvents: RawEventSummary[] = [
  {
    id: "raw-evt-1001",
    connectorName: "Prometheus Alertmanager",
    sourceSystem: "prometheus-prod",
    title: "MES gateway p95 latency high",
    severity: "critical",
    receivedAt: "2026-04-14 16:11:33",
    parseStatus: "parsed",
  },
  {
    id: "raw-evt-1002",
    connectorName: "MES Webhook",
    sourceSystem: "mes-core",
    title: "DB connection saturation",
    severity: "high",
    receivedAt: "2026-04-14 16:24:19",
    parseStatus: "parsed",
  },
  {
    id: "raw-evt-1003",
    connectorName: "MES Webhook",
    sourceSystem: "mes-core",
    title: "OPC gateway heartbeat jitter",
    severity: "medium",
    receivedAt: "2026-04-14 16:29:44",
    parseStatus: "parsed",
  },
  {
    id: "raw-evt-1010",
    connectorName: "Prometheus Alertmanager",
    sourceSystem: qmsTraceChain?.code.toLowerCase() ?? "qms-traceability",
    title: "QMS trace query latency high",
    severity: "high",
    receivedAt: "2026-04-14 16:40:16",
    parseStatus: "parsed",
  },
];
