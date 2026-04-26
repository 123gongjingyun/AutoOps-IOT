import type {
  EventDetail,
  EventSummary,
  MappingDebugSample,
  MappingDebugTrace,
  MappingRuleHistoryEntry,
  MappingRuleSummary,
} from "@autoops-iot/shared";

export type TenantScopeId =
  | "hq_global"
  | "hq_only"
  | "plant_a"
  | "plant_b"
  | "plant_c"
  | "shared_platform";

export const fallbackMappingDebugSamples: MappingDebugSample[] = [
  {
    id: "sample-003",
    label: "MES 复合收敛样本",
    connectorName: "Prometheus + MES Webhook",
    sourceSystem: "mes-order-system",
    rawEventId: "raw-evt-1001 / raw-evt-1002",
    scenario: "应用延迟、数据库压力与业务系统层指标同时抬升，触发复合事件压缩",
  },
  {
    id: "sample-004",
    label: "QMS 查询延迟样本",
    connectorName: "Prometheus Alertmanager",
    sourceSystem: "qms-traceability",
    rawEventId: "raw-evt-1010",
    scenario: "QMS 追溯应用查询延迟持续升高，触发质量链路预警",
  },
];

export const fallbackMappingDerivedReplayMap: Record<string, NonNullable<MappingDebugTrace["derivedMetricReplay"]>> = {
  "sample-001": {
    businessSystemName: "MES 订单履约系统",
    eventSourceType: "metric_derived_event",
    sourceSummary: "这条事件先由业务系统分层指标模型识别，再经事件治理标准化后进入智能告警研判。",
    generatedAlertId: "alert-001",
    generatedAlertTitle: "MES 网关应用响应时间异常升高",
    steps: [
      { stage: "业务系统层", summary: "订单履约耗时连续 4 个周期高于班次基线，判定为业务链路前置信号。", status: "success" },
      { stage: "应用层", summary: "MES 网关 P95 响应时间持续抬升 27 分钟，形成应用侧高偏移。", status: "success" },
      { stage: "数据库层", summary: "交易库连接使用率逼近上沿，并与应用延迟形成同源抬升。", status: "warning" },
      { stage: "事件派生", summary: "平台将分层指标异常压缩为标准事件 evt-2001，再进入智能告警研判。", status: "info" },
    ],
    metricSignals: [
      { layer: "业务系统层", metric: "订单履约耗时", value: "1840 ms", baseline: "980 ms", trend: "连续 4 个周期高于班次上沿" },
      { layer: "应用层", metric: "P95 响应时间", value: "842 ms", baseline: "340 ms", trend: "持续抬升 27 分钟" },
      { layer: "数据库层", metric: "连接使用率", value: "91%", baseline: "62%", trend: "15 分钟快速拉升" },
    ],
  },
  "sample-002": {
    businessSystemName: "MES 订单履约系统",
    eventSourceType: "metric_derived_event",
    sourceSummary: "这条数据库事件来自业务系统链路中的数据库侧指标抬升，而不是单纯原始 webhook 翻译结果。",
    generatedAlertId: "alert-002",
    generatedAlertTitle: "MES 交易库连接数逼近上限",
    steps: [
      { stage: "业务系统层", summary: "订单积压量随交易链路响应抬升同步增加，说明已经出现业务影响。", status: "warning" },
      { stage: "应用层", summary: "连接池借用等待增加，说明数据库压力开始向应用侧放大。", status: "success" },
      { stage: "数据库层", summary: "连接使用率逼近上限，慢 SQL 与长事务成为重点嫌疑项。", status: "success" },
      { stage: "事件派生", summary: "系统将数据库侧异常提升为标准事件 evt-2002，进入后续告警与 Incident 联动。", status: "info" },
    ],
    metricSignals: [
      { layer: "业务系统层", metric: "订单积压量", value: "327 单", baseline: "86 单", trend: "随数据库压力同步增加" },
      { layer: "应用层", metric: "连接池借用等待", value: "1.9 s", baseline: "240 ms", trend: "受数据库侧压力放大" },
      { layer: "数据库层", metric: "连接使用率", value: "91%", baseline: "62%", trend: "逼近上限" },
    ],
  },
  "sample-004": {
    businessSystemName: "QMS 质量追溯系统",
    eventSourceType: "metric_derived_event",
    sourceSummary: "这条 QMS 事件来自质量追溯链路的动态基线预警，用于提前识别追溯查询性能劣化。",
    generatedAlertId: "alert-003",
    generatedAlertTitle: "QMS 追溯应用批次查询延迟升高",
    steps: [
      { stage: "业务系统层", summary: "批次追溯查询耗时连续 3 个周期高于班次上沿，开始影响质量复判效率。", status: "warning" },
      { stage: "应用层", summary: "QMS 应用主机 P95 响应时间与线程池等待持续抬升。", status: "success" },
      { stage: "数据库层", summary: "追溯库慢查询同步增加，说明下游查询放大已开始影响应用侧。", status: "warning" },
      { stage: "事件派生", summary: "平台将质量链路异常提升为标准事件 evt-2010，进入后续告警研判。", status: "info" },
    ],
    metricSignals: [
      { layer: "业务系统层", metric: "批次追溯查询耗时", value: "1260 ms", baseline: "420 ms", trend: "连续 3 个周期高于班次上沿" },
      { layer: "应用层", metric: "P95 响应时间", value: "710 ms", baseline: "260 ms", trend: "持续抬升 19 分钟" },
      { layer: "数据库层", metric: "慢查询数", value: "11/min", baseline: "2/min", trend: "同步增加" },
    ],
  },
};

