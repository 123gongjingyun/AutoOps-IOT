import type {
  AlertDetail,
  AlertSummary,
  EventDetail,
  EventSummary,
  IncidentDetail,
  IncidentSummary,
  MappingRuleHistoryEntry,
} from "@autoops-iot/shared";

import {
  getBusinessChainById,
  getBusinessChainResourceNames,
  getBusinessChainTeamLabels,
  getBusinessChainTopologyNodes,
} from "../../core/business-chains.js";
import {
  buildAlertDetailBase,
  buildAlertEvidence,
  buildAlertRunbook,
  buildAlertTopology,
  buildAuditClues,
  buildEventEvidence,
  buildIncidentDetailBase,
  buildOperatorNotes,
  buildRelatedMappingChanges,
} from "./builders.js";

const mesOrderChain = getBusinessChainById("chain-mes-order-001");
const mesOrderResourceNames = getBusinessChainResourceNames("chain-mes-order-001");
const mesOrderTeamLabels = getBusinessChainTeamLabels("chain-mes-order-001");
const mesOrderTopologyNodes = getBusinessChainTopologyNodes("chain-mes-order-001");
const qmsTraceChain = getBusinessChainById("chain-qms-trace-001");
const qmsTraceResourceNames = getBusinessChainResourceNames("chain-qms-trace-001");
const qmsTraceTeamLabels = getBusinessChainTeamLabels("chain-qms-trace-001");
const qmsTraceTopologyNodes = getBusinessChainTopologyNodes("chain-qms-trace-001");
const energyGatewayChain = getBusinessChainById("chain-energy-gateway-001");
const energyGatewayResourceNames = getBusinessChainResourceNames("chain-energy-gateway-001");
const energyGatewayTeamLabels = getBusinessChainTeamLabels("chain-energy-gateway-001");
const energyGatewayTopologyNodes = getBusinessChainTopologyNodes("chain-energy-gateway-001");

