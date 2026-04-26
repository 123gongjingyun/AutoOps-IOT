export const metricHeadlineCards = [
  {
    label: "动态基线监测",
    value: "18 组",
    detail: "覆盖应用、数据库、网络、OT 设备四类关键指标，并已接入动态基线带。",
  },
  {
    label: "异常偏移指标",
    value: "4 项",
    detail: "当前有 4 项指标持续偏离动态基线，已进入优先观察队列。",
  },
  {
    label: "前置预警信号",
    value: "2 组",
    detail: "发现两组波动先于告警出现，适合在告警形成前提前介入。",
  },
] as const;

export const metricSignalItems = [
  {
    name: "MES 网关 P95 响应时间",
    current: "842 ms",
    baseline: "340 ms",
    trend: "持续抬升 27 分钟",
    insight: "已明显高于业务高峰基线，疑似受下游连接池争抢影响。",
    anomalyLevel: "高偏移",
    resource: "MES 网关应用主机",
    relatedAlert: "alert-001",
    unit: "ms",
    points: [312, 326, 338, 352, 401, 468, 533, 612, 694, 742, 801, 842],
    baselineUpper: [360, 362, 365, 370, 374, 378, 382, 388, 392, 398, 404, 410],
    baselineLower: [300, 302, 305, 308, 311, 314, 317, 321, 325, 328, 332, 336],
  },
  {
    name: "MES 交易库连接使用率",
    current: "91%",
    baseline: "62%",
    trend: "15 分钟内快速拉升",
    insight: "连接使用率接近阈值，后续极易演化为数据库可用性告警。",
    anomalyLevel: "需盯防",
    resource: "MES 交易库主实例",
    relatedAlert: "alert-002",
    unit: "%",
    points: [58, 59, 60, 61, 62, 65, 69, 74, 79, 84, 88, 91],
    baselineUpper: [64, 64, 65, 65, 66, 66, 67, 67, 68, 68, 69, 69],
    baselineLower: [56, 56, 57, 57, 58, 58, 59, 59, 60, 60, 61, 61],
  },
  {
    name: "产线核心交换机接口丢包",
    current: "1.8%",
    baseline: "0.2%",
    trend: "短时脉冲式波动",
    insight: "网络层已有前置信号，但尚未形成集中告警，需要持续盯防。",
    anomalyLevel: "脉冲波动",
    resource: "一厂边缘交换机",
    relatedAlert: "未触发",
    unit: "%",
    points: [0.1, 0.1, 0.2, 0.2, 0.4, 0.3, 0.2, 0.6, 1.1, 0.4, 1.5, 1.8],
    baselineUpper: [0.22, 0.22, 0.23, 0.23, 0.24, 0.24, 0.25, 0.25, 0.26, 0.26, 0.27, 0.27],
    baselineLower: [0.05, 0.05, 0.06, 0.06, 0.06, 0.06, 0.07, 0.07, 0.07, 0.07, 0.08, 0.08],
  },
] as const;

export const metricWatchSections = [
  {
    title: "AI 解读",
    items: [
      "数据库连接池使用率与响应时间同步上升，已形成明显耦合，优先怀疑下游连接争抢。",
      "夜班切换后 OT 设备心跳抖动增加，需观察是否与边缘网关负载升高有关。",
      "共享服务接口错误率短时上冲，但仍未越过告警阈值，适合在指标层提前介入。",
    ],
  },
  {
    title: "优先观察",
    items: [
      "重点看先于告警出现的指标波动，而不是只等事件触发。",
      "优先定位与当前高优告警同资源、同链路、同责任域的指标组。",
      "先确认指标口径、采样周期和动态基线可信，再判断是否需要升级为告警。",
    ],
  },
] as const;

