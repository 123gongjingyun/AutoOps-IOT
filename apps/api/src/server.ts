import cors from "cors";
import express from "express";
import { pathToFileURL } from "node:url";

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
import {
  alerts,
  auditLogs,
  connectors,
  createConnector,
  createIncidentFromAlert,
  createMappingRule,
  events,
  getAlertDetail,
  getEventDetail,
  getIncidentDetail,
  getMappingRuleHistory,
  getUserPreferences,
  incidents,
  mappingDebugSamples,
  mappingDebugTrace,
  mappingRules,
  notifyAlertTeam,
  rawEvents,
  runMappingDebugBySample,
  updateAlertRunbookStep,
  updateConnector,
  updateIncident,
  updateMappingRule,
  updateUserPreferences,
} from "./mock/observability.js";
import {
  buildCmdbResourceContext,
  buildCmdbResourceContextMap,
} from "./mock/view/cmdb/context.js";
import {
  getFieldVisibilityForRole,
  getMockSession,
  resolveUserKey,
  type UserKey,
  validateMockCredential,
} from "./mock/sessions.js";
import type { LandingPageOption, MenuPermission, UserPreferencesView } from "@autoops-iot/shared";

type TenantScopeId =
  | "hq_global"
  | "hq_only"
  | "plant_a"
  | "plant_b"
  | "plant_c"
  | "shared_platform";

type TenantScopeDefinition = {
  id: TenantScopeId;
  orgNames: string[];
  includeSharedPlatform: boolean;
};

const tenantScopeCatalog: Record<TenantScopeId, TenantScopeDefinition> = {
  hq_global: {
    id: "hq_global",
    orgNames: ["汽车集团总部", "一厂", "二厂", "三厂"],
    includeSharedPlatform: true,
  },
  hq_only: {
    id: "hq_only",
    orgNames: ["汽车集团总部"],
    includeSharedPlatform: true,
  },
  plant_a: {
    id: "plant_a",
    orgNames: ["一厂"],
    includeSharedPlatform: true,
  },
  plant_b: {
    id: "plant_b",
    orgNames: ["二厂"],
    includeSharedPlatform: true,
  },
  plant_c: {
    id: "plant_c",
    orgNames: ["三厂"],
    includeSharedPlatform: true,
  },
  shared_platform: {
    id: "shared_platform",
    orgNames: [],
    includeSharedPlatform: true,
  },
};

const tenantScopeOptionsByUser: Record<UserKey, TenantScopeId[]> = {
  hq_admin: ["hq_global", "hq_only", "plant_a", "plant_b", "plant_c", "shared_platform"],
  plant_operator: ["plant_a"],
};

const landingPageOptions: LandingPageOption[] = [
  { value: "/dashboard", label: "工作台", permission: "dashboard.view" },
  { value: "/alerts", label: "智能告警研判", permission: "alerts.view" },
  { value: "/incidents", label: "工单处置中心", permission: "incidents.view" },
  { value: "/cmdb/instances", label: "CMDB 实例列表", permission: "cmdb.view" },
];

const hasMenuPermission = (permissions: MenuPermission[], key: string) =>
  permissions.some((item) => item.key === key && item.allowed);

const resolveTenantScope = (
  userKey: UserKey,
  requestedScopeId?: string,
): TenantScopeDefinition => {
  const allowedScopeIds = tenantScopeOptionsByUser[userKey];
  const resolvedScopeId = allowedScopeIds.includes(requestedScopeId as TenantScopeId)
    ? (requestedScopeId as TenantScopeId)
    : allowedScopeIds[0];

  return tenantScopeCatalog[resolvedScopeId];
};

const isRecordVisibleInTenantScope = (
  scope: TenantScopeDefinition,
  {
    orgName,
    resourceDomain,
  }: {
    orgName?: string;
    resourceDomain?: string;
  },
) => {
  if (scope.id === "hq_global") {
    return true;
  }

  if (scope.id === "shared_platform") {
    return resourceDomain === "shared_platform";
  }

  if (orgName && scope.orgNames.includes(orgName)) {
    return true;
  }

  return scope.includeSharedPlatform && resourceDomain === "shared_platform";
};

export const getRecommendedLandingPage = (userKey: UserKey, scopeId?: TenantScopeId) => {
  if (scopeId === "plant_a" || scopeId === "plant_b" || scopeId === "plant_c" || scopeId === "shared_platform") {
    return "/alerts";
  }

  const session = getMockSession(userKey);
  const primaryOrgScope = session.orgScopes[0];

  if (
    session.roles.includes("hq_ops_manager") ||
    primaryOrgScope?.mode === "org_and_descendants"
  ) {
    return "/dashboard";
  }

  if (
    session.roles.includes("oncall_engineer") ||
    primaryOrgScope?.mode === "own_org_only"
  ) {
    return "/alerts";
  }

  return "/dashboard";
};

export const getRecommendedLandingPageReason = (userKey: UserKey, scopeId?: TenantScopeId) => {
  if (scopeId === "plant_a" || scopeId === "plant_b" || scopeId === "plant_c") {
    return "当前租户视角聚焦单厂值班，更适合先进入智能告警研判，优先查看本组织待处理告警与联动线索。";
  }

  if (scopeId === "shared_platform") {
    return "当前租户视角聚焦共享平台依赖，更适合先进入智能告警研判查看共享节点高优告警和跨组织影响。";
  }

  const session = getMockSession(userKey);
  const primaryOrgScope = session.orgScopes[0];

  if (
    session.roles.includes("hq_ops_manager") ||
    primaryOrgScope?.mode === "org_and_descendants"
  ) {
    return "当前账号具备总部级组织视角，更适合先进入工作台查看跨组织推进重点与主链路全景。";
  }

  if (
    session.roles.includes("oncall_engineer") ||
    primaryOrgScope?.mode === "own_org_only"
  ) {
    return "当前账号以值班处置为主，更适合先进入智能告警研判，优先查看待处理告警与联动线索。";
  }

  return "当前账号未命中特定角色策略，系统默认先进入工作台。";
};