export const buildEventDetails = (
  eventSummaryById: Record<string, EventSummary>,
): Record<string, EventDetail> => ({
  "evt-2000": {
    ...eventSummaryById["evt-2000"],
    fingerprint: "mes-core|plant-a-opc-gateway|heartbeat|medium",
    matchedRules: ["map-rule-002"],
    governanceContext: {
      stageLabel: "原始接入事件",
      sourceSummary: "这是直接由外部平台报送并完成标准化的接入事件，当前仍以接入字段与资源匹配可信度为主。",
      nextAction: "优先确认网关是否持续抖动，再判断是否需要升级为上层业务影响事件。",
    },
    resourceMatch: {
      method: "assetCode",
      confidence: 0.88,
    },
    evidence: buildEventEvidence([
      { source: "Raw Event", summary: "接收自一厂 MES Webhook，来自焊装 OPC 边缘网关心跳检测。" },
      { source: "Mapping", summary: "命中 assetCode 资源匹配规则，标准化为 OT 设备域接入事件。" },
      { source: "Governance", summary: "当前保持为原始接入事件，尚未触发指标派生或复合收敛。" },
    ]),
  },
  "evt-2001": {
    ...eventSummaryById["evt-2001"],
    fingerprint: "prometheus-prod|mes-gateway-01|p95_latency|critical",
    matchedRules: ["map-rule-001", "route-rule-service-critical"],
    governanceContext: {
      stageLabel: "指标派生事件",
      sourceSummary: "由智能指标洞察中的动态基线分析先识别异常，再生成前置预警事件进入治理链路。",
      nextAction: "优先确认业务系统层与数据库层指标是否同源抬升，再决定是否继续放大到 Incident。",
    },
    resourceMatch: {
      method: "hostname",
      confidence: 0.96,
    },
    evidence: buildEventEvidence([
      { source: "Raw Event", summary: "接收自 Prometheus Alertmanager，labels.instance=mes-gateway-01" },
      { source: "Mapping", summary: "命中 hostname 映射规则并标准化为 application / service 域事件" },
      { source: "Metric Derived", summary: "订单履约耗时、应用响应时间和数据库连接使用率连续超过班次动态基线后生成预警事件。" },
    ]),
    derivedFromMetric: {
      businessSystemName: mesOrderChain?.name ?? "MES 订单履约系统",
      generatedAlertId: "alert-001",
      generatedAlertTitle: "MES 网关应用响应时间异常升高",
      metricSignals: [
        { layer: "业务系统层", metric: "订单履约耗时", value: "1840 ms", baseline: "980 ms", trend: "连续 4 个周期高于班次上沿" },
        { layer: "应用层", metric: "P95 响应时间", value: "842 ms", baseline: "340 ms", trend: "持续抬升 27 分钟" },
        { layer: "数据库层", metric: "连接使用率", value: "91%", baseline: "62%", trend: "15 分钟快速拉升" },
      ],
    },
  },
  "evt-2002": {
    ...eventSummaryById["evt-2002"],
    fingerprint: "mes-core|DB-MES-PRIMARY|active_connections|high",
    matchedRules: ["map-rule-002", "route-rule-db-high"],
    governanceContext: {
      stageLabel: "指标派生事件",
      sourceSummary: "数据库连接异常先由业务系统分层指标模型识别，再通过事件治理标准化进入后续研判。",
      nextAction: "优先核对数据库与应用借用等待是否同步放大，并回看批量导入节拍变化。",
    },
    resourceMatch: {
      method: "assetCode",
      confidence: 0.91,
    },
    evidence: buildEventEvidence([
      { source: "Raw Event", summary: "接收自 MES Webhook，assetCode=DB-MES-PRIMARY" },
      { source: "Mapping", summary: `命中 assetCode 资源匹配规则并路由到${mesOrderTeamLabels?.databaseTeamName ?? "数据库平台组"}` },
      { source: "Metric Derived", summary: "数据库连接使用率与订单积压量连续突破动态阈值，已判定为业务系统链路中的数据库侧派生事件。" },
    ]),
    derivedFromMetric: {
      businessSystemName: mesOrderChain?.name ?? "MES 订单履约系统",
      generatedAlertId: "alert-002",
      generatedAlertTitle: "MES 交易库连接数逼近上限",
      metricSignals: [
        { layer: "业务系统层", metric: "订单积压量", value: "327 单", baseline: "86 单", trend: "随数据库压力同步增加" },
        { layer: "应用层", metric: "连接池借用等待", value: "1.9 s", baseline: "240 ms", trend: "受数据库侧压力放大" },
        { layer: "数据库层", metric: "连接使用率", value: "91%", baseline: "62%", trend: "逼近上限" },
      ],
    },
  },
  "evt-2003": {
    ...eventSummaryById["evt-2003"],
    fingerprint: "mes-order-system|compound|app-db-topology|critical",
    matchedRules: ["map-rule-001", "map-rule-002", "route-rule-service-critical"],
    governanceContext: {
      stageLabel: "复合事件",
      sourceSummary: "平台已把应用延迟、数据库连接压力和业务系统层指标影响压缩为一条复合事件，用于减少重复研判。",
      nextAction: "先通过 CMDB 拓扑确认影响链路，再决定是否直接升级 Incident 或联动知识预案。",
    },
    resourceMatch: {
      method: "businessSystemId + topology",
      confidence: 0.93,
    },
    evidence: buildEventEvidence([
      { source: "Raw Event", summary: "Prometheus 与 MES Webhook 分别上报应用响应异常和数据库连接压力。" },
      { source: "Metric Derived", summary: "业务系统层订单履约耗时、应用层响应时间、数据库层连接使用率同步偏离动态基线。" },
      { source: "Topology Correlation", summary: "CMDB 拓扑确认网关应用与交易库属于同一业务系统链路，满足复合收敛条件。" },
      { source: "Governance", summary: "治理层将多源异常压缩为一条复合事件，适合优先进入告警研判和 Incident 判断。" },
    ]),
  },
  "evt-2010": {
    ...eventSummaryById["evt-2010"],
    fingerprint: "qms-trace|batch-query-latency|high",
    matchedRules: ["map-rule-001", "route-rule-service-critical"],
    governanceContext: {
      stageLabel: "指标派生事件",
      sourceSummary: "由质量追溯链路的动态基线识别应用时延异常后生成，用于提前识别批次查询链路抖动。",
      nextAction: "优先确认应用主机 JVM 负载与数据库慢查询是否同步抬升，再判断是否扩大为复合异常。",
    },
    resourceMatch: {
      method: "hostname",
      confidence: 0.94,
    },
    evidence: buildEventEvidence([
      { source: "Raw Event", summary: "接收自 Prometheus Alertmanager，labels.instance=qms-trace-01" },
      { source: "Mapping", summary: "命中 hostname 映射规则并标准化为 application / service 域事件" },
      { source: "Metric Derived", summary: "质量追溯批次查询耗时与应用响应时间连续超过班次动态基线后生成预警事件。" },
    ]),
    derivedFromMetric: {
      businessSystemName: qmsTraceChain?.name ?? "QMS 质量追溯系统",
      generatedAlertId: "alert-003",
      generatedAlertTitle: "QMS 追溯应用批次查询延迟升高",
      metricSignals: [
        { layer: "业务系统层", metric: "批次追溯查询耗时", value: "1260 ms", baseline: "420 ms", trend: "连续 3 个周期高于班次上沿" },
        { layer: "应用层", metric: "P95 响应时间", value: "710 ms", baseline: "260 ms", trend: "持续抬升 19 分钟" },
        { layer: "数据库层", metric: "慢查询数", value: "11/min", baseline: "2/min", trend: "随查询压力同步增加" },
      ],
    },
  },
});

