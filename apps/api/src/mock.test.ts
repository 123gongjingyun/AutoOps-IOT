import assert from "node:assert/strict";
import { test } from "node:test";

import {
  getBusinessChainByResourceId,
  getBusinessChainTopologyNodes,
} from "./mock/core/business-chains.js";
import {
  alerts,
  auditLogs,
  connectors,
  createConnector,
  createIncidentFromAlert,
  events,
  createMappingRule,
  getAlertDetail,
  getEventDetail,
  getIncidentDetail,
  getMappingRuleHistory,
  getUserPreferences,
  incidents,
  mappingRules,
  mappingDebugSamples,
  mappingDebugTrace,
  notifyAlertTeam,
  runMappingDebugBySample,
  updateAlertRunbookStep,
  updateConnector,
  updateIncident,
  updateMappingRule,
  updateUserPreferences,
} from "./mock/observability.js";
import {
  createCmdbInstance,
  createCmdbInstanceRelation,
  createCmdbModel,
  createCmdbModelField,
  createCmdbModelRelation,
  deleteCmdbModel,
  deleteCmdbInstanceRelation,
  deleteCmdbModelField,
  deleteCmdbModelRelation,
  getCmdbDetail,
  getCmdbModelDetail,
  getCmdbModelSummaries,
  getCmdbSummaries,
  updateCmdbInstance,
  deleteCmdbInstance,
  updateCmdbInstanceRelation,
  updateCmdbModel,
  updateCmdbModelField,
  updateCmdbModelRelation,
} from "./mock/cmdb.js";
import { getFieldVisibilityForRole, getMockSession, validateMockCredential } from "./mock/sessions.js";
import { buildUserPreferencesView } from "./server.js";
import {
  buildCmdbResourceContext,
  buildCmdbResourceContextMap,
} from "./mock/view/cmdb/context.js";

test("validateMockCredential accepts valid demo credentials", () => {
  assert.equal(validateMockCredential("hq_admin", "Admin@123"), "hq_admin");
  assert.equal(validateMockCredential("plant_operator", "Operator@123"), "plant_operator");
  assert.equal(validateMockCredential("hq_admin", "wrong"), null);
});

test("plant operator alert scope remains isolated to own org", () => {
  const session = getMockSession("plant_operator");
  const allowedOrgNames = new Set(session.orgScopes.map((scope) => scope.orgName));
  const visibleAlerts = alerts.filter((alert) => allowedOrgNames.has(alert.orgName));

  assert.equal(visibleAlerts.length, 1);
  assert.equal(visibleAlerts[0].orgName, "一厂");
  assert.equal(visibleAlerts[0].id, "alert-002");
});

test("event summaries hydrate shared cmdb references", () => {
  const applicationEvent = events.find((item) => item.id === "evt-2001");
  const compoundEvent = events.find((item) => item.id === "evt-2003");
  const detail = getEventDetail("evt-2002");

  assert.ok(applicationEvent);
  assert.ok(compoundEvent);
  assert.ok(detail);
  assert.equal(applicationEvent?.primaryResourceName, "MES 网关应用主机");
  assert.equal(compoundEvent?.businessSystemName, "MES 订单履约系统");
  assert.equal(detail?.primaryResourceName, "MES 交易库主实例");
});

test("shared business chain maps business system, host and database into one demo chain", () => {
  const businessSystemChain = getBusinessChainByResourceId("cmdb-biz-001");
  const hostChain = getBusinessChainByResourceId("cmdb-host-001");
  const databaseChain = getBusinessChainByResourceId("cmdb-db-001");

  assert.ok(businessSystemChain);
  assert.equal(businessSystemChain?.id, hostChain?.id);
  assert.equal(hostChain?.id, databaseChain?.id);
  assert.equal(databaseChain?.name, "MES 订单履约系统");
});

