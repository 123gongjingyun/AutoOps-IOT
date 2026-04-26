# 权限策略 DSL 草案

## 1. 文档目标

本文件用于定义 `AutoOps-IOT` 第一版权限策略表达方式，目标不是直接引入复杂策略引擎，而是先形成一套：

- 能配置
- 能解释
- 能审计
- 能逐步实现

的轻量权限 DSL 草案。

## 2. 设计目标

策略表达至少要能覆盖：

- 菜单权限
- 组织范围权限
- 资源域权限
- 实例可见性
- 字段级权限
- 动作权限
- 导出权限

同时，必须能解释：

- 为什么允许
- 为什么拒绝
- 哪条规则生效
- 哪个字段被脱敏

## 3. 基本思想

第一版建议采用：

- 角色模板提供默认权限
- 策略规则做增补或收紧
- 显式 `allow / deny / mask`
- `deny` 优先于 `allow`
- 所有策略命中记录 `trace`

## 4. 策略对象建议

### 4.1 Principal

表示谁发起请求。

建议属性：

- `user.id`
- `user.roleIds`
- `user.primaryOrgId`
- `user.orgScopeIds`
- `user.resourceDomainScopes`
- `user.supportGroupIds`
- `user.isOnCall`

### 4.2 Resource

表示正在访问什么对象。

建议属性：

- `resource.type`
- `resource.id`
- `resource.orgId`
- `resource.resourceDomain`
- `resource.ownerTeamId`
- `resource.ownerUserId`
- `resource.tags`
- `resource.fieldTag`

### 4.3 Action

动作建议统一成字符串：

- `module:view`
- `instance:view`
- `field:view`
- `field:export`
- `alert:ack`
- `incident:create`
- `mapping:manage`

### 4.4 Context

上下文建议包含：

- `request.module`
- `request.page`
- `request.export`
- `request.sourceIp`
- `request.time`
- `request.plantId`

## 5. DSL 结构建议

第一版可采用 JSON/YAML 风格策略表达。

示例结构：

```yaml
id: policy_cmdb_vendor_fields_for_asset_admin
effect: allow
priority: 200
subject:
  anyRole:
    - asset_admin
resource:
  type: cmdb_instance
  fieldTags:
    - vendor
    - commercial
action:
  any:
    - field:view
    - field:export
condition:
  orgScope:
    mode: org_and_descendants
traceMessage: "资产管理员可查看本组织及下级的供应商与商务字段"
```

## 6. 推荐规则结构

### 6.1 基本字段

建议包含：

- `id`
- `effect`
- `priority`
- `subject`
- `resource`
- `action`
- `condition`
- `traceMessage`
- `enabled`

### 6.2 effect

允许值：

- `allow`
- `deny`
- `mask`

### 6.3 priority

数字越大优先级越高。

建议：

- 100-199：角色默认规则
- 200-299：组织与资源域规则
- 300-399：特例规则
- 400-499：安全与审计强约束

### 6.4 subject 表达

支持：

- `anyRole`
- `allRoles`
- `userIds`
- `supportGroupIds`
- `orgIds`

### 6.5 resource 表达

支持：

- `type`
- `resourceDomains`
- `orgIds`
- `fieldTags`
- `tags`

### 6.6 action 表达

支持：

- `equals`
- `any`

### 6.7 condition 表达

建议支持：

- `orgScope.mode`
- `assignedOnly`
- `ownerMatch`
- `onCallOnly`
- `exportAllowed`
- `timeWindow`

## 7. 典型策略样例

### 7.1 总厂经理查看全厂告警

```yaml
id: policy_hq_manager_alert_view
effect: allow
priority: 220
subject:
  anyRole:
    - hq_ops_manager
resource:
  type: alert
action:
  any:
    - module:view
    - instance:view
condition:
  orgScope:
    mode: org_and_descendants
traceMessage: "总厂运维经理可查看总厂及全部子厂告警"
```

### 7.2 子厂值班员只能看本厂 OT 设备

```yaml
id: policy_plant_oncall_ot_only
effect: allow
priority: 230
subject:
  anyRole:
    - oncall_engineer
resource:
  type: cmdb_instance
  resourceDomains:
    - ot_device
action:
  any:
    - instance:view
condition:
  orgScope:
    mode: own_org_only
traceMessage: "子厂值班员仅查看本厂 OT 设备"
```

### 7.3 供应商字段默认拒绝

```yaml
id: policy_vendor_fields_default_deny
effect: deny
priority: 450
subject:
  anyRole:
    - oncall_engineer
    - system_owner
    - vendor_collaborator
resource:
  type: cmdb_instance
  fieldTags:
    - vendor
action:
  any:
    - field:view
    - field:export
traceMessage: "供应商字段默认拒绝，除非命中更高优先级授权"
```

### 7.4 维保字段允许设备负责人查看

```yaml
id: policy_maintenance_fields_device_owner
effect: allow
priority: 320
subject:
  anyRole:
    - device_owner
resource:
  type: cmdb_instance
  fieldTags:
    - maintenance
action:
  any:
    - field:view
condition:
  ownerMatch: true
traceMessage: "设备负责人可查看本人负责设备的维保字段"
```

### 7.5 联系电话只允许脱敏显示

```yaml
id: policy_contact_fields_mask
effect: mask
priority: 340
subject:
  anyRole:
    - plant_ops_manager
    - device_owner
resource:
  type: cmdb_instance
  fieldTags:
    - contact
action:
  any:
    - field:view
traceMessage: "联系人字段允许查看但默认脱敏"
```

## 8. 决策顺序建议

建议按以下顺序处理：

1. 收集 principal / resource / action / context
2. 获取命中候选策略
3. 按 `priority` 排序
4. 先判断 `deny`
5. 再判断 `allow`
6. 最后判断 `mask`
7. 生成 `policyTrace`

注意：

- `deny` 对实例级和字段级都有效
- `mask` 仅对字段级有效
- 若无命中规则，默认拒绝高风险动作与敏感字段

## 9. policyTrace 建议

建议每次判断输出：

- `traceId`
- `matchedPolicies[]`
- `finalDecision`
- `maskedFields[]`
- `deniedFields[]`
- `reason`

示例：

```json
{
  "traceId": "pt_20260414_001",
  "matchedPolicies": [
    "policy_hq_manager_alert_view",
    "policy_contact_fields_mask"
  ],
  "finalDecision": "allow",
  "maskedFields": ["vendorContactPhone"],
  "deniedFields": [],
  "reason": "总部经理可查看实例，联系人字段按策略脱敏"
}
```

## 10. 实施建议

第一版不必马上上完整策略引擎，可以先用：

- 数据库存策略配置
- 后端规则求值
- 统一 trace 输出

后续如果复杂度上升，再考虑接 OPA 或自研更完整规则执行器。

## 11. 设计结论

这个 DSL 草案的目标不是“做一个很炫的权限系统”，而是：

- 先把复杂权限问题表达清楚
- 让后续接口和页面有统一决策口径
- 让总厂/子厂/字段级权限可以解释和审计

只要这三点成立，第一阶段就够用了。
