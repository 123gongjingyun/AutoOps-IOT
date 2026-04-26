# Agent Team 执行方案

## 1. 文档目标

本文件用于把 `AutoOps-IOT` 的并行开发方式正式固化为执行基线，确保项目从一开始就按 `agent team` 模式推进，而不是临时串行开发。

目标：

- 提高并行效率
- 减少上下文切换
- 避免多人同时改同一批文件
- 让汇报、评审和集成节奏固定化

## 2. 组织方式

建议采用“主控 + 多 worker”的模式：

- `Lead Agent`
  - 负责任务树、依赖顺序、边界冻结、接口口径、集成和状态汇报
- `Worker A`
  - 前端平台壳
- `Worker B`
  - 认证、组织与权限壳
- `Worker C`
  - CMDB 最小读模型
- `Worker D`
  - 共享类型与工程底座
- `Worker E`
  - 测试与冒烟底座

后续第二波、第三波再增加：

- 接入与映射 worker
- 告警与 Incident worker

## 3. 总体协作原则

- 先冻结模型，再并行展开
- 先冻结共享类型，再大规模写代码
- 每个 worker 只负责自己边界内的文件
- 所有共享区域改动优先由 Lead Agent 处理
- 汇报必须结构化，禁止口头式“做到哪算哪”

## 4. 写入边界

### Lead Agent

负责：

- 根目录执行顺序
- 文档索引
- 共享边界裁剪
- 跨模块冲突协调

### Worker A：前端平台壳

写入范围：

- `apps/web/**`

负责：

- 登录页
- 应用壳层
- 左侧导航
- 顶栏
- 深浅色模式
- 基础路由
- 占位页

### Worker B：认证、组织与权限壳

写入范围：

- `apps/api/src/auth/**`
- `apps/api/src/iam/**`
- `packages/shared/**` 中 auth / iam / policy 相关类型

负责：

- 登录
- 当前用户
- 菜单权限
- 组织范围
- 资源域范围
- 基础策略求值
- `policyTrace`

### Worker C：CMDB 最小读模型

写入范围：

- `apps/api/src/cmdb/**`
- `apps/api/src/topology/**`
- `packages/shared/**` 中 cmdb 类型

负责：

- CMDB 实例列表
- CMDB 详情
- 资源关系查询
- 字段级可见性集成

### Worker D：共享类型与工程底座

写入范围：

- `packages/shared/**`
- 根目录基础工程配置

负责：

- shared types
- 目录边界固定
- workspace 脚本统一

### Worker E：测试与冒烟底座

写入范围：

- `apps/api/test/**`
- `apps/web` 测试目录
- 验收脚本目录

负责：

- 登录和会话冒烟
- 权限回归
- CMDB 列表与字段级权限最小验证

## 5. 第一波目标

第一波只做平台壳、权限壳和 CMDB 底座。

完成后应具备：

- 能登录
- 能恢复登录态
- 能按角色显示菜单
- 能切换深浅色模式
- 能打开工作台、CMDB 和系统设置的最小页面
- 能查询 CMDB 列表和详情
- 能演示字段 `visible / masked / hidden`

## 6. 第一波 Agent 分工

### Worker A：前端平台壳

已负责目标：

- 初始化 `apps/web`
- 登录页
- 应用壳层
- 路由壳
- 主题壳
- 403 / 404
- 工作台 / CMDB / 设置页占位

### Worker B：认证、组织与权限壳

已负责目标：

- `POST /auth/login`
- `GET /auth/me`
- 返回角色、组织范围、资源域、菜单权限、主题偏好
- 最小权限判断
- 最小字段可见性返回

### Worker C：CMDB 最小读模型

已负责目标：

- `GET /cmdb/instances`
- `GET /cmdb/instances/:id`
- `GET /cmdb/instances/:id/relations`
- 最小筛选
- 与字段级权限联动

### Worker D：共享类型与工程底座

已负责目标：

- `UserSession`
- `MenuPermission`
- `OrgScope`
- `ResourceDomain`
- `FieldVisibility`
- `CmdbInstanceSummary`
- `CmdbInstanceDetail`

### Worker E：测试与冒烟底座

已负责目标：

- 登录成功 / 失败
- `/auth/me`
- 菜单权限分流
- CMDB 列表接口
- 字段可见性最小回归

## 7. 第一波执行顺序

### 第一批启动

- Lead Agent
- Worker D
- Worker B

说明：

- 先冻结共享类型和权限返回结构

### 第二批并行

- Worker A
- Worker C

说明：

- 在类型和权限结构稳定后并行推进前端壳和 CMDB 底座

### 第三批收口

- Worker E
- Lead Agent

说明：

- 测试和集成在第一波中后段集中完成

## 8. 第一波冻结结构

第一波开始前必须冻结：

### `/auth/me` 最小返回结构

- `user`
- `roles`
- `orgScopes`
- `resourceDomainScopes`
- `menuPermissions`
- `themePreference`

### CMDB 列表最小结构

- `id`
- `resourceType`
- `name`
- `code`
- `orgName`
- `resourceDomain`
- `status`
- `ownerTeamName`
- `fieldVisibility`

### 字段可见性最小结构

- `fieldKey`
- `visibility`
- `maskedValue`
- `reason`

## 9. 汇报模板

后续项目汇报统一采用以下模板。

### 项目汇报模板

**任务状态**
- 已完成：
- 进行中：
- 未开始：

**Agent 状态**
- Agent A：
  - 已完成：
  - 进行中：
  - 未开始：
- Agent B：
  - 已完成：
  - 进行中：
  - 未开始：
- Agent C：
  - 已完成：
  - 进行中：
  - 未开始：
- Agent D：
  - 已完成：
  - 进行中：
  - 未开始：
- Agent E：
  - 已完成：
  - 进行中：
  - 未开始：

**风险**
- 风险 1：
- 风险 2：

**下一步**
- 1.
- 2.

### 单 Agent 汇报模板

- 负责范围：
- 已完成：
- 进行中：
- 阻塞项：
- 改动文件：
- 需要谁配合：

## 10. 合并节奏

建议合并顺序：

1. shared types
2. auth / iam
3. cmdb
4. 前端平台壳
5. 测试与回归

合并原则：

- 小步提交
- 按模块合并
- 不允许多个 worker 同时修改同一个根配置
- `packages/shared` 的改动需要先通知其他 worker

## 11. 风险控制

主要风险：

- 共享类型未冻结就开始多人并行，导致接口漂移
- 权限返回结构与前端壳不同步
- 字段级权限只做前端隐藏，后端未裁剪
- 多个 worker 同时改根配置文件

控制方法：

- 第一波先冻结共享结构
- 所有共享结构变更由 Lead Agent 审核
- 字段权限以后端输出为准
- 汇报必须按模板执行

## 12. 当前结论

`AutoOps-IOT` 从第一阶段开始就适合采用 `agent team` 并行开发模式。

最关键的不是 agent 数量，而是：

- 写入边界清晰
- 共享类型先冻结
- 汇报与合并节奏固定

只要这三点做到，项目可以明显提升并行效率，同时减少返工和集成混乱。