export const metricBusinessSystems = [
  {
    id: "mes-order-system",
    name: "MES 订单履约系统",
    orgName: "汽车集团 / 一厂",
    healthStatus: "预警中",
    summary:
      "模拟一个从业务系统到应用、数据库、中间件、主机层的完整链路，用于表达核心业务指标如何绑定 CMDB，并在 AI 基线分析后形成前置预警。",
    aiDecision:
      "订单履约链路的吞吐与响应时间已连续偏离班次基线，且数据库连接使用率、消息堆积和主机负载同步抬升，当前应认定为“业务系统级前置风险”。",
    generatedAlertId: "alert-001",
    generatedEventId: "evt-2001",
    rootResourceId: "cmdb-host-001",
    layers: [
      {
        layer: "业务系统层",
        name: "MES 订单履约系统",
        relation: "核心业务系统",
        metrics: "订单确认成功率 / 履约耗时 / 工单积压量",
        ownerTeam: "一厂应用保障组",
      },
      {
        layer: "应用层",
        name: "MES 网关应用",
        relation: "承接订单入口与接口编排",
        metrics: "P95 响应时间 / 错误率 / JVM 堆使用率",
        ownerTeam: "一厂应用保障组",
      },
      {
        layer: "中间件层",
        name: "订单消息总线",
        relation: "异步流转与缓冲",
        metrics: "消费滞后 / Topic 堆积 / 失败重试",
        ownerTeam: "总部中间件平台组",
      },
      {
        layer: "数据库层",
        name: "MES 交易库主实例",
        relation: "订单主数据与交易写入",
        metrics: "连接使用率 / 慢 SQL / Buffer 命中率",
        ownerTeam: "数据库平台组",
      },
      {
        layer: "主机层",
        name: "MES 网关应用主机",
        relation: "应用计算节点",
        metrics: "CPU 使用率 / Load / 网络重传",
        ownerTeam: "总部基础设施组",
      },
    ],
    metricBindings: [
      {
        metric: "订单履约耗时",
        source: "业务 KPI 采集任务",
        bindMode: "按 businessSystemId 绑定业务系统层",
        cmdbModel: "业务系统 / 应用服务",
        scope: "MES 订单履约系统",
        aiPolicy: "班次基线 + 节拍动态阈值",
        alertPolicy: "连续 3 个周期偏离上沿则生成预警事件",
      },
      {
        metric: "MES 网关 P95 响应时间",
        source: "Prometheus Alertmanager",
        bindMode: "按 hostname + serviceName 自动匹配",
        cmdbModel: "应用服务 / 主机",
        scope: "MES 网关应用 / MES 网关应用主机",
        aiPolicy: "高峰时段自适应基线",
        alertPolicy: "超过上沿 20% 且持续 15 分钟则进入告警研判",
      },
      {
        metric: "订单消息堆积量",
        source: "Kafka Exporter",
        bindMode: "按 middlewareCluster 标签映射",
        cmdbModel: "中间件集群",
        scope: "订单消息总线",
        aiPolicy: "节拍波动带宽 + 同环节对比",
        alertPolicy: "与响应时间同步抬升时提升为复合预警",
      },
      {
        metric: "MES 交易库连接使用率",
        source: "DB 监控代理",
        bindMode: "按 assetCode -> cmdb.code",
        cmdbModel: "数据库实例",
        scope: "MES 交易库主实例",
        aiPolicy: "昼夜双基线 + 慢 SQL 校验",
        alertPolicy: "达到 90% 且慢 SQL 抬升则生成数据库侧关联告警",
      },
    ],
    earlyWarnings: [
      "11:05 订单履约耗时超过班次上沿 18%，暂未形成正式告警。",
      "11:12 网关 P95 响应时间与消息堆积同步上升，AI 提示存在链路级拥塞风险。",
      "11:18 数据库连接使用率超过动态上沿并持续 3 个周期，平台生成前置预警事件。",
      "11:24 预警事件进入事件接入治理并命中智能告警研判，形成当前 alert-001。",
    ],
  },
  {
    id: "qms-traceability",
    name: "QMS 质量追溯系统",
    orgName: "汽车集团 / 二厂",
    healthStatus: "预警中",
    summary:
      "模拟一个从质量追溯业务系统到应用、数据库、缓存与批量任务的完整链路，用于表达第二条业务链如何复用同一套 CMDB、指标建模和智能预警结构。",
    aiDecision:
      "质量追溯链路的查询耗时、应用响应时间与数据库慢查询同步抬升，当前应认定为“质量追溯业务链前置风险”，适合先在指标层和查询链路层面介入。",
    generatedAlertId: "alert-003",
    generatedEventId: "evt-2010",
    rootResourceId: "cmdb-host-002",
    layers: [
      {
        layer: "业务系统层",
        name: "QMS 质量追溯系统",
        relation: "核心质量业务系统",
        metrics: "批次追溯查询耗时 / 复判积压量 / 查询成功率",
        ownerTeam: "二厂质量保障组",
      },
      {
        layer: "应用层",
        name: "QMS 追溯应用",
        relation: "承接批次查询与质量复判入口",
        metrics: "P95 响应时间 / 线程池等待 / 缓存命中率",
        ownerTeam: "质量平台组",
      },
      {
        layer: "缓存层",
        name: "追溯查询缓存节点",
        relation: "热点查询加速",
        metrics: "缓存命中率 / 回源比例 / Key 失效率",
        ownerTeam: "质量平台组",
      },
      {
        layer: "数据库层",
        name: "QMS 追溯库主实例",
        relation: "追溯明细与质检结果读写",
        metrics: "慢查询 / 索引命中率 / 活跃连接数",
        ownerTeam: "数据库平台组",
      },
      {
        layer: "主机层",
        name: "QMS 追溯应用主机",
        relation: "应用计算节点",
        metrics: "CPU 使用率 / Load / 网络重传",
        ownerTeam: "总部基础设施组",
      },
    ],
    metricBindings: [
      {
        metric: "批次追溯查询耗时",
        source: "业务 KPI 采集任务",
        bindMode: "按 businessSystemId 绑定业务系统层",
        cmdbModel: "业务系统 / 应用服务",
        scope: "QMS 质量追溯系统",
        aiPolicy: "班次基线 + 复判窗口动态阈值",
        alertPolicy: "连续 3 个周期偏离上沿则生成预警事件",
      },
      {
        metric: "QMS 追溯应用 P95 响应时间",
        source: "Prometheus Alertmanager",
        bindMode: "按 hostname + serviceName 自动匹配",
        cmdbModel: "应用服务 / 主机",
        scope: "QMS 追溯应用 / QMS 追溯应用主机",
        aiPolicy: "白班查询高峰自适应基线",
        alertPolicy: "超过上沿 20% 且持续 15 分钟则进入告警研判",
      },
      {
        metric: "QMS 追溯库慢查询数",
        source: "PostgreSQL Exporter",
        bindMode: "按 assetCode + cluster 标签映射",
        cmdbModel: "数据库",
        scope: "QMS 追溯库主实例",
        aiPolicy: "滑动窗口趋势识别",
        alertPolicy: "与应用侧延迟同窗抬升时提高风险等级",
      },
    ],
    timeline: [
      "16:12 质量复判窗口开始，批次追溯查询量持续高于日常白班水平。",
      "16:24 应用层 P95 响应时间开始连续突破动态基线带。",
      "16:31 追溯库慢查询数与缓存命中下降同步扩大。",
      "16:40 预警事件进入事件接入治理并命中智能告警研判，形成当前 alert-003。",
    ],
    earlyWarnings: [
      "批次追溯查询耗时先于正式告警 12 分钟抬升，适合在业务系统层提前介入。",
      "应用缓存命中率下降与线程池等待增加同步出现，说明热点查询开始绕过缓存。",
      "追溯库慢查询虽未独立触发正式告警，但已与应用时延形成同源抬升。",
    ],
  },
] as const;