test("shared business chain also exposes extended service, middleware and job nodes", () => {
  const serviceChain = getBusinessChainByResourceId("chain-node-mes-service-001");
  const middlewareChain = getBusinessChainByResourceId("chain-node-mes-middleware-001");
  const jobChain = getBusinessChainByResourceId("chain-node-mes-job-001");
  const topologyNodes = getBusinessChainTopologyNodes("chain-mes-order-001");

  assert.ok(serviceChain);
  assert.equal(serviceChain?.id, middlewareChain?.id);
  assert.equal(middlewareChain?.id, jobChain?.id);
  assert.equal(topologyNodes.some((item) => item.type === "service" && item.name === "一厂 MES 应用服务"), true);
  assert.equal(topologyNodes.some((item) => item.type === "middleware" && item.name === "MES Redis 会话缓存"), true);
  assert.equal(topologyNodes.some((item) => item.type === "job" && item.name === "报工批量导入任务"), true);
});

test("second business chain reuses shared model-driven cmdb and observability records", () => {
  const businessSystemChain = getBusinessChainByResourceId("cmdb-biz-002");
  const hostChain = getBusinessChainByResourceId("cmdb-host-002");
  const databaseChain = getBusinessChainByResourceId("cmdb-db-002");
  const serviceChain = getBusinessChainByResourceId("chain-node-qms-service-001");
  const qmsHost = getCmdbDetail("cmdb-host-002", []);
  const qmsEvent = getEventDetail("evt-2010");
  const qmsAlert = getAlertDetail("alert-003");

  assert.ok(businessSystemChain);
  assert.equal(businessSystemChain?.id, hostChain?.id);
  assert.equal(hostChain?.id, databaseChain?.id);
  assert.equal(databaseChain?.id, serviceChain?.id);
  assert.equal(databaseChain?.name, "QMS 质量追溯系统");
  assert.equal(qmsHost?.modelName, "主机模型");
  assert.equal(qmsEvent?.businessSystemName, "QMS 质量追溯系统");
  assert.equal(qmsAlert?.title, "QMS 追溯应用批次查询延迟升高");
});

test("incident details hydrate root resource name from shared cmdb helper", () => {
  const detail = getIncidentDetail("inc-3001");

  assert.ok(detail);
  assert.equal(detail?.rootResourceName, "MES 交易库主实例");
});

test("mapping debug trace reuses shared resource and history builders", () => {
  const trace = runMappingDebugBySample("sample-002");

  assert.equal(trace.resourceMatch?.resourceName, "MES 交易库主实例");
  assert.equal((trace.relatedChanges ?? []).length > 0, true);
  assert.equal(trace.relatedChanges?.[0]?.ruleId, "map-rule-002");
});

test("default mapping debug trace hydrates resource match via shared builder", () => {
  assert.equal(mappingDebugTrace.resourceMatch?.resourceName, "MES 网关应用主机");
  assert.equal(mappingDebugTrace.resourceMatch?.resourceId, "cmdb-host-001");
});

test("alert and event detail sections remain populated after builder extraction", () => {
  const alert = getAlertDetail("alert-001");
  const event = getEventDetail("evt-2003");

  assert.ok(alert);
  assert.ok(event);
  assert.equal((alert?.recommendedRunbook.length ?? 0) > 0, true);
  assert.equal((alert?.topology.length ?? 0) > 0, true);
  assert.equal((alert?.auditClues.length ?? 0) > 0, true);
  assert.equal((event?.evidence.length ?? 0) > 0, true);
});

test("expanded business chain nodes are reflected in alert topology details", () => {
  const mesAlert = getAlertDetail("alert-001");
  const qmsAlert = getAlertDetail("alert-003");

  assert.ok(mesAlert);
  assert.ok(qmsAlert);
  assert.equal(mesAlert?.topology.some((item) => item.type === "middleware" && item.name === "MES Redis 会话缓存"), true);
  assert.equal(mesAlert?.topology.some((item) => item.type === "job" && item.name === "报工批量导入任务"), true);
  assert.equal(qmsAlert?.topology.some((item) => item.type === "middleware" && item.name === "追溯查询缓存节点"), true);
  assert.equal(qmsAlert?.topology.some((item) => item.type === "job" && item.name === "批次复判查询任务"), true);
});

