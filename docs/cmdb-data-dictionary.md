# CMDB 关键对象字段字典

## 1. 文档目标

本文件用于定义第一阶段需要重点支持的 CMDB 关键对象和字段字典，重点面向：

- 告警映射
- 拓扑分析
- 责任路由
- 工单闭环
- 字段级权限控制

首版不追求“企业 CMDB 大全集”，只定义最关键的运行态对象。

## 2. 建模原则

- 先做平台运行态读模型，不重建原始 CMDB 主库
- 先覆盖 IT 和基础 OT 场景
- 业务对象（VIN、质量）先预留字段，不要求首期全量填充
- 字段从第一版就带上等级和标签

## 3. 核心对象清单

首版推荐支持以下对象：

- `Site`
- `PlantLine`
- `Station`
- `Host`
- `NetworkDevice`
- `ApplicationService`
- `DatabaseInstance`
- `OTDevice`
- `Vehicle`

## 4. 通用基础字段

所有资源对象建议具备以下公共字段：

| 字段 | 类型 | 说明 | 字段级别 | 标签 |
|---|---|---|---|---|
| `resourceId` | string | 平台内部唯一 ID | public | technical |
| `resourceType` | enum | 资源类型 | public | technical |
| `name` | string | 资源名称 | public | technical |
| `code` | string | 资源编码/资产编码 | public | technical |
| `sourceSystem` | string | 来源系统 | internal | technical |
| `cmdbId` | string | 外部 CMDB ID | internal | technical |
| `orgId` | string | 所属组织 | public | technical |
| `resourceDomain` | enum | 资源域 | public | technical |
| `status` | enum | 生命周期状态 | public | technical |
| `criticality` | enum | 关键等级 | internal | technical |
| `ownerTeamId` | string | 责任团队 | internal | technical |
| `ownerUserId` | string | 责任人 | internal | technical |
| `tags` | json | 扩展标签 | internal | technical |
| `createdAt` | datetime | 创建时间 | internal | technical |
| `updatedAt` | datetime | 更新时间 | internal | technical |

## 5. Site 字典

表示工厂园区或区域站点。

| 字段 | 类型 | 说明 | 级别 | 标签 |
|---|---|---|---|---|
| `siteCode` | string | 园区编码 | public | technical |
| `siteName` | string | 园区名称 | public | technical |
| `location` | string | 地理位置 | internal | technical |
| `networkZone` | string | 网络区域 | internal | security |
| `siteManager` | string | 园区负责人 | internal | technical |

## 6. PlantLine 字典

表示产线。

| 字段 | 类型 | 说明 | 级别 | 标签 |
|---|---|---|---|---|
| `lineCode` | string | 产线编码 | public | technical |
| `lineName` | string | 产线名称 | public | technical |
| `siteId` | string | 所属园区 | public | technical |
| `workshopId` | string | 所属车间 | internal | technical |
| `lineType` | enum | 产线类型 | internal | technical |
| `productionShiftMode` | string | 班次模式 | internal | technical |
| `lineOwnerTeamId` | string | 产线责任团队 | internal | technical |

## 7. Station 字典

表示工位。

| 字段 | 类型 | 说明 | 级别 | 标签 |
|---|---|---|---|---|
| `stationCode` | string | 工位编码 | public | technical |
| `stationName` | string | 工位名称 | public | technical |
| `lineId` | string | 所属产线 | public | technical |
| `stationType` | enum | 工位类型 | internal | technical |
| `responsibleTeamId` | string | 责任团队 | internal | technical |

## 8. Host 字典

表示服务器、VM、裸机。

| 字段 | 类型 | 说明 | 级别 | 标签 |
|---|---|---|---|---|
| `hostname` | string | 主机名 | public | technical |
| `ipAddress` | string | IP 地址 | internal | technical |
| `osType` | string | 操作系统 | internal | technical |
| `osVersion` | string | 系统版本 | internal | technical |
| `environment` | enum | 环境 | internal | technical |
| `siteId` | string | 所属园区 | public | technical |
| `rackLocation` | string | 机柜位置 | internal | technical |
| `vendorName` | string | 供应商 | restricted | vendor |
| `maintenanceExpireAt` | date | 维保到期 | restricted | maintenance |
| `serialNumber` | string | 序列号 | restricted | security |

## 9. NetworkDevice 字典

表示交换机、路由器、防火墙等。

