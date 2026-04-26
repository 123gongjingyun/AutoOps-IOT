import type { MappingRuleSummary } from "@autoops-iot/shared";

export const mappingRuleTypeLabels: Record<MappingRuleSummary["ruleType"], string> = {
  field_mapping: "字段映射",
  resource_match: "资源匹配",
  route_assignment: "团队路由",
  event_correlation: "复合收敛",
};

export const mappingRuleTypeDescriptions: Record<MappingRuleSummary["ruleType"], string> = {
  field_mapping: "负责把外部字段归一到标准事件模型，是规则链的第一步。",
  resource_match: "负责把事件绑定到具体 CMDB 资源，是后续告警与拓扑联动的关键。",
  route_assignment: "负责把事件路由到正确团队和值班角色，决定后续工单和通知边界。",
  event_correlation: "负责把多源事件、指标信号和拓扑关系压缩为复合事件，是治理层进入高阶分析前的收敛步骤。",
};

export const mappingRuleActionHints: Record<MappingRuleSummary["ruleType"], string[]> = {
  field_mapping: [
    "先回到原始事件核对源字段是否稳定存在，再看是否需要增加字段兜底。",
    "若标准事件标题或严重度异常，优先检查这一层的字段归一表达式。",
  ],
  resource_match: [
    "若事件无法进入 CMDB 与拓扑，优先补稳定资产标识，不建议长期依赖模糊匹配。",
    "修改这一层后，应回到调试回放确认资源匹配置信度是否提升。",
  ],
  route_assignment: [
    "团队路由应同时考虑组织范围、资源域和值班角色，避免直接硬编码到个人。",
    "修改这一层后，要同步核对 Incident 指派组、通知目标和升级路径是否仍然成立。",
  ],
  event_correlation: [
    "复合收敛规则应同时验证时间窗、业务系统归属和拓扑闭合，不建议只靠单个阈值触发。",
    "修改这一层后，要回到调试回放确认复合事件是否仍能保留原始告警、工单和知识下钻入口。",
  ],
};

export const correlationRuleConfigMap = {
  "map-rule-004": {
    businessScope: "MES 订单履约系统",
    correlationWindow: "15 分钟",
    minimumSignals: "至少 3 个上游信号",
    topologyConstraint: "同业务系统链路且存在应用 -> 数据库依赖",
    requiredSignals: [
      "应用层延迟或错误率异常",
      "数据库连接压力或慢 SQL 信号",
      "业务系统层 KPI 偏移或积压量放大",
    ],
    preserveLinks: [
      "保留原始告警详情入口",
      "保留 Incident 升级入口",
      "保留知识命中与处置建议入口",
    ],
    suppressionPolicy: [
      "抑制同一时间窗内重复的单点应用高延迟事件",
      "将数据库侧高危信号并入复合事件摘要，不单独重复升级",
      "保留上游原始事件供审计和回放，不直接删除",
    ],
    escalationPolicy: [
      "若复合事件持续 2 个治理窗口，建议升级为 P1 Incident",
      "若业务 KPI 已影响订单履约，优先通知业务保障值班角色",
      "若数据库与应用组都已卷入，建议总部平台组介入协同",
    ],
  },
} as const;