test("cmdb model registry exposes model, field and relation metadata", () => {
  const models = getCmdbModelSummaries();

  assert.equal(models.length >= 6, true);
  assert.equal(models.some((item) => item.code === "business_system"), true);
  assert.equal(models.some((item) => item.code === "service"), true);
  assert.equal(models.some((item) => item.code === "middleware"), true);
  assert.equal(models.some((item) => item.code === "job"), true);

  const detail = getCmdbModelDetail("cmdb-model-host");
  assert.ok(detail);
  assert.equal(detail?.fields.length > 0, true);
  assert.equal(detail?.outboundRelations.some((item) => item.relationKey === "depends_on"), true);

  const serviceDetail = getCmdbModelDetail("cmdb-model-service");
  assert.ok(serviceDetail);
  assert.equal(serviceDetail?.outboundRelations.some((item) => item.relationKey === "served_by"), true);
  assert.equal(serviceDetail?.outboundRelations.some((item) => item.relationKey === "depends_on"), true);
});

test("cmdb instance summaries carry model metadata", () => {
  const items = getCmdbSummaries([], "汽车集团总部");
  const host = items.find((item) => item.id === "cmdb-host-001");
  const service = items.find((item) => item.id === "chain-node-mes-service-001");
  const middleware = items.find((item) => item.id === "chain-node-qms-middleware-001");
  const job = items.find((item) => item.id === "chain-node-qms-job-001");

  assert.ok(host);
  assert.ok(service);
  assert.ok(middleware);
  assert.ok(job);
  assert.equal(host?.modelId, "cmdb-model-host");
  assert.equal(host?.modelName, "主机模型");
  assert.equal(service?.modelName, "应用服务模型");
  assert.equal(middleware?.resourceType, "middleware");
  assert.equal(job?.resourceType, "job");

  const detail = getCmdbDetail("cmdb-db-001", []);
  assert.ok(detail);
  assert.equal(detail?.modelName, "数据库模型");
  assert.equal((detail?.relations.length ?? 0) > 0, true);
});

test("extended business chain nodes are real cmdb instances with navigable relations", () => {
  const serviceDetail = getCmdbDetail("chain-node-mes-service-001", []);
  const middlewareDetail = getCmdbDetail("chain-node-mes-middleware-001", []);
  const jobDetail = getCmdbDetail("chain-node-qms-job-001", []);

  assert.ok(serviceDetail);
  assert.ok(middlewareDetail);
  assert.ok(jobDetail);
  assert.equal(serviceDetail?.modelName, "应用服务模型");
  assert.equal(serviceDetail?.relations.some((item) => item.relationType === "served_by" && item.targetId === "cmdb-host-001"), true);
  assert.equal(serviceDetail?.relations.some((item) => item.relationType === "depends_on" && item.targetId === "chain-node-mes-middleware-001"), true);
  assert.equal(middlewareDetail?.relations.some((item) => item.relationType === "depends_on" && item.targetId === "cmdb-db-001"), true);
  assert.equal(jobDetail?.relations.some((item) => item.relationType === "writes_to" && item.targetId === "cmdb-db-002"), true);
});

test("cmdb resource context reuses shared alerts incidents and field visibility", () => {
  const context = buildCmdbResourceContext({
    instanceId: "cmdb-db-001",
    states: getFieldVisibilityForRole("plant_operator"),
    alerts,
    incidents,
    getAlertDetail,
  });

  assert.ok(context);
  assert.equal(context?.ownerSummary.ownerTeam, "数据库平台组");
  assert.equal(context?.relatedAlerts.some((item) => item.id === "alert-001"), true);
  assert.equal(context?.relatedIncidents.some((item) => item.id === "inc-3001"), true);
  assert.equal((context?.fieldAccessNotes.length ?? 0) > 0, true);
  assert.equal(context?.topologyRisk, "critical");
});