export const metricAlertContextMap: Record<
  string,
  {
    systemId: string;
    mode: "metric_derived_alert" | "external_alert";
    message: string;
    prompt: string;
  }
> = {
  "alert-001": {
    systemId: "mes-order-system",
    mode: "metric_derived_alert",
    message: "当前告警来自 MES 订单履约系统的指标前置信号链路，已由 AI 基线分析转化为正式研判事件。",
    prompt: "建议先查看业务系统层到数据库层的分层指标与动态阈值，再判断是否继续扩大处置范围。",
  },
  "alert-002": {
    systemId: "mes-order-system",
    mode: "metric_derived_alert",
    message: "当前数据库告警与 MES 订单履约系统的链路指标异常直接相关，属于业务系统分层模型中的数据库侧派生事件。",
    prompt: "建议重点看数据库连接使用率、订单消息堆积和网关响应时间是否形成同源抬升。",
  },
  "alert-003": {
    systemId: "qms-traceability",
    mode: "metric_derived_alert",
    message: "当前告警来自 QMS 质量追溯系统的指标前置信号链路，已由 AI 基线分析转化为正式研判事件。",
    prompt: "建议先查看质量追溯查询耗时、应用线程池和追溯库慢查询是否形成同源抬升。",
  },
};

export const metricAlertEvidenceMap: Record<
  string,
  Array<{
    layer: string;
    name: string;
    signal: string;
    value: string;
    baseline: string;
    trend: string;
    summary: string;
    resourceId?: string;
  }>
