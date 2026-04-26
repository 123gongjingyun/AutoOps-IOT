# Architecture Recommendation

## 总体方案

推荐采用“控制平面”和“智能分析平面”分离的架构：

- 控制平面：负责业务可信度、权限、流程、工单、配置、集成和审计
- 智能分析平面：负责异常检测、预测、相关性分析和摘要

## 推荐技术选型

### 前端

- React + TypeScript + Vite
- Ant Design
- React Query
- React Flow 或 AntV X6
- ECharts / AntV G6 仅在确有必要时引入

理由：

- 管理后台和复杂表单场景成熟
- 开发效率高，便于快速迭代
- 拓扑、关系链路和运维控制台都能覆盖

### 主后端

- NestJS + TypeScript
- PostgreSQL
- Redis
- BullMQ

理由：

- 中后台权限、工单流、规则引擎、集成 API 与通知编排较适合放在统一主服务中
- TypeScript 能和前端共享 DTO、枚举与协议，降低平台初期沟通成本

### 智能服务

- Python + FastAPI
- pandas / scikit-learn
- 后续按场景增加 Prophet、PyOD 或时序异常检测库

理由：

- 异常检测、预测和文本总结更适合 Python 生态
- 可单独扩展，不污染主业务服务

## 数据层建议

### PostgreSQL

存储以下强一致业务数据：

- 用户、角色、组织、责任人
- CMDB 资源主数据
- 拓扑关系
- 规则配置
- 工单、通知、审批与审计日志

### ClickHouse

存储以下高吞吐分析数据：

- 事件流
- 原始告警
- 聚合告警
- 指标快照
- 分析结果快照

### Redis

用于：

- 缓存热点 CMDB 关系
- 事件去重窗口
- 任务队列
- 会话与速率限制

## 模块划分

### 1. Event Ingestion

- 对接 Prometheus Alertmanager、Zabbix、云监控、MQTT、SNMP Trap、日志平台
- 标准化为统一 `event` 模型
- 打标签：来源、严重度、资源、站点、时间窗、指纹

### 2. CMDB and Topology

- 资源类型：站点、网关、设备、链路、主机、容器、服务、应用
- 关系类型：belongs_to、connects_to、depends_on、runs_on、owned_by
- 责任归属：组织、团队、值班人、升级路径

### 3. Correlation and RCA

- 指纹去重
- 时间窗聚合
- 拓扑邻接传播
- 根因候选评分
- 相似历史事件召回

### 4. ITIL Workflow

- Incident
- Problem
- Change
- 通知与升级
- SLA 计时与超时策略

### 5. Notification and Collaboration

- 企业微信 / 飞书 / 邮件 / 短信
- 值班升级
- 工单回写
- 处理结果确认

## 强烈建议避免的设计

- 用 AI 直接替代责任路由和审批
- 用 Excel 直接充当 CMDB 主库
- 先做一个大而全低可用的统一平台，再找场景
- 先上 Kafka、Flink、Neo4j、K8s 全家桶，再开始验证业务

## 我的推荐实现方式

最优实现不是“大一统重平台”，而是三阶段逐步落地：

1. 先做 `事件标准化 + CMDB + Incident` 主链路
2. 再做 `拓扑 RCA + 智能推荐`
3. 最后做 `预测维护 + 自动化处置`

这条路径更容易在真实运维场景里证明价值。