test("cmdb resource context map filters to visible org scope", () => {
  const contextMap = buildCmdbResourceContextMap({
    states: getFieldVisibilityForRole("plant_operator"),
    primaryOrgName: "一厂",
    alerts: alerts.filter((item) => item.orgName === "一厂"),
    incidents: incidents.filter((item) => item.sourceAlertId === "alert-002"),
    getAlertDetail,
  });

  assert.equal(Boolean(contextMap["cmdb-biz-001"]), true);
  assert.equal(Boolean(contextMap["cmdb-biz-002"]), false);
});

test("createCmdbInstance creates model-driven instance with dynamic field payload", () => {
  const created = createCmdbInstance({
    modelId: "cmdb-model-host",
    name: "MES 新增应用主机",
    code: "HOST-MES-NEW",
    orgName: "一厂",
    resourceDomain: "service",
    status: "running",
    ownerTeamName: "一厂应用保障组",
    fieldValues: {
      hostname: "mes-gateway-02",
      ipAddress: "10.10.2.19",
      maintenanceExpireAt: "2026-08-31",
    },
  });

  assert.equal(created.modelId, "cmdb-model-host");
  assert.equal(created.modelName, "主机模型");
  assert.equal(created.fields.some((item) => item.key === "hostname" && item.value === "mes-gateway-02"), true);
  assert.equal(getCmdbSummaries([], "汽车集团总部").some((item) => item.id === created.id), true);
});

test("createCmdbInstanceRelation binds allowed target by model relation", () => {
  const created = createCmdbInstance({
    modelId: "cmdb-model-host",
    name: "MES 新增应用主机 03",
    code: "HOST-MES-003",
    orgName: "一厂",
    resourceDomain: "service",
    status: "running",
    ownerTeamName: "一厂应用保障组",
    fieldValues: {
      hostname: "mes-gateway-03",
      ipAddress: "10.10.2.20",
    },
  });

  const updated = createCmdbInstanceRelation(created.id, "depends_on", "cmdb-db-001");
  assert.ok(updated);
  assert.equal(updated?.relations.some((item) => item.targetId === "cmdb-db-001" && item.relationType === "depends_on"), true);

  const rejected = createCmdbInstanceRelation(created.id, "supports", "cmdb-biz-001");
  assert.equal(rejected, null);
});

test("deleteCmdbInstanceRelation removes bound instance relation", () => {
  const created = createCmdbInstance({
    modelId: "cmdb-model-host",
    name: "MES 新增应用主机 04",
    code: "HOST-MES-004",
    orgName: "一厂",
    resourceDomain: "service",
    status: "running",
    ownerTeamName: "一厂应用保障组",
    fieldValues: {
      hostname: "mes-gateway-04",
      ipAddress: "10.10.2.21",
    },
  });

  const bound = createCmdbInstanceRelation(created.id, "depends_on", "cmdb-db-001");
  const targetRelation = bound?.relations.find((item) => item.targetId === "cmdb-db-001");
  assert.ok(targetRelation);

  const updated = deleteCmdbInstanceRelation(created.id, targetRelation!.id);
  assert.ok(updated);
  assert.equal(updated?.relations.some((item) => item.id === targetRelation!.id), false);
});

test("updateCmdbInstance mutates existing instance base info", () => {
  const updated = updateCmdbInstance("cmdb-host-001", {
    name: "MES 网关应用主机 A",
    code: "HOST-MES-A",
    orgName: "汽车集团总部",
    status: "warning",
    ownerTeamName: "MES 平台组",
    fieldValues: {},
  });

  assert.ok(updated);
  assert.equal(updated?.name, "MES 网关应用主机 A");
  assert.equal(updated?.code, "HOST-MES-A");
});

test("updateCmdbInstanceRelation mutates existing bound relation", () => {
  const updated = updateCmdbInstanceRelation("cmdb-host-001", "cmdb-host-001-rel-2", "depends_on", "cmdb-db-001");
  assert.ok(updated);
  assert.equal(updated?.relations.some((item) => item.id === "cmdb-host-001-rel-2" && item.targetId === "cmdb-db-001"), true);
});