export const buildIncidentDetails = (
  incidentSummaryById: Record<string, IncidentSummary>,
  resolveCmdbName: (resourceId?: string, fallbackName?: string) => string,
  incidentRootResourceIdById: Record<string, string>,
): Record<string, IncidentDetail> => ({
  "inc-3001": {
    ...buildIncidentDetailBase(
      incidentSummaryById["inc-3001"],
      resolveCmdbName,
      incidentRootResourceIdById["inc-3001"],
    ),
    description: `由告警分析页自动转入 Incident，需${mesOrderTeamLabels?.databaseTeamName ?? "数据库平台组"}继续处置并确认业务影响范围。`,
    relatedMappingChanges: [
      {
        ruleId: "map-rule-002",
        historyId: "mrh-002",
        changedAt: "2026-04-14 15:48",
        summary: "启用 MES Webhook 资源匹配规则，承接一厂事件接入。",
      },
    ],
    auditClues: buildAuditClues([
      {
        auditLogId: "audit-002",
        action: "cmdb.field.view",
        happenedAt: "2026-04-14 16:18",
        detail: "尝试查看供应商名称字段，被字段级权限策略拒绝。",
      },
    ]),
    operatorNotes: buildOperatorNotes([
      "优先核对 14:30 上线的批量导入任务是否仍在持续占用连接。",
      "如连接数继续上升，先限流导入作业，再执行长事务清理。",
    ]),
  },
  "inc-3002": {
    ...buildIncidentDetailBase(
      incidentSummaryById["inc-3002"],
      resolveCmdbName,
      incidentRootResourceIdById["inc-3002"],
    ),
    description: `由三厂能源采集告警转入 Incident，当前由${energyGatewayTeamLabels?.plantAppTeamName ?? "三厂设备保障组"}负责恢复验证。`,
    relatedMappingChanges: [
      {
        ruleId: "map-rule-003",
        historyId: "mrh-005",
        changedAt: "2026-04-14 16:56",
        summary: "启用 IoT 网关链路路由规则，补充三厂能源采集链路识别。",
      },
    ],
    auditClues: buildAuditClues([]),
    operatorNotes: buildOperatorNotes([
      "已切换采集链路到备用网关，并观察消息消费延迟是否继续回落。",
      "夜班补采窗口开始前需要继续确认时序库写入速率和链路抖动是否消失。",
    ]),
  },
  "inc-3003": {
    ...buildIncidentDetailBase(
      incidentSummaryById["inc-3003"],
      resolveCmdbName,
      incidentRootResourceIdById["inc-3003"],
    ),
    description: "共享平台消息缓冲节点消费延迟持续升高，当前由网络基础设施组和数据库平台组联合处置。",
    relatedMappingChanges: [
      {
        ruleId: "route-rule-shared-platform-critical",
        historyId: "mrh-006",
        changedAt: "2026-04-14 17:12",
        summary: "新增共享平台 Critical 路由规则，承接消息缓冲节点高优告警。",
      },
    ],
    auditClues: buildAuditClues([
      {
        auditLogId: "audit-006",
        action: "mapping.rule.enabled",
        happenedAt: "2026-04-14 17:12",
        detail: "启用共享平台 Critical 路由规则，后续相同高优事件将优先进入共享平台值班链路。",
      },
    ]),
    operatorNotes: buildOperatorNotes([
      "已扩容消费者并暂停低优先级补采流量，当前高峰消费延迟开始回落。",
      "需要继续核对三厂夜间补采和二厂查询高峰是否仍会叠加冲击共享平台。",
    ]),
  },
});