export const buildUserPreferencesView = (userKey: UserKey, scopeId?: TenantScopeId): UserPreferencesView => {
  const session = getMockSession(userKey);
  const preferences = getUserPreferences(userKey);
  const availableLandingPages = landingPageOptions.filter((item) =>
    hasMenuPermission(session.menuPermissions, item.permission),
  );
  const preferredAllowed = landingPageOptions.some(
    (item) =>
      item.value === preferences.defaultLandingPage &&
      hasMenuPermission(session.menuPermissions, item.permission),
  );
  const recommendedLandingPage = getRecommendedLandingPage(userKey, scopeId);
  const recommendedLandingPageReason = getRecommendedLandingPageReason(userKey, scopeId);
  const recommendedAllowed = landingPageOptions.some(
    (item) =>
      item.value === recommendedLandingPage &&
      hasMenuPermission(session.menuPermissions, item.permission),
  );
  const firstAllowedLandingPage =
    availableLandingPages[0]?.value ??
    "/dashboard";

  const resolvedLandingPage = preferredAllowed
    ? preferences.defaultLandingPage
    : recommendedAllowed
      ? recommendedLandingPage
      : firstAllowedLandingPage;

  return {
    preferences,
    availableLandingPages,
    recommendedLandingPage,
    recommendedLandingPageReason,
    resolvedLandingPage,
    preferredLandingPageAllowed: preferredAllowed,
    resolutionSource: preferredAllowed
      ? "preferred"
      : recommendedAllowed
        ? "recommended"
        : "first_allowed",
  };
};

export const isUserAllowedOrg = (userKey: UserKey, orgName?: string) => {
  const session = getMockSession(userKey);
  if (session.user.username === "hq_admin") {
    return true;
  }

  if (!orgName) {
    return false;
  }

  const allowedOrgNames = new Set(session.orgScopes.map((scope) => scope.orgName));
  return allowedOrgNames.has(orgName);
};

export const resolveAlertOrgName = (alertId: string) =>
  alerts.find((item) => item.id === alertId)?.orgName ?? getAlertDetail(alertId)?.orgName;

export const isUserAllowedAlert = (userKey: UserKey, alertId: string) =>
  isUserAllowedOrg(userKey, resolveAlertOrgName(alertId));

export const isUserAllowedIncident = (userKey: UserKey, incidentId: string) => {
  const incident = incidents.find((item) => item.id === incidentId) ?? getIncidentDetail(incidentId);
  if (!incident) {
    return false;
  }

  return isUserAllowedAlert(userKey, incident.sourceAlertId);
};

const getTenantScopedAlerts = (
  userKey: UserKey,
  scopeId?: string,
) => {
  const scope = resolveTenantScope(userKey, scopeId);
  return alerts.filter((item) =>
    isRecordVisibleInTenantScope(scope, {
      orgName: item.orgName,
      resourceDomain: item.resourceDomain,
    }),
  );
};

const getTenantScopedIncidents = (
  userKey: UserKey,
  scopeId?: string,
) => {
  const allowedAlertIds = new Set(getTenantScopedAlerts(userKey, scopeId).map((item) => item.id));
  return incidents.filter((item) => allowedAlertIds.has(item.sourceAlertId));
};

const getTenantScopedConnectors = (
  userKey: UserKey,
  scopeId?: string,
) => {
  const scope = resolveTenantScope(userKey, scopeId);
  return connectors.filter((item) => {
    if (scope.id === "hq_global") {
      return true;
    }

    if (scope.id === "shared_platform") {
      return item.orgName === "汽车集团总部";
    }

    return item.orgName === "汽车集团总部" || scope.orgNames.includes(item.orgName);
  });
};

const getTenantScopedEvents = (
  userKey: UserKey,
  scopeId?: string,
) => {
  const scope = resolveTenantScope(userKey, scopeId);

  return events.filter((item) => {
    if (scope.id === "hq_global") {
      return true;
    }

    if (scope.id === "shared_platform") {
      return item.resourceDomain === "shared_platform";
    }

    const businessSystemName = item.businessSystemName ?? "";
    const primaryResourceName = item.primaryResourceName ?? "";

    if (scope.orgNames.includes("一厂")) {
      return (
        businessSystemName.includes("MES") ||
        primaryResourceName.includes("MES") ||
        primaryResourceName.includes("焊装")
      );
    }

    if (scope.orgNames.includes("二厂")) {
      return businessSystemName.includes("QMS") || primaryResourceName.includes("QMS");
    }

    if (scope.orgNames.includes("三厂")) {
      return primaryResourceName.includes("能源") || businessSystemName.includes("能源");
    }

    if (scope.orgNames.includes("汽车集团总部")) {
      return item.resourceDomain === "shared_platform" || item.sourceLabel === "事件接入治理";
    }

    return false;
  });
};

const getTenantScopedRawEvents = (
  userKey: UserKey,
  scopeId?: string,
) => {
  const allowedRawEventIds = new Set(getTenantScopedEvents(userKey, scopeId).map((item) => item.rawEventId));
  return rawEvents.filter((item) => allowedRawEventIds.has(item.id));
};

const getTenantScopedAuditLogs = (
  userKey: UserKey,
  scopeId?: string,
) => {
  const session = getMockSession(userKey);
  const scope = resolveTenantScope(userKey, scopeId);
  const baseLogs =
    session.user.username === "hq_admin"
      ? auditLogs
      : auditLogs.filter((item) => item.actorUsername === session.user.username || item.actorOrgName === session.orgScopes[0]?.orgName);

  return baseLogs.filter((item) => {
    if (scope.id === "hq_global") {
      return true;
    }

    if (scope.id === "shared_platform") {
      return item.actorOrgName === "汽车集团总部";
    }

    return item.actorOrgName === "汽车集团总部" || scope.orgNames.includes(item.actorOrgName);
  });
};