test("deleteCmdbInstance blocks deletion when relation binding still exists", () => {
  assert.throws(
    () => deleteCmdbInstance("cmdb-host-001"),
    /仍存在关系绑定/,
  );
});

test("createCmdbModelRelation appends editable model relation and refreshes model detail", () => {
  const updated = createCmdbModelRelation("cmdb-model-host", {
    relationKey: "routes_to",
    relationName: "转发到代理",
    toModelId: "cmdb-model-db",
    cardinality: "one_to_many",
    pathGroup: "service_stack",
    description: "用于补充主机到数据库代理或数据库实例的转发链路。",
  });

  assert.ok(updated);
  assert.equal(updated?.outboundRelations.some((item) => item.relationKey === "routes_to"), true);

  const targetDetail = getCmdbModelDetail("cmdb-model-db");
  assert.equal(targetDetail?.inboundRelations.some((item) => item.relationKey === "routes_to"), true);
});

test("createCmdbModelField appends editable field and refreshes field count", () => {
  const updated = createCmdbModelField("cmdb-model-host", {
    fieldKey: "osVersion",
    fieldName: "操作系统版本",
    dataType: "string",
    required: false,
    uniqueKey: false,
    isArray: false,
    visibility: "visible",
    description: "用于补充主机运行环境版本信息。",
  });

  assert.ok(updated);
  assert.equal(updated?.fields.some((item) => item.fieldKey === "osVersion"), true);
  assert.equal(updated?.fieldCount === updated?.fields.length, true);
});

test("createCmdbModel appends draft model into model registry", () => {
  const created = createCmdbModel({
    code: "edge_gateway",
    name: "边缘网关模型",
    resourceDomain: "ot_device",
    description: "用于承接产线边缘网关与现场采集节点。",
  });

  assert.equal(created.status, "draft");
  assert.equal(created.fields.length, 0);
  assert.equal(getCmdbModelSummaries().some((item) => item.id === created.id && item.code === "edge_gateway"), true);
});

test("deleteCmdbModel removes empty draft model", () => {
  const created = createCmdbModel({
    code: "empty_model",
    name: "空白模型",
    resourceDomain: "service",
    description: "用于测试模型删除。",
  });

  const updated = deleteCmdbModel(created.id);
  assert.ok(updated);
  assert.equal(updated?.some((item) => item.id === created.id), false);
});

test("updateCmdbModel mutates model summary and linked relation names", () => {
  const updated = updateCmdbModel("cmdb-model-host", {
    code: "host_runtime",
    name: "主机运行模型",
    resourceDomain: "service",
    description: "用于承接主机运行时与宿主层责任边界。",
  });

  assert.ok(updated);
  assert.equal(updated?.name, "主机运行模型");
  assert.equal(getCmdbModelSummaries().some((item) => item.id === "cmdb-model-host" && item.name === "主机运行模型"), true);
  assert.equal(getCmdbModelDetail("cmdb-model-db")?.inboundRelations.some((item) => item.fromModelName === "主机运行模型"), true);
});

test("deleteCmdbModelField removes field and refreshes field count", () => {
  const created = createCmdbModelField("cmdb-model-host", {
    fieldKey: "regionCode",
    fieldName: "区域编码",
    dataType: "string",
    required: false,
    uniqueKey: false,
    isArray: false,
    visibility: "visible",
    description: "用于测试字段删除。",
  });

  const createdField = created?.fields.find((item) => item.fieldKey === "regionCode");
  assert.ok(createdField);

  const updated = deleteCmdbModelField("cmdb-model-host", createdField!.id);
  assert.ok(updated);
  assert.equal(updated?.fields.some((item) => item.id === createdField!.id), false);
});

test("deleteCmdbModelField blocks deletion when field is already used by instance data", () => {
  assert.throws(
    () => deleteCmdbModelField("cmdb-model-host", "cmdb-field-host-001"),
    /仍被实例/,
  );
});