> = {
  "alert-001": [
    {
      layer: "业务系统层",
      name: "MES 订单履约系统",
      signal: "订单履约耗时",
      value: "1840 ms",
      baseline: "980 ms",
      trend: "连续 4 个周期高于班次上沿",
      summary: "业务链路响应已先于正式告警抬升，说明问题不是单一机器瞬时抖动。",
      resourceId: "cmdb-biz-001",
    },
    {
      layer: "应用层",
      name: "MES 网关应用",
      signal: "P95 响应时间",
      value: "842 ms",
      baseline: "340 ms",
      trend: "持续抬升 27 分钟",
      summary: "应用层已出现持续高偏移，是当前告警最直接的触发信号。",
      resourceId: "cmdb-host-001",
    },
    {
      layer: "中间件层",
      name: "订单消息总线",
      signal: "消费滞后",
      value: "11.8k",
      baseline: "2.1k",
      trend: "与网关延迟同步放大",
      summary: "消息堆积表明上游进入速度大于下游处理速度，支持链路级拥塞判断。",
    },
    {
      layer: "数据库层",
      name: "MES 交易库主实例",
      signal: "连接使用率",
      value: "91%",
      baseline: "62%",
      trend: "15 分钟快速拉升",
      summary: "数据库连接已明显接近上沿，是放大应用延迟的重要证据。",
      resourceId: "cmdb-db-001",
    },
  ],
  "alert-002": [
    {
      layer: "业务系统层",
      name: "MES 订单履约系统",
      signal: "订单积压量",
      value: "327 单",
      baseline: "86 单",
      trend: "随数据库压力同步增加",
      summary: "业务侧已出现积压，不再只是底层资源告警，需要按业务系统影响面判断。",
      resourceId: "cmdb-biz-001",
    },
    {
      layer: "应用层",
      name: "MES 网关应用",
      signal: "连接池借用等待",
      value: "1.9 s",
      baseline: "240 ms",
      trend: "受数据库侧压力放大",
      summary: "应用层出现明显等待，说明数据库瓶颈已向上游传导。",
      resourceId: "cmdb-host-001",
    },
    {
      layer: "数据库层",
      name: "MES 交易库主实例",
      signal: "连接使用率",
      value: "91%",
      baseline: "62%",
      trend: "逼近上限",
      summary: "数据库侧是当前事件的主判定层，需优先确认慢 SQL 与长事务。",
      resourceId: "cmdb-db-001",
    },
  ],
  "alert-003": [
    {
      layer: "业务系统层",
      name: "QMS 质量追溯系统",
      signal: "批次追溯查询耗时",
      value: "1260 ms",
      baseline: "420 ms",
      trend: "连续 3 个周期高于班次上沿",
      summary: "质量追溯业务侧已经先于正式告警表现出明显抬升，说明不是单点主机瞬时波动。",
      resourceId: "cmdb-biz-002",
    },
    {
      layer: "应用层",
      name: "QMS 追溯应用",
      signal: "P95 响应时间",
      value: "710 ms",
      baseline: "260 ms",
      trend: "持续抬升 19 分钟",
      summary: "应用侧已经出现持续高偏移，是当前告警最直接的触发信号。",
      resourceId: "cmdb-host-002",
    },
    {
      layer: "数据库层",
      name: "QMS 追溯库主实例",
      signal: "慢查询数",
      value: "11/min",
      baseline: "2/min",
      trend: "与查询延迟同步增加",
      summary: "追溯库慢查询同步增加，是放大应用延迟的重要证据。",
      resourceId: "cmdb-db-002",
    },
  ],
};

export const buildMetricPolyline = (values: readonly number[], width: number, height: number, padding = 18) => {
  const maxValue = Math.max(...values);
  const minValue = Math.min(...values);
  const range = Math.max(maxValue - minValue, 1);
  return values
    .map((value, index) => {
      const x = padding + (index * (width - padding * 2)) / Math.max(values.length - 1, 1);
      const y = height - padding - ((value - minValue) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(" ");
};

export const buildMetricBand = (
  upper: readonly number[],
  lower: readonly number[],
  width: number,
  height: number,
  padding = 18,
) => {
  const allValues = [...upper, ...lower];
  const maxValue = Math.max(...allValues);
  const minValue = Math.min(...allValues);
  const range = Math.max(maxValue - minValue, 1);
  const upperPoints = upper.map((value, index) => {
    const x = padding + (index * (width - padding * 2)) / Math.max(upper.length - 1, 1);
    const y = height - padding - ((value - minValue) / range) * (height - padding * 2);
    return `${x},${y}`;
  });
  const lowerPoints = lower
    .map((value, index) => {
      const x = padding + (index * (width - padding * 2)) / Math.max(lower.length - 1, 1);
      const y = height - padding - ((value - minValue) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .reverse();
  return [...upperPoints, ...lowerPoints].join(" ");
};
