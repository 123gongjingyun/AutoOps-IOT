# 权限模型与字段级控制

## 1. 文档目标

本文件用于定义 `AutoOps-IOT` 的权限体系，重点解决以下问题：

- 总厂可看全量，子厂彼此隔离
- 某些专业团队可以跨厂查看特定资源域
- CMDB 实例支持字段级别控制
- 搜索、列表、详情、导出、接口保持一致的权限结果

## 2. 总体原则

平台权限必须是：

- `角色模板驱动`
- `组织范围驱动`
- `资源域驱动`
- `字段标签驱动`
- `可解释与可审计`

不能只用一个“管理员/普通用户”二元角色解决。

## 3. 权限体系分层

### 3.1 菜单权限

控制用户是否能看到模块。

示例：

- `dashboard.view`
- `event_center.view`
- `cmdb.view`
- `integration.manage`

### 3.2 数据范围权限

控制用户能看到哪些数据。

核心判断维度：

- 组织范围
- 资源域
- 是否负责人
- 是否值班人
- 是否特例授权

### 3.3 动作权限

控制用户能否执行动作。

示例：

- `alert.ack`
- `alert.suppress`
- `incident.create`
- `incident.assign`
- `cmdb.export`
- `mapping.manage`

### 3.4 字段权限

控制用户能否看到字段、看到完整值还是脱敏值。

### 3.5 导出权限

导出权限必须独立判断，不能默认继承列表权限。

## 4. 组织模型

### 4.1 组织层级

建议组织树支持：

- 集团 / 总厂
- 子厂
- 车间
- 团队 / 班组

建议字段：

- `orgId`
- `orgType`
- `name`
- `parentOrgId`
- `path`
- `status`

### 4.2 用户挂接

一个用户可以属于一个主组织，但可以拥有多个授权范围。

建议字段：

- `primaryOrgId`
- `authorizedOrgScopes[]`
- `resourceDomainScopes[]`
- `roleIds[]`
- `supportGroupIds[]`

## 5. 资源域模型

建议资源域：

- `it_infra`
- `network`
- `service`
- `database`
- `mes`
- `ot_device`
- `quality`
- `vehicle`
- `shared_platform`

资源对象中建议保留：

- `orgId`
- `resourceDomain`
- `ownerTeamId`
- `ownerUserId`

## 6. 角色建议

首版建议角色如下：

- 平台管理员
- 总厂运维经理
- 子厂运维经理
- 值班工程师
- 系统负责人
- 设备负责人
- 集成管理员
- 审计只读用户
- 供应商协作用户

说明：

- 角色只给“默认模板”
- 真实权限由角色 + 组织范围 + 资源域 + 策略叠加形成

## 7. 数据范围策略

建议支持以下范围：

- `all`
- `org_and_descendants`
- `own_org_only`
- `assigned_only`
- `resource_domain_only`
- `custom_policy`

示例：

- 总厂运维经理：`org_and_descendants + it_infra/network/service/database`
- 子厂值班员：`own_org_only + assigned domains`
- 集团数据库专家：`all + database`
- 外部供应商：`assigned_only + ot_device`

## 8. 权限判断链

建议统一判断顺序：

1. 验证登录态
2. 验证菜单权限
3. 验证组织范围
4. 验证资源域范围
5. 验证实例可见性
6. 验证字段可见性
7. 验证动作权限
8. 记录审计结果

这样可以保证所有接口和页面口径一致。

## 9. CMDB 字段级权限设计

### 9.1 字段分级

建议分为三层：

- `public`
- `internal`
- `restricted`

示例：

- `public`
  - 名称、编码、类型、状态、所属组织
- `internal`
  - IP、安装位置、运行版本、责任团队
- `restricted`
  - 供应商名称、维保到期时间、合同编号、联系人、报价、序列号

### 9.2 字段标签

建议标签：

- `technical`
- `maintenance`
- `vendor`
- `commercial`
- `contact`
- `security`

### 9.3 标签授权示例

- 值班工程师：`technical`
- 设备负责人：`technical + maintenance`
- 资产管理员：`technical + maintenance + vendor + commercial`
- 审计用户：`technical + vendor`
- 供应商协作用户：`technical`

### 9.4 字段输出策略

字段输出应支持：

- `visible`
- `masked`
- `hidden`

示例：

- 供应商名称：`****供应商`
- 维保到期时间：显示“剩余 30 天”
- 联系人电话：中间位脱敏

## 10. 列表 / 详情 / 搜索 / 导出一致性

字段级权限控制必须同时作用于：

- 列表页
- 详情页
- 搜索返回
- 导出文件
- API 返回
- 审计日志快照

建议后端统一生成“裁剪后视图模型”，前端只负责展示，不自己做主权限决策。

## 11. CMDB 典型字段矩阵草案

| 字段 | 标签 | 默认级别 | 值班工程师 | 设备负责人 | 子厂经理 | 总厂经理 | 资产管理员 | 供应商协作 |
|---|---|---|---|---|---|---|---|---|
| 资源名称 | technical | public | visible | visible | visible | visible | visible | visible |
| 资产编码 | technical | public | visible | visible | visible | visible | visible | visible |
| 状态 | technical | public | visible | visible | visible | visible | visible | visible |
| IP 地址 | technical | internal | visible | visible | visible | visible | visible | masked |
| 安装位置 | technical | internal | visible | visible | visible | visible | visible | visible |
| 运行版本 | technical | internal | visible | visible | visible | visible | visible | visible |
| 责任团队 | technical | internal | visible | visible | visible | visible | visible | visible |
| 供应商名称 | vendor | restricted | hidden | masked | visible | visible | visible | hidden |
| 维保到期时间 | maintenance | restricted | hidden | visible | visible | visible | visible | hidden |
| 合同编号 | commercial | restricted | hidden | hidden | masked | visible | visible | hidden |
| 联系人姓名/电话 | contact | restricted | hidden | masked | masked | visible | visible | hidden |
| 序列号 | security | restricted | hidden | visible | visible | visible | visible | hidden |

说明：

- 上表是第一版草案，不是最终业务规则
- 最终应由策略引擎和字段标签驱动，不应硬编码在页面里

## 12. 审计要求

系统至少应记录：

- 用户请求了哪个模块 / 接口
- 命中了哪些权限策略
- 某字段为什么被隐藏或脱敏
- 某导出为什么被拒绝

建议输出统一的 `policyTraceId`，便于排查。

## 13. 设计结论

这个平台的权限模型必须从第一版就支持：

- 总厂 / 子厂层级隔离
- 资源域隔离
- 实例级可见性
- 字段级可见性
- 导出级权限控制

否则平台一旦进入真实资产、维保、供应商和跨厂协同场景，就会被迫返工。