const mappingSampleToEventId: Record<string, string> = {
  "sample-001": "evt-2001",
  "sample-002": "evt-2002",
  "sample-003": "evt-2003",
  "sample-004": "evt-2010",
};

const mappingRuleToEventIds: Record<string, string[]> = {
  "map-rule-001": ["evt-2001", "evt-2010"],
  "map-rule-002": ["evt-2002"],
  "map-rule-003": ["evt-2001"],
  "map-rule-004": ["evt-2003"],
};

const getTenantScopedMappingRules = (
  userKey: UserKey,
  scopeId?: string,
) => {
  const allowedEventIds = new Set(getTenantScopedEvents(userKey, scopeId).map((item) => item.id));
  return mappingRules.filter((item) =>
    (mappingRuleToEventIds[item.id] ?? []).some((eventId) => allowedEventIds.has(eventId)),
  );
};

const getTenantScopedMappingRuleHistory = (
  userKey: UserKey,
  scopeId?: string,
  ruleId?: string,
) => {
  const allowedRuleIds = new Set(getTenantScopedMappingRules(userKey, scopeId).map((item) => item.id));
  return getMappingRuleHistory(ruleId).filter((item) => allowedRuleIds.has(item.ruleId));
};

const getTenantScopedMappingDebugSamples = (
  userKey: UserKey,
  scopeId?: string,
) => {
  const allowedEventIds = new Set(getTenantScopedEvents(userKey, scopeId).map((item) => item.id));
  return mappingDebugSamples.filter((item) => allowedEventIds.has(mappingSampleToEventId[item.id] ?? ""));
};