test("deleteCmdbModelRelation removes relation and refreshes relation count", () => {
  const created = createCmdbModelRelation("cmdb-model-host", {
    relationKey: "linked_cluster",
    relationName: "关联集群",
    toModelId: "cmdb-model-db",
    cardinality: "one_to_many",
    pathGroup: "service_stack",
    description: "用于测试关系删除。",
  });

  const createdRelation = created?.outboundRelations.find((item) => item.relationKey === "linked_cluster");
  assert.ok(createdRelation);

  const updated = deleteCmdbModelRelation("cmdb-model-host", createdRelation!.id);
  assert.ok(updated);
  assert.equal(updated?.outboundRelations.some((item) => item.id === createdRelation!.id), false);
});

test("deleteCmdbModelRelation blocks deletion when relation is already used by instance topology", () => {
  assert.throws(
    () => deleteCmdbModelRelation("cmdb-model-host", "cmdb-model-rel-002"),
    /仍被实例拓扑使用/,
  );
});

test("updateCmdbModelField mutates existing field definition", () => {
  const created = createCmdbModelField("cmdb-model-host", {
    fieldKey: "hostLabel",
    fieldName: "主机标签",
    dataType: "string",
    required: false,
    uniqueKey: false,
    isArray: false,
    visibility: "visible",
    description: "用于测试字段编辑。",
  });
  const targetField = created?.fields.find((item) => item.fieldKey === "hostLabel");
  assert.ok(targetField);

  const updated = updateCmdbModelField("cmdb-model-host", targetField!.id, {
    fieldKey: "hostLabel",
    fieldName: "主机标签集",
    dataType: "json",
    required: false,
    uniqueKey: false,
    isArray: false,
    visibility: "masked",
    description: "编辑后的字段定义。",
  });

  const edited = updated?.fields.find((item) => item.id === targetField!.id);
  assert.equal(edited?.fieldName, "主机标签集");
  assert.equal(edited?.dataType, "json");
  assert.equal(edited?.visibility, "masked");
});

test("updateCmdbModelRelation mutates existing relation definition", () => {
  const created = createCmdbModelRelation("cmdb-model-host", {
    relationKey: "sync_to",
    relationName: "同步到",
    toModelId: "cmdb-model-db",
    cardinality: "one_to_many",
    pathGroup: "service_stack",
    description: "用于测试关系编辑。",
  });
  const targetRelation = created?.outboundRelations.find((item) => item.relationKey === "sync_to");
  assert.ok(targetRelation);

  const updated = updateCmdbModelRelation("cmdb-model-host", targetRelation!.id, {
    relationKey: "routes_to",
    relationName: "路由到",
    toModelId: "cmdb-model-db",
    cardinality: "many_to_many",
    pathGroup: "service_stack",
    description: "编辑后的关系定义。",
  });

  const edited = updated?.outboundRelations.find((item) => item.id === targetRelation!.id);
  assert.equal(edited?.relationName, "路由到");
  assert.equal(edited?.relationKey, "routes_to");
  assert.equal(edited?.cardinality, "many_to_many");
});

test("updateUserPreferences persists mock preference changes", () => {
  const before = getUserPreferences("plant_operator");
  assert.equal(before.defaultLandingPage, "/alerts");

  const updated = updateUserPreferences("plant_operator", {
    themePreference: "dark",
    defaultLandingPage: "/incidents",
    useCompactTables: false,
  });

  assert.equal(updated.themePreference, "dark");
  assert.equal(updated.defaultLandingPage, "/incidents");
  assert.equal(updated.useCompactTables, false);
  assert.equal(getUserPreferences("plant_operator").defaultLandingPage, "/incidents");
});