export const fallbackCompoundReplayMap: Record<string, NonNullable<MappingDebugTrace["compoundReplay"]>> = {
  "sample-003": {
    businessSystemName: "MES 订单履约系统",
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
      { stage: "同业务系统归属", summary: "应用、数据库和业务 KPI 均已绑定到 MES 订单履约系统。", status: "success" },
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

export const fallbackMappingDebugTraceMap: Record<string, Partial<MappingDebugTrace>> = {
  "sample-003": {
    traceId: "trace-map-003",
    sampleId: "sample-003",
    sampleLabel: "MES 复合收敛样本",
    connectorName: "Prometheus + MES Webhook",
    rawEventId: "raw-evt-1001 / raw-evt-1002",
    matchedRules: ["map-rule-001", "map-rule-002", "map-rule-004", "route-rule-service-critical"],
    replaySteps: [
      { stage: "多源接入", summary: "Prometheus 与 MES Webhook 两路信号在同一业务系统时间窗内完成入站。", status: "success" },
      { stage: "标准化", summary: "应用延迟与数据库压力已分别标准化为可计算事件，并绑定业务系统上下文。", status: "success" },
      { stage: "拓扑关联", summary: "CMDB 拓扑确认网关应用和交易库位于同一 MES 订单履约链路。", status: "success" },
      { stage: "复合收敛", summary: "命中 map-rule-004，将多源异常压缩为复合事件 evt-2003。", status: "warning" },
    ],
    canonicalEvent: {
      eventId: "evt-2003",
      title: "MES 订单履约链路复合异常事件",
      severity: "critical",
      category: "service",
      resourceDomain: "service",
    },
    resourceMatch: {
      method: "businessSystemId + topology",
      confidence: 0.93,
      resourceId: "cmdb-biz-001",
      resourceName: "MES 订单履约系统",
    },
    routingResult: {
      supportGroup: "MES 平台组",
      assigneeHint: "值班负责人：刘工，数据库平台组并行协同",
    },
    relatedChanges: [
      {
        ruleId: "map-rule-004",
        historyId: "mrh-004",
        changedAt: "2026-04-14 16:18",
        summary: "新增 MES Compound Correlation，承接业务系统多源异常复合收敛。",
      },
      {
        ruleId: "map-rule-001",
        historyId: "mrh-001",
        changedAt: "2026-04-14 15:20",
        summary: "将 Prometheus hostname 映射规则优先级调整为 100。",
      },
    ],
  },
  "sample-004": {
    traceId: "trace-map-004",
    sampleId: "sample-004",
    sampleLabel: "QMS 查询延迟样本",
    connectorName: "Prometheus Alertmanager",
    rawEventId: "raw-evt-1010",
    matchedRules: ["map-rule-001", "route-rule-service-critical"],
    replaySteps: [
      { stage: "接入解析", summary: "已从 Prometheus 告警载荷提取 qms-trace-01、severity 和 service 标签。", status: "success" },
      { stage: "字段映射", summary: "命中 hostname 规则，将应用主机和严重度标准化为 service 域事件。", status: "success" },
      { stage: "资源匹配", summary: "通过 hostname 命中 QMS 追溯应用主机，置信度 0.94。", status: "success" },
      { stage: "责任路由", summary: "按服务域和组织范围路由到质量平台组。", status: "info" },
    ],
    canonicalEvent: {
      eventId: "evt-2010",
      title: "QMS 追溯应用批次查询延迟升高",
      severity: "high",
      category: "application",
      resourceDomain: "service",
    },
    resourceMatch: {
      method: "hostname",
      confidence: 0.94,
      resourceId: "cmdb-host-002",
      resourceName: "QMS 追溯应用主机",
    },
    routingResult: {
      supportGroup: "质量平台组",
      assigneeHint: "值班负责人：钱工",
    },
    relatedChanges: [
      {
        ruleId: "map-rule-001",
        historyId: "mrh-001",
        changedAt: "2026-04-14 15:20",
        summary: "将 Prometheus hostname 映射规则优先级调整为 100。",
      },
    ],
  },
};

export const fallbackMetricDerivedEvents: EventSummary[] = [
  {
    id: "evt-2000",
    rawEventId: "raw-evt-1003",
    title: "焊装产线 OPC 网关心跳抖动",
    severity: "medium",
    category: "network",
    resourceDomain: "ot_device",
    primaryResourceName: "焊装 OPC 边缘网关",
    eventSourceType: "external_event",
    sourceLabel: "事件接入治理",
    businessSystemName: "焊装产线设备链路",
  },
  {
    id: "evt-2001",
    rawEventId: "raw-evt-1001",
    title: "MES 网关应用响应时间异常升高",
    severity: "critical",
    category: "application",
    resourceDomain: "service",
    primaryResourceName: "MES 网关应用主机",
    eventSourceType: "metric_derived_event",
    sourceLabel: "智能指标洞察",
    businessSystemName: "MES 订单履约系统",
  },
  {
    id: "evt-2002",
    rawEventId: "raw-evt-1002",
    title: "MES 交易库连接数逼近上限",
    severity: "high",
    category: "database",
    resourceDomain: "database",
    primaryResourceName: "MES 交易库主实例",
    eventSourceType: "metric_derived_event",
    sourceLabel: "智能指标洞察",
    businessSystemName: "MES 订单履约系统",
  },
  {
    id: "evt-2003",
    rawEventId: "raw-evt-1002",
    title: "MES 订单履约链路复合异常事件",
    severity: "critical",
    category: "service",
    resourceDomain: "service",
    primaryResourceName: "MES 订单履约系统",
    eventSourceType: "compound_event",
    sourceLabel: "事件接入治理",
    businessSystemName: "MES 订单履约系统",
  },
  {
    id: "evt-2010",
    rawEventId: "raw-evt-1010",
    title: "QMS 追溯应用批次查询延迟升高",
    severity: "high",
    category: "application",
    resourceDomain: "service",
    primaryResourceName: "QMS 追溯应用主机",
    eventSourceType: "metric_derived_event",
    sourceLabel: "智能指标洞察",
    businessSystemName: "QMS 质量追溯系统",
  },
];

export const fallbackMetricDerivedEventDetails: Record<string, EventDetail> = {
  "evt-2000": {
    ...fallbackMetricDerivedEvents[0],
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
    evidence: [
      { source: "Raw Event", summary: "接收自一厂 MES Webhook，来自焊装 OPC 边缘网关心跳检测。" },
      { source: "Mapping", summary: "命中 assetCode 资源匹配规则，标准化为 OT 设备域接入事件。" },
      { source: "Governance", summary: "当前保持为原始接入事件，尚未触发指标派生或复合收敛。" },
    ],
  },
  "evt-2001": {
    ...fallbackMetricDerivedEvents[1],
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
    evidence: [
      { source: "Raw Event", summary: "接收自 Prometheus Alertmanager，labels.instance=mes-gateway-01" },
      { source: "Mapping", summary: "命中 hostname 映射规则并标准化为 application / service 域事件" },
      { source: "Metric Derived", summary: "订单履约耗时、应用响应时间和数据库连接使用率连续超过班次动态基线后生成预警事件。" },
    ],
    derivedFromMetric: {
      businessSystemName: "MES 订单履约系统",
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
    ...fallbackMetricDerivedEvents[2],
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
    evidence: [
      { source: "Raw Event", summary: "接收自 MES Webhook，assetCode=DB-MES-PRIMARY" },
      { source: "Mapping", summary: "命中 assetCode 资源匹配规则并路由到数据库平台组" },
      { source: "Metric Derived", summary: "数据库连接使用率与订单积压量连续突破动态阈值，已判定为业务系统链路中的数据库侧派生事件。" },
    ],
    derivedFromMetric: {
      businessSystemName: "MES 订单履约系统",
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
    ...fallbackMetricDerivedEvents[3],
    fingerprint: "mes-order-system|compound|app-db-topology|critical",
    matchedRules: ["map-rule-001", "map-rule-002", "route-rule-service-critical"],
    governanceContext: {
      stageLabel: "复合收敛事件",
      sourceSummary: "这条事件不是单一采集告警，而是治理层把应用、数据库与业务系统层异常在时间窗和拓扑上完成复合收敛后的结果。",
      nextAction: "优先确认上游信号是否齐全、拓扑依赖是否仍成立，再决定是否继续升级跨团队 Incident。",
    },
    resourceMatch: {
      method: "businessSystemId + topology",
      confidence: 0.93,
    },
    evidence: [
      { source: "Upstream Signals", summary: "MES 网关应用延迟、交易库连接压力和订单履约耗时在 15 分钟时间窗内同时抬升。" },
      { source: "Topology", summary: "CMDB 关系确认网关应用与交易库位于同一 MES 订单履约链路。" },
      { source: "Governance", summary: "命中复合收敛策略后压缩为一条复合事件，并保留告警、工单和知识入口。" },
    ],
  },
  "evt-2010": {
    ...fallbackMetricDerivedEvents[4],
    fingerprint: "qms-traceability|qms-trace-01|query_latency|high",
    matchedRules: ["map-rule-001", "route-rule-service-critical"],
    governanceContext: {
      stageLabel: "指标派生事件",
      sourceSummary: "由质量追溯链路的动态基线模型先识别查询延迟异常，再进入事件治理链路做标准化和路由。",
      nextAction: "优先确认批次追溯查询、应用主机和追溯库是否为同源抬升，再判断是否需要进入告警放大。",
    },
    resourceMatch: {
      method: "hostname",
      confidence: 0.94,
    },
    evidence: [
      { source: "Raw Event", summary: "接收自 Prometheus Alertmanager，labels.instance=qms-trace-01" },
      { source: "Mapping", summary: "命中 hostname 归一规则，绑定到 QMS 追溯应用主机。" },
      { source: "Metric Derived", summary: "批次查询耗时、应用响应时间和慢查询数连续偏离质量班次基线后生成预警事件。" },
    ],
    derivedFromMetric: {
      businessSystemName: "QMS 质量追溯系统",
      generatedAlertId: "alert-003",
      generatedAlertTitle: "QMS 追溯应用批次查询延迟升高",
      metricSignals: [
        { layer: "业务系统层", metric: "批次追溯查询耗时", value: "1260 ms", baseline: "420 ms", trend: "连续 3 个周期高于班次上沿" },
        { layer: "应用层", metric: "P95 响应时间", value: "710 ms", baseline: "260 ms", trend: "持续抬升 19 分钟" },
        { layer: "数据库层", metric: "慢查询数", value: "11/min", baseline: "2/min", trend: "同步增加" },
      ],
    },
  },
};

export const fallbackRouteRule: MappingRuleSummary = {
  id: "map-rule-003",
  profileName: "Critical Service Route",
  ruleType: "route_assignment",
  priority: 160,
  matchExpr: "severity=critical + resourceDomain=service + orgScope=plant-a",
  transformExpr: "route to MES 平台组 + oncall 刘工 + incident bridge",
  enabled: true,
};

export const fallbackCompoundRule: MappingRuleSummary = {
  id: "map-rule-004",
  profileName: "MES Compound Correlation",
  ruleType: "event_correlation",
  priority: 220,
  matchExpr: "businessSystem=mes-order-system + app_latency + db_pressure + topology_same_chain",
  transformExpr: "compress to compound event + keep alert/incident drill-down",
  enabled: true,
};

export const fallbackRouteRuleHistory: MappingRuleHistoryEntry = {
  id: "mrh-003",
  ruleId: "map-rule-003",
  changedAt: "2026-04-14 16:02",
  actorDisplayName: "总部运维经理",
  action: "created",
  summary: "新增 Critical Service Route，承接一厂 service critical 事件到 MES 平台组。",
};

export const fallbackCompoundRuleHistory: MappingRuleHistoryEntry = {
  id: "mrh-004",
  ruleId: "map-rule-004",
  changedAt: "2026-04-14 16:18",
  actorDisplayName: "总部运维经理",
  action: "created",
  summary: "新增 MES Compound Correlation，承接业务系统多源异常复合收敛。",
};

export const mappingRuleToSampleMap: Record<string, string> = {
  "map-rule-001": "sample-001",
  "map-rule-002": "sample-002",
  "map-rule-003": "sample-001",
  "map-rule-004": "sample-003",
};

const mappingSampleScopeMatrix: Record<string, TenantScopeId[]> = {
  "sample-001": ["hq_global", "hq_only", "plant_a"],
  "sample-002": ["hq_global", "hq_only", "plant_a"],
  "sample-003": ["hq_global", "hq_only", "plant_a"],
  "sample-004": ["hq_global", "hq_only", "plant_b"],
};

export const isMappingSampleVisibleInTenantScope = (sampleId: string, tenantScopeId?: TenantScopeId) => {
  if (!tenantScopeId || tenantScopeId === "hq_global") {
    return true;
  }

  return (mappingSampleScopeMatrix[sampleId] ?? []).includes(tenantScopeId);
};

export const isMappingRuleVisibleInTenantScope = (ruleId: string, tenantScopeId?: TenantScopeId) =>
  isMappingSampleVisibleInTenantScope(mappingRuleToSampleMap[ruleId] ?? "", tenantScopeId);