export const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/auth/login", (req, res) => {
    const username = typeof req.body?.username === "string" ? req.body.username : "plant_operator";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const userKey = validateMockCredential(username, password);

    if (!userKey) {
      res.status(401).json({
        error: {
          code: "AUTH_INVALID_CREDENTIALS",
          message: "用户名或密码错误",
        },
        meta: {
          traceId: "trace-auth-login-failed",
        },
      });
      return;
    }

    res.json({
      data: {
        token: `mock-token-${userKey}`,
        session: getMockSession(userKey),
      },
      meta: {
        traceId: "trace-auth-login",
      },
    });
  });

  app.get("/auth/me", (req, res) => {
    const authHeader = req.header("authorization");
    const tokenUserKey =
      authHeader?.startsWith("Bearer mock-token-")
        ? authHeader.replace("Bearer mock-token-", "")
        : undefined;
    const userKey = resolveUserKey(tokenUserKey ?? req.header("x-user-key") ?? undefined);
    res.json({
      data: getMockSession(userKey),
      meta: {
        traceId: "trace-auth-me",
      },
    });
  });

  app.get("/preferences/me", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    res.json({
      data: buildUserPreferencesView(userKey, tenantScope.id),
      meta: {
        traceId: "trace-preferences-me",
      },
    });
  });

  app.put("/preferences/me", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    updateUserPreferences(userKey, {
      themePreference: req.body?.themePreference,
      defaultLandingPage: req.body?.defaultLandingPage,
      useCompactTables: req.body?.useCompactTables,
    });
    res.json({
      data: buildUserPreferencesView(userKey, tenantScope.id),
      meta: {
        traceId: "trace-preferences-update",
      },
    });
  });

  app.get("/audit/logs", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const data = getTenantScopedAuditLogs(userKey, req.header("x-tenant-scope") ?? undefined);

    res.json({
      data,
      meta: {
        traceId: "trace-audit-logs",
        policyTraceId: "policy-trace-audit-logs",
      },
    });
  });

  app.get("/cmdb/instances", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const session = getMockSession(userKey);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const fieldVisibility = getFieldVisibilityForRole(userKey);
    const data = getCmdbSummaries(fieldVisibility, session.orgScopes[0]?.orgName).filter((item) =>
      isRecordVisibleInTenantScope(tenantScope, {
        orgName: item.orgName,
        resourceDomain: item.resourceDomain,
      }),
    );
    res.json({
      data,
      meta: {
        traceId: "trace-cmdb-list",
        policyTraceId: "policy-trace-cmdb-list",
      },
    });
  });

  app.get("/cmdb/contexts", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const session = getMockSession(userKey);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const fieldVisibility = getFieldVisibilityForRole(userKey);
    const scopedAlerts = getTenantScopedAlerts(userKey, tenantScope.id);
    const scopedIncidents = getTenantScopedIncidents(userKey, tenantScope.id);

    res.json({
      data: buildCmdbResourceContextMap({
        states: fieldVisibility,
        primaryOrgName: session.orgScopes[0]?.orgName,
        alerts: scopedAlerts,
        incidents: scopedIncidents,
        getAlertDetail,
      }),
      meta: {
        traceId: "trace-cmdb-context-map",
        policyTraceId: "policy-trace-cmdb-context-map",
      },
    });
  });

  app.get("/cmdb/models", (_req, res) => {
    res.json({
      data: getCmdbModelSummaries(),
      meta: {
        traceId: "trace-cmdb-model-list",
      },
    });
  });

  app.get("/cmdb/models/:id", (req, res) => {
    const detail = getCmdbModelDetail(req.params.id);
    if (!detail) {
      res.status(404).json({
        error: {
          code: "CMDB_MODEL_NOT_FOUND",
          message: "CMDB 模型不存在",
        },
        meta: {
          traceId: "trace-cmdb-model-not-found",
        },
      });
      return;
    }

    res.json({
      data: detail,
      meta: {
        traceId: "trace-cmdb-model-detail",
      },
    });
  });

  app.post("/cmdb/models", (req, res) => {
    const created = createCmdbModel({
      code: typeof req.body?.code === "string" ? req.body.code : "custom_model",
      name: typeof req.body?.name === "string" ? req.body.name : "未命名模型",
      resourceDomain: typeof req.body?.resourceDomain === "string" ? req.body.resourceDomain : "service",
      description: typeof req.body?.description === "string" ? req.body.description : "待补模型说明",
    });

    res.status(201).json({
      data: created,
      meta: {
        traceId: "trace-cmdb-model-created",
      },
    });
  });

  app.put("/cmdb/models/:id", (req, res) => {
    const updated = updateCmdbModel(req.params.id, {
      code: typeof req.body?.code === "string" ? req.body.code : "custom_model",
      name: typeof req.body?.name === "string" ? req.body.name : "未命名模型",
      resourceDomain: typeof req.body?.resourceDomain === "string" ? req.body.resourceDomain : "service",
      description: typeof req.body?.description === "string" ? req.body.description : "待补模型说明",
    });

    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_MODEL_UPDATE_FAILED",
          message: "模型更新失败，模型不存在",
        },
        meta: {
          traceId: "trace-cmdb-model-update-failed",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-model-updated",
      },
    });
  });

  app.delete("/cmdb/models/:id", (req, res) => {
    let updated;
    try {
      updated = deleteCmdbModel(req.params.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : "模型删除失败";
      res.status(409).json({
        error: {
          code: "CMDB_MODEL_DELETE_CONFLICT",
          message,
        },
        meta: {
          traceId: "trace-cmdb-model-delete-conflict",
        },
      });
      return;
    }
    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_MODEL_DELETE_FAILED",
          message: "模型删除失败，模型不存在",
        },
        meta: {
          traceId: "trace-cmdb-model-delete-failed",
        },
      });
      return;
    }
    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-model-deleted",
      },
    });
  });

  app.post("/cmdb/models/:id/relations", (req, res) => {
    const updated = createCmdbModelRelation(req.params.id, {
      relationKey: typeof req.body?.relationKey === "string" ? req.body.relationKey : "relates_to",
      relationName: typeof req.body?.relationName === "string" ? req.body.relationName : "关联资源",
      toModelId: typeof req.body?.toModelId === "string" ? req.body.toModelId : "",
      cardinality:
        req.body?.cardinality === "one_to_one" ||
        req.body?.cardinality === "one_to_many" ||
        req.body?.cardinality === "many_to_many"
          ? req.body.cardinality
          : "one_to_many",
      pathGroup: typeof req.body?.pathGroup === "string" ? req.body.pathGroup : "default_path",
      description: typeof req.body?.description === "string" ? req.body.description : "待补关系说明",
    });

    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_MODEL_RELATION_CREATE_FAILED",
          message: "模型关系创建失败，源模型或目标模型不存在",
        },
        meta: {
          traceId: "trace-cmdb-model-relation-create-failed",
        },
      });
      return;
    }

    res.status(201).json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-model-relation-created",
      },
    });
  });

  app.put("/cmdb/models/:id/relations/:relationId", (req, res) => {
    const updated = updateCmdbModelRelation(req.params.id, req.params.relationId, {
      relationKey: typeof req.body?.relationKey === "string" ? req.body.relationKey : "relates_to",
      relationName: typeof req.body?.relationName === "string" ? req.body.relationName : "关联资源",
      toModelId: typeof req.body?.toModelId === "string" ? req.body.toModelId : "",
      cardinality:
        req.body?.cardinality === "one_to_one" ||
        req.body?.cardinality === "one_to_many" ||
        req.body?.cardinality === "many_to_many"
          ? req.body.cardinality
          : "one_to_many",
      pathGroup: typeof req.body?.pathGroup === "string" ? req.body.pathGroup : "default_path",
      description: typeof req.body?.description === "string" ? req.body.description : "待补关系说明",
    });

    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_MODEL_RELATION_UPDATE_FAILED",
          message: "模型关系更新失败，关系、模型或目标模型不存在",
        },
        meta: {
          traceId: "trace-cmdb-model-relation-update-failed",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-model-relation-updated",
      },
    });
  });

  app.post("/cmdb/models/:id/fields", (req, res) => {
    const updated = createCmdbModelField(req.params.id, {
      fieldKey: typeof req.body?.fieldKey === "string" ? req.body.fieldKey : "customField",
      fieldName: typeof req.body?.fieldName === "string" ? req.body.fieldName : "自定义字段",
      dataType:
        req.body?.dataType === "string" ||
        req.body?.dataType === "text" ||
        req.body?.dataType === "number" ||
        req.body?.dataType === "boolean" ||
        req.body?.dataType === "date" ||
        req.body?.dataType === "datetime" ||
        req.body?.dataType === "enum" ||
        req.body?.dataType === "json"
          ? req.body.dataType
          : "string",
      required: Boolean(req.body?.required),
      uniqueKey: Boolean(req.body?.uniqueKey),
      isArray: Boolean(req.body?.isArray),
      visibility:
        req.body?.visibility === "visible" ||
        req.body?.visibility === "masked" ||
        req.body?.visibility === "hidden"
          ? req.body.visibility
          : "visible",
      description: typeof req.body?.description === "string" ? req.body.description : "待补字段说明",
      enumOptions: Array.isArray(req.body?.enumOptions)
        ? req.body.enumOptions.filter((item: unknown): item is string => typeof item === "string")
        : [],
    });

    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_MODEL_FIELD_CREATE_FAILED",
          message: "模型字段创建失败，模型不存在",
        },
        meta: {
          traceId: "trace-cmdb-model-field-create-failed",
        },
      });
      return;
    }

    res.status(201).json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-model-field-created",
      },
    });
  });

  app.put("/cmdb/models/:id/fields/:fieldId", (req, res) => {
    const updated = updateCmdbModelField(req.params.id, req.params.fieldId, {
      fieldKey: typeof req.body?.fieldKey === "string" ? req.body.fieldKey : "customField",
      fieldName: typeof req.body?.fieldName === "string" ? req.body.fieldName : "自定义字段",
      dataType:
        req.body?.dataType === "string" ||
        req.body?.dataType === "text" ||
        req.body?.dataType === "number" ||
        req.body?.dataType === "boolean" ||
        req.body?.dataType === "date" ||
        req.body?.dataType === "datetime" ||
        req.body?.dataType === "enum" ||
        req.body?.dataType === "json"
          ? req.body.dataType
          : "string",
      required: Boolean(req.body?.required),
      uniqueKey: Boolean(req.body?.uniqueKey),
      isArray: Boolean(req.body?.isArray),
      visibility:
        req.body?.visibility === "visible" ||
        req.body?.visibility === "masked" ||
        req.body?.visibility === "hidden"
          ? req.body.visibility
          : "visible",
      description: typeof req.body?.description === "string" ? req.body.description : "待补字段说明",
      enumOptions: Array.isArray(req.body?.enumOptions)
        ? req.body.enumOptions.filter((item: unknown): item is string => typeof item === "string")
        : [],
    });

    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_MODEL_FIELD_UPDATE_FAILED",
          message: "模型字段更新失败，字段或模型不存在",
        },
        meta: {
          traceId: "trace-cmdb-model-field-update-failed",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-model-field-updated",
      },
    });
  });

  app.delete("/cmdb/models/:id/fields/:fieldId", (req, res) => {
    let updated;
    try {
      updated = deleteCmdbModelField(req.params.id, req.params.fieldId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "模型字段删除失败";
      res.status(409).json({
        error: {
          code: "CMDB_MODEL_FIELD_DELETE_CONFLICT",
          message,
        },
        meta: {
          traceId: "trace-cmdb-model-field-delete-conflict",
        },
      });
      return;
    }
    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_MODEL_FIELD_DELETE_FAILED",
          message: "模型字段删除失败，字段或模型不存在",
        },
        meta: {
          traceId: "trace-cmdb-model-field-delete-failed",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-model-field-deleted",
      },
    });
  });

  app.delete("/cmdb/models/:id/relations/:relationId", (req, res) => {
    let updated;
    try {
      updated = deleteCmdbModelRelation(req.params.id, req.params.relationId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "模型关系删除失败";
      res.status(409).json({
        error: {
          code: "CMDB_MODEL_RELATION_DELETE_CONFLICT",
          message,
        },
        meta: {
          traceId: "trace-cmdb-model-relation-delete-conflict",
        },
      });
      return;
    }
    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_MODEL_RELATION_DELETE_FAILED",
          message: "模型关系删除失败，关系或模型不存在",
        },
        meta: {
          traceId: "trace-cmdb-model-relation-delete-failed",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-model-relation-deleted",
      },
    });
  });

  app.post("/cmdb/instances", (req, res) => {
    const created = createCmdbInstance({
      modelId: typeof req.body?.modelId === "string" ? req.body.modelId : "cmdb-model-host",
      name: typeof req.body?.name === "string" ? req.body.name : "未命名实例",
      code: typeof req.body?.code === "string" ? req.body.code : "CMDB-CUSTOM",
      orgName: typeof req.body?.orgName === "string" ? req.body.orgName : "汽车集团总部",
      resourceDomain: typeof req.body?.resourceDomain === "string" ? req.body.resourceDomain : "service",
      status: typeof req.body?.status === "string" ? req.body.status : "running",
      ownerTeamName: typeof req.body?.ownerTeamName === "string" ? req.body.ownerTeamName : "待分配团队",
      fieldValues: typeof req.body?.fieldValues === "object" && req.body?.fieldValues
        ? req.body.fieldValues
        : {},
    });

    res.status(201).json({
      data: created,
      meta: {
        traceId: "trace-cmdb-instance-created",
      },
    });
  });

  app.post("/cmdb/instances/:id/relations", (req, res) => {
    const updated = createCmdbInstanceRelation(
      req.params.id,
      typeof req.body?.relationKey === "string" ? req.body.relationKey : "",
      typeof req.body?.targetInstanceId === "string" ? req.body.targetInstanceId : "",
    );

    if (!updated) {
      res.status(400).json({
        error: {
          code: "CMDB_RELATION_CREATE_FAILED",
          message: "实例关系创建失败，可能是关系不合法或目标实例不存在",
        },
        meta: {
          traceId: "trace-cmdb-relation-create-failed",
        },
      });
      return;
    }

    res.status(201).json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-relation-created",
      },
    });
  });

  app.put("/cmdb/instances/:id/relations/:relationId", (req, res) => {
    const updated = updateCmdbInstanceRelation(
      req.params.id,
      req.params.relationId,
      typeof req.body?.relationKey === "string" ? req.body.relationKey : "",
      typeof req.body?.targetInstanceId === "string" ? req.body.targetInstanceId : "",
    );
    if (!updated) {
      res.status(400).json({
        error: {
          code: "CMDB_RELATION_UPDATE_FAILED",
          message: "实例关系更新失败，关系不合法、目标实例不存在或关系不存在",
        },
        meta: {
          traceId: "trace-cmdb-relation-update-failed",
        },
      });
      return;
    }
    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-relation-updated",
      },
    });
  });

  app.delete("/cmdb/instances/:id/relations/:relationId", (req, res) => {
    const updated = deleteCmdbInstanceRelation(req.params.id, req.params.relationId);
    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_RELATION_DELETE_FAILED",
          message: "实例关系删除失败，关系或实例不存在",
        },
        meta: {
          traceId: "trace-cmdb-relation-delete-failed",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-relation-deleted",
      },
    });
  });

  app.get("/cmdb/instances/:id", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const detail = getCmdbDetail(req.params.id, getFieldVisibilityForRole(userKey));
    if (!detail) {
      res.status(404).json({
        error: {
          code: "CMDB_INSTANCE_NOT_FOUND",
          message: "CMDB 实例不存在",
        },
        meta: {
          traceId: "trace-cmdb-detail-not-found",
        },
      });
      return;
    }

    if (!isRecordVisibleInTenantScope(tenantScope, { orgName: detail.orgName, resourceDomain: detail.resourceDomain })) {
      res.status(403).json({
        error: {
          code: "CMDB_INSTANCE_FORBIDDEN",
          message: "当前租户视角无权查看该资源",
        },
        meta: {
          traceId: "trace-cmdb-detail-forbidden",
          policyTraceId: "policy-trace-cmdb-detail-denied",
        },
      });
      return;
    }

    res.json({
      data: detail,
      meta: {
        traceId: "trace-cmdb-detail",
        policyTraceId: "policy-trace-cmdb-detail",
      },
    });
  });

  app.get("/cmdb/instances/:id/context", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const detail = getCmdbDetail(req.params.id, getFieldVisibilityForRole(userKey));
    if (!detail || !isRecordVisibleInTenantScope(tenantScope, { orgName: detail.orgName, resourceDomain: detail.resourceDomain })) {
      res.status(403).json({
        error: {
          code: "CMDB_INSTANCE_CONTEXT_FORBIDDEN",
          message: "当前租户视角无权查看该资源上下文",
        },
        meta: {
          traceId: "trace-cmdb-context-forbidden",
          policyTraceId: "policy-trace-cmdb-context-denied",
        },
      });
      return;
    }
    const context = buildCmdbResourceContext({
      instanceId: req.params.id,
      states: getFieldVisibilityForRole(userKey),
      alerts: getTenantScopedAlerts(userKey, tenantScope.id),
      incidents: getTenantScopedIncidents(userKey, tenantScope.id),
      getAlertDetail,
    });

    if (!context) {
      res.status(404).json({
        error: {
          code: "CMDB_INSTANCE_CONTEXT_NOT_FOUND",
          message: "CMDB 实例上下文不存在",
        },
        meta: {
          traceId: "trace-cmdb-context-not-found",
        },
      });
      return;
    }

    res.json({
      data: context,
      meta: {
        traceId: "trace-cmdb-context-detail",
        policyTraceId: "policy-trace-cmdb-context-detail",
      },
    });
  });

  app.put("/cmdb/instances/:id", (req, res) => {
    const detail = getCmdbDetail(req.params.id, []);
    if (!detail) {
      res.status(404).json({
        error: {
          code: "CMDB_INSTANCE_UPDATE_FAILED",
          message: "CMDB 实例不存在",
        },
        meta: {
          traceId: "trace-cmdb-instance-update-failed",
        },
      });
      return;
    }

    const updated = updateCmdbInstance(req.params.id, {
      name: typeof req.body?.name === "string" ? req.body.name : detail.name,
      code: typeof req.body?.code === "string" ? req.body.code : detail.code,
      orgName: typeof req.body?.orgName === "string" ? req.body.orgName : detail.orgName,
      status: typeof req.body?.status === "string" ? req.body.status : detail.status,
      ownerTeamName: typeof req.body?.ownerTeamName === "string" ? req.body.ownerTeamName : detail.ownerTeamName,
      fieldValues: typeof req.body?.fieldValues === "object" && req.body?.fieldValues ? req.body.fieldValues : {},
    });

    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-instance-updated",
      },
    });
  });

  app.delete("/cmdb/instances/:id", (req, res) => {
    let updated;
    try {
      updated = deleteCmdbInstance(req.params.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : "实例删除失败";
      res.status(409).json({
        error: {
          code: "CMDB_INSTANCE_DELETE_CONFLICT",
          message,
        },
        meta: {
          traceId: "trace-cmdb-instance-delete-conflict",
        },
      });
      return;
    }
    if (!updated) {
      res.status(404).json({
        error: {
          code: "CMDB_INSTANCE_DELETE_FAILED",
          message: "CMDB 实例不存在",
        },
        meta: {
          traceId: "trace-cmdb-instance-delete-failed",
        },
      });
      return;
    }
    res.json({
      data: updated,
      meta: {
        traceId: "trace-cmdb-instance-deleted",
      },
    });
  });

  app.get("/cmdb/instances/:id/relations", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const detail = getCmdbDetail(req.params.id, getFieldVisibilityForRole(userKey));
    if (!detail) {
      res.status(404).json({
        error: {
          code: "CMDB_RELATION_NOT_FOUND",
          message: "CMDB 关系不存在",
        },
        meta: {
          traceId: "trace-cmdb-relation-not-found",
        },
      });
      return;
    }

    res.json({
      data: detail.relations,
      meta: {
        traceId: "trace-cmdb-relations",
        policyTraceId: "policy-trace-cmdb-relations",
      },
    });
  });

  app.get("/mapping/rules", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    res.json({
      data: getTenantScopedMappingRules(userKey, req.header("x-tenant-scope") ?? undefined),
      meta: {
        traceId: "trace-mapping-rules",
      },
    });
  });

  app.get("/mapping/rules/history", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const ruleId = typeof req.query.ruleId === "string" ? req.query.ruleId : undefined;
    res.json({
      data: getTenantScopedMappingRuleHistory(
        userKey,
        req.header("x-tenant-scope") ?? undefined,
        ruleId,
      ),
      meta: {
        traceId: "trace-mapping-rule-history",
      },
    });
  });

  app.post("/mapping/rules", (req, res) => {
    const created = createMappingRule({
      profileName: typeof req.body?.profileName === "string" ? req.body.profileName : "未命名 Profile",
      ruleType: typeof req.body?.ruleType === "string" ? req.body.ruleType : "field_mapping",
      priority: typeof req.body?.priority === "number" ? req.body.priority : 100,
      matchExpr: typeof req.body?.matchExpr === "string" ? req.body.matchExpr : "",
      transformExpr: typeof req.body?.transformExpr === "string" ? req.body.transformExpr : "",
      enabled: req.body?.enabled !== false,
    });

    res.status(201).json({
      data: created,
      meta: {
        traceId: "trace-mapping-rule-created",
      },
    });
  });

  app.patch("/mapping/rules/:id", (req, res) => {
    const updated = updateMappingRule(req.params.id, {
      profileName: req.body?.profileName,
      ruleType: req.body?.ruleType,
      priority: req.body?.priority,
      matchExpr: req.body?.matchExpr,
      transformExpr: req.body?.transformExpr,
      enabled: req.body?.enabled,
    });
    if (!updated) {
      res.status(404).json({
        error: {
          code: "MAPPING_RULE_NOT_FOUND",
          message: "映射规则不存在",
        },
        meta: {
          traceId: "trace-mapping-rule-not-found",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-mapping-rule-updated",
      },
    });
  });

  app.get("/mapping/debug/samples", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    res.json({
      data: getTenantScopedMappingDebugSamples(userKey, req.header("x-tenant-scope") ?? undefined),
      meta: {
        traceId: "trace-mapping-debug-samples",
      },
    });
  });

  app.post("/mapping/debug/run", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const sampleId = typeof req.body?.sampleId === "string" ? req.body.sampleId : undefined;
    const allowedSampleIds = new Set(
      getTenantScopedMappingDebugSamples(userKey, req.header("x-tenant-scope") ?? undefined).map((item) => item.id),
    );
    const resolvedSampleId = sampleId ?? [...allowedSampleIds][0];

    if (!resolvedSampleId || !allowedSampleIds.has(resolvedSampleId)) {
      res.status(403).json({
        error: {
          code: "MAPPING_DEBUG_FORBIDDEN",
          message: "当前租户视角无权查看该调试样本",
        },
        meta: {
          traceId: "trace-mapping-debug-forbidden",
        },
      });
      return;
    }

    res.json({
      data: runMappingDebugBySample(resolvedSampleId),
      meta: {
        traceId: "trace-mapping-debug",
      },
    });
  });

  app.get("/raw-events", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    res.json({
      data: getTenantScopedRawEvents(userKey, req.header("x-tenant-scope") ?? undefined),
      meta: {
        traceId: "trace-raw-events",
      },
    });
  });

  app.get("/connectors", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const data = getTenantScopedConnectors(userKey, req.header("x-tenant-scope") ?? undefined);

    res.json({
      data,
      meta: {
        traceId: "trace-connectors-list",
        policyTraceId: "policy-trace-connectors-list",
      },
    });
  });

  app.post("/connectors", (req, res) => {
    const created = createConnector({
      name: typeof req.body?.name === "string" ? req.body.name : "未命名接入源",
      connectorType: typeof req.body?.connectorType === "string" ? req.body.connectorType : "generic_webhook",
      sourceSystem: typeof req.body?.sourceSystem === "string" ? req.body.sourceSystem : "unknown",
      ownerTeamName: typeof req.body?.ownerTeamName === "string" ? req.body.ownerTeamName : "待分配",
      orgName: typeof req.body?.orgName === "string" ? req.body.orgName : "汽车集团总部",
      inboundMode: typeof req.body?.inboundMode === "string" ? req.body.inboundMode : "webhook",
      mappingProfileName: typeof req.body?.mappingProfileName === "string" ? req.body.mappingProfileName : "未配置",
      enabled: req.body?.enabled !== false,
    });

    res.status(201).json({
      data: created,
      meta: {
        traceId: "trace-connector-created",
      },
    });
  });

  app.patch("/connectors/:id", (req, res) => {
    const updated = updateConnector(req.params.id, {
      name: req.body?.name,
      connectorType: req.body?.connectorType,
      sourceSystem: req.body?.sourceSystem,
      ownerTeamName: req.body?.ownerTeamName,
      orgName: req.body?.orgName,
      inboundMode: req.body?.inboundMode,
      mappingProfileName: req.body?.mappingProfileName,
      enabled: req.body?.enabled,
    });
    if (!updated) {
      res.status(404).json({
        error: {
          code: "CONNECTOR_NOT_FOUND",
          message: "接入源不存在",
        },
        meta: {
          traceId: "trace-connector-not-found",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-connector-updated",
      },
    });
  });

  app.get("/events", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    res.json({
      data: getTenantScopedEvents(userKey, req.header("x-tenant-scope") ?? undefined),
      meta: {
        traceId: "trace-events",
      },
    });
  });

  app.get("/events/:id", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const scopedEventIds = new Set(
      getTenantScopedEvents(userKey, req.header("x-tenant-scope") ?? undefined).map((item) => item.id),
    );
    const detail = getEventDetail(req.params.id);
    if (!detail) {
      res.status(404).json({
        error: {
          code: "EVENT_NOT_FOUND",
          message: "标准事件不存在",
        },
        meta: {
          traceId: "trace-event-not-found",
        },
      });
      return;
    }

    if (!scopedEventIds.has(detail.id)) {
      res.status(403).json({
        error: {
          code: "EVENT_FORBIDDEN",
          message: "当前租户视角无权查看该标准事件",
        },
        meta: {
          traceId: "trace-event-forbidden",
        },
      });
      return;
    }

    res.json({
      data: detail,
      meta: {
        traceId: "trace-event-detail",
      },
    });
  });

  app.get("/alerts", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const data = getTenantScopedAlerts(userKey, req.header("x-tenant-scope") ?? undefined);

    res.json({
      data,
      meta: {
        traceId: "trace-alerts-list",
        policyTraceId: "policy-trace-alerts-list",
      },
    });
  });

  app.get("/alerts/:id", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const detail = getAlertDetail(req.params.id);
    if (!detail) {
      res.status(404).json({
        error: {
          code: "ALERT_NOT_FOUND",
          message: "告警不存在",
        },
        meta: {
          traceId: "trace-alert-not-found",
        },
      });
      return;
    }

    if (!isUserAllowedAlert(userKey, req.params.id) || !isRecordVisibleInTenantScope(tenantScope, { orgName: detail.orgName, resourceDomain: detail.resourceDomain })) {
      res.status(403).json({
        error: {
          code: "ALERT_FORBIDDEN",
          message: "无权查看该告警",
        },
        meta: {
          traceId: "trace-alert-forbidden",
          policyTraceId: "policy-trace-alert-detail-denied",
        },
      });
      return;
    }

    res.json({
      data: detail,
      meta: {
        traceId: "trace-alert-detail",
        policyTraceId: "policy-trace-alert-detail",
      },
    });
  });

  app.post("/alerts/:id/notify", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const alertDetail = getAlertDetail(req.params.id);
    if (!isUserAllowedAlert(userKey, req.params.id) || !alertDetail || !isRecordVisibleInTenantScope(tenantScope, { orgName: alertDetail.orgName, resourceDomain: alertDetail.resourceDomain })) {
      res.status(403).json({
        error: {
          code: "ALERT_FORBIDDEN",
          message: "无权通知该告警的责任团队",
        },
        meta: {
          traceId: "trace-alert-notify-forbidden",
          policyTraceId: "policy-trace-alert-notify-denied",
        },
      });
      return;
    }

    const updated = notifyAlertTeam(req.params.id);
    if (!updated) {
      res.status(404).json({
        error: {
          code: "ALERT_NOT_FOUND",
          message: "告警不存在",
        },
        meta: {
          traceId: "trace-alert-notify-not-found",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-alert-notify",
      },
    });
  });

  app.patch("/alerts/:id/runbook/:stepId", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const alertDetail = getAlertDetail(req.params.id);
    if (!isUserAllowedAlert(userKey, req.params.id) || !alertDetail || !isRecordVisibleInTenantScope(tenantScope, { orgName: alertDetail.orgName, resourceDomain: alertDetail.resourceDomain })) {
      res.status(403).json({
        error: {
          code: "ALERT_FORBIDDEN",
          message: "无权更新该告警的处置步骤",
        },
        meta: {
          traceId: "trace-alert-runbook-forbidden",
          policyTraceId: "policy-trace-alert-runbook-denied",
        },
      });
      return;
    }

    const updated = updateAlertRunbookStep(
      req.params.id,
      req.params.stepId,
      req.body?.status,
    );
    if (!updated) {
      res.status(404).json({
        error: {
          code: "ALERT_RUNBOOK_STEP_NOT_FOUND",
          message: "告警或处置步骤不存在",
        },
        meta: {
          traceId: "trace-alert-runbook-not-found",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-alert-runbook-updated",
      },
    });
  });

  app.get("/incidents", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const data = getTenantScopedIncidents(userKey, req.header("x-tenant-scope") ?? undefined);

    res.json({
      data,
      meta: {
        traceId: "trace-incidents",
        policyTraceId: "policy-trace-incidents-list",
      },
    });
  });

  app.get("/incidents/:id", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const detail = getIncidentDetail(req.params.id);
    if (!detail) {
      res.status(404).json({
        error: {
          code: "INCIDENT_NOT_FOUND",
          message: "Incident 不存在",
        },
        meta: {
          traceId: "trace-incident-not-found",
        },
      });
      return;
    }

    const sourceAlert = getAlertDetail(detail.sourceAlertId);
    if (
      !isUserAllowedIncident(userKey, req.params.id) ||
      !sourceAlert ||
      !isRecordVisibleInTenantScope(tenantScope, { orgName: sourceAlert.orgName, resourceDomain: sourceAlert.resourceDomain })
    ) {
      res.status(403).json({
        error: {
          code: "INCIDENT_FORBIDDEN",
          message: "无权查看该工单",
        },
        meta: {
          traceId: "trace-incident-forbidden",
          policyTraceId: "policy-trace-incident-detail-denied",
        },
      });
      return;
    }

    res.json({
      data: detail,
      meta: {
        traceId: "trace-incident-detail",
        policyTraceId: "policy-trace-incident-detail",
      },
    });
  });

  app.patch("/incidents/:id", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const incidentDetail = getIncidentDetail(req.params.id);
    const sourceAlert = incidentDetail ? getAlertDetail(incidentDetail.sourceAlertId) : null;
    if (
      !isUserAllowedIncident(userKey, req.params.id) ||
      !sourceAlert ||
      !isRecordVisibleInTenantScope(tenantScope, { orgName: sourceAlert.orgName, resourceDomain: sourceAlert.resourceDomain })
    ) {
      res.status(403).json({
        error: {
          code: "INCIDENT_FORBIDDEN",
          message: "无权更新该工单",
        },
        meta: {
          traceId: "trace-incident-update-forbidden",
          policyTraceId: "policy-trace-incident-update-denied",
        },
      });
      return;
    }

    const updated = updateIncident(req.params.id, {
      status: req.body?.status,
      note: req.body?.note,
      conclusion: req.body?.conclusion,
    });
    if (!updated) {
      res.status(404).json({
        error: {
          code: "INCIDENT_NOT_FOUND",
          message: "Incident 不存在",
        },
        meta: {
          traceId: "trace-incident-update-not-found",
        },
      });
      return;
    }

    res.json({
      data: updated,
      meta: {
        traceId: "trace-incident-updated",
      },
    });
  });

  app.post("/alerts/:id/create-incident", (req, res) => {
    const userKey = resolveUserKey(req.header("x-user-key") ?? undefined);
    const tenantScope = resolveTenantScope(userKey, req.header("x-tenant-scope") ?? undefined);
    const alertDetail = getAlertDetail(req.params.id);
    if (!isUserAllowedAlert(userKey, req.params.id) || !alertDetail || !isRecordVisibleInTenantScope(tenantScope, { orgName: alertDetail.orgName, resourceDomain: alertDetail.resourceDomain })) {
      res.status(403).json({
        error: {
          code: "ALERT_FORBIDDEN",
          message: "无权为该告警创建工单",
        },
        meta: {
          traceId: "trace-incident-create-forbidden",
          policyTraceId: "policy-trace-incident-create-denied",
        },
      });
      return;
    }

    const incident = createIncidentFromAlert(req.params.id);
    if (!incident) {
      res.status(404).json({
        error: {
          code: "ALERT_NOT_FOUND",
          message: "无法为不存在的告警创建工单",
        },
        meta: {
          traceId: "trace-incident-create-not-found",
        },
      });
      return;
    }

    res.json({
      data: incident,
      meta: {
        traceId: "trace-incident-created",
      },
    });
  });

  return app;
};

const port = Number(process.env.PORT ?? 3101);
const app = createApp();
const isDirectRun =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  app.listen(port, () => {
    console.log(`AutoOps-IOT API listening on http://localhost:${port}`);
  });
}
