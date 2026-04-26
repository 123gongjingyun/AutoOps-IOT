# API 设计草案

## 1. 文档目标

本文件用于定义 `AutoOps-IOT` 第一阶段 API 轮廓，目标是：

- 让前后端边界清晰
- 让核心资源对象与页面动作能对齐
- 为后续 NestJS 模块拆分提供依据

本草案优先覆盖第一阶段高优先级能力，不追求一次性定义全部未来接口。

## 2. API 设计原则

- REST 风格为主，必要时补充流式或异步接口
- 所有列表查询支持分页、筛选、排序
- 所有敏感数据输出经过权限裁剪
- 所有关键动作返回 `traceId`
- 接口设计围绕工作流对象，不围绕数据库表暴露

## 3. 认证与当前用户

### Auth

- `POST /auth/login`
  - 用户登录
- `POST /auth/logout`
  - 退出登录
- `GET /auth/me`
  - 返回当前用户、角色、组织范围、资源域、主题偏好、菜单权限
- `POST /auth/refresh`
  - 刷新会话

### User Preferences

- `PATCH /users/me/preferences`
  - 更新主题、默认首页、列表列偏好等

## 4. 工作台

- `GET /dashboard/summary`
  - 顶部指标卡
- `GET /dashboard/my-tasks`
  - 我的待办
- `GET /dashboard/alert-trend`
  - 24 小时告警趋势
- `GET /dashboard/impacts`
  - 当前受影响关键服务 / 资源
- `GET /dashboard/future-modules`
  - 规划中模块占位数据

## 5. 事件中心

### Source Connectors

- `GET /connectors`
- `GET /connectors/:id`
- `POST /connectors`
- `PATCH /connectors/:id`
- `POST /connectors/:id/enable`
- `POST /connectors/:id/disable`
- `GET /connectors/:id/health`

### Raw Events

- `GET /raw-events`
- `GET /raw-events/:id`
- `POST /ingestion/events`
  - 统一外部写入口，可由连接器内部调用

### Canonical Events

- `GET /events`
- `GET /events/:id`
- `GET /events/:id/mapping-trace`
- `GET /events/:id/routing-trace`

## 6. 告警中心

- `GET /alerts`
- `GET /alerts/:id`
- `GET /alerts/:id/timeline`
- `GET /alerts/:id/topology`
- `GET /alerts/:id/metrics`
- `GET /alerts/:id/logs`
- `GET /alerts/:id/changes`
- `GET /alerts/:id/evidence`

### 告警动作

- `POST /alerts/:id/ack`
- `POST /alerts/:id/assign`
- `POST /alerts/:id/suppress`
- `POST /alerts/:id/unsuppress`
- `POST /alerts/:id/close`
- `POST /alerts/:id/create-incident`

## 7. Incident 工单

- `GET /incidents`
- `GET /incidents/:id`
- `POST /incidents`
- `PATCH /incidents/:id`
- `POST /incidents/:id/assign`
- `POST /incidents/:id/ack`
- `POST /incidents/:id/resolve`
- `POST /incidents/:id/close`
- `GET /incidents/:id/external-sync`

### SLA / Upgrade

- `GET /incidents/sla/summary`
- `GET /incidents/escalations`

## 8. CMDB 与拓扑

### Instance

- `GET /cmdb/instances`
- `GET /cmdb/instances/:id`
- `GET /cmdb/instances/:id/relations`
- `GET /cmdb/instances/:id/topology`
- `GET /cmdb/instances/:id/field-visibility`
  - 返回当前用户看到的字段状态：visible/masked/hidden

### Relation

- `GET /cmdb/relations`

### Sync

- `GET /cmdb/sync/jobs`
- `POST /cmdb/sync/run`
- `GET /cmdb/sync/health`

## 9. 权限与组织

### Organization

- `GET /orgs/tree`
- `GET /orgs/:id`

### Roles / Policies

- `GET /roles`
- `GET /policies`
- `POST /policies`
- `PATCH /policies/:id`
- `GET /policy-traces/:traceId`

### Field Permissions

- `GET /field-tags`
- `GET /cmdb/field-matrix`

## 10. 告警映射与调试

### Mapping Profiles

- `GET /mapping/profiles`
- `GET /mapping/profiles/:id`
- `POST /mapping/profiles`
- `PATCH /mapping/profiles/:id`

### Mapping Rules

- `GET /mapping/rules`
- `POST /mapping/rules`
- `PATCH /mapping/rules/:id`

### Mapping Debug

- `POST /mapping/debug/run`
  - 输入 raw payload 或 rawEventId，返回完整 trace
- `GET /mapping/debug/traces/:id`

## 11. 路由与责任

- `GET /support-groups`
- `GET /oncall/schedules`
- `GET /routing-rules`
- `POST /routing-rules`
- `PATCH /routing-rules/:id`

## 12. 运营分析

- `GET /analytics/alert-trend`
- `GET /analytics/compression-rate`
- `GET /analytics/mtta`
- `GET /analytics/mttr`
- `GET /analytics/root-causes`
- `GET /analytics/sla`

## 13. 行业扩展占位接口

这些接口第一期可以返回说明数据或空占位数据，但应保留路由：

- `GET /industry/line-health/placeholder`
- `GET /industry/vehicle-trace/placeholder`
- `GET /industry/quality-events/placeholder`

## 14. 系统设置

- `GET /settings/theme`
- `PATCH /settings/theme`
- `GET /settings/notifications`
- `PATCH /settings/notifications`
- `GET /settings/audit-logs`

## 15. 返回结构建议

推荐统一结构：

```json
{
  "data": {},
  "meta": {
    "traceId": "tr_001",
    "policyTraceId": "pt_001",
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 300
    }
  }
}
```

## 16. 设计结论

第一版 API 应围绕以下主链路展开：

- 登录与权限
- 接入与事件
- 告警与分析
- CMDB 与拓扑
- Incident 闭环
- 映射调试

只要这六条链路清晰，后续加 OT、VIN、质量、预测维护不会破坏 API 结构。
