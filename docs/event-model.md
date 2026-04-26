# 统一事件模型设计

## 1. 文档目标

本文件用于定义 `AutoOps-IOT` 的统一事件模型，确保平台后续接入 IT、OT、车辆/VIN、质量等不同来源时，仍然能用同一条链路完成：

1. 接入
2. 标准化
3. 资源匹配
4. 告警收敛
5. Incident 闭环

## 2. 设计原则

- 所有外部输入先落 `Raw Event`，不直接生成 `Alert`
- 所有内部处理统一围绕 `Canonical Event` 展开
- `Event` 表达事实，`Alert` 表达工作对象
- 标准模型必须可解释、可审计、可回放
- 模型先覆盖 80% 主流场景，不追求首版穷尽所有来源

## 3. 事件生命周期

统一事件处理链建议如下：

1. 外部系统推送或平台采集原始事件
2. 写入 `Raw Event`
3. 按接入源执行解析与字段映射
4. 生成 `Canonical Event`
5. 执行资源匹配
6. 执行分级、分类、去重、抑制、维护窗判断
7. 生成或更新 `Alert`
8. 根据规则决定是否创建 `Incident`
9. 回写处理结果和审计日志

## 4. 核心对象定义

### 4.1 Source Connector

用于描述事件来源。

建议字段：

- `connectorId`
- `name`
- `sourceType`
- `vendor`
- `protocol`
- `status`
- `orgScope`
- `resourceDomainHints`
- `authConfigRef`
- `parserVersion`
- `mappingProfileId`

### 4.2 Raw Event

原始事件必须完整保存。

建议字段：

- `rawEventId`
- `connectorId`
- `sourceSystem`
- `sourceEventId`
- `receivedAt`
- `payloadFormat`
- `rawPayload`
- `headers`
- `parseStatus`
- `parseError`
- `mappingProfileVersion`
- `replayable`

说明：

- `rawPayload` 不做结构丢失
- `replayable` 用于标识该事件是否可重复回放映射

### 4.3 Canonical Event

平台内部统一标准事件对象。

建议字段：

- `eventId`
- `rawEventId`
- `eventType`
- `category`
- `subCategory`
- `sourceType`
- `sourceSystem`
- `title`
- `description`
- `severity`
- `status`
- `occurredAt`
- `detectedAt`
- `fingerprint`
- `orgId`
- `resourceDomain`
- `resourceRefs[]`
- `topologyHints[]`
- `metricRefs[]`
- `logRefs[]`
- `changeRefs[]`
- `vinRefs[]`
- `qualityRefs[]`
- `labels`
- `evidenceSummary`
- `mappingTraceId`

### 4.4 Alert

用于承接“收敛后的、可处理的”工作对象。

建议字段：

- `alertId`
- `alertKey`
- `eventIds[]`
- `status`
- `severity`
- `rootResourceId`
- `impactedResourceIds[]`
- `orgId`
- `resourceDomain`
- `suppressed`
- `maintenanceWindowApplied`
- `aggregationWindow`
- `assignedTeamId`
- `assignedUserId`
- `openedAt`
- `lastOccurredAt`
- `ackAt`
- `closedAt`
- `sourceSummary`
- `routingTraceId`

### 4.5 Incident

建议字段：

- `incidentId`
- `sourceAlertId`
- `priority`
- `impact`
- `urgency`
- `status`
- `assignmentGroupId`
- `assigneeId`
- `slaPolicyId`
- `openedAt`
- `ackAt`
- `resolvedAt`
- `closedAt`
- `externalItsmTicketId`
- `externalItsmStatus`

## 5. 事件分类建议

建议首版统一事件类型：

- `metric_anomaly`
- `threshold_breach`
- `availability_failure`
- `log_error`
- `trace_error`
- `network_fault`
- `device_fault`
- `service_degradation`
- `quality_event`
- `change_risk`
- `predictive_risk`
- `manual_report`

建议分类 `category`：

- `it_infra`
- `network`
- `application`
- `database`
- `mes`
- `ot_device`
- `quality`
- `vehicle`
- `integration`

## 6. 严重度标准化建议

外部来源严重度不统一，平台内部建议统一为：

- `critical`
- `high`
- `medium`
- `low`
- `info`

映射规则中需要支持：

- 外部 `P1/P2/P3`
- 外部 `critical/warning/info`
- 外部数值分段
- 外部自定义状态码

## 7. 资源引用设计

事件中的资源关联建议支持多引用，但必须有“主资源”概念。

推荐结构：

- `primaryResourceRef`
- `secondaryResourceRefs[]`
- `resourceMatchMethod`
- `resourceMatchConfidence`

资源匹配方法建议包括：

- `cmdb_id`
- `hostname`
- `ip`
- `asset_code`
- `serial_number`
- `vin`
- `line_station_code`
- `manual_override`

## 8. 指纹与去重设计

### 8.1 指纹目的

指纹用于：

- 事件去重
- 时间窗收敛
- 同类告警聚合
- 重复噪音抑制

### 8.2 指纹建议组成

建议支持按接入源配置组合字段：

- `sourceSystem`
- `resourceKey`
- `metricName`
- `alarmCode`
- `category`
- `severity`
- `normalizedTitle`

### 8.3 指纹版本化

建议保留：

- `fingerprintVersion`
- `fingerprintFormula`

避免后续规则调整后无法解释历史告警为什么被收敛。

## 9. IT / OT / VIN / 质量兼容策略

### 9.1 IT 事件

主要依赖：

- 主机 / 服务 / 数据库 / 网络对象
- 指标、日志、链路追踪
- 变更记录

### 9.2 OT 事件

主要依赖：

- 设备 / 工位 / 产线对象
- 设备运行状态
- 采样值和异常码

### 9.3 VIN / 车辆事件

主要依赖：

- `vinRefs[]`
- 车辆与产线 / 设备的映射
- 生产批次和软件版本

### 9.4 质量事件

主要依赖：

- 质量缺陷编码
- 关联 VIN / 批次
- 关联工位 / 设备 / 时间窗

因此统一模型里提前保留 `vinRefs[]` 和 `qualityRefs[]` 是必要的，即使第一期不深用。

## 10. 审计与可解释性要求

每条标准事件建议都保留：

- 来源连接器
- 命中的映射规则
- 资源匹配方法
- 路由建议结果
- 压缩/抑制原因

建议至少有两个链路追踪对象：

- `mappingTrace`
- `routingTrace`

## 11. 第一版 API 建议

建议预留以下接口域：

- `POST /ingestion/events`
- `GET /raw-events`
- `GET /events`
- `GET /events/:id`
- `GET /alerts`
- `GET /alerts/:id`
- `POST /alerts/:id/ack`
- `POST /alerts/:id/create-incident`
- `GET /mapping-traces/:id`
- `GET /routing-traces/:id`

## 12. 设计结论

统一事件模型必须从第一版起就把：

- 原始事件
- 标准事件
- 告警工作对象
- Incident 工单

这四层明确分开。只有这样，后续接更多来源、叠加更多智能能力时，平台才不会失控。
