# 数据库表设计草案

## 1. 文档目标

本文件用于定义第一阶段数据库表结构草案。目标是：

- 先支撑核心闭环
- 保持未来扩展空间
- 避免为“未来所有场景”过度设计

建议采用：

- PostgreSQL 承载业务主数据、权限、CMDB 读模型、工单、规则和审计
- ClickHouse 承载高吞吐事件和分析快照
- Redis 承载缓存、队列、去重窗口

本文件重点定义 PostgreSQL 侧的第一版核心表。

## 2. 表分组建议

第一版建议按以下分组组织：

- 身份与权限
- 组织与责任
- CMDB 与拓扑
- 接入与映射
- 事件与告警
- 工单与 SLA
- 审计与偏好

## 3. 身份与权限

### users

关键字段：

- `id`
- `username`
- `display_name`
- `email`
- `status`
- `primary_org_id`
- `theme_preference`
- `created_at`
- `updated_at`

### roles

- `id`
- `code`
- `name`
- `description`

### user_roles

- `user_id`
- `role_id`

### permissions

- `id`
- `code`
- `name`
- `category`

### role_permissions

- `role_id`
- `permission_id`

### policies

- `id`
- `code`
- `name`
- `effect`
- `priority`
- `subject_expr`
- `resource_expr`
- `action_expr`
- `condition_expr`
- `trace_message`
- `enabled`
- `created_at`
- `updated_at`

## 4. 组织与责任

### orgs

- `id`
- `code`
- `name`
- `org_type`
- `parent_id`
- `path`
- `status`

### support_groups

- `id`
- `code`
- `name`
- `org_id`
- `resource_domain`

### user_org_scopes

- `user_id`
- `org_id`
- `scope_mode`

### user_resource_domain_scopes

- `user_id`
- `resource_domain`

### oncall_schedules

- `id`
- `name`
- `support_group_id`
- `timezone`
- `enabled`

### oncall_rosters

- `id`
- `schedule_id`
- `user_id`
- `start_at`
- `end_at`

### routing_rules

- `id`
- `code`
- `name`
- `match_expr`
- `target_support_group_id`
- `target_user_id`
- `priority`
- `enabled`

## 5. CMDB 与拓扑

### cmdb_instances

建议作为统一资源表。

关键字段：

- `id`
- `resource_type`
- `name`
- `code`
- `source_system`
- `cmdb_id`
- `org_id`
- `resource_domain`
- `status`
- `criticality`
- `owner_team_id`
- `owner_user_id`
- `payload_json`
- `created_at`
- `updated_at`

说明：

- 特定字段可先展开到专用字段列
- 长尾属性可先放 `payload_json`

### cmdb_relations

- `id`
- `from_instance_id`
- `to_instance_id`
- `relation_type`
- `source_system`
- `confidence`
- `active`
- `created_at`

### cmdb_field_registry

用于描述字段元信息。

- `id`
- `resource_type`
- `field_key`
- `field_name`
- `field_level`
- `field_tags_json`
- `masking_strategy`
- `exportable_default`

### cmdb_sync_jobs

- `id`
- `source_system`
- `status`
- `started_at`
- `ended_at`
- `summary_json`

## 6. 接入与映射

### source_connectors

- `id`
- `code`
- `name`
- `source_type`
- `vendor`
- `protocol`
- `status`
- `config_json`
- `parser_version`
- `mapping_profile_id`

### mapping_profiles

- `id`
- `code`
- `name`
- `version`
- `connector_id`
- `enabled`

### mapping_rules

- `id`
- `profile_id`
- `rule_type`
- `priority`
- `match_expr`
- `transform_expr`
- `enabled`

### raw_events

- `id`
- `connector_id`
- `source_system`
- `source_event_id`
- `received_at`
- `payload_format`
- `raw_payload`
- `headers_json`
- `parse_status`
- `parse_error`
- `mapping_profile_version`

### mapping_traces

- `id`
- `raw_event_id`
- `connector_id`
- `matched_rules_json`
- `canonical_event_json`
- `resource_match_json`
- `routing_result_json`
- `status`
- `created_at`

## 7. 事件与告警

### events

- `id`
- `raw_event_id`
- `event_type`
- `category`
- `sub_category`
- `source_type`
- `source_system`
- `title`
- `description`
- `severity`
- `status`
- `occurred_at`
- `detected_at`
- `fingerprint`
- `fingerprint_version`
- `org_id`
- `resource_domain`
- `primary_resource_id`
- `payload_json`
- `mapping_trace_id`
- `routing_trace_id`

### event_resource_refs

- `event_id`
- `resource_id`
- `ref_type`
- `match_method`
- `match_confidence`

### alerts

- `id`
- `alert_key`
- `status`
- `severity`
- `org_id`
- `resource_domain`
- `root_resource_id`
- `assigned_team_id`
- `assigned_user_id`
- `suppressed`
- `maintenance_window_applied`
- `opened_at`
- `last_occurred_at`
- `ack_at`
- `closed_at`
- `source_summary_json`
- `routing_trace_id`

### alert_events

- `alert_id`
- `event_id`

### alert_actions

- `id`
- `alert_id`
- `action_type`
- `actor_user_id`
- `payload_json`
- `created_at`

### maintenance_windows

- `id`
- `name`
- `scope_json`
- `start_at`
- `end_at`
- `created_by`

## 8. 工单与 SLA

### incidents

- `id`
- `source_alert_id`
- `priority`
- `impact`
- `urgency`
- `status`
- `assignment_group_id`
- `assignee_id`
- `sla_policy_id`
- `opened_at`
- `ack_at`
- `resolved_at`
- `closed_at`
- `external_itsm_ticket_id`
- `external_itsm_status`

### incident_actions

- `id`
- `incident_id`
- `action_type`
- `actor_user_id`
- `payload_json`
- `created_at`

### sla_policies

- `id`
- `code`
- `name`
- `target_ack_minutes`
- `target_resolve_minutes`
- `scope_json`

## 9. 偏好与审计

### user_preferences

- `user_id`
- `theme`
- `dashboard_layout_json`
- `table_column_prefs_json`

### audit_logs

- `id`
- `actor_user_id`
- `action`
- `target_type`
- `target_id`
- `trace_id`
- `policy_trace_id`
- `details_json`
- `created_at`

### policy_traces

- `id`
- `user_id`
- `resource_type`
- `resource_id`
- `action`
- `matched_policies_json`
- `decision`
- `masked_fields_json`
- `denied_fields_json`
- `reason`
- `created_at`

## 10. ClickHouse 建议承载内容

ClickHouse 第一版建议用于：

- 高吞吐原始事件归档
- 历史趋势分析快照
- 告警聚合分析
- 日志聚类摘要

不建议第一版就把所有主业务表放到 ClickHouse。

## 11. 设计结论

第一版数据库结构应围绕以下主链路稳定下来：

- 用户/组织/角色
- 统一资源读模型
- 接入源与映射
- 标准事件与告警
- Incident 闭环
- 权限 trace 与审计

只要这条链路稳定，未来扩展 OT、VIN、质量、预测能力时只需加模块，不需要推翻底座。
