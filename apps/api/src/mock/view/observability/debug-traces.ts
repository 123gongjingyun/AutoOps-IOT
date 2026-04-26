import type {
  MappingDebugTrace,
  MappingRuleHistoryEntry,
} from "@autoops-iot/shared";

import {
  getBusinessChainById,
  getBusinessChainResourceNames,
  getBusinessChainTeamLabels,
} from "../../core/business-chains.js";
import { buildDefaultMappingDebugTrace, buildRelatedMappingChanges } from "./builders.js";

const mesOrderChain = getBusinessChainById("chain-mes-order-001");
const mesOrderResourceNames = getBusinessChainResourceNames("chain-mes-order-001");
const mesOrderTeamLabels = getBusinessChainTeamLabels("chain-mes-order-001");
const qmsTraceChain = getBusinessChainById("chain-qms-trace-001");
const qmsTraceResourceNames = getBusinessChainResourceNames("chain-qms-trace-001");
const qmsTraceTeamLabels = getBusinessChainTeamLabels("chain-qms-trace-001");

export const buildMappingDebugTraceBySample = (
  sampleId: string | undefined,
  getMappingRuleHistory: (ruleId?: string) => MappingRuleHistoryEntry[],
  findAuditLogIdByHistoryId: (historyId: string) => string | undefined,
  buildResourceMatchById: (method: string, confidence: number, resourceId: string) => {
    method: string;
    confidence: number;
    resourceId: string;
    resourceName: string;
  },
): MappingDebugTrace => {
  if (sampleId === "sample-004") {
    const relatedChanges = getMappingRuleHistory("map-rule-001").slice(0, 2);
    return {
      traceId: "trace-map-004",
      sampleId: "sample-004",
      sampleLabel: "QMS 查询延迟样本",
      connectorName: "Prometheus Alertmanager",
      rawEventId: "raw-evt-1010",
      matchedRules: ["map-rule-001", "route-rule-service-critical"],
      replaySteps: [
        {
          stage: "接入解析",
          summary: "已从 Prometheus 告警载荷提取 qms-trace-01、severity 和 service 标签。",
          status: "success",
        },
        {
          stage: "字段映射",
          summary: "命中 hostname 规则，将应用主机和严重度标准化为 service 域事件。",
          status: "success",
        },
        {
          stage: "资源匹配",
          summary: `通过 hostname 命中 ${qmsTraceResourceNames?.applicationHostName ?? "QMS 追溯应用主机"}，置信度 0.94。`,
          status: "success",
        },
        {
          stage: "责任路由",
          summary: `按服务域和组织范围路由到 ${qmsTraceTeamLabels?.primaryTeamName ?? "质量平台组"}。`,
          status: "info",
        },
      ],
      relatedChanges: buildRelatedMappingChanges(relatedChanges, findAuditLogIdByHistoryId),
      canonicalEvent: {
        eventId: "evt-2010",
        title: "QMS 追溯应用批次查询延迟升高",
        severity: "high",
        category: "application",
        resourceDomain: "service",
      },
      resourceMatch: buildResourceMatchById("hostname", 0.94, "cmdb-host-002"),
      routingResult: {
        supportGroup: qmsTraceTeamLabels?.primaryTeamName ?? "质量平台组",
        assigneeHint: `值班负责人：${qmsTraceTeamLabels?.primaryOncallDisplayName ?? "钱工"}`,
      },
      derivedMetricReplay: {
        businessSystemName: qmsTraceChain?.name ?? "QMS 质量追溯系统",
        eventSourceType: "metric_derived_event",
        sourceSummary: "这条 QMS 事件来自质量追溯链路的动态基线预警，用于提前识别追溯查询性能劣化。",
        generatedAlertId: "alert-003",
        generatedAlertTitle: "QMS 追溯应用批次查询延迟升高",
        steps: [
          {
            stage: "业务系统层",
            summary: "批次追溯查询耗时连续 3 个周期高于班次上沿，开始影响质量复判效率。",
            status: "warning",
          },
          {
            stage: "应用层",
            summary: "QMS 应用主机 P95 响应时间与线程池等待持续抬升。",
            status: "success",
          },
          {
            stage: "数据库层",
            summary: "追溯库慢查询同步增加，说明下游查询放大已开始影响应用侧。",
            status: "warning",
          },
          {
            stage: "事件派生",
            summary: "平台将质量链路异常提升为标准事件 evt-2010，进入后续告警研判。",
            status: "info",
          },
        ],
        metricSignals: [
          { layer: "业务系统层", metric: "批次追溯查询耗时", value: "1260 ms", baseline: "420 ms", trend: "连续 3 个周期高于班次上沿" },
          { layer: "应用层", metric: "P95 响应时间", value: "710 ms", baseline: "260 ms", trend: "持续抬升 19 分钟" },
          { layer: "数据库层", metric: "慢查询数", value: "11/min", baseline: "2/min", trend: "同步增加" },
        ],
      },
    };
  }

  if (sampleId === "sample-003") {
    const relatedChanges = [
      ...getMappingRuleHistory("map-rule-004").slice(0, 1),
      ...getMappingRuleHistory("map-rule-001").slice(0, 1),
      ...getMappingRuleHistory("map-rule-002").slice(0, 1),
    ];
    return {
      traceId: "trace-map-003",
      sampleId: "sample-003",
      sampleLabel: "MES 复合收敛样本",
      connectorName: "Prometheus + MES Webhook",
      rawEventId: "raw-evt-1001 / raw-evt-1002",
      matchedRules: ["map-rule-001", "map-rule-002", "map-rule-004", "route-rule-service-critical"],
      replaySteps: [
        {
          stage: "多源接入",
          summary: "Prometheus 与 MES Webhook 两路信号在同一业务系统时间窗内完成入站。",
          status: "success",
        },
        {
          stage: "标准化",
          summary: "应用延迟与数据库压力已分别标准化为可计算事件，并绑定业务系统上下文。",
          status: "success",
        },
        {
          stage: "拓扑关联",
          summary: "CMDB 拓扑确认网关应用和交易库位于同一 MES 订单履约链路。",
          status: "success",
        },
        {
          stage: "复合收敛",
          summary: "命中 map-rule-004，将多源异常压缩为复合事件 evt-2003。",
          status: "warning",
        },
      ],
      relatedChanges: buildRelatedMappingChanges(relatedChanges, findAuditLogIdByHistoryId),
      canonicalEvent: {
        eventId: "evt-2003",
        title: "MES 订单履约链路复合异常事件",
        severity: "critical",
        category: "service",
        resourceDomain: "service",
      },
      resourceMatch: buildResourceMatchById("businessSystemId + topology", 0.93, "cmdb-biz-001"),
      routingResult: {
        supportGroup: mesOrderTeamLabels?.primaryTeamName ?? "MES 平台组",
        assigneeHint: `值班负责人：${mesOrderTeamLabels?.primaryOncallDisplayName ?? "刘工"}，${mesOrderTeamLabels?.databaseTeamName ?? "数据库平台组"}并行协同`,
      },
      compoundReplay: {
        businessSystemName: mesOrderChain?.name ?? "MES 订单履约系统",
        eventSourceType: "compound_event",
        sourceSummary: "这条复合事件并不是新的单一告警，而是平台将应用、数据库和业务系统层异常在拓扑与时间窗内收敛后的治理结果。",
        generatedEventId: "evt-2003",
        generatedEventTitle: "MES 订单履约链路复合异常事件",
        upstreamSignals: [
          { source: "应用侧", summary: "MES 网关 P95 响应时间持续 27 分钟高于动态基线。", status: "success" },
          { source: "数据库侧", summary: "MES 交易库连接使用率逼近上限，应用借用等待同步抬升。", status: "warning" },
          { source: "业务系统层", summary: "订单履约耗时与订单积压量同时扩大，已出现业务影响。", status: "warning" },
        ],
        correlationSteps: [
          { stage: "同业务系统归属", summary: `应用、数据库和业务 KPI 均已绑定到 ${mesOrderResourceNames?.businessSystemName ?? "MES 订单履约系统"}。`, status: "success" },
          { stage: "同时间窗收敛", summary: "三类信号在 15 分钟治理窗口内连续出现，满足复合收敛条件。", status: "success" },
          { stage: "拓扑闭合", summary: "CMDB 关系确认网关应用到交易库存在稳定上下游依赖，不是孤立异常。", status: "success" },
          { stage: "生成复合事件", summary: "平台压缩为 evt-2003，并保留原告警、工单和知识下钻入口。", status: "info" },
        ],
        downstreamLinks: [
          { label: "CMDB 拓扑影响", targetType: "cmdb", targetId: "cmdb-biz-001" },
          { label: "智能告警研判", targetType: "alert", targetId: "alert-001" },
          { label: "工单处置中心", targetType: "incident", targetId: "inc-3001" },
          { label: "知识命中", targetType: "knowledge", targetId: "kb-hit-002" },
        ],
      },
    };
  }

  if (sampleId === "sample-002") {
    const relatedChanges = getMappingRuleHistory("map-rule-002").slice(0, 2);
    return {
      traceId: "trace-map-002",
      sampleId: "sample-002",
      sampleLabel: "MES 数据库连接告警",
      connectorName: "MES Webhook",
      rawEventId: "raw-evt-1002",
      matchedRules: ["map-rule-002", "route-rule-db-high"],
      replaySteps: [
        {
          stage: "接入解析",
          summary: "已从 MES Webhook 载荷提取 assetCode、dbCluster、activeConnections。",
          status: "success",
        },
        {
          stage: "字段映射",
          summary: "命中 map-rule-002，将 assetCode 映射到 CMDB 实例编码。",
          status: "success",
        },
        {
          stage: "资源匹配",
          summary: `通过 assetCode 命中 ${mesOrderResourceNames?.databaseName ?? "MES 交易库主实例"}，置信度 0.91。`,
          status: "success",
        },
        {
          stage: "责任路由",
          summary: `按数据库域和组织范围路由到 ${mesOrderTeamLabels?.databaseTeamName ?? "数据库平台组"}。`,
          status: "info",
        },
      ],
      relatedChanges: buildRelatedMappingChanges(relatedChanges, findAuditLogIdByHistoryId),
      canonicalEvent: {
        eventId: "evt-2002",
        title: "MES 交易库连接数逼近上限",
        severity: "high",
        category: "database",
        resourceDomain: "database",
      },
      resourceMatch: buildResourceMatchById("assetCode", 0.91, "cmdb-db-001"),
      routingResult: {
        supportGroup: mesOrderTeamLabels?.databaseTeamName ?? "数据库平台组",
        assigneeHint: `值班负责人：${mesOrderTeamLabels?.databaseOncallDisplayName ?? "赵工"}`,
      },
      derivedMetricReplay: {
        businessSystemName: mesOrderChain?.name ?? "MES 订单履约系统",
        eventSourceType: "metric_derived_event",
        sourceSummary: "这条数据库事件来自业务系统链路中的数据库侧指标抬升，而不是单纯原始 webhook 翻译结果。",
        generatedAlertId: "alert-002",
        generatedAlertTitle: "MES 交易库连接数逼近上限",
        steps: [
          {
            stage: "业务系统层",
            summary: "订单积压量随交易链路响应抬升同步增加，说明已经出现业务影响。",
            status: "warning",
          },
          {
            stage: "应用层",
            summary: "连接池借用等待增加，说明数据库压力开始向应用侧放大。",
            status: "success",
          },
          {
            stage: "数据库层",
            summary: "连接使用率逼近上限，慢 SQL 与长事务成为重点嫌疑项。",
            status: "success",
          },
          {
            stage: "事件派生",
            summary: "系统将数据库侧异常提升为标准事件 evt-2002，进入后续告警与 Incident 联动。",
            status: "info",
          },
        ],
        metricSignals: [
          { layer: "业务系统层", metric: "订单积压量", value: "327 单", baseline: "86 单", trend: "随数据库压力同步增加" },
          { layer: "应用层", metric: "连接池借用等待", value: "1.9 s", baseline: "240 ms", trend: "受数据库侧压力放大" },
          { layer: "数据库层", metric: "连接使用率", value: "91%", baseline: "62%", trend: "逼近上限" },
        ],
      },
    };
  }

  const relatedChanges = getMappingRuleHistory("map-rule-001").slice(0, 2);
  return {
    ...buildDefaultMappingDebugTrace(buildResourceMatchById),
    relatedChanges: buildRelatedMappingChanges(relatedChanges, findAuditLogIdByHistoryId),
  };
};