export const buildAlertDetails = (
  alertSummaryById: Record<string, AlertSummary>,
  findAuditLogIdByHistoryId: (historyId: string) => string | undefined,
): Record<string, AlertDetail> => ({
  "alert-001": {
    ...buildAlertDetailBase(alertSummaryById["alert-001"]),
    description: "Prometheus 近 15 分钟持续检测到接口 p95 响应时间偏离基线，已触发服务级 critical 告警。",
    recommendedRunbook: buildAlertRunbook([
      {
        id: "rb-001-step-01",
        title: "确认网关连接池与线程池水位",
        ownerHint: mesOrderTeamLabels?.primaryTeamName ?? "MES 平台组",
        status: "in_progress",
        description: "优先核对 15:48 参数变更后网关实例的连接池、线程池和上游超时配置是否同时升高。",
      },
      {
        id: "rb-001-step-02",
        title: "对照数据库会话峰值确认下游放大效应",
        ownerHint: mesOrderTeamLabels?.databaseTeamName ?? "数据库平台组",
        status: "ready",
        description: "结合 DB 会话数、慢查询和长事务指标，判断是否由下游拥塞放大接口时延。",
      },
      {
        id: "rb-001-step-03",
        title: "如影响持续则转 Incident 并通知责任人",
        ownerHint: "总部值班经理",
        status: "pending",
        description: `若 15 分钟内未恢复，转 Incident 并通知${mesOrderTeamLabels?.primaryTeamName ?? "MES 平台组"}和${mesOrderTeamLabels?.databaseTeamName ?? "数据库平台组"}联合处置。`,
      },
    ]),
    topology: buildAlertTopology([
      ...mesOrderTopologyNodes.map((item, index) => ({
        id: `n${index + 1}`,
        resourceId: item.resourceId,
        name: item.name,
        type: item.type,
        status:
          item.type === "host"
            ? "critical"
            : item.type === "database" || item.type === "job"
              ? "warning"
              : "degraded",
        relationLabel: item.relationLabel,
      })),
    ]),
    metrics: [
      { metric: "p95_latency", value: "2.4s", baseline: "450ms", trend: "持续升高" },
      { metric: "error_rate", value: "4.6%", baseline: "0.8%", trend: "间歇升高" },
      { metric: "cpu_usage", value: "87%", baseline: "52%", trend: "高位抖动" },
    ],
    logs: [
      { id: "log-1", level: "ERROR", timestamp: "16:09:11", message: "Gateway timeout while requesting MES transaction service" },
      { id: "log-2", level: "WARN", timestamp: "16:10:08", message: "Connection pool saturation detected for upstream DB" },
    ],
    changes: [
      { id: "chg-1", title: "MES 网关连接池参数调整", owner: "周工", happenedAt: "15:48", riskLevel: "medium" },
    ],
    evidence: buildAlertEvidence([
      { source: "Prometheus", summary: "15 分钟内 12 条同类原始事件已压缩为 1 条 alert" },
      { source: "CMDB", summary: "根资源匹配命中 cmdb-host-001，置信度 0.96" },
    ]),
    relatedMappingChanges: buildRelatedMappingChanges([
      {
        id: "mrh-004",
        ruleId: "map-rule-001",
        changedAt: "2026-04-14 17:08",
        actorDisplayName: "总部运维经理",
        action: "disabled",
        summary: "停用规则 Prometheus Alertmanager。",
      },
      {
        id: "mrh-003",
        ruleId: "map-rule-001",
        changedAt: "2026-04-14 17:08",
        actorDisplayName: "总部运维经理",
        action: "enabled",
        summary: "启用规则 Prometheus Alertmanager。",
      },
    ], findAuditLogIdByHistoryId),
    auditClues: buildAuditClues([
      {
        auditLogId: "audit-005",
        action: "mapping.rule.disabled",
        happenedAt: "2026-04-14 17:08",
        detail: "停用规则 Prometheus Alertmanager。 该变更已记录到规则历史并可影响后续调试回放。",
      },
      {
        auditLogId: "audit-004",
        action: "mapping.rule.enabled",
        happenedAt: "2026-04-14 17:08",
        detail: "启用规则 Prometheus Alertmanager。 该变更已记录到规则历史并可影响后续调试回放。",
      },
    ]),
    aiSuggestion: {
      rootCauseHint: "高概率为网关实例连接池耗尽，次级候选为下游数据库会话占满。",
      recommendedAction: "优先确认 15:48 的连接池参数变更并查看 DB 当前会话峰值。",
      confidence: "82%",
    },
  },
  "alert-002": {
    ...buildAlertDetailBase(alertSummaryById["alert-002"]),
    description: "数据库活动连接数和长事务时长同时上升，已命中高优先级数据库容量预警。",
    latestIncidentConclusion: {
      incidentId: "inc-3001",
      summary: "已定位为报工导入任务导致的连接堆积，当前通过限流和长事务清理缓解。",
      updatedAt: "2026-04-14 17:10",
    },
    recommendedRunbook: buildAlertRunbook([
      {
        id: "rb-002-step-01",
        title: "核对批量导入任务和长事务清单",
        ownerHint: mesOrderTeamLabels?.databaseTeamName ?? "数据库平台组",
        status: "in_progress",
        description: "先确认 14:30 上线的导入任务是否仍在持续占用连接，并筛出长事务会话。",
      },
      {
        id: "rb-002-step-02",
        title: "评估一厂业务侧影响并准备限流",
        ownerHint: "一厂应用负责人",
        status: "ready",
        description: "如连接数继续抬升，先和业务侧确认影响窗口，再执行导入限流或暂停。",
      },
      {
        id: "rb-002-step-03",
        title: "回写 Incident 结论并沉淀知识条目",
        ownerHint: "总部值班经理",
        status: "pending",
        description: "将根因、临时措施和后续改进项同步到 Incident / Problem / 知识库。",
      },
    ]),
    topology: buildAlertTopology([
      ...mesOrderTopologyNodes
        .filter((item) => item.type !== "business_system")
        .map((item, index) => ({
          id: `n${index + 4}`,
          resourceId: item.resourceId,
          name: item.name,
          type: item.type,
          status:
            item.type === "database"
              ? "warning"
              : item.type === "host" || item.type === "job"
                ? "critical"
                : "degraded",
          relationLabel: item.relationLabel,
        })),
    ]),
    metrics: [
      { metric: "active_connections", value: "388", baseline: "240", trend: "持续升高" },
      { metric: "slow_queries", value: "17/min", baseline: "2/min", trend: "明显升高" },
    ],
    logs: [
      { id: "log-3", level: "WARN", timestamp: "16:20:17", message: "Long running transaction detected (> 120s)" },
    ],
    changes: [
      { id: "chg-2", title: "一厂报工接口批量导入任务上线", owner: "孙工", happenedAt: "14:30", riskLevel: "high" },
    ],
    evidence: buildAlertEvidence([
      { source: "APM", summary: "数据库会话数在导入任务上线后持续偏离基线" },
    ]),
    relatedMappingChanges: buildRelatedMappingChanges([
      {
        id: "mrh-002",
        ruleId: "map-rule-002",
        changedAt: "2026-04-14 15:48",
        actorDisplayName: "总部运维经理",
        action: "enabled",
        summary: "启用 MES Webhook 资源匹配规则，承接一厂事件接入。",
      },
    ], findAuditLogIdByHistoryId),
    auditClues: buildAuditClues([
      {
        auditLogId: "audit-002",
        action: "cmdb.field.view",
        happenedAt: "2026-04-14 16:18",
        detail: "尝试查看供应商名称字段，被字段级权限策略拒绝。",
      },
    ]),
    aiSuggestion: {
      rootCauseHint: "高概率与报工接口导入任务导致的会话堆积有关。",
      recommendedAction: "检查批量导入作业并优先终止长事务。",
      confidence: "76%",
    },
  },
  "alert-003": {
    ...buildAlertDetailBase(alertSummaryById["alert-003"]),
    description: "质量追溯链路近 20 分钟批次查询延迟持续偏离基线，已触发 service 域高优先级预警。",
    recommendedRunbook: buildAlertRunbook([
      {
        id: "rb-003-step-01",
        title: "确认 QMS 查询线程池与缓存命中率",
        ownerHint: qmsTraceTeamLabels?.primaryTeamName ?? "质量平台组",
        status: "in_progress",
        description: "优先确认批次查询高峰期线程池水位、缓存命中率和慢接口分布是否同步异常。",
      },
      {
        id: "rb-003-step-02",
        title: "核对二厂业务侧是否存在集中追溯查询",
        ownerHint: qmsTraceTeamLabels?.plantAppTeamName ?? "二厂质量保障组",
        status: "ready",
        description: "确认是否存在集中追溯查询或批量复判作业导致的业务侧流量放大。",
      },
      {
        id: "rb-003-step-03",
        title: "联动数据库慢查询分析",
        ownerHint: qmsTraceTeamLabels?.databaseTeamName ?? "数据库平台组",
        status: "pending",
        description: "如应用线程池与缓存压力同步上升，则继续核对追溯库慢查询与索引命中情况。",
      },
    ]),
    topology: buildAlertTopology([
      ...qmsTraceTopologyNodes.map((item, index) => ({
        id: `q${index + 1}`,
        resourceId: item.resourceId,
        name: item.name,
        type: item.type,
        status:
          item.type === "host" || item.type === "middleware" || item.type === "job"
            ? "warning"
            : item.type === "database"
              ? "running"
              : "degraded",
        relationLabel: item.relationLabel,
      })),
    ]),
    metrics: [
      { metric: "query_latency_p95", value: "1.26s", baseline: "420ms", trend: "持续升高" },
      { metric: "cache_hit_ratio", value: "72%", baseline: "91%", trend: "持续下降" },
      { metric: "slow_queries", value: "11/min", baseline: "2/min", trend: "明显升高" },
    ],
    logs: [
      { id: "log-4", level: "WARN", timestamp: "16:38:21", message: "Trace query latency crossed dynamic baseline for qms-trace-01" },
    ],
    changes: [
      { id: "chg-3", title: "QMS 批次追溯索引优化脚本上线", owner: "钱工", happenedAt: "15:55", riskLevel: "medium" },
    ],
    evidence: buildAlertEvidence([
      { source: "Prometheus", summary: "质量追溯查询高峰期 9 条异常样本已压缩为 1 条 alert" },
      { source: "CMDB", summary: `根资源匹配命中 ${qmsTraceResourceNames?.applicationHostName ?? "cmdb-host-002"}，置信度 0.94` },
    ]),
    relatedMappingChanges: [],
    auditClues: buildAuditClues([]),
    aiSuggestion: {
      rootCauseHint: "高概率为查询高峰叠加缓存命中下降导致的应用侧放大，次级候选为追溯库慢查询抬升。",
      recommendedAction: "优先核对线程池和缓存命中率，再回看追溯库慢查询和索引使用情况。",
      confidence: "74%",
    },
  },
  "alert-004": {
    ...buildAlertDetailBase(alertSummaryById["alert-004"]),
    description: "三厂能源采集链路在班后补采前出现主机到消息缓冲节点的网络抖动，已进入恢复验证阶段。",
    latestIncidentConclusion: {
      incidentId: "inc-3002",
      summary: "已切换采集链路到备用网关并恢复消息消费，正在继续观察夜班补采窗口。",
      updatedAt: "2026-04-14 17:26",
    },
    recommendedRunbook: buildAlertRunbook([
      {
        id: "rb-004-step-01",
        title: "核对能源采集主机到消息缓冲节点的链路时延",
        ownerHint: energyGatewayTeamLabels?.plantAppTeamName ?? "三厂设备保障组",
        status: "ready",
        description: "先确认边缘主机到消息缓冲节点的网络时延、丢包和重传指标是否回落。",
      },
      {
        id: "rb-004-step-02",
        title: "回看夜班补采任务是否仍在放大消息堆积",
        ownerHint: energyGatewayTeamLabels?.plantAppTeamName ?? "三厂设备保障组",
        status: "in_progress",
        description: "结合补采任务执行窗口和消息堆积情况，确认是否需要继续降低低优先级采集流量。",
      },
      {
        id: "rb-004-step-03",
        title: "确认共享平台消费延迟是否同步恢复",
        ownerHint: energyGatewayTeamLabels?.primaryTeamName ?? "网络基础设施组",
        status: "pending",
        description: "继续核对共享消息缓冲节点消费延迟和下游时序库写入速率，确认恢复趋势一致。",
      },
    ]),
    topology: buildAlertTopology(
      energyGatewayTopologyNodes.map((item, index) => ({
        id: `e${index + 1}`,
        resourceId: item.resourceId,
        name: item.name,
        type: item.type,
        status:
          item.type === "host"
            ? "critical"
            : item.type === "middleware" || item.type === "database"
              ? "warning"
              : "degraded",
        relationLabel: item.relationLabel,
      })),
    ),
    metrics: [
      { metric: "gateway_rtt_p95", value: "480 ms", baseline: "110 ms", trend: "抖动升高" },
      { metric: "buffer_consumer_lag", value: "14.8 s", baseline: "2.1 s", trend: "同步升高" },
      { metric: "backfill_queue_depth", value: "1820", baseline: "420", trend: "持续积压" },
    ],
    logs: [
      { id: "log-5", level: "WARN", timestamp: "17:02:12", message: "Energy gateway RTT to broker exceeded edge baseline on energy-gateway-01" },
    ],
    changes: [
      { id: "chg-4", title: "夜班能耗补采任务调高并发", owner: "冯工", happenedAt: "16:45", riskLevel: "medium" },
    ],
    evidence: buildAlertEvidence([
      { source: "IoT Webhook", summary: "三厂边缘网关 RTT 与消费堆积同时升高，满足链路抖动判定条件。" },
      { source: "CMDB", summary: `根资源匹配命中 ${energyGatewayResourceNames?.applicationHostName ?? "cmdb-host-003"}，并定位到同链路消息缓冲节点。` },
    ]),
    relatedMappingChanges: buildRelatedMappingChanges([
      {
        id: "mrh-005",
        ruleId: "map-rule-003",
        changedAt: "2026-04-14 16:56",
        actorDisplayName: "总部运维经理",
        action: "enabled",
        summary: "启用 IoT 网关链路路由规则，补充三厂能源采集链路识别。",
      },
    ], findAuditLogIdByHistoryId),
    auditClues: buildAuditClues([]),
    aiSuggestion: {
      rootCauseHint: "高概率为边缘网关链路抖动叠加补采任务并发升高导致消息堆积放大。",
      recommendedAction: "继续观察消息缓冲节点消费延迟，并在夜班补采窗口前保留备用链路。",
      confidence: "78%",
    },
  },
  "alert-005": {
    ...buildAlertDetailBase(alertSummaryById["alert-005"]),
    description: "共享平台消息缓冲节点消费延迟持续升高，已影响三厂能源采集补采和跨厂共享流量消费效率。",
    latestIncidentConclusion: {
      incidentId: "inc-3003",
      summary: "已扩容消费者并暂停低优先级补采流量，当前高峰消费延迟开始回落。",
      updatedAt: "2026-04-14 17:31",
    },
    recommendedRunbook: buildAlertRunbook([
      {
        id: "rb-005-step-01",
        title: "核对消费者堆积与分区负载",
        ownerHint: energyGatewayTeamLabels?.primaryTeamName ?? "网络基础设施组",
        status: "in_progress",
        description: "先确认消息缓冲节点的 consumer lag、分区热点和消费者重平衡情况。",
      },
      {
        id: "rb-005-step-02",
        title: "回看三厂补采与二厂查询高峰是否同时叠加",
        ownerHint: "总部值班经理",
        status: "ready",
        description: "结合三厂补采窗口和二厂追溯查询峰值，确认是否属于跨组织流量叠加导致的共享平台拥塞。",
      },
      {
        id: "rb-005-step-03",
        title: "确认时序库写入与消息恢复情况",
        ownerHint: energyGatewayTeamLabels?.databaseTeamName ?? "数据库平台组",
        status: "pending",
        description: "若消费延迟回落后写入仍不稳定，继续核对下游时序库写入限流与慢事务情况。",
      },
    ]),
    topology: buildAlertTopology([
      {
        id: "sp-1",
        resourceId: energyGatewayChain?.middlewareId,
        name: energyGatewayResourceNames?.middlewareName ?? "IoT 消息缓冲节点",
        type: "middleware",
        status: "critical",
        relationLabel: "depends_on",
      },
      {
        id: "sp-2",
        resourceId: energyGatewayChain?.databaseId,
        name: energyGatewayResourceNames?.databaseName ?? "能耗采集时序库主实例",
        type: "database",
        status: "warning",
        relationLabel: "depends_on",
      },
      {
        id: "sp-3",
        resourceId: energyGatewayChain?.applicationHostId,
        name: energyGatewayResourceNames?.applicationHostName ?? "三厂能源采集主机",
        type: "host",
        status: "warning",
        relationLabel: "served_by",
      },
    ]),
    metrics: [
      { metric: "consumer_lag_p95", value: "14.8 s", baseline: "2.1 s", trend: "持续升高" },
      { metric: "broker_cpu_usage", value: "92%", baseline: "48%", trend: "高位抖动" },
      { metric: "write_qps", value: "18k/s", baseline: "11k/s", trend: "持续高于共享平台上沿" },
    ],
    logs: [
      { id: "log-6", level: "WARN", timestamp: "17:17:34", message: "Broker consumer lag exceeded shared-platform critical threshold on MW-IOT-BUFFER-01" },
    ],
    changes: [
      { id: "chg-5", title: "共享平台消费者副本数扩容前参数调整", owner: "吴工", happenedAt: "16:58", riskLevel: "medium" },
      { id: "chg-6", title: "三厂补采任务并发提升", owner: "冯工", happenedAt: "16:45", riskLevel: "medium" },
    ],
    evidence: buildAlertEvidence([
      { source: "Shared Platform", summary: "消息缓冲节点 consumer lag 和 broker CPU 同时越过共享平台 critical 阈值。" },
      { source: "Cross Org Context", summary: "当前异常与三厂补采流量和跨厂共享服务消费高峰同步出现。" },
    ]),
    relatedMappingChanges: buildRelatedMappingChanges([
      {
        id: "mrh-006",
        ruleId: "route-rule-shared-platform-critical",
        changedAt: "2026-04-14 17:12",
        actorDisplayName: "总部运维经理",
        action: "enabled",
        summary: "新增共享平台 Critical 路由规则，承接消息缓冲节点高优告警。",
      },
    ], findAuditLogIdByHistoryId),
    auditClues: buildAuditClues([
      {
        auditLogId: "audit-006",
        action: "mapping.rule.enabled",
        happenedAt: "2026-04-14 17:12",
        detail: "启用共享平台 Critical 路由规则，后续相同高优事件将优先进入共享平台值班链路。",
      },
    ]),
    aiSuggestion: {
      rootCauseHint: "高概率为跨组织流量叠加和消费者热点分区共同导致共享消息缓冲节点消费堆积。",
      recommendedAction: "继续扩容消费者并校验热点分区，同时限制低优先级补采流量。",
      confidence: "81%",
    },
  },
});