test("buildUserPreferencesView exposes recommended and resolved landing pages", () => {
  updateUserPreferences("hq_admin", {
    defaultLandingPage: "/dashboard",
  });
  updateUserPreferences("plant_operator", {
    defaultLandingPage: "/incidents",
  });

  const hqView = buildUserPreferencesView("hq_admin");
  const plantView = buildUserPreferencesView("plant_operator");

  assert.equal(hqView.recommendedLandingPage, "/dashboard");
  assert.equal(hqView.resolvedLandingPage, "/dashboard");
  assert.equal(hqView.preferredLandingPageAllowed, true);
  assert.equal(hqView.resolutionSource, "preferred");
  assert.equal(hqView.availableLandingPages[0]?.value, "/dashboard");
  assert.match(hqView.recommendedLandingPageReason, /总部级组织视角|工作台/);

  assert.equal(plantView.recommendedLandingPage, "/alerts");
  assert.equal(plantView.resolvedLandingPage, "/incidents");
  assert.equal(plantView.preferredLandingPageAllowed, true);
  assert.equal(plantView.resolutionSource, "preferred");
  assert.deepEqual(
    plantView.availableLandingPages.map((item) => item.value),
    ["/dashboard", "/alerts", "/incidents", "/cmdb/instances"],
  );
  assert.match(plantView.recommendedLandingPageReason, /值班处置|智能告警研判/);
});

test("createIncidentFromAlert creates only one incident for the same alert", () => {
  const first = createIncidentFromAlert("alert-001");
  const second = createIncidentFromAlert("alert-001");

  assert.ok(first);
  assert.ok(second);
  assert.equal(first?.id, second?.id);
  assert.equal(first?.sourceAlertId, "alert-001");
});

test("createConnector and updateConnector maintain mutable connector registry", () => {
  const created = createConnector({
    name: "测试 webhook",
    connectorType: "generic_webhook",
    sourceSystem: "test-system",
    ownerTeamName: "平台可观测组",
    orgName: "汽车集团总部",
    inboundMode: "webhook",
    mappingProfileName: "Test Profile",
    enabled: true,
  });

  assert.equal(connectors[0].id, created.id);
  assert.equal(created.name, "测试 webhook");

  const updated = updateConnector(created.id, {
    enabled: false,
    ownerTeamName: "测试集成组",
  });

  assert.ok(updated);
  assert.equal(updated?.enabled, false);
  assert.equal(updated?.ownerTeamName, "测试集成组");
  assert.equal(updated?.lastHeartbeatAt, "已停用");
});

test("createMappingRule and updateMappingRule maintain editable rule registry", () => {
  const created = createMappingRule({
    profileName: "Test Mapping",
    ruleType: "route_assignment",
    priority: 180,
    matchExpr: "labels.app -> service.name",
    transformExpr: "assign team=集成测试组",
    enabled: true,
  });

  assert.equal(mappingRules[0].id, created.id);
  assert.equal(created.profileName, "Test Mapping");

  const updated = updateMappingRule(created.id, {
    enabled: false,
    priority: 220,
  });

  assert.ok(updated);
  assert.equal(updated?.enabled, false);
  assert.equal(updated?.priority, 220);
});

test("mapping rule history captures create and update actions", () => {
  const created = createMappingRule({
    profileName: "History Test",
    ruleType: "field_mapping",
    priority: 300,
    matchExpr: "a -> b",
    transformExpr: "normalize",
    enabled: true,
  });
  void updateMappingRule(created.id, {
    enabled: false,
  });

  const history = getMappingRuleHistory(created.id);

  assert.ok(history.length >= 2);
  assert.equal(history[0].ruleId, created.id);
  assert.equal(history[1].ruleId, created.id);
  assert.equal(
    auditLogs.some((item) => item.targetId === created.id && item.targetType === "mapping_rule"),
    true,
  );
});

test("runMappingDebugBySample switches trace by selected sample", () => {
  assert.equal(mappingDebugSamples.length >= 4, true);

  const first = runMappingDebugBySample("sample-001");
  const second = runMappingDebugBySample("sample-002");
  const fourth = runMappingDebugBySample("sample-004");

  assert.equal(first.rawEventId, "raw-evt-1001");
  assert.equal(second.rawEventId, "raw-evt-1002");
  assert.equal(fourth.rawEventId, "raw-evt-1010");
  assert.equal(second.canonicalEvent.resourceDomain, "database");
  assert.equal(fourth.canonicalEvent.title, "QMS 追溯应用批次查询延迟升高");
  assert.equal((second.replaySteps ?? []).length > 0, true);
  assert.equal((fourth.replaySteps ?? []).length > 0, true);
  assert.equal((first.relatedChanges ?? []).length > 0, true);
  assert.equal((second.relatedChanges ?? []).length > 0, true);
  assert.equal((fourth.relatedChanges ?? []).length > 0, true);
});

