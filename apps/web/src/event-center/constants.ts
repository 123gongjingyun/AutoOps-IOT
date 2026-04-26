export const eventToAlertMap: Record<string, string> = {
  "evt-2001": "alert-001",
  "evt-2002": "alert-002",
  "evt-2003": "alert-001",
  "evt-2010": "alert-003",
};

export const eventToIncidentMap: Record<string, string> = {
  "evt-2002": "inc-3001",
  "evt-2003": "inc-3001",
};

export const eventToCmdbMap: Record<string, string> = {
  "evt-2001": "cmdb-host-001",
  "evt-2002": "cmdb-db-001",
  "evt-2003": "cmdb-biz-001",
  "evt-2010": "cmdb-host-002",
};

export const alertIdToTitleMap: Record<string, string> = {
  "alert-001": "MES 网关应用响应时间异常升高",
  "alert-002": "MES 交易库连接数逼近上限",
  "alert-003": "QMS 追溯应用批次查询延迟升高",
};

export const eventIdToTitleMap: Record<string, string> = {
  "evt-2001": "MES 网关应用响应时间异常升高",
  "evt-2002": "MES 交易库连接数逼近上限",
  "evt-2003": "MES 订单履约链路复合异常事件",
  "evt-2010": "QMS 追溯应用批次查询延迟升高",
};

export const eventToKnowledgeMap: Record<string, string> = {
  "evt-2000": "kb-hit-001",
  "evt-2001": "kb-hit-001",
  "evt-2002": "kb-hit-002",
  "evt-2003": "kb-hit-002",
  "evt-2010": "kb-hit-003",
};

export const eventSourceTone: Record<string, string> = {
  external_event: "badge-info",
  metric_derived_event: "badge-warning",
  compound_event: "badge-danger",
};

export const eventSourceLabel: Record<string, string> = {
  external_event: "原始接入事件",
  metric_derived_event: "指标派生事件",
  compound_event: "复合事件",
};

export type GovernanceSourceFilter = "all" | "external_event" | "metric_derived_event" | "compound_event";

export const governanceSourceWorkspace = [
  {
    key: "all" as const,
    title: "全部标准事件",
    detail: "先总览治理结果，再决定优先进入哪一类事件工作面。",
    nextAction: "适合班次交接或值班开始时先看全量。",
  },
  {
    key: "external_event" as const,
    title: "原始接入事件",
    detail: "直接由外部平台报送并完成标准化，重点核对接入字段与资源匹配是否可信。",
    nextAction: "先看 Raw Event 和映射规则，再决定是否升级。",
  },
  {
    key: "metric_derived_event" as const,
    title: "指标派生事件",
    detail: "由业务系统分层指标、动态基线和阈值分析产生，更适合回看指标链路与业务系统上下文。",
    nextAction: "先看智能指标洞察，再决定是否继续告警研判。",
  },
  {
    key: "compound_event" as const,
    title: "复合事件",
    detail: "由多源事件、指标信号和 CMDB 拓扑联合收敛，适合优先确认业务影响范围。",
    nextAction: "先看 CMDB 拓扑和 Incident 处置入口。",
  },
] as const;

export const governanceFlowCards = [
  {
    key: "raw",
    title: "原始事件入站",
    detail: "先核对报文是否写入成功、解析状态是否正常，以及接入源是否归属正确组织和团队。",
    to: "/events/raw",
    action: "进入原始事件",
  },
  {
    key: "rule",
    title: "映射规则命中",
    detail: "字段映射、资源匹配和团队路由在这一层完成，决定事件是否能进入标准模型和后续告警链路。",
    to: "/events/mapping",
    action: "查看映射规则",
  },
  {
    key: "debug",
    title: "调试回放解释",
    detail: "针对样本事件回放每一步解释结果，明确为什么会命中当前资源、团队和严重度。",
    to: "/events/debug",
    action: "进入调试回放",
  },
  {
    key: "canonical",
    title: "标准事件结果",
    detail: "确认标准事件标题、分类、资源域和主资源已成型，再决定是否进入智能告警研判。",
    to: "/events",
    action: "进入标准事件详情",
  },
] as const;