| 字段 | 类型 | 说明 | 级别 | 标签 |
|---|---|---|---|---|
| `deviceType` | enum | 网络设备类型 | public | technical |
| `mgmtIp` | string | 管理 IP | internal | technical |
| `model` | string | 型号 | internal | technical |
| `firmwareVersion` | string | 固件版本 | internal | technical |
| `networkZone` | string | 网络区域 | internal | security |
| `vendorName` | string | 供应商 | restricted | vendor |
| `maintenanceExpireAt` | date | 维保到期 | restricted | maintenance |
| `supportContact` | string | 服务联系人 | restricted | contact |

## 10. ApplicationService 字典

表示应用或服务。

| 字段 | 类型 | 说明 | 级别 | 标签 |
|---|---|---|---|---|
| `serviceCode` | string | 服务编码 | public | technical |
| `serviceName` | string | 服务名称 | public | technical |
| `businessOwnerTeamId` | string | 业务责任团队 | internal | technical |
| `technicalOwnerTeamId` | string | 技术责任团队 | internal | technical |
| `serviceTier` | enum | 服务等级 | internal | technical |
| `deploymentEnv` | enum | 部署环境 | internal | technical |
| `slaLevel` | string | SLA 等级 | internal | technical |

## 11. DatabaseInstance 字典

表示数据库实例。

| 字段 | 类型 | 说明 | 级别 | 标签 |
|---|---|---|---|---|
| `dbType` | enum | 数据库类型 | public | technical |
| `instanceName` | string | 实例名称 | public | technical |
| `endpoint` | string | 连接地址 | internal | technical |
| `version` | string | 版本 | internal | technical |
| `primaryHostId` | string | 主宿主机 | internal | technical |
| `dbaTeamId` | string | DBA 团队 | internal | technical |
| `vendorName` | string | 厂商/服务商 | restricted | vendor |
| `maintenanceExpireAt` | date | 维保到期 | restricted | maintenance |

## 12. OTDevice 字典

表示 PLC、机器人、传感器、边缘设备等。

| 字段 | 类型 | 说明 | 级别 | 标签 |
|---|---|---|---|---|
| `deviceCategory` | enum | 设备分类 | public | technical |
| `stationId` | string | 所属工位 | public | technical |
| `lineId` | string | 所属产线 | public | technical |
| `protocolType` | string | 协议类型 | internal | technical |
| `runtimeStatus` | enum | 运行状态 | internal | technical |
| `firmwareVersion` | string | 固件版本 | internal | technical |
| `vendorName` | string | 设备供应商 | restricted | vendor |
| `maintenanceExpireAt` | date | 维保到期 | restricted | maintenance |
| `serviceContact` | string | 维保联系人 | restricted | contact |

## 13. Vehicle 字典

车辆对象不作为第一期深用对象，但建议预留最小字段。

| 字段 | 类型 | 说明 | 级别 | 标签 |
|---|---|---|---|---|
| `vin` | string | 车辆识别码 | public | technical |
| `modelCode` | string | 车型编码 | internal | technical |
| `batchCode` | string | 批次编码 | internal | technical |
| `lineId` | string | 生产产线 | internal | technical |
| `stationTraceRef` | string | 工位追溯引用 | internal | technical |
| `softwareVersion` | string | 软件版本 | internal | technical |

## 14. 关系对象建议

建议关系表统一表达：

| 字段 | 类型 | 说明 |
|---|---|---|
| `relationId` | string | 关系 ID |
| `fromResourceId` | string | 起始资源 |
| `toResourceId` | string | 目标资源 |
| `relationType` | enum | 关系类型 |
| `sourceSystem` | string | 来源系统 |
| `confidence` | number | 可信度 |
| `active` | boolean | 是否有效 |

关系类型建议：

- `depends_on`
- `runs_on`
- `connects_to`
- `belongs_to`
- `located_in`
- `produces`
- `served_by`

## 15. 第一版必须优先补齐的字段

从平台价值角度，以下字段应优先确保质量：

- `orgId`
- `resourceDomain`
- `ownerTeamId`
- `ownerUserId`
- `hostname / assetCode / cmdbId / serialNumber / vin`
- `vendorName`
- `maintenanceExpireAt`

原因：

- 前四项决定权限和路由
- 中间匹配字段决定告警映射成功率
- 后两项决定字段级权限是否有实际业务意义

## 16. 设计结论

第一版 CMDB 字典的目标不是“资产全收集”，而是先支撑：

- 告警映射
- 拓扑分析
- 责任路由
- 工单闭环
- 字段级权限控制

只要围绕这五点建模，平台第一期就有清晰边界。