test("createIncidentFromAlert carries alert analysis context into incident detail", () => {
  const sourceAlert = getAlertDetail("alert-001");
  const incident = createIncidentFromAlert("alert-001");

  assert.ok(sourceAlert);
  assert.ok(incident);
  assert.equal((incident?.relatedChangeCount ?? 0) > 0, true);
  assert.equal((incident?.auditClueCount ?? 0) > 0, true);
  assert.equal((sourceAlert?.recommendedRunbook.length ?? 0) > 0, true);

  const detail = getIncidentDetail(incident!.id);
  const linkedAlert = getAlertDetail("alert-001");
  const currentHost = getCmdbDetail("cmdb-host-001", []);
  assert.ok(detail);
  assert.ok(linkedAlert);
  assert.ok(currentHost);
  assert.equal((detail?.relatedMappingChanges.length ?? 0) > 0, true);
  assert.equal((detail?.auditClues.length ?? 0) > 0, true);
  assert.equal((detail?.operatorNotes.length ?? 0) > 0, true);
  assert.equal(detail?.rootResourceName, currentHost?.name);
  assert.equal(linkedAlert?.incidentStatus, "新建");
  assert.equal(linkedAlert?.status, "acknowledged");
  assert.equal(linkedAlert?.linkedIncidentId, incident?.id);
});

test("updateIncident persists status and appends operator note with audit trail", () => {
  const detailBefore = getIncidentDetail("inc-3001");
  assert.ok(detailBefore);

  const updated = updateIncident("inc-3001", {
    status: "待验证",
    note: "已完成第一轮排查，等待业务侧复核。",
    conclusion: "已完成限流和长事务清理，连接数已回落至安全阈值。",
  });

  assert.ok(updated);
  assert.equal(updated?.status, "待验证");
  assert.equal(updated?.sourceAlertStatus, "monitoring");
  assert.equal(updated?.operatorNotes[0], "已完成第一轮排查，等待业务侧复核。");
  assert.equal(updated?.resolutionSummary, "已完成限流和长事务清理，连接数已回落至安全阈值。");
  assert.equal(getAlertDetail("alert-002")?.incidentStatus, "待验证");
  assert.equal(getAlertDetail("alert-002")?.status, "monitoring");
  assert.equal(
    getAlertDetail("alert-002")?.latestIncidentConclusion?.summary,
    "已完成限流和长事务清理，连接数已回落至安全阈值。",
  );
  assert.equal(
    auditLogs.some((item) => item.targetType === "incident" && item.targetId === "inc-3001"),
    true,
  );
  assert.equal(
    auditLogs.some((item) => item.action === "incident.alert.sync" && item.targetId === "alert-002"),
    true,
  );
  assert.equal(
    auditLogs.some((item) => item.action === "incident.conclusion.update" && item.targetId === "inc-3001"),
    true,
  );
});

test("notifyAlertTeam appends audit clue for alert detail", () => {
  const updated = notifyAlertTeam("alert-002");

  assert.ok(updated);
  assert.equal(updated?.auditClues[0]?.action, "alert.team.notify");
  assert.equal(
    auditLogs.some((item) => item.action === "alert.team.notify" && item.targetId === "alert-002"),
    true,
  );
});

test("updateAlertRunbookStep persists new step status with audit trace", () => {
  const updated = updateAlertRunbookStep("alert-002", "rb-002-step-02", "in_progress");

  assert.ok(updated);
  assert.equal(
    updated?.recommendedRunbook.find((item) => item.id === "rb-002-step-02")?.status,
    "in_progress",
  );
  assert.equal(updated?.auditClues[0]?.action, "alert.runbook.step.update");
});
