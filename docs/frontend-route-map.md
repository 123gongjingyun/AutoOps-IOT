# 前端路由与页面清单

## 1. 文档目标

本文件用于定义第一版前端路由和页面清单，目标是：

- 让信息架构与 API / 权限模型对齐
- 明确哪些页面首期做实，哪些页面先占位
- 为后续 React 应用初始化提供路由骨架

## 2. 路由设计原则

- 首页围绕工作流，不围绕组织汇报结构
- 路由支持菜单级权限控制
- 页面支持深浅色模式
- 未来能力先保留入口，不强行实现
- 权限不足时提供清晰的“无权限 / 范围受限 / 字段受限”反馈

## 3. 一级导航建议

建议一级导航如下：

1. 工作台
2. 事件中心
3. 告警分析
4. CMDB 与拓扑
5. 工单中心
6. 集成与采集
7. 运营分析
8. 行业扩展
9. 系统设置

## 4. 路由清单

### 4.1 认证

- `/login`
- `/403`
- `/404`

### 4.2 工作台

- `/dashboard`

首期实现：

- 指标卡
- 我的待办
- 趋势
- 影响摘要
- 规划中模块占位

### 4.3 事件中心

- `/events`
- `/events/raw`
- `/events/:id`

首期实现：

- 事件列表
- 原始事件查看
- 标准事件详情

### 4.4 告警分析

- `/alerts`
- `/alerts/:id`

首期实现：

- 告警列表
- 告警分析页

### 4.5 CMDB 与拓扑

- `/cmdb/instances`
- `/cmdb/instances/:id`
- `/cmdb/topology`
- `/cmdb/sync`

首期实现：

- 实例列表
- 实例详情
- 基础拓扑视图
- 同步状态页

### 4.6 工单中心

- `/incidents`
- `/incidents/:id`
- `/incidents/sla`

首期实现：

- Incident 列表
- Incident 详情
- SLA 摘要页

预留：

- `/problems`
- `/changes`

### 4.7 集成与采集

- `/integrations/connectors`
- `/integrations/mapping`
- `/integrations/mapping/debug`
- `/integrations/routing`

首期实现：

- 接入源管理
- 映射规则管理
- 映射调试台
- 路由规则管理

### 4.8 运营分析

- `/analytics/overview`
- `/analytics/alerts`
- `/analytics/sla`
- `/analytics/root-causes`

首期实现：

- 总览
- 告警趋势
- SLA
- 高频根因

### 4.9 行业扩展

- `/industry/line-health`
- `/industry/vehicle-trace`
- `/industry/quality-events`

首期状态：

- 占位说明页

### 4.10 系统设置

- `/settings/profile`
- `/settings/notifications`
- `/settings/teams`
- `/settings/roles`
- `/settings/policies`
- `/settings/theme`
- `/settings/audit`

首期实现：

- 个人资料
- 通知偏好
- 团队与值班
- 角色与权限
- 主题设置
- 审计日志

## 5. 页面状态分类

建议所有页面在设计上分为三类：

- `available`
- `beta`
- `planned`

示例：

- `/alerts/:id` -> `available`
- `/integrations/mapping/debug` -> `available`
- `/industry/line-health` -> `planned`

## 6. 页面层级与复用建议

### 6.1 布局层

建议统一页面壳层承载：

- 顶栏
- 左侧导航
- 组织范围切换提示
- 深浅色切换
- 当前用户菜单权限

### 6.2 通用组件层

建议后续抽象通用组件：

- 状态卡片
- 趋势图容器
- 权限提示条
- 字段脱敏展示组件
- 页面占位说明组件
- Trace 查看器

### 6.3 页面内权限表现

前端应统一表现：

- 无权限：整页拒绝
- 范围受限：可见但提示当前仅显示授权范围
- 字段受限：显示脱敏或无权限提示

## 7. 导航与权限关系

建议菜单级权限至少支持：

- `dashboard.view`
- `event_center.view`
- `alerts.view`
- `cmdb.view`
- `incidents.view`
- `integrations.view`
- `analytics.view`
- `industry.view`
- `settings.view`

对于“总厂看全量、子厂看隔离”，前端不负责最终决策，只负责：

- 展示授权范围提示
- 渲染后端返回的可见模块与字段状态

## 8. 深浅色模式落位建议

首版建议：

- 顶栏提供主题切换
- 默认跟随用户偏好
- 大图表、拓扑、状态色全部用主题变量驱动

关键页面需要优先适配：

- 工作台
- 告警分析页
- 拓扑页
- 映射调试台

## 9. 设计结论

前端路由结构要从第一版就同时支持：

- 当前可用主流程
- 权限分层
- 深浅色模式
- 未来行业扩展占位

这样后续新增功能时，只需要把占位页替换成真实页面，而无需重构整体导航。
