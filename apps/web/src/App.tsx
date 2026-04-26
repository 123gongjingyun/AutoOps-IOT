import type {
  AlertDetail,
  AlertRunbookStep,
  AlertRunbookUpdateDraft,
  AlertSummary,
  AuditLogEntry,
  CmdbModelDraft,
  CmdbModelDetail,
  CmdbModelFieldDraft,
  CmdbModelRelationDraft,
  CmdbModelSummary,
  CmdbInstanceDraft,
  CmdbInstanceSummary,
  CmdbInstanceRelationDraft,
  CmdbResourceContext,
  ConnectorDraft,
  ConnectorSummary,
  CmdbInstanceDetail,
  EventDetail,
  EventSummary,
  IncidentDetail,
  IncidentSummary,
  IncidentUpdateDraft,
  MappingDebugSample,
  MappingRuleDraft,
  MappingRuleHistoryEntry,
  MappingDebugTrace,
  MappingRuleSummary,
  MenuPermission,
  RawEventSummary,
  ThemePreference,
  UserPreferences,
  UserPreferencesView,
  UserSession,
} from "@autoops-iot/shared";
import { Fragment, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ColumnSettingsPopover,
  TablePagination,
  TableShell,
  TableToolbar,
  useTablePagination,
} from "./components/table-tools";
import {
  EventCenterShell,
  FlowSequenceCard,
  PagePurposeStrip,
  PlaceholderPage,
  type FlowStep,
} from "./components/app-shells";
import {
  fallbackMetricDerivedEvents,
  isMappingSampleVisibleInTenantScope,
} from "./event-center/mock-data";
import {
  createConnectorRequest,
  fetchConnectors,
  fetchMappingDebugSamples,
  fetchMappingRules,
  fetchRawEvents,
  mergeFallbackEvents,
  runMappingDebug,
  updateConnectorRequest,
} from "./event-center/api";
import {
  alertIdToTitleMap,
  eventSourceLabel,
  eventSourceTone,
  eventToAlertMap,
  eventToCmdbMap,
  eventToIncidentMap,
  eventIdToTitleMap,
  eventToKnowledgeMap,
} from "./event-center/constants";
import {
  buildMetricBand,
  buildMetricPolyline,
  metricAlertContextMap,
  metricAlertEvidenceMap,
  metricBusinessSystems,
  metricHeadlineCards,
  metricSignalItems,
  metricWatchSections,
} from "./metric-insights/mock-data";
import { EventDetailPage } from "./event-center/EventDetailPage";
import { MappingDebugPage } from "./event-center/MappingDebugPage";
import { MappingRuleDetailPage } from "./event-center/MappingRuleDetailPage";
import { MappingRulesPage } from "./event-center/MappingRulesPage";
import { EventsPage } from "./event-center/EventsPage";
import { RawEventsPage } from "./event-center/RawEventsPage";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3101";
const THEME_KEY = "autoops-theme";
const AUTH_TOKEN_KEY = "autoops-auth-token";
const AUTH_USER_KEY = "autoops-auth-user";
const BRANDING_KEY = "autoops-branding";
const TENANT_SCOPE_KEY = "autoops-tenant-scope";
const HELP_SECTION_SCROLL_GAP = 16;
const KNOWLEDGE_CATEGORIES_KEY = "autoops-knowledge-categories";
const KNOWLEDGE_DOCUMENTS_STATE_KEY = "autoops-knowledge-documents";
const KNOWLEDGE_BINDINGS_STATE_KEY = "autoops-knowledge-bindings";
const KNOWLEDGE_CUSTOM_DOCUMENTS_KEY = "autoops-knowledge-custom-documents";
const KNOWLEDGE_CUSTOM_PREVIEWS_KEY = "autoops-knowledge-custom-previews";

type AppUserKey = "hq_admin" | "plant_operator";
type TenantScopeId =
  | "hq_global"
  | "hq_only"
  | "plant_a"
  | "plant_b"
  | "plant_c"
  | "shared_platform";

type TenantMockScope = {
  id: TenantScopeId;
  label: string;
  shortLabel: string;
  description: string;
  orgNames: string[];
  includeSharedPlatform: boolean;
  recommendedRole: string;
};

const tenantScopeCatalog: Record<TenantScopeId, TenantMockScope> = {
  hq_global: {
    id: "hq_global",
    label: "集团全量视角",
    shortLabel: "集团全量",
    description: "总部治理视角，可统一查看跨子厂态势、共享平台风险和规则治理效果。",
    orgNames: ["汽车集团总部", "一厂", "二厂", "三厂"],
    includeSharedPlatform: true,
    recommendedRole: "总部运营经理 / 平台治理角色",
  },
  hq_only: {
    id: "hq_only",
    label: "仅看总部",
    shortLabel: "总部",
    description: "只保留总部自有对象和共享平台上下文，适合核对总部治理动作本身。",
    orgNames: ["汽车集团总部"],
    includeSharedPlatform: true,
    recommendedRole: "总部治理 / 平台组",
  },
  plant_a: {
    id: "plant_a",
    label: "查看一厂",
    shortLabel: "一厂",
    description: "一厂值班视角，只看一厂主数据，并补充与一厂相关的共享平台依赖。",
    orgNames: ["一厂"],
    includeSharedPlatform: true,
    recommendedRole: "一厂值班 / 一厂应用保障组",
  },
  plant_b: {
    id: "plant_b",
    label: "查看二厂",
    shortLabel: "二厂",
    description: "二厂演示视角，当前主要用于验证多租户空态和后续接真实租户数据的承接位。",
    orgNames: ["二厂"],
    includeSharedPlatform: true,
    recommendedRole: "二厂值班 / 二厂平台组",
  },
  plant_c: {
    id: "plant_c",
    label: "查看三厂",
    shortLabel: "三厂",
    description: "三厂演示视角，当前主要用于验证多租户空态和权限裁剪回路。",
    orgNames: ["三厂"],
    includeSharedPlatform: true,
    recommendedRole: "三厂值班 / 三厂平台组",
  },
  shared_platform: {
    id: "shared_platform",
    label: "共享平台视角",
    shortLabel: "共享平台",
    description: "聚焦共享数据库、网络与平台组件，适合核对跨组织依赖和共享风险传播。",
    orgNames: [],
    includeSharedPlatform: true,
    recommendedRole: "数据库 / 网络 / 共享平台负责人",
  },
};

const tenantScopeOptionsByUser: Record<AppUserKey, TenantScopeId[]> = {
  hq_admin: ["hq_global", "hq_only", "plant_a", "plant_b", "plant_c", "shared_platform"],
  plant_operator: ["plant_a"],
};

const NavIcon = ({ children }: { children: ReactNode }) => (
  <span className="nav-item-icon" aria-hidden="true">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  </span>
);

const UtilityIcon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

type ConfirmDialogConfig = {
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "warning";
  onConfirm: () => void | Promise<void>;
};

const ConfirmActionDialog = ({
  config,
  onClose,
}: {
  config: ConfirmDialogConfig | null;
  onClose: () => void;
}) => {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSubmitting(false);
  }, [config]);

  if (!config) {
    return null;
  }

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await config.onConfirm();
      onClose();
    } catch (error) {
      setSubmitting(false);
      throw error;
    }
  };

  return (
    <div className="rule-editor-overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <button className="rule-editor-backdrop" type="button" aria-label="关闭确认弹框" onClick={onClose} />
      <section className="panel rule-editor-panel confirm-dialog-panel">
        <div className="panel-header">
          <div>
            <h2 id="confirm-dialog-title">{config.title}</h2>
            <p className="muted">{config.description}</p>
          </div>
          <span className={`badge ${config.tone === "danger" ? "badge-danger" : "badge-warning"}`}>
            {config.tone === "danger" ? "高风险动作" : "请确认"}
          </span>
        </div>
        <div className="confirm-dialog-actions">
          <button className="ghost-button" type="button" onClick={onClose} disabled={submitting}>
            {config.cancelLabel ?? "取消"}
          </button>
          <button
            className={`primary-button${config.tone === "danger" ? " danger-button" : ""}`}
            type="button"
            onClick={() => void handleConfirm()}
            disabled={submitting}
          >
            {submitting ? "处理中..." : config.confirmLabel ?? "确认"}
          </button>
        </div>
      </section>
    </div>
  );
};

const useConfirmDialog = () => {
  const [config, setConfig] = useState<ConfirmDialogConfig | null>(null);

  return {
    openConfirm: (nextConfig: ConfirmDialogConfig) => setConfig(nextConfig),
    closeConfirm: () => setConfig(null),
    confirmDialog: <ConfirmActionDialog config={config} onClose={() => setConfig(null)} />,
  };
};

const toSafeDownloadFileName = (name: string, extension = "md") =>
  `${name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-") || "document"}.${extension}`;

const downloadTextFile = (fileName: string, content: string, mimeType = "text/markdown;charset=utf-8") => {
  if (typeof window === "undefined") {
    return;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

const helpSections = [
  {
    key: "overview",
    title: "平台使用视角",
    description: "适合演示、培训和首次了解平台能力。",
  },
  {
    key: "journey",
    title: "故障排障视角",
    description: "适合值班人员从工单或告警进入后的真实处理路径。",
  },
  {
    key: "modules",
    title: "模块导览",
    description: "按职责边界理解每个模块应该看什么。",
  },
  {
    key: "teams",
    title: "团队管理",
    description: "理解团队路由、字段授权和升级路径。",
  },
  {
    key: "roles",
    title: "角色支持",
    description: "总部、子厂和字段权限的阅读入口。",
  },
  {
    key: "faq",
    title: "FAQ",
    description: "统一查看接入、权限和闭环常见问题。",
  },
] as const;

const helpFaqItems = [
  {
    key: "faq-1",
    title: "为什么先看组织视角",
    summary: "总部看全量，子厂看隔离。确认视角后，页面里的菜单、列表、字段和联动入口才更容易理解。",
  },
  {
    key: "faq-2",
    title: "什么时候需要转 Incident",
    summary: "当影响持续、需要跨团队协同，或需要把结论沉淀进审计链路时，就应从告警转入 Incident 闭环。",
  },
  {
    key: "faq-3",
    title: "字段为什么会隐藏或脱敏",
    summary: "供应商名称、维保到期、联系人等敏感字段按团队负责人或资源域负责人开放，无权限时会自动裁剪。",
  },
] as const;

type BrandLogoAsset = {
  id: string;
  name: string;
  usageKey: string;
  type: "logo" | "icon";
  background: string;
  text: string;
  description: string;
  tags: string[];
};

type BrandingState = {
  appName: string;
  platformTitle: string;
  activeLogoId: string;
};

const brandLogoAssets: BrandLogoAsset[] = [
  {
    id: "brand-autoops-core",
    name: "AutoOps Core",
    usageKey: "app.logo.main",
    type: "logo",
    background: "linear-gradient(135deg, #1f5eff, #5c9dff)",
    text: "AO",
    description: "适合主平台导航与登录页的默认品牌标识。",
    tags: ["品牌", "主导航", "登录页"],
  },
  {
    id: "brand-alert-ai",
    name: "Alert AI",
    usageKey: "app.logo.alert",
    type: "logo",
    background: "linear-gradient(135deg, #0f766e, #14b8a6)",
    text: "AI",
    description: "偏智能分析表达，适合强调 AIOps 与智能告警分析语义。",
    tags: ["智能", "告警", "AIOps"],
  },
  {
    id: "brand-factory-grid",
    name: "Factory Grid",
    usageKey: "app.logo.factory",
    type: "icon",
    background: "linear-gradient(135deg, #7c3aed, #2563eb)",
    text: "FG",
    description: "偏制造与多工厂协同语义，适合展示产线与集团场景。",
    tags: ["制造", "集团", "工厂"],
  },
  {
    id: "brand-ops-signal",
    name: "Ops Signal",
    usageKey: "app.logo.signal",
    type: "icon",
    background: "linear-gradient(135deg, #ea580c, #f59e0b)",
    text: "OS",
    description: "偏事件、指标与异常信号感知，适合作为备选运营品牌。",
    tags: ["指标", "事件", "监测"],
  },
];

const defaultBrandingState: BrandingState = {
  appName: "AutoOps-IOT",
  platformTitle: "智能运维平台",
  activeLogoId: "brand-autoops-core",
};

const buildApiHeaders = ({
  userKey,
  token,
  tenantScopeId,
  contentType,
}: {
  userKey?: string;
  token?: string;
  tenantScopeId?: TenantScopeId;
  contentType?: boolean;
}) => ({
  ...(contentType ? { "Content-Type": "application/json" } : {}),
  ...(userKey ? { "x-user-key": userKey } : {}),
  ...(tenantScopeId ? { "x-tenant-scope": tenantScopeId } : {}),
  ...(token ? { authorization: `Bearer ${token}` } : {}),
});

const fetchSession = async (userKey?: string, token?: string): Promise<UserSession> => {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: buildApiHeaders({ userKey, token }),
  });
  const payload = await response.json();
  return payload.data as UserSession;
};

const loginRequest = async (username: string, password: string) => {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, password }),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "登录失败");
  }
  return payload.data as {
    token: string;
    session: UserSession;
  };
};

const fallbackBusinessCmdbSummary: Pick<
  CmdbInstanceDetail,
  "id" | "modelId" | "modelName" | "resourceType" | "name" | "code" | "orgName" | "resourceDomain" | "status" | "ownerTeamName" | "fieldVisibility"
> = {
  id: "cmdb-biz-001",
  modelId: "cmdb-model-biz-system",
  modelName: "业务系统模型",
  resourceType: "business_system",
  name: "MES 订单履约系统",
  code: "BIZ-MES-ORDER",
  orgName: "一厂",
  resourceDomain: "mes",
  status: "warning",
  ownerTeamName: "一厂应用保障组",
  fieldVisibility: [],
};

const fallbackBusinessCmdbDetail: CmdbInstanceDetail = {
  ...fallbackBusinessCmdbSummary,
  fields: [
    { key: "systemCode", label: "系统编码", value: "MES-ORDER-SVC", visibility: "visible" },
    { key: "businessOwner", label: "业务负责人", value: "李经理 / 一厂制造运营", visibility: "visible" },
    { key: "serviceWindow", label: "服务时段", value: "白班高峰 + 夜班报工窗口", visibility: "visible" },
    { key: "vendorName", label: "供应商名称", value: "智造工业软件有限公司", visibility: "masked", maskedValue: "智造工业软件***", reason: "仅总部治理角色和系统负责人可见完整值" },
    { key: "maintenanceExpireAt", label: "维保到期时间", value: "2026-09-30", visibility: "masked", maskedValue: "2026-09-**", reason: "仅系统负责人和对应治理角色可查看完整到期日" },
    { key: "supportContact", label: "业务保障联系人", value: "张工 / 137****1111", visibility: "masked", maskedValue: "张工 / 137****1111", reason: "跨团队查看默认脱敏" },
  ],
  relations: [
    {
      id: "cmdb-biz-001-rel-1",
      relationType: "contains_service",
      targetId: "cmdb-host-001",
      targetName: "MES 网关应用主机",
      targetType: "host",
    },
    {
      id: "cmdb-biz-001-rel-2",
      relationType: "depends_on",
      targetId: "cmdb-db-001",
      targetName: "MES 交易库主实例",
      targetType: "database",
    },
  ],
};

const fetchCmdbList = async (userKey?: string, tenantScopeId?: TenantScopeId): Promise<CmdbInstanceSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/instances`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  const data = payload.data as CmdbInstanceSummary[];
  return data.some((item) => item.id === fallbackBusinessCmdbSummary.id)
    ? data
    : [fallbackBusinessCmdbSummary, ...data];
};

const fetchCmdbDetail = async (id: string, userKey?: string, tenantScopeId?: TenantScopeId): Promise<CmdbInstanceDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/instances/${id}`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  if (!response.ok && id === fallbackBusinessCmdbDetail.id) {
    return fallbackBusinessCmdbDetail;
  }
  const payload = await response.json();
  const detail = payload.data as CmdbInstanceDetail;
  if (id === fallbackBusinessCmdbDetail.id && !detail) {
    return fallbackBusinessCmdbDetail;
  }
  return detail;
};

const fetchCmdbContexts = async (userKey?: string, tenantScopeId?: TenantScopeId): Promise<Record<string, CmdbResourceContext>> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/contexts`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return (payload.data ?? {}) as Record<string, CmdbResourceContext>;
};

const fetchCmdbContext = async (id: string, userKey?: string, tenantScopeId?: TenantScopeId): Promise<CmdbResourceContext | null> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/instances/${id}/context`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  if (!response.ok) {
    return null;
  }
  const payload = await response.json();
  return (payload.data ?? null) as CmdbResourceContext | null;
};

const fetchCmdbModels = async (): Promise<CmdbModelSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models`);
  const payload = await response.json();
  return payload.data as CmdbModelSummary[];
};

const createCmdbModelRequest = async (draft: CmdbModelDraft): Promise<CmdbModelDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "模型创建失败");
  }
  return payload.data as CmdbModelDetail;
};

const updateCmdbModelRequest = async (modelId: string, draft: CmdbModelDraft): Promise<CmdbModelDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models/${modelId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "模型更新失败");
  }
  return payload.data as CmdbModelDetail;
};

const deleteCmdbModelRequest = async (modelId: string): Promise<CmdbModelSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models/${modelId}`, {
    method: "DELETE",
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "模型删除失败");
  }
  return payload.data as CmdbModelSummary[];
};

const fetchCmdbModelDetail = async (id: string): Promise<CmdbModelDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models/${id}`);
  const payload = await response.json();
  return payload.data as CmdbModelDetail;
};

const createCmdbModelRelationRequest = async (
  modelId: string,
  draft: CmdbModelRelationDraft,
): Promise<CmdbModelDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models/${modelId}/relations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "模型关系创建失败");
  }
  return payload.data as CmdbModelDetail;
};

const updateCmdbModelRelationRequest = async (
  modelId: string,
  relationId: string,
  draft: CmdbModelRelationDraft,
): Promise<CmdbModelDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models/${modelId}/relations/${relationId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "模型关系更新失败");
  }
  return payload.data as CmdbModelDetail;
};

const createCmdbModelFieldRequest = async (
  modelId: string,
  draft: CmdbModelFieldDraft,
): Promise<CmdbModelDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models/${modelId}/fields`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "模型字段创建失败");
  }
  return payload.data as CmdbModelDetail;
};

const updateCmdbModelFieldRequest = async (
  modelId: string,
  fieldId: string,
  draft: CmdbModelFieldDraft,
): Promise<CmdbModelDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models/${modelId}/fields/${fieldId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "模型字段更新失败");
  }
  return payload.data as CmdbModelDetail;
};

const deleteCmdbModelFieldRequest = async (modelId: string, fieldId: string): Promise<CmdbModelDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models/${modelId}/fields/${fieldId}`, {
    method: "DELETE",
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "模型字段删除失败");
  }
  return payload.data as CmdbModelDetail;
};

const deleteCmdbModelRelationRequest = async (modelId: string, relationId: string): Promise<CmdbModelDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/models/${modelId}/relations/${relationId}`, {
    method: "DELETE",
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "模型关系删除失败");
  }
  return payload.data as CmdbModelDetail;
};

const createCmdbInstanceRequest = async (draft: CmdbInstanceDraft): Promise<CmdbInstanceDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/instances`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  return payload.data as CmdbInstanceDetail;
};

const createCmdbInstanceRelationRequest = async (
  instanceId: string,
  draft: CmdbInstanceRelationDraft,
): Promise<CmdbInstanceDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/instances/${instanceId}/relations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "实例关系创建失败");
  }
  return payload.data as CmdbInstanceDetail;
};

const deleteCmdbInstanceRelationRequest = async (
  instanceId: string,
  relationId: string,
): Promise<CmdbInstanceDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/instances/${instanceId}/relations/${relationId}`, {
    method: "DELETE",
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "实例关系删除失败");
  }
  return payload.data as CmdbInstanceDetail;
};

const updateCmdbInstanceRequest = async (
  instanceId: string,
  draft: Omit<CmdbInstanceDraft, "modelId" | "resourceDomain">,
): Promise<CmdbInstanceDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/instances/${instanceId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "实例更新失败");
  }
  return payload.data as CmdbInstanceDetail;
};

const deleteCmdbInstanceRequest = async (instanceId: string): Promise<CmdbInstanceSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/instances/${instanceId}`, {
    method: "DELETE",
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "实例删除失败");
  }
  return payload.data as CmdbInstanceSummary[];
};

const updateCmdbInstanceRelationRequest = async (
  instanceId: string,
  relationId: string,
  draft: CmdbInstanceRelationDraft,
): Promise<CmdbInstanceDetail> => {
  const response = await fetch(`${API_BASE_URL}/cmdb/instances/${instanceId}/relations/${relationId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "实例关系更新失败");
  }
  return payload.data as CmdbInstanceDetail;
};

const fetchEvents = async (
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<EventSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/events`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return mergeFallbackEvents(payload.data as EventSummary[]);
};

const fetchAlerts = async (userKey?: string, tenantScopeId?: TenantScopeId): Promise<AlertSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/alerts`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as AlertSummary[];
};

const fetchAlertDetail = async (id: string, userKey?: string, tenantScopeId?: TenantScopeId): Promise<AlertDetail> => {
  const response = await fetch(`${API_BASE_URL}/alerts/${id}`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as AlertDetail;
};

const notifyAlertTeamRequest = async (id: string, userKey?: string, tenantScopeId?: TenantScopeId): Promise<AlertDetail> => {
  const response = await fetch(`${API_BASE_URL}/alerts/${id}/notify`, {
    method: "POST",
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as AlertDetail;
};

const updateAlertRunbookStepRequest = async (
  alertId: string,
  stepId: string,
  draft: AlertRunbookUpdateDraft,
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<AlertDetail> => {
  const response = await fetch(`${API_BASE_URL}/alerts/${alertId}/runbook/${stepId}`, {
    method: "PATCH",
    headers: buildApiHeaders({ userKey, tenantScopeId, contentType: true }),
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  return payload.data as AlertDetail;
};

const createIncident = async (
  id: string,
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<IncidentSummary> => {
  const response = await fetch(`${API_BASE_URL}/alerts/${id}/create-incident`, {
    method: "POST",
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as IncidentSummary;
};

const fetchIncidents = async (userKey?: string, tenantScopeId?: TenantScopeId): Promise<IncidentSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/incidents`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as IncidentSummary[];
};

const fetchIncidentDetail = async (id: string, userKey?: string, tenantScopeId?: TenantScopeId): Promise<IncidentDetail> => {
  const response = await fetch(`${API_BASE_URL}/incidents/${id}`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as IncidentDetail;
};

const updateIncidentRequest = async (
  id: string,
  patch: IncidentUpdateDraft,
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<IncidentDetail> => {
  const response = await fetch(`${API_BASE_URL}/incidents/${id}`, {
    method: "PATCH",
    headers: buildApiHeaders({ userKey, tenantScopeId, contentType: true }),
    body: JSON.stringify(patch),
  });
  const payload = await response.json();
  return payload.data as IncidentDetail;
};

const fetchPreferences = async (userKey: string, tenantScopeId?: TenantScopeId): Promise<UserPreferencesView> => {
  const response = await fetch(`${API_BASE_URL}/preferences/me`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as UserPreferencesView;
};

const updatePreferences = async (
  userKey: string,
  preferences: UserPreferences,
  tenantScopeId?: TenantScopeId,
): Promise<UserPreferencesView> => {
  const response = await fetch(`${API_BASE_URL}/preferences/me`, {
    method: "PUT",
    headers: buildApiHeaders({ userKey, tenantScopeId, contentType: true }),
    body: JSON.stringify(preferences),
  });
  const payload = await response.json();
  return payload.data as UserPreferencesView;
};

const fetchAuditLogs = async (userKey: string, tenantScopeId?: TenantScopeId): Promise<AuditLogEntry[]> => {
  const response = await fetch(`${API_BASE_URL}/audit/logs`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as AuditLogEntry[];
};

const allNavItems = [
  {
    to: "/dashboard",
    label: "工作台",
    summary: "统一查看当前值班视角下的主链路推进重点、异常分布和闭环状态。",
    permission: "dashboard.view",
    icon: (
      <NavIcon>
        <path d="M3.5 4.5h5v5h-5z" />
        <path d="M11.5 4.5h5v3h-5z" />
        <path d="M11.5 10.5h5v5h-5z" />
        <path d="M3.5 12.5h5v3h-5z" />
      </NavIcon>
    ),
  },
  {
    to: "/alerts",
    label: "智能告警研判",
    summary: "聚焦告警事件本身，向下关联根因线索、上下文下钻和处置联动。",
    permission: "alerts.view",
    icon: (
      <NavIcon>
        <path d="M10 3.5 17 16.5H3z" />
        <path d="M10 7.2v4.4" />
        <path d="M10 14.1h.01" />
      </NavIcon>
    ),
  },
  {
    to: "/incidents",
    label: "工单处置中心",
    summary: "承接 Incident 闭环、升级动作、执行回写和跨团队协同。",
    permission: "incidents.view",
    icon: (
      <NavIcon>
        <rect x="4" y="3.5" width="12" height="13" rx="2" />
        <path d="M7 7h6" />
        <path d="M7 10h6" />
        <path d="M7 13h4" />
      </NavIcon>
    ),
  },
  {
    to: "/integrations/connectors",
    label: "智能指标洞察",
    summary: "统一查看关键指标、异常趋势和前置信号，为研判提供信号层依据。",
    permission: "integrations.view",
    icon: (
      <NavIcon>
        <path d="M4 15.5V11" />
        <path d="M8 15.5V8" />
        <path d="M12 15.5V5" />
        <path d="M16 15.5V9.5" />
        <path d="M3 15.5h14" />
      </NavIcon>
    ),
  },
  {
    to: "/cmdb/instances",
    label: "CMDB 拓扑分析",
    summary: "提供模型、实例、关系与自动拓扑上下文，支撑根因定位和影响分析。",
    permission: "cmdb.view",
    icon: (
      <NavIcon>
        <circle cx="5" cy="6" r="2" />
        <circle cx="15" cy="6" r="2" />
        <circle cx="10" cy="14" r="2" />
        <path d="M6.8 7.2 8.6 11" />
        <path d="M13.2 7.2 11.4 11" />
        <path d="M7 6h6" />
      </NavIcon>
    ),
  },
  {
    to: "/events",
    label: "事件接入治理",
    summary: "统一管理接入、标准化映射、调试回放和事件治理结果。",
    permission: "event_center.view",
    icon: (
      <NavIcon>
        <path d="M4 6h12" />
        <path d="M4 10h7" />
        <path d="M4 14h9" />
        <circle cx="14.5" cy="10" r="1.5" />
      </NavIcon>
    ),
  },
  {
    to: "/knowledge/library",
    label: "知识库",
    summary: "沉淀运维经验、处置预案、命中规则和问题文档，支撑研判与执行。",
    permission: "knowledge.view",
    icon: (
      <NavIcon>
        <path d="M5 4.5h8.5a2 2 0 0 1 2 2v9H7a2 2 0 0 0-2 2z" />
        <path d="M5 4.5v11a2 2 0 0 1 2-2h8.5" />
        <path d="M8 8h5" />
        <path d="M8 11h4" />
      </NavIcon>
    ),
  },
  {
    to: "/analytics/overview",
    label: "运营分析",
    summary: "沉淀跨团队运行视图、晨会看板和治理运营指标。",
    permission: "analytics.view",
    icon: (
      <NavIcon>
        <path d="M4 15.5V9.5" />
        <path d="M10 15.5V5.5" />
        <path d="M16 15.5V11.5" />
        <path d="M3 15.5h14" />
      </NavIcon>
    ),
  },
  {
    to: "/industry/line-health",
    label: "IOT 行业场景",
    summary: "承接车厂、产线、设备联网和行业化扩展能力入口。",
    permission: "industry.view",
    icon: (
      <NavIcon>
        <path d="M4 13.5h12" />
        <path d="M5 13.5V8.5l3-2 2 2 2-3 3 2v6" />
        <path d="M8 13.5v-2.5" />
      </NavIcon>
    ),
  },
  {
    to: "/settings/profile",
    label: "系统设置",
    summary: "统一维护个人偏好、身份、权限、品牌、多租户和审计壳能力。",
    permission: "settings.view",
    icon: (
      <NavIcon>
        <circle cx="10" cy="10" r="2.5" />
        <path d="M10 3.5v2" />
        <path d="M10 14.5v2" />
        <path d="M3.5 10h2" />
        <path d="M14.5 10h2" />
        <path d="m5.4 5.4 1.4 1.4" />
        <path d="m13.2 13.2 1.4 1.4" />
        <path d="m14.6 5.4-1.4 1.4" />
        <path d="m6.8 13.2-1.4 1.4" />
      </NavIcon>
    ),
  },
];

const hasPermission = (permissions: MenuPermission[], key: string) =>
  permissions.some((item) => item.key === key && item.allowed);

const isLandingPageAllowed = (
  path: string | undefined,
  permissions: MenuPermission[],
) => {
  if (!path) {
    return false;
  }

  const option = allNavItems.find((item) => item.to === path);
  if (!option) {
    return false;
  }

  return hasPermission(permissions, option.permission);
};

const getRecommendedLandingPage = (session: UserSession) => {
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

const resolveLandingPage = ({
  preferredPath,
  session,
}: {
  preferredPath?: string;
  session: UserSession;
}): string => {
  if (isLandingPageAllowed(preferredPath, session.menuPermissions)) {
    return preferredPath ?? "/dashboard";
  }

  const recommendedPath = getRecommendedLandingPage(session);
  if (isLandingPageAllowed(recommendedPath, session.menuPermissions)) {
    return recommendedPath;
  }

  return (
    allNavItems.find((item) =>
      hasPermission(session.menuPermissions, item.permission),
    )?.to ?? "/dashboard"
  );
};

const getLandingPageLabel = (
  options: Array<{ value: string; label: string }>,
  value: string | undefined,
) => options.find((item) => item.value === value)?.label ?? "工作台";

const getBrandLogoAsset = (logoId: string) =>
  brandLogoAssets.find((item) => item.id === logoId) ?? brandLogoAssets[0];

const helpOverviewFlowSteps: FlowStep[] = [
  {
    index: "01",
    shortLabel: "洞察",
    code: "INSIGHT",
    title: "先建立风险信号入口",
    summary: "先从智能指标洞察确认关键指标、异常趋势和前置信号，明确风险是在抬头阶段还是已经进入事件与告警阶段。",
    actionLabel: "进入指标洞察",
    to: "/integrations/connectors",
    tone: "insight",
  },
  {
    index: "02",
    shortLabel: "治理",
    code: "GOVERN",
    title: "再确认事件如何入站治理",
    summary: "再到事件接入治理核对原始事件、映射规则、调试回放和标准事件，确认信号如何稳定进入平台并落到资源与团队。",
    actionLabel: "进入事件治理",
    to: "/events",
    tone: "govern",
  },
  {
    index: "03",
    shortLabel: "研判",
    code: "ANALYSIS",
    title: "再下钻告警与拓扑判断",
    summary: "进入智能告警研判和 CMDB 拓扑定位，确认根资源、影响面、责任团队、规则变更和关键指标是否足以支撑处置判断。",
    actionLabel: "进入告警研判",
    to: "/alerts",
    tone: "analysis",
  },
  {
    index: "04",
    shortLabel: "闭环",
    code: "CLOSURE",
    title: "最后推进 Incident 闭环",
    summary: "当影响持续或需要跨团队协同时，再进入 Incident、推进状态、记录结论，并把结果持续回写到知识与运营复盘。",
    actionLabel: "进入工单处置",
    to: "/incidents",
    tone: "closure",
  },
];

const helpJourneyFlowSteps: FlowStep[] = [
  {
    index: "01",
    shortLabel: "接单",
    code: "ALERT",
    title: "先看工单或源告警",
    summary: "值班人员通常先从工单或高优告警进入，先确认当前影响、优先级、责任团队和是否已经有人接手处理。",
    actionLabel: "进入工单处置",
    to: "/incidents",
    tone: "alert",
  },
  {
    index: "02",
    shortLabel: "研判",
    code: "ANALYSIS",
    title: "再做智能告警研判",
    summary: "进入智能告警研判，快速核对根因候选、规则变更、影响面和当前建议动作，先把故障判断框住。",
    actionLabel: "进入告警研判",
    to: "/alerts",
    tone: "analysis",
  },
  {
    index: "03",
    shortLabel: "下钻",
    code: "CMDB / INSIGHT / KNOW",
    title: "再下钻证据页",
    summary: "继续下钻到 CMDB 拓扑分析、智能指标洞察和知识库，分别补足资源影响、指标异常链路和处置预案证据。",
    actionLabel: "进入资源影响链",
    to: "/cmdb/instances",
    tone: "cmdb",
  },
  {
    index: "04",
    shortLabel: "闭环",
    code: "CLOSURE",
    title: "最后回写工单与知识",
    summary: "故障解决后回到 Incident 推进状态、记录处置结论，并把经验回写到知识库和运营复盘，形成值班闭环。",
    actionLabel: "进入工单处置",
    to: "/incidents",
    tone: "closure",
  },
];

const buildCmdbDetailPath = (targetId: string, fromId?: string) =>
  fromId ? `/cmdb/instances/${targetId}?from=${encodeURIComponent(fromId)}` : `/cmdb/instances/${targetId}`;

const buildCmdbModelMaintainPath = (
  modelId: string,
  options?: {
    tab?: "overview" | "fields" | "relations";
    pathGroup?: string;
    relationKey?: string;
    fromInstanceId?: string;
    fromInstanceName?: string;
  },
) => {
  const params = new URLSearchParams();
  if (options?.tab) {
    params.set("tab", options.tab);
  }
  if (options?.pathGroup) {
    params.set("pathGroup", options.pathGroup);
  }
  if (options?.relationKey) {
    params.set("relationKey", options.relationKey);
  }
  if (options?.fromInstanceId) {
    params.set("fromInstance", options.fromInstanceId);
  }
  if (options?.fromInstanceName) {
    params.set("fromInstanceName", options.fromInstanceName);
  }
  const query = params.toString();
  return query ? `/cmdb/models/${modelId}?${query}` : `/cmdb/models/${modelId}`;
};

const buildCmdbBreadcrumbPath = (
  targetId: string,
  currentId: string,
  search: string,
) => {
  const params = new URLSearchParams(search);
  const trail = params
    .get("trail")
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean) ?? [];

  const nextTrail = [...trail, currentId].filter(
    (item, index, array) => array.indexOf(item) === index,
  );

  const nextParams = new URLSearchParams();
  nextParams.set("from", currentId);
  if (nextTrail.length > 0) {
    nextParams.set("trail", nextTrail.join(","));
  }

  return `/cmdb/instances/${targetId}?${nextParams.toString()}`;
};

const getTenantScopeStorageKey = (userKey: AppUserKey) => `${TENANT_SCOPE_KEY}:${userKey}`;

const getTenantScopeOptions = (userKey: AppUserKey) =>
  tenantScopeOptionsByUser[userKey].map((scopeId) => tenantScopeCatalog[scopeId]);

const resolveTenantScope = (userKey: AppUserKey, scopeId?: string | null) => {
  const availableScopeIds = tenantScopeOptionsByUser[userKey];
  const resolvedScopeId = availableScopeIds.includes(scopeId as TenantScopeId)
    ? (scopeId as TenantScopeId)
    : availableScopeIds[0];

  return tenantScopeCatalog[resolvedScopeId];
};

const isResourceVisibleInTenantScope = (
  {
    orgName,
    resourceDomain,
  }: {
    orgName?: string;
    resourceDomain?: string;
  },
  scope: TenantMockScope,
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

const filterAlertsByTenantScope = (items: AlertSummary[], scope: TenantMockScope) =>
  items.filter((item) =>
    isResourceVisibleInTenantScope({ orgName: item.orgName, resourceDomain: item.resourceDomain }, scope),
  );

const filterCmdbItemsByTenantScope = (items: CmdbInstanceSummary[], scope: TenantMockScope) =>
  items.filter((item) =>
    isResourceVisibleInTenantScope({ orgName: item.orgName, resourceDomain: item.resourceDomain }, scope),
  );

const getAllowedAlertIdSet = (items: AlertSummary[], scope: TenantMockScope) =>
  new Set(filterAlertsByTenantScope(items, scope).map((item) => item.id));

const filterIncidentsByTenantScope = (
  items: IncidentSummary[],
  allowedAlertIds: Set<string>,
) => items.filter((item) => allowedAlertIds.has(item.sourceAlertId));

const getTenantScopeSummary = (scope: TenantMockScope) => {
  if (scope.id === "hq_global") {
    return "总部全量 + 跨子厂 + 共享平台";
  }

  if (scope.id === "shared_platform") {
    return "共享平台依赖与跨组织基础服务";
  }

  return `${scope.shortLabel}主数据${scope.includeSharedPlatform ? " + 共享平台依赖" : ""}`;
};

const resolvePageMeta = (pathname: string) => {
  const routeMeta = [
    { match: (path: string) => path === "/dashboard", title: "工作台", summary: "统一查看当前值班视角下的推进重点、异常分布和处置状态。" },
    { match: (path: string) => path === "/alerts", title: "智能告警研判", summary: "先判断告警是否真实成立，再下钻根因线索与处置联动。" },
    { match: (path: string) => path.startsWith("/alerts/"), title: "智能告警研判", summary: "围绕单条告警查看证据链、根因候选与跨模块联动入口。" },
    { match: (path: string) => path === "/incidents", title: "工单处置中心", summary: "统一查看在途 Incident、执行进展和跨团队升级状态。" },
    { match: (path: string) => path === "/incidents/create", title: "工单处置中心", summary: "原生创建 Incident，并关联告警、资源、知识和责任组。" },
    { match: (path: string) => path === "/incidents/rules", title: "工单处置中心", summary: "配置自动建议建单、自动建单和关联已有工单规则。" },
    { match: (path: string) => path === "/incidents/sync", title: "工单处置中心", summary: "配置与第三方 ITSM 的同步、映射和回写策略。" },
    { match: (path: string) => path.startsWith("/incidents/"), title: "工单处置中心", summary: "围绕当前 Incident 查看状态推进、责任人和回写结果。" },
    { match: (path: string) => path === "/integrations/connectors", title: "智能指标洞察", summary: "聚焦关键监控指标、异常趋势和前置信号，支撑告警前判断。" },
    { match: (path: string) => path === "/cmdb/instances", title: "CMDB 拓扑分析", summary: "从模型驱动的资源台账入口进入实例、关系、告警和 Incident 上下文。" },
    { match: (path: string) => path.startsWith("/cmdb/instances/"), title: "CMDB 拓扑分析", summary: "围绕单个实例统一查看字段值、自动拓扑、责任归属和联动入口。" },
    { match: (path: string) => path === "/cmdb/models", title: "CMDB 拓扑分析", summary: "进入模型目录，统一查看模型、创建模型并进入单模型维护页。" },
    { match: (path: string) => path.startsWith("/cmdb/models/"), title: "CMDB 拓扑分析", summary: "进入单模型维护页，统一处理概览、字段治理和关系治理。" },
    { match: (path: string) => path === "/cmdb/relations", title: "CMDB 拓扑分析", summary: "维护模型间关系和实例关系，决定实例详情页默认展示的拓扑路径。" },
    { match: (path: string) => path === "/cmdb/sync", title: "CMDB 拓扑分析", summary: "配置第三方 CMDB 同步与映射策略，把外部数据补齐到平台模型和实例。" },
    { match: (path: string) => path === "/events" || path.startsWith("/events/"), title: "事件接入治理", summary: "承接原始事件、映射规则、调试回放和标准事件治理结果。" },
    { match: (path: string) => path === "/knowledge/library", title: "知识库", summary: "统一查看运维经验、处置预案、告警命中规则和操作文档。" },
    { match: (path: string) => path.startsWith("/knowledge/library/"), title: "知识库", summary: "围绕单篇知识文档查看预览内容、命中依据、适用范围和来源入口。" },
    { match: (path: string) => path === "/knowledge/categories", title: "知识库", summary: "独立维护知识目录树、默认标签、允许文档类型和排序。" },
    { match: (path: string) => path === "/analytics/overview", title: "运营分析", summary: "用于晨会、治理复盘和跨团队运维运营视图。" },
    { match: (path: string) => path === "/industry/line-health", title: "IOT 行业场景", summary: "围绕车厂、产线与设备联网场景，承接行业方案说明与典型能力入口。" },
    { match: (path: string) => path.startsWith("/settings/"), title: "系统设置", summary: "统一维护偏好、身份、权限说明、品牌、多租户和审计壳。" },
    { match: (path: string) => path === "/help/support", title: "帮助与支持", summary: "统一查看平台总览、模块导览、角色说明和 FAQ。" },
  ];

  return routeMeta.find((item) => item.match(pathname)) ?? {
    title: "智能运维平台",
    summary: "当前页面用于承接平台主链路和后台配置能力。",
  };
};

const settingsNavItems = [
  { to: "/settings/profile", label: "个人偏好", description: "主题、默认落地页、表格偏好" },
  { to: "/settings/identity", label: "当前身份", description: "查看角色、组织范围与资源域" },
  { to: "/settings/security", label: "修改密码", description: "账号安全、密码修改与后续二次验证入口" },
  { to: "/settings/teams", label: "团队管理", description: "责任团队、值班角色与通知边界" },
  { to: "/settings/policy", label: "权限说明", description: "组织隔离、字段级权限与团队授权" },
  { to: "/settings/branding", label: "平台品牌与 Logo 设置", description: "统一维护品牌标识、平台主名称与登录页展示" },
  { to: "/settings/plugins", label: "图标/Logo 插件库", description: "集中管理平台图标、Logo 资源与引用入口" },
  { to: "/settings/audit", label: "审计日志壳", description: "操作留痕、闭环轨迹与回溯入口" },
  { to: "/settings/tenant", label: "多租户说明", description: "总厂全量、子厂隔离与资源域视图" },
];

const cmdbModelDraftCards = [
  {
    title: "业务系统模型",
    detail: "定义系统编码、业务负责人、服务时段、组织范围和责任团队等字段，作为业务视角主对象，并作为下游应用与数据库的上游模型。",
    fields: "系统编码 / 业务负责人 / 责任团队 / 服务时段 / 服务等级",
  },
  {
    title: "主机模型",
    detail: "承接 hostname、机房、可用区、所属应用、运行状态和维保信息，作为告警最常落点，也适合作为应用与数据库之间的宿主层。",
    fields: "hostname / 机房 / 所属应用 / 运行状态 / 维保到期",
  },
  {
    title: "数据库模型",
    detail: "承接 assetCode、实例角色、连接池上限、所属系统和责任组，便于连接数类异常快速建模，并作为应用依赖关系的关键终点。",
    fields: "assetCode / 实例角色 / 连接上限 / 所属系统 / 责任组",
  },
] as const;

const cmdbInstanceImportCards = [
  { title: "手动录入", detail: "用于先补关键业务系统、共享服务和高风险资源的最小台账。" },
  { title: "批量导入", detail: "支持 CSV / Excel 批量导入模型实例，适合首轮建库或外部数据迁移。" },
  { title: "自动发现", detail: "从告警标签、监控指标、Agent 或 webhook 中识别候选实例，再做认领与去重。" },
] as const;

const cmdbRelationRuleCards = [
  { title: "模型先定义", detail: "先定义哪些模型之间允许关联，再到实例层维护具体拓扑。" },
  { title: "实例再绑定", detail: "实例关系只能使用模型已定义的关系，避免拓扑失控和误连。" },
  { title: "路径再展示", detail: "按主链路维护默认展示路径，让实例详情页自动带出当前拓扑。" },
] as const;

const cmdbSyncSourceCards = [
  { title: "第三方 CMDB", detail: "同步外部实例和字段值，但平台内模型与关系定义仍保留主导权。" },
  { title: "字段映射", detail: "把外部字段映射到平台模型字段，补齐责任团队和资源域语义。" },
  { title: "冲突策略", detail: "支持按模型、字段和来源策略决定保留、覆盖或合并。" },
] as const;

const cmdbFieldTypeCards = [
  { title: "文本字段", detail: "适合名称、编码、负责人、说明等基础属性。", sample: "string / text" },
  { title: "数值字段", detail: "适合容量、阈值、连接数上限、评分等可计算属性。", sample: "number" },
  { title: "状态字段", detail: "适合启停状态、环境、实例角色等有限枚举值。", sample: "boolean / enum" },
  { title: "时间字段", detail: "适合维保到期、上线时间、最近变更时间等时间属性。", sample: "date / datetime" },
  { title: "扩展字段", detail: "适合暂时无法结构化但需要保留的接入属性。", sample: "json" },
] as const;

const cmdbPathTemplateCards = [
  {
    title: "业务系统链",
    path: "业务系统 -> 应用服务 -> 主机 -> 数据库",
    detail: "适合承接应用故障、数据库瓶颈和责任归属判断，是当前平台最核心的默认路径。",
  },
  {
    title: "产线设备链",
    path: "产线 -> 工位 -> OT 设备 -> 工业网关",
    detail: "适合 IOT / 车厂场景，把工艺链路和现场设备影响统一到同一条查看路径里。",
  },
  {
    title: "网络承载链",
    path: "业务系统 -> 应用服务 -> 网络设备 -> 园区/机房",
    detail: "适合网络与基础设施异常，把业务侧告警往承载层继续下钻。",
  },
] as const;

const cmdbModelFlowSteps: FlowStep[] = [
  {
    index: "01",
    shortLabel: "模型",
    code: "MODEL",
    title: "先定义模型边界",
    summary: "先确定这个对象是不是独立模型，明确名称、编码、资源域和说明，避免实例录入后再倒推结构。",
    actionLabel: "查看模型目录",
    to: "/cmdb/models",
    tone: "cmdb",
  },
  {
    index: "02",
    shortLabel: "字段",
    code: "FIELDS",
    title: "再定义字段与类型",
    summary: "把字段名称、显示名、数据类型、是否必填和唯一标识先定清楚，保证实例录入时表单可直接生成。",
    actionLabel: "进入模型维护",
    to: "/cmdb/models",
    tone: "insight",
  },
  {
    index: "03",
    shortLabel: "关系",
    code: "RELATION",
    title: "再定义模型间关系",
    summary: "明确一个模型能关联哪些模型、关系方向和默认展示路径，让后续实例拓扑有稳定约束。",
    actionLabel: "进入关系拓扑",
    to: "/cmdb/relations",
    tone: "analysis",
  },
  {
    index: "04",
    shortLabel: "实例",
    code: "INSTANCE",
    title: "最后录入实例并出图",
    summary: "实例归属于模型后，字段与拓扑结构按模型自动承接，打开详情页就能进入自动拓扑和联动工作面。",
    actionLabel: "进入资源实例",
    to: "/cmdb/instances",
    tone: "closure",
  },
] as const;

const cmdbInstanceFlowSteps: FlowStep[] = [
  {
    index: "01",
    shortLabel: "识别",
    code: "MODEL",
    title: "先认模型",
    summary: "先确认当前实例属于哪个模型，避免把实例当成孤立资源台账来读。",
    actionLabel: "进入模型目录",
    to: "/cmdb/models",
    tone: "cmdb",
  },
  {
    index: "02",
    shortLabel: "看值",
    code: "FIELDS",
    title: "再核字段值",
    summary: "再看这个实例的字段值、状态、组织和责任组，确认这条实例记录是否完整可信。",
    actionLabel: "查看实例列表",
    to: "/cmdb/instances",
    tone: "insight",
  },
  {
    index: "03",
    shortLabel: "看链",
    code: "TOPOLOGY",
    title: "再看自动拓扑",
    summary: "根据模型关系和实例绑定结果自动带出上下游关系，再决定是否继续下钻相邻实例。",
    actionLabel: "进入关系拓扑",
    to: "/cmdb/relations",
    tone: "analysis",
  },
  {
    index: "04",
    shortLabel: "联动",
    code: "LINK",
    title: "最后回到告警与工单",
    summary: "确认当前实例已经挂上告警、Incident 和变更上下文，形成排障主链。",
    actionLabel: "返回实例入口",
    to: "/cmdb/instances",
    tone: "closure",
  },
] as const;

const cmdbRelationFlowSteps: FlowStep[] = [
  {
    index: "01",
    shortLabel: "模型",
    code: "MODEL",
    title: "先定义模型间可用关系",
    summary: "一个模型可以关联多个模型，但先在模型级约束关系类型、方向和多值能力。",
    actionLabel: "回模型目录",
    to: "/cmdb/models",
    tone: "cmdb",
  },
  {
    index: "02",
    shortLabel: "路径",
    code: "PATH",
    title: "再维护默认展示路径",
    summary: "把值班最常看的链路定义成默认路径，让实例详情页不用再人工拼装上下游。",
    actionLabel: "查看路径设计",
    to: "/cmdb/relations",
    tone: "analysis",
  },
  {
    index: "03",
    shortLabel: "实例",
    code: "BIND",
    title: "再绑定具体实例",
    summary: "实例层只做具体对象绑定，不再重新发明关系类型，避免实例层乱建拓扑。",
    actionLabel: "进入资源实例",
    to: "/cmdb/instances",
    tone: "insight",
  },
  {
    index: "04",
    shortLabel: "联动",
    code: "RUNTIME",
    title: "最后给详情页自动出图",
    summary: "实例详情页按模型关系和实例关系自动展示拓扑、继续下钻和联动入口。",
    actionLabel: "回实例详情",
    to: "/cmdb/instances",
    tone: "closure",
  },
] as const;

const cmdbConfirmationChains = [
  {
    key: "mes-order",
    label: "MES 主链",
    businessSystemId: "cmdb-biz-001",
    serviceId: "chain-node-mes-service-001",
    hostId: "cmdb-host-001",
    databaseId: "cmdb-db-001",
    businessSystemName: "MES 订单履约系统",
    serviceName: "一厂 MES 应用服务",
    hostName: "MES 网关应用主机",
    databaseName: "MES 交易库主实例",
    businessHint: "建议先确认它与应用服务层的 `contains_service` 是否已经具备实例绑定。",
    hostHint: "建议确认应用服务到主机、缓存到数据库的 `served_by / depends_on` 关系已补齐，保证主链不在中段断开。",
    databaseHint: "建议继续补责任归属或边界节点，避免链路只停在技术资源层。",
  },
  {
    key: "qms-trace",
    label: "QMS 主链",
    businessSystemId: "cmdb-biz-002",
    serviceId: "chain-node-qms-service-001",
    hostId: "cmdb-host-002",
    databaseId: "cmdb-db-002",
    businessSystemName: "QMS 质量追溯系统",
    serviceName: "二厂 QMS 追溯服务",
    hostName: "QMS 追溯应用主机",
    databaseName: "QMS 追溯库主实例",
    businessHint: "建议先确认它与应用服务层的 `contains_service` 是否已经具备实例绑定，并明确是否属于二厂质量追溯主路径。",
    hostHint: "建议补齐应用服务到主机、缓存到数据库的 `served_by / depends_on` 关系，并确认缓存节点已挂入主链。",
    databaseHint: "建议继续补责任归属或批次复判类边界节点，避免链路只停在技术资源层。",
  },
] as const;

const cmdbChainResourceIdsByResourceId = Object.fromEntries(
  cmdbConfirmationChains.flatMap((chain) => {
    const resourceIds = [chain.businessSystemId, chain.serviceId, chain.hostId, chain.databaseId];
    return resourceIds.map((resourceId) => [resourceId, resourceIds]);
  }),
) as Record<string, string[]>;

const incidentCreationWays = [
  { title: "手动建单", detail: "值班人员直接创建 Incident，适合电话报障、人工发现和线下升级。" },
  { title: "告警转工单", detail: "从智能告警研判一键转 Incident，自动带入资源、责任组和优先级。" },
  { title: "事件转工单", detail: "从标准事件直接建单，适合事件治理阶段已明确主资源的场景。" },
] as const;

const incidentRuleCards = [
  { title: "自动建议建单", detail: "critical / 高频告警给出建单建议，保留人工确认。" },
  { title: "自动建单", detail: "对已确认模式的告警可直接创建 Incident，并自动分派处理组。" },
  { title: "关联已有工单", detail: "重复告警或复合异常优先挂接已有工单，避免重复派单。" },
] as const;

const itsmSyncCards = [
  { title: "工单双向同步", detail: "同步标题、状态、处理组、评论和结论，保留平台主工作面。" },
  { title: "外部单号映射", detail: "平台 Incident 与第三方工单保留双编号，便于审计和跳转。" },
  { title: "回写策略", detail: "支持按状态、按评论、按结论字段回写，不强制全量覆盖。" },
] as const;

const mockTeams = [
  {
    id: "team-hq-observe",
    name: "总部可观测平台组",
    owner: "陈嘉禾",
    oncallRole: "平台值班经理",
    orgScope: "汽车集团总部 / 全集团视角",
    resourceDomains: "shared_platform / network / database",
    contact: "企业微信值班群 / Pager / 邮件",
    mappingEntry: "承接跨平台告警映射规则与调试回放",
  },
  {
    id: "team-plant-a-app",
    name: "一厂应用保障组",
    owner: "赵明宇",
    oncallRole: "子厂应用负责人",
    orgScope: "一厂 / 本厂隔离",
    resourceDomains: "service / mes / ot_device",
    contact: "电话升级 / 企业微信 / 短信",
    mappingEntry: "承接 MES、产线应用、站点事件通知",
  },
  {
    id: "team-db-platform",
    name: "数据库平台组",
    owner: "王思齐",
    oncallRole: "数据库轮值工程师",
    orgScope: "总部 / 指定资源域",
    resourceDomains: "database / shared_platform",
    contact: "Pager / 工单回执 / 邮件",
    mappingEntry: "承接数据库类高优事件与 runbook 升级动作",
  },
];

type KnowledgeDocType =
  | "troubleshooting_manual"
  | "emergency_plan"
  | "ops_experience"
  | "runbook"
  | "standard_doc"
  | "postmortem";

type KnowledgeBindingType = "alert_rule" | "keyword" | "tag" | "model" | "system" | "team";

type KnowledgeCategory = {
  id: string;
  parentId: string | null;
  name: string;
  code: string;
  description: string;
  sortOrder: number;
  ownerTeam: string;
  defaultTags: string[];
  allowedDocTypes: KnowledgeDocType[];
};

type KnowledgeDocument = {
  id: string;
  title: string;
  docType: KnowledgeDocType;
  categoryId: string;
  summary: string;
  tags: string[];
  keywords: string[];
  ownerTeam: string;
  ownerUser: string;
  applicableSystems: string[];
  applicableModelIds: string[];
  fileName: string;
  fileType: string;
  fileSize: string;
  version: string;
  status: "published" | "draft";
  updatedAt: string;
};

type KnowledgeDocumentPreview = {
  documentId: string;
  intro: string;
  checks: string[];
  steps: string[];
  decisionHints: string[];
  riskWarnings: string[];
  attachments: string[];
};

type KnowledgeBinding = {
  id: string;
  documentId: string;
  bindingType: KnowledgeBindingType;
  bindingValue: string;
  weight: number;
  description: string;
};

type KnowledgeHitRecord = {
  id: string;
  documentId: string;
  sourceType: "alert" | "event" | "incident";
  sourceId: string;
  sourceTitle: string;
  matchedBy: string[];
  score: number;
  matchedAt: string;
};

type KnowledgeLibraryDocumentRecord = KnowledgeDocument & {
  category: KnowledgeCategory;
  categoryPath: string;
  preview: KnowledgeDocumentPreview;
  bindings: KnowledgeBinding[];
  hits: KnowledgeHitRecord[];
  linkedRuleNames: string[];
};

const knowledgeDocTypeLabelMap: Record<KnowledgeDocType, string> = {
  troubleshooting_manual: "排查手册",
  emergency_plan: "应急预案",
  ops_experience: "运维经验",
  runbook: "Runbook",
  standard_doc: "标准文档",
  postmortem: "复盘报告",
};

const knowledgeBindingTypeLabelMap: Record<KnowledgeBindingType, string> = {
  alert_rule: "规则绑定",
  keyword: "关键词",
  tag: "标签",
  model: "模型",
  system: "业务系统",
  team: "团队",
};

const knowledgeSystemLabelMap: Record<string, string> = {
  "mes-order-system": "MES 订单履约系统",
  "qms-traceability": "QMS 质量追溯系统",
};

const knowledgeModelLabelMap: Record<string, string> = {
  "cmdb-model-biz-system": "业务系统模型",
  "cmdb-model-host": "主机模型",
  "cmdb-model-db": "数据库模型",
};

const knowledgeCategories: KnowledgeCategory[] = [
  {
    id: "kb-cat-root-troubleshooting",
    parentId: null,
    name: "故障排查库",
    code: "KB-TROUBLESHOOTING",
    description: "值班时优先命中的判断手册，强调先定位证据再决定处置动作。",
    sortOrder: 1,
    ownerTeam: "平台治理组",
    defaultTags: ["排查", "值班"],
    allowedDocTypes: ["troubleshooting_manual", "runbook", "ops_experience"],
  },
  {
    id: "kb-cat-root-emergency",
    parentId: null,
    name: "应急预案库",
    code: "KB-EMERGENCY",
    description: "用于止血、限流、切换和跨团队联动的标准预案目录。",
    sortOrder: 2,
    ownerTeam: "平台治理组",
    defaultTags: ["预案", "止血"],
    allowedDocTypes: ["emergency_plan", "runbook", "standard_doc"],
  },
  {
    id: "kb-cat-root-experience",
    parentId: null,
    name: "运维经验库",
    code: "KB-EXPERIENCE",
    description: "沉淀夜间值班、发布回退和高峰期治理经验，方便后续快速复用。",
    sortOrder: 3,
    ownerTeam: "平台治理组",
    defaultTags: ["经验", "复盘"],
    allowedDocTypes: ["ops_experience", "postmortem", "standard_doc"],
  },
  {
    id: "kb-cat-root-standard",
    parentId: null,
    name: "标准文档库",
    code: "KB-STANDARD",
    description: "放置 SOP、巡检清单和标准化执行文档。",
    sortOrder: 4,
    ownerTeam: "平台治理组",
    defaultTags: ["标准", "SOP"],
    allowedDocTypes: ["standard_doc", "runbook"],
  },
  {
    id: "kb-cat-troubleshooting-app",
    parentId: "kb-cat-root-troubleshooting",
    name: "应用性能",
    code: "KB-TROUBLESHOOTING-APP",
    description: "应用响应、线程池、连接池、缓存等应用侧排查手册。",
    sortOrder: 11,
    ownerTeam: "应用运维组",
    defaultTags: ["应用", "性能"],
    allowedDocTypes: ["troubleshooting_manual", "runbook", "ops_experience"],
  },
  {
    id: "kb-cat-troubleshooting-db",
    parentId: "kb-cat-root-troubleshooting",
    name: "数据库",
    code: "KB-TROUBLESHOOTING-DB",
    description: "数据库连接、慢 SQL、索引与主从切换排查手册。",
    sortOrder: 12,
    ownerTeam: "数据库平台组",
    defaultTags: ["数据库", "慢 SQL"],
    allowedDocTypes: ["troubleshooting_manual", "emergency_plan", "runbook"],
  },
  {
    id: "kb-cat-emergency-database",
    parentId: "kb-cat-root-emergency",
    name: "数据库止血",
    code: "KB-EMERGENCY-DB",
    description: "数据库压力过高时的限流、切换和回退预案。",
    sortOrder: 21,
    ownerTeam: "数据库平台组",
    defaultTags: ["数据库", "止血"],
    allowedDocTypes: ["emergency_plan", "runbook"],
  },
  {
    id: "kb-cat-emergency-application",
    parentId: "kb-cat-root-emergency",
    name: "应用降级",
    code: "KB-EMERGENCY-APP",
    description: "应用降级、接口限流和缓存预热类预案。",
    sortOrder: 22,
    ownerTeam: "应用运维组",
    defaultTags: ["应用", "降级"],
    allowedDocTypes: ["emergency_plan", "runbook"],
  },
  {
    id: "kb-cat-experience-shift",
    parentId: "kb-cat-root-experience",
    name: "夜间值班案例",
    code: "KB-EXPERIENCE-SHIFT",
    description: "夜间值班和高峰期链路治理案例沉淀。",
    sortOrder: 31,
    ownerTeam: "平台治理组",
    defaultTags: ["值班", "案例"],
    allowedDocTypes: ["ops_experience", "postmortem"],
  },
  {
    id: "kb-cat-standard-operation",
    parentId: "kb-cat-root-standard",
    name: "巡检与操作",
    code: "KB-STANDARD-OPS",
    description: "巡检、回退、变更核对等标准执行文档。",
    sortOrder: 41,
    ownerTeam: "平台治理组",
    defaultTags: ["巡检", "操作"],
    allowedDocTypes: ["standard_doc", "runbook"],
  },
  {
    id: "kb-cat-standard-mes",
    parentId: "kb-cat-root-standard",
    name: "MES / QMS 专项",
    code: "KB-STANDARD-BIZ",
    description: "围绕当前业务链的专项知识目录。",
    sortOrder: 42,
    ownerTeam: "应用运维组",
    defaultTags: ["MES", "QMS"],
    allowedDocTypes: ["standard_doc", "troubleshooting_manual", "ops_experience"],
  },
];

const knowledgeDocuments: KnowledgeDocument[] = [
  {
    id: "kb-hit-001",
    title: "网关连接池争抢排查手册",
    docType: "troubleshooting_manual",
    categoryId: "kb-cat-troubleshooting-app",
    summary: "聚焦应用连接池争抢、线程池堆积和批量任务冲击三类高频原因。",
    tags: ["网关", "连接池", "响应时间", "批量任务"],
    keywords: ["连接池争抢", "线程池排队", "应用超时"],
    ownerTeam: "应用运维组",
    ownerUser: "陈工",
    applicableSystems: ["mes-order-system"],
    applicableModelIds: ["cmdb-model-host", "cmdb-model-biz-system"],
    fileName: "gateway-connection-pool-runbook.md",
    fileType: "markdown",
    fileSize: "236 KB",
    version: "v2.3",
    status: "published",
    updatedAt: "2026-04-17",
  },
  {
    id: "kb-hit-002",
    title: "数据库连接耗尽应急预案",
    docType: "emergency_plan",
    categoryId: "kb-cat-emergency-database",
    summary: "用于数据库连接逼近上限时快速止血，优先保障核心交易链路。",
    tags: ["数据库", "连接数", "慢 SQL", "应急预案"],
    keywords: ["数据库连接耗尽", "长事务", "慢 SQL"],
    ownerTeam: "数据库平台组",
    ownerUser: "赵工",
    applicableSystems: ["mes-order-system", "qms-traceability"],
    applicableModelIds: ["cmdb-model-db", "cmdb-model-host"],
    fileName: "db-connection-emergency-plan.pdf",
    fileType: "pdf",
    fileSize: "1.8 MB",
    version: "v1.9",
    status: "published",
    updatedAt: "2026-04-18",
  },
  {
    id: "kb-hit-003",
    title: "质量追溯查询性能排查手册",
    docType: "troubleshooting_manual",
    categoryId: "kb-cat-troubleshooting-app",
    summary: "用于快速判断 QMS 查询性能问题主要落在缓存、线程池还是数据库层。",
    tags: ["QMS", "查询延迟", "缓存", "慢 SQL"],
    keywords: ["查询延迟", "缓存命中", "追溯库慢查询"],
    ownerTeam: "质量平台组",
    ownerUser: "王工",
    applicableSystems: ["qms-traceability"],
    applicableModelIds: ["cmdb-model-host", "cmdb-model-db", "cmdb-model-biz-system"],
    fileName: "qms-query-troubleshooting.md",
    fileType: "markdown",
    fileSize: "264 KB",
    version: "v2.1",
    status: "published",
    updatedAt: "2026-04-17",
  },
  {
    id: "kb-doc-004",
    title: "应用批量任务限流 Runbook",
    docType: "runbook",
    categoryId: "kb-cat-emergency-application",
    summary: "适用于批量导入、报表归档等作业对在线链路造成抢占时的快速限流流程。",
    tags: ["批量任务", "限流", "应用降级"],
    keywords: ["批量任务限流", "导入任务", "降级"],
    ownerTeam: "应用运维组",
    ownerUser: "陈工",
    applicableSystems: ["mes-order-system", "qms-traceability"],
    applicableModelIds: ["cmdb-model-host", "cmdb-model-biz-system"],
    fileName: "batch-task-throttle-runbook.md",
    fileType: "markdown",
    fileSize: "188 KB",
    version: "v1.4",
    status: "published",
    updatedAt: "2026-04-16",
  },
  {
    id: "kb-doc-005",
    title: "追溯库慢 SQL 快速定位手册",
    docType: "troubleshooting_manual",
    categoryId: "kb-cat-troubleshooting-db",
    summary: "面向追溯库和交易库的慢 SQL 定位、索引核查与临时旁路策略。",
    tags: ["慢 SQL", "索引", "数据库"],
    keywords: ["慢 SQL", "索引命中", "查询模板"],
    ownerTeam: "数据库平台组",
    ownerUser: "赵工",
    applicableSystems: ["qms-traceability", "mes-order-system"],
    applicableModelIds: ["cmdb-model-db"],
    fileName: "slow-sql-fast-checklist.md",
    fileType: "markdown",
    fileSize: "146 KB",
    version: "v1.7",
    status: "published",
    updatedAt: "2026-04-14",
  },
  {
    id: "kb-doc-006",
    title: "夜间值班高峰期处置经验",
    docType: "ops_experience",
    categoryId: "kb-cat-experience-shift",
    summary: "沉淀夜班报工、批次追溯高峰和数据库压力同时放大时的值班判断顺序。",
    tags: ["夜班", "值班", "经验沉淀"],
    keywords: ["夜间值班", "高峰期", "主链判断"],
    ownerTeam: "平台治理组",
    ownerUser: "李工",
    applicableSystems: ["mes-order-system", "qms-traceability"],
    applicableModelIds: ["cmdb-model-biz-system", "cmdb-model-host", "cmdb-model-db"],
    fileName: "night-shift-ops-experience.md",
    fileType: "markdown",
    fileSize: "92 KB",
    version: "v1.1",
    status: "published",
    updatedAt: "2026-04-13",
  },
  {
    id: "kb-doc-007",
    title: "发布后性能回退检查单",
    docType: "standard_doc",
    categoryId: "kb-cat-standard-operation",
    summary: "用于新版本发布后快速核对线程池、连接池、索引和缓存回源情况的标准检查单。",
    tags: ["发布", "回退", "检查单"],
    keywords: ["发布后检查", "性能回退", "变更核对"],
    ownerTeam: "平台治理组",
    ownerUser: "周工",
    applicableSystems: ["mes-order-system", "qms-traceability"],
    applicableModelIds: ["cmdb-model-host", "cmdb-model-db"],
    fileName: "post-release-performance-checklist.docx",
    fileType: "docx",
    fileSize: "516 KB",
    version: "v3.0",
    status: "published",
    updatedAt: "2026-04-12",
  },
  {
    id: "kb-doc-008",
    title: "MES/QMS 业务链专项知识导览",
    docType: "standard_doc",
    categoryId: "kb-cat-standard-mes",
    summary: "串联 MES 与 QMS 的业务链、主机、数据库和常用知识入口，帮助新人快速理解链路。",
    tags: ["MES", "QMS", "业务链"],
    keywords: ["业务链", "主链", "链路导览"],
    ownerTeam: "应用运维组",
    ownerUser: "何工",
    applicableSystems: ["mes-order-system", "qms-traceability"],
    applicableModelIds: ["cmdb-model-biz-system", "cmdb-model-host", "cmdb-model-db"],
    fileName: "mes-qms-knowledge-index.md",
    fileType: "markdown",
    fileSize: "128 KB",
    version: "v1.2",
    status: "published",
    updatedAt: "2026-04-15",
  },
];

const knowledgeDocumentPreviews: Record<string, KnowledgeDocumentPreview> = {
  "kb-hit-001": {
    documentId: "kb-hit-001",
    intro: "该手册面向 MES 网关响应时间抬升、线程池排队和数据库连接等待同时出现的场景，强调先确认是否存在批量任务或连接池参数变化。",
    checks: [
      "先确认告警前 30 分钟内是否有批量导入、归档或定时报表任务上线。",
      "核对网关线程池活跃线程、排队长度和拒绝数是否同步上升。",
      "联动查看交易库连接使用率、慢 SQL 以及连接回收是否出现明显滞后。",
    ],
    steps: [
      "先把批量导入任务限流到观察阈值以下，避免继续放大应用排队。",
      "如连接池借用等待持续超过 3 分钟，临时提高应用只读副本权重，分散读流量。",
      "确认回落后补看最近变更、参数修改和定时任务编排，决定是否需要形成 Problem。",
    ],
    decisionHints: [
      "若数据库连接使用率和网关线程池同步抬升，优先按同源链路判断。",
      "若只有应用线程池升高而数据库稳定，应转向接口依赖或发布变更排查。",
    ],
    riskWarnings: [
      "不要直接提高线程池和连接池上限，先确认下游是否已成瓶颈。",
    ],
    attachments: ["MES 网关连接池参数基线表", "批量导入窗口排班清单"],
  },
  "kb-hit-002": {
    documentId: "kb-hit-002",
    intro: "该预案用于数据库连接数逼近上限时快速止血，优先保障核心交易链路，再分批排查批量任务、慢 SQL 和连接回收异常。",
    checks: [
      "检查连接数异常增长是否由批量导入、归档或报表任务集中触发。",
      "确认是否存在长事务、慢 SQL 或连接未释放导致的占用累积。",
      "联动查看应用连接池借用超时、事务执行时长和最近发布任务。",
    ],
    steps: [
      "先限流或暂停非核心批量导入任务，保证交易链路优先获得连接。",
      "对慢 SQL 和长事务执行快速诊断，必要时通知应用团队降级非关键接口。",
      "连接回落后继续观察 15 分钟，并把处理结论回写 Incident 与知识条目。",
    ],
    decisionHints: [
      "如果主机和业务系统侧延迟同时抬升，说明数据库已成为主瓶颈。",
      "若连接数高但慢 SQL 不高，优先排查连接泄漏和长事务未释放。",
    ],
    riskWarnings: [
      "避免在未确认业务影响范围前直接重启数据库实例。",
      "切换只读副本前必须确认复制延迟。",
    ],
    attachments: ["数据库止血升级通讯录", "核心交易链路白名单"],
  },
  "kb-hit-003": {
    documentId: "kb-hit-003",
    intro: "该手册用于在质量追溯查询性能下降时快速判断问题主要落在应用缓存、线程池还是数据库查询层，并指导是否先做限流或缓存预热。",
    checks: [
      "确认批次追溯查询是否在当前班次出现集中放量或批量复判任务并发执行。",
      "检查应用线程池排队长度、缓存命中率和热点批次查询是否同步异常。",
      "联动查看追溯库慢查询、索引命中率和长事务占用情况。",
    ],
    steps: [
      "优先限制低优先级批量查询入口，保障质检现场核心追溯查询。",
      "如缓存命中持续下降，临时预热热点批次和近 24 小时追溯数据。",
      "确认回落后补看最近索引变更、查询模板发布和批量任务节拍。",
    ],
    decisionHints: [
      "缓存命中率下降且线程池排队升高时，优先从应用侧止血。",
      "慢查询升高但缓存稳定时，应回到追溯库索引与 SQL 模板核查。",
    ],
    riskWarnings: [
      "缓存预热前先核对热点批次范围，避免把低价值数据拉入缓存。",
    ],
    attachments: ["QMS 热点批次清单", "追溯库索引巡检表"],
  },
  "kb-doc-004": {
    documentId: "kb-doc-004",
    intro: "批量任务冲击在线链路时，优先限流而不是直接停掉全部任务，避免影响夜间业务恢复节拍。",
    checks: ["确认当前批量任务来源与优先级。", "确认是否已有在线链路延迟抬升。", "核对限流阈值是否仍在白名单范围。"],
    steps: ["先下调并发阈值到观测值。", "观察 5 分钟主链延迟和连接池变化。", "必要时暂停非核心任务并通知业务窗口。"],
    decisionHints: ["若主链快速回落，继续保持限流即可。", "若无明显改善，转向数据库或缓存侧继续排查。"],
    riskWarnings: ["不要在未通知业务窗口前直接停掉关键结算批任务。"],
    attachments: ["批量任务节拍表"],
  },
  "kb-doc-005": {
    documentId: "kb-doc-005",
    intro: "适用于数据库侧已出现慢 SQL 抬升，需要在 10 分钟内快速确认是索引失效、查询模板变化还是热点批次集中访问。",
    checks: ["先看最慢 SQL TopN。", "对照最近索引变更。", "确认是否存在固定批次热点查询。"],
    steps: ["锁定最慢 SQL 模板。", "核对索引命中与扫描行数。", "必要时临时限流热点查询或切换查询模板。"],
    decisionHints: ["若扫描行数异常大，优先判断索引失效。", "若 SQL 模板变化明显，联动最近发布记录。"],
    riskWarnings: ["不要在高峰期直接对核心大表做阻塞式索引重建。"],
    attachments: ["慢 SQL 观察面板截图说明"],
  },
  "kb-doc-006": {
    documentId: "kb-doc-006",
    intro: "总结夜班常见的主链研判顺序：先看业务链摘要，再看主机和数据库，再决定是否开 Incident。",
    checks: ["先看业务系统链条的第一个缺口。", "回看最近变更。", "核对知识命中是否已有成熟预案。"],
    steps: ["先确定主判断。", "再进入 CMDB 资源链看上下游。", "最后再决定是否升级 Incident。"],
    decisionHints: ["夜班场景先求止血，不要一开始就做大范围结构调整。"],
    riskWarnings: ["避免在交接班前只做临时处置而不回写结论。"],
    attachments: ["夜班值班交接模板"],
  },
  "kb-doc-007": {
    documentId: "kb-doc-007",
    intro: "作为发布后固定检查单，帮助值班和开发确认配置、连接池、缓存与索引是否跟预期一致。",
    checks: ["确认版本号与发布时间。", "核对线程池和连接池参数。", "对比缓存命中与慢 SQL 变化。"],
    steps: ["先完成基础核对。", "若异常则按知识手册分流。", "回写异常结论到变更单和 Incident。"],
    decisionHints: ["发布后 30 分钟内出现抬升，优先看变更相关项。"],
    riskWarnings: ["不要跳过回写步骤，否则后续难以判断问题是否由变更触发。"],
    attachments: ["发布回退联系人清单"],
  },
  "kb-doc-008": {
    documentId: "kb-doc-008",
    intro: "用于新同学快速理解 MES/QMS 当前 mock 业务链和常用知识入口，避免知识和资源链脱节。",
    checks: ["识别业务系统、主机、缓存、数据库四层。", "查看每层常用知识入口。", "对照主要责任团队。"],
    steps: ["先理解业务链。", "再看对应知识库目录。", "最后再进入实例和告警详情。"],
    decisionHints: ["适合培训、演示和新接班人员快速熟悉当前链路。"],
    riskWarnings: ["知识导览只做入口，不替代具体排查手册。"],
    attachments: ["MES/QMS 业务链关系图"],
  },
};

const knowledgeBindings: KnowledgeBinding[] = [
  { id: "kb-bind-001", documentId: "kb-hit-001", bindingType: "alert_rule", bindingValue: "应用响应时间持续抬升", weight: 100, description: "显式绑定 MES 网关响应时间抬升规则。" },
  { id: "kb-bind-002", documentId: "kb-hit-001", bindingType: "tag", bindingValue: "连接池", weight: 72, description: "命中连接池、线程池类标签时优先推荐。" },
  { id: "kb-bind-003", documentId: "kb-hit-001", bindingType: "model", bindingValue: "cmdb-model-host", weight: 42, description: "主机模型和应用模型实例都适用。" },
  { id: "kb-bind-004", documentId: "kb-hit-001", bindingType: "system", bindingValue: "mes-order-system", weight: 36, description: "优先用于 MES 订单履约系统。" },
  { id: "kb-bind-005", documentId: "kb-hit-002", bindingType: "alert_rule", bindingValue: "数据库连接耗尽前置预警", weight: 100, description: "显式绑定数据库连接耗尽告警规则。" },
  { id: "kb-bind-006", documentId: "kb-hit-002", bindingType: "keyword", bindingValue: "数据库连接耗尽", weight: 58, description: "命中连接耗尽、连接逼近上限等关键词。" },
  { id: "kb-bind-007", documentId: "kb-hit-002", bindingType: "model", bindingValue: "cmdb-model-db", weight: 44, description: "数据库模型优先命中。" },
  { id: "kb-bind-008", documentId: "kb-hit-002", bindingType: "team", bindingValue: "数据库平台组", weight: 22, description: "数据库平台组值班视角默认推荐。" },
  { id: "kb-bind-009", documentId: "kb-hit-003", bindingType: "alert_rule", bindingValue: "质量追溯查询延迟前置预警", weight: 100, description: "显式绑定质量追溯查询延迟规则。" },
  { id: "kb-bind-010", documentId: "kb-hit-003", bindingType: "tag", bindingValue: "QMS", weight: 70, description: "命中 QMS、查询延迟标签时优先推荐。" },
  { id: "kb-bind-011", documentId: "kb-hit-003", bindingType: "system", bindingValue: "qms-traceability", weight: 38, description: "限定 QMS 业务系统上下文。" },
  { id: "kb-bind-012", documentId: "kb-doc-004", bindingType: "keyword", bindingValue: "批量任务限流", weight: 50, description: "批量任务和限流类查询直接命中。" },
  { id: "kb-bind-013", documentId: "kb-doc-004", bindingType: "tag", bindingValue: "批量任务", weight: 68, description: "出现批量导入任务时联动推荐。" },
  { id: "kb-bind-014", documentId: "kb-doc-005", bindingType: "tag", bindingValue: "慢 SQL", weight: 69, description: "慢 SQL 与索引类问题的补充手册。" },
  { id: "kb-bind-015", documentId: "kb-doc-005", bindingType: "model", bindingValue: "cmdb-model-db", weight: 43, description: "数据库实例排查时补充推荐。" },
  { id: "kb-bind-016", documentId: "kb-doc-006", bindingType: "team", bindingValue: "平台治理组", weight: 18, description: "值班交接和高峰期治理场景常用。" },
  { id: "kb-bind-017", documentId: "kb-doc-007", bindingType: "keyword", bindingValue: "发布后检查", weight: 46, description: "最近变更和发布场景的标准检查单。" },
  { id: "kb-bind-018", documentId: "kb-doc-008", bindingType: "system", bindingValue: "mes-order-system", weight: 30, description: "MES 业务链知识导览。" },
  { id: "kb-bind-019", documentId: "kb-doc-008", bindingType: "system", bindingValue: "qms-traceability", weight: 30, description: "QMS 业务链知识导览。" },
];

const knowledgeHitRecords: KnowledgeHitRecord[] = [
  {
    id: "kb-rec-001",
    documentId: "kb-hit-001",
    sourceType: "alert",
    sourceId: "alert-001",
    sourceTitle: "MES 网关应用响应时间异常升高",
    matchedBy: ["规则: 应用响应时间持续抬升", "标签: 连接池", "系统: MES 订单履约系统"],
    score: 92,
    matchedAt: "2026-04-19 11:28",
  },
  {
    id: "kb-rec-002",
    documentId: "kb-hit-002",
    sourceType: "alert",
    sourceId: "alert-002",
    sourceTitle: "MES 交易库连接数逼近上限",
    matchedBy: ["规则: 数据库连接耗尽前置预警", "模型: 数据库模型", "团队: 数据库平台组"],
    score: 96,
    matchedAt: "2026-04-19 11:31",
  },
  {
    id: "kb-rec-003",
    documentId: "kb-hit-003",
    sourceType: "alert",
    sourceId: "alert-003",
    sourceTitle: "QMS 追溯应用批次查询延迟升高",
    matchedBy: ["规则: 质量追溯查询延迟前置预警", "标签: QMS", "系统: QMS 质量追溯系统"],
    score: 88,
    matchedAt: "2026-04-19 16:44",
  },
  {
    id: "kb-rec-004",
    documentId: "kb-doc-004",
    sourceType: "incident",
    sourceId: "inc-3001",
    sourceTitle: "MES 交易库连接数异常需要紧急限流",
    matchedBy: ["关键词: 批量任务限流", "系统: MES 订单履约系统"],
    score: 74,
    matchedAt: "2026-04-19 11:36",
  },
  {
    id: "kb-rec-005",
    documentId: "kb-doc-007",
    sourceType: "incident",
    sourceId: "inc-3001",
    sourceTitle: "MES 交易库连接数异常需要紧急限流",
    matchedBy: ["关键词: 发布后检查", "经验: 最近变更核对"],
    score: 61,
    matchedAt: "2026-04-19 11:39",
  },
];

const knowledgeDocumentPreviewMap = knowledgeDocumentPreviews;

const knowledgeHitsByDocument = knowledgeHitRecords.reduce<Record<string, KnowledgeHitRecord[]>>((acc, item) => {
  acc[item.documentId] = [...(acc[item.documentId] ?? []), item];
  return acc;
}, {});

const buildKnowledgeCategoryMap = (categories: KnowledgeCategory[]) =>
  Object.fromEntries(categories.map((item) => [item.id, item] as const)) as Record<string, KnowledgeCategory>;

const getKnowledgeParentCategories = (categories: KnowledgeCategory[]) =>
  categories
    .filter((item) => item.parentId === null)
    .sort((left, right) => left.sortOrder - right.sortOrder);

const getKnowledgeCategoryPath = (
  categoryId: string,
  categoryMap: Record<string, KnowledgeCategory> = buildKnowledgeCategoryMap(knowledgeCategories),
) => {
  const category = categoryMap[categoryId];
  if (!category) {
    return "未分类";
  }
  if (!category.parentId) {
    return category.name;
  }
  const parent = categoryMap[category.parentId];
  return parent ? `${parent.name} / ${category.name}` : category.name;
};

const knowledgeAlertTargetMap: Record<string, string> = knowledgeHitRecords
  .filter((item) => item.sourceType === "alert")
  .sort((left, right) => right.score - left.score)
  .reduce<Record<string, string>>((acc, item) => {
    if (!acc[item.sourceId]) {
      acc[item.sourceId] = item.documentId;
    }
    return acc;
  }, {});

const getKnowledgeDocumentLink = (id: string) => `/knowledge/library/${id}`;
type KnowledgeWorkbenchMode = "bindings" | "content" | "metadata";
const getKnowledgeWorkbenchLink = (id: string, mode: KnowledgeWorkbenchMode) => `/knowledge/library?mode=${mode}#${id}`;

const readCustomKnowledgeDocuments = () => {
  if (typeof window === "undefined") {
    return [] as KnowledgeDocument[];
  }
  try {
    const raw = window.localStorage.getItem(KNOWLEDGE_CUSTOM_DOCUMENTS_KEY);
    if (!raw) {
      return [] as KnowledgeDocument[];
    }
    const parsed = JSON.parse(raw) as KnowledgeDocument[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [] as KnowledgeDocument[];
  }
};

const readKnowledgeDocumentsState = () => {
  if (typeof window === "undefined") {
    return [...readCustomKnowledgeDocuments(), ...knowledgeDocuments];
  }
  try {
    const raw = window.localStorage.getItem(KNOWLEDGE_DOCUMENTS_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KnowledgeDocument[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore and fallback
  }
  return [...readCustomKnowledgeDocuments(), ...knowledgeDocuments];
};

const readKnowledgeBindingsState = () => {
  if (typeof window === "undefined") {
    return knowledgeBindings;
  }
  try {
    const raw = window.localStorage.getItem(KNOWLEDGE_BINDINGS_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KnowledgeBinding[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore and fallback
  }
  return knowledgeBindings;
};

const readKnowledgeCategories = () => {
  if (typeof window === "undefined") {
    return knowledgeCategories;
  }
  try {
    const raw = window.localStorage.getItem(KNOWLEDGE_CATEGORIES_KEY);
    if (!raw) {
      return knowledgeCategories;
    }
    const parsed = JSON.parse(raw) as KnowledgeCategory[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : knowledgeCategories;
  } catch {
    return knowledgeCategories;
  }
};

const readCustomKnowledgePreviews = () => {
  if (typeof window === "undefined") {
    return {} as Record<string, KnowledgeDocumentPreview>;
  }
  try {
    const raw = window.localStorage.getItem(KNOWLEDGE_CUSTOM_PREVIEWS_KEY);
    if (!raw) {
      return {} as Record<string, KnowledgeDocumentPreview>;
    }
    const parsed = JSON.parse(raw) as Record<string, KnowledgeDocumentPreview>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {} as Record<string, KnowledgeDocumentPreview>;
  }
};

const buildKnowledgeBindingsByDocument = (bindings: KnowledgeBinding[]) =>
  bindings.reduce<Record<string, KnowledgeBinding[]>>((acc, item) => {
    acc[item.documentId] = [...(acc[item.documentId] ?? []), item];
    return acc;
  }, {});

const buildKnowledgeHitReasonsFromBindings = (bindings: KnowledgeBinding[]) =>
  bindings
    .slice()
    .sort((left, right) => right.weight - left.weight)
    .slice(0, 3)
    .map((item) => `${knowledgeBindingTypeLabelMap[item.bindingType]}: ${item.bindingValue}`);

const buildKnowledgeLibraryRecordList = (
  documents: KnowledgeDocument[] = knowledgeDocuments,
  customPreviews: Record<string, KnowledgeDocumentPreview> = {},
  categories: KnowledgeCategory[] = knowledgeCategories,
  bindings: KnowledgeBinding[] = knowledgeBindings,
) => {
  const categoryMap = buildKnowledgeCategoryMap(categories);
  const bindingsByDocument = buildKnowledgeBindingsByDocument(bindings);
  const previewMap = {
    ...knowledgeDocumentPreviewMap,
    ...customPreviews,
  };
  return documents.map((document) => {
    const category = categoryMap[document.categoryId];
    const documentBindings = bindingsByDocument[document.id] ?? [];
    return {
      ...document,
      category,
      categoryPath: getKnowledgeCategoryPath(document.categoryId, categoryMap),
      preview: previewMap[document.id] ?? {
        documentId: document.id,
        intro: document.summary,
        checks: [],
        steps: [],
        decisionHints: [],
        riskWarnings: [],
        attachments: [],
      },
      bindings: documentBindings,
      hits: knowledgeHitsByDocument[document.id] ?? [],
      linkedRuleNames: documentBindings
        .filter((item) => item.bindingType === "alert_rule")
        .map((item) => item.bindingValue),
    };
  });
};

const getKnowledgeRecordById = (id: string) =>
  buildKnowledgeLibraryRecordList(readKnowledgeDocumentsState(), readCustomKnowledgePreviews(), readKnowledgeCategories(), readKnowledgeBindingsState()).find((item) => item.id === id) ?? null;

const buildKnowledgeDocumentExport = (item: KnowledgeLibraryDocumentRecord) =>
  [
    `# ${item.title}`,
    "",
    `- 类型：${knowledgeDocTypeLabelMap[item.docType]}`,
    `- 目录：${item.categoryPath}`,
    `- 维护团队：${item.ownerTeam}`,
    `- 版本：${item.version}`,
    `- 更新时间：${item.updatedAt}`,
    `- 标签：${item.tags.join(" / ") || "无"}`,
    `- 适用业务：${item.applicableSystems.map((entry) => knowledgeSystemLabelMap[entry] ?? entry).join(" / ") || "通用"}`,
    `- 适用模型：${item.applicableModelIds.map((entry) => knowledgeModelLabelMap[entry] ?? entry).join(" / ") || "未限定"}`,
    "",
    "## 摘要",
    item.summary,
    "",
    "## 文档预览",
    item.preview.intro,
    "",
    "## 建议先核对",
    ...(item.preview.checks.length > 0 ? item.preview.checks.map((entry) => `- ${entry}`) : ["- 当前未补充"]),
    "",
    "## 处置步骤",
    ...(item.preview.steps.length > 0 ? item.preview.steps.map((entry, index) => `${index + 1}. ${entry}`) : ["1. 当前未补充"]),
    "",
    "## 命中依据",
    ...(item.bindings.length > 0
      ? item.bindings.map((entry) => `- ${knowledgeBindingTypeLabelMap[entry.bindingType]}：${entry.bindingValue}（权重 ${entry.weight}）`)
      : ["- 当前未配置"]),
    "",
    "## 判断依据",
    ...(item.preview.decisionHints.length > 0 ? item.preview.decisionHints.map((entry) => `- ${entry}`) : ["- 当前未补充"]),
    "",
    "## 风险提示",
    ...(item.preview.riskWarnings.length > 0 ? item.preview.riskWarnings.map((entry) => `- ${entry}`) : ["- 当前未补充"]),
    "",
    "## 附件",
    ...(item.preview.attachments.length > 0 ? item.preview.attachments.map((entry) => `- ${entry}`) : ["- 无"]),
  ].join("\n");

const deleteKnowledgeDocumentFromStorage = (documentId: string) => {
  if (typeof window === "undefined") {
    return;
  }
  const nextDocuments = readKnowledgeDocumentsState().filter((item) => item.id !== documentId);
  const nextBindings = readKnowledgeBindingsState().filter((item) => item.documentId !== documentId);
  const nextPreviews = { ...readCustomKnowledgePreviews() };
  delete nextPreviews[documentId];
  window.localStorage.setItem(KNOWLEDGE_DOCUMENTS_STATE_KEY, JSON.stringify(nextDocuments));
  window.localStorage.setItem(
    KNOWLEDGE_CUSTOM_DOCUMENTS_KEY,
    JSON.stringify(nextDocuments.filter((item) => !knowledgeDocuments.some((base) => base.id === item.id))),
  );
  window.localStorage.setItem(KNOWLEDGE_BINDINGS_STATE_KEY, JSON.stringify(nextBindings));
  window.localStorage.setItem(KNOWLEDGE_CUSTOM_PREVIEWS_KEY, JSON.stringify(nextPreviews));
};

const KnowledgeDocumentDetailView = ({
  item,
  showSourceActions = true,
  onDelete,
  onDownload,
  onEditBindings,
  onEditContent,
  showWorkbenchActions,
}: {
  item: KnowledgeLibraryDocumentRecord;
  showSourceActions?: boolean;
  onDelete?: (id: string) => void;
  onDownload?: (item: KnowledgeLibraryDocumentRecord) => void;
  onEditBindings?: (item: KnowledgeLibraryDocumentRecord) => void;
  onEditContent?: (item: KnowledgeLibraryDocumentRecord) => void;
  showWorkbenchActions?: boolean;
}) => {
  const alertHit = item.hits.find((entry) => entry.sourceType === "alert");

  return (
    <div className="knowledge-detail-layout">
      <div className="knowledge-detail-main">
        <div className="panel-header">
          <div>
            <h2>{item.title}</h2>
            <p className="muted">{item.summary}</p>
          </div>
          <span className="badge badge-success">{knowledgeDocTypeLabelMap[item.docType]}</span>
        </div>
        <div className="knowledge-detail-meta">
          <article className="field-card">
            <span className="field-label">目录</span>
            <strong>{item.categoryPath}</strong>
          </article>
          <article className="field-card">
            <span className="field-label">维护团队</span>
            <strong>{item.ownerTeam}</strong>
          </article>
          <article className="field-card">
            <span className="field-label">版本 / 时间</span>
            <strong>{item.version} · {item.updatedAt}</strong>
          </article>
        </div>
        <section className="knowledge-detail-section">
          <h3>文档预览</h3>
          <p>{item.preview.intro}</p>
          <div className="knowledge-tag-row">
            {item.tags.map((tag) => (
              <span className="badge badge-muted" key={tag}>{tag}</span>
            ))}
          </div>
        </section>
        <div className="knowledge-detail-columns">
          <section className="knowledge-detail-section">
            <h3>建议先核对</h3>
            <ul className="plain-list knowledge-step-list">
              {item.preview.checks.map((entry) => (
                <li key={entry}>{entry}</li>
              ))}
            </ul>
          </section>
          <section className="knowledge-detail-section">
            <h3>处置步骤</h3>
            <ol className="ordered-list knowledge-step-list">
              {item.preview.steps.map((entry) => (
                <li key={entry}>{entry}</li>
              ))}
            </ol>
          </section>
        </div>
        <div className="knowledge-detail-columns">
          <section className="knowledge-detail-section">
            <h3>命中依据</h3>
            <ul className="plain-list knowledge-step-list">
              {item.bindings.map((entry) => (
                <li key={entry.id}>
                  {knowledgeBindingTypeLabelMap[entry.bindingType]} · {entry.bindingValue} · 权重 {entry.weight}
                </li>
              ))}
            </ul>
          </section>
          <section className="knowledge-detail-section">
            <h3>适用范围</h3>
            <ul className="plain-list knowledge-step-list">
              <li>适用业务：{item.applicableSystems.map((entry) => knowledgeSystemLabelMap[entry] ?? entry).join(" / ") || "通用"}</li>
              <li>适用模型：{item.applicableModelIds.map((entry) => knowledgeModelLabelMap[entry] ?? entry).join(" / ") || "未限定"}</li>
              <li>附件：{item.preview.attachments.join(" / ") || "无"}</li>
            </ul>
          </section>
        </div>
        <div className="knowledge-detail-columns">
          <section className="knowledge-detail-section">
            <h3>判断依据</h3>
            <ul className="plain-list knowledge-step-list">
              {item.preview.decisionHints.map((entry) => (
                <li key={entry}>{entry}</li>
              ))}
              {item.preview.decisionHints.length === 0 ? <li>当前未补充判断依据。</li> : null}
            </ul>
          </section>
          <section className="knowledge-detail-section">
            <h3>风险提示</h3>
            <ul className="plain-list knowledge-step-list">
              {item.preview.riskWarnings.map((entry) => (
                <li key={entry}>{entry}</li>
              ))}
              {item.preview.riskWarnings.length === 0 ? <li>当前未补充风险提示。</li> : null}
            </ul>
          </section>
        </div>
        <section className="knowledge-detail-section">
          <h3>最近命中记录</h3>
          <ul className="plain-list knowledge-step-list">
            {item.hits.map((entry) => (
              <li key={entry.id}>
                {entry.matchedAt} · {entry.sourceTitle} · {entry.matchedBy.join(" / ")}
              </li>
            ))}
            {item.hits.length === 0 ? <li>当前未记录命中历史，适合作为目录沉淀文档。</li> : null}
          </ul>
        </section>
      </div>
      <div className="knowledge-detail-actions">
        {showSourceActions && alertHit ? (
          <Link className="ghost-button incident-link-button" to={`/alerts/${alertHit.sourceId}`}>
            回到源告警
          </Link>
        ) : null}
        <Link className="ghost-button incident-link-button" to={getKnowledgeDocumentLink(item.id)}>
          独立详情
        </Link>
        <button className="ghost-button incident-link-button" type="button" onClick={() => onDownload?.(item)}>
          下载文档
        </button>
        {showWorkbenchActions ? (
          <Link className="ghost-button incident-link-button" to={getKnowledgeWorkbenchLink(item.id, "metadata")}>
            治理元数据
          </Link>
        ) : null}
        {onEditBindings ? (
          <button className="ghost-button incident-link-button" type="button" onClick={() => onEditBindings(item)}>
            编辑命中
          </button>
        ) : null}
        {showWorkbenchActions ? (
          <Link className="ghost-button incident-link-button" to={getKnowledgeWorkbenchLink(item.id, "bindings")}>
            治理命中
          </Link>
        ) : null}
        {onEditContent ? (
          <button className="ghost-button incident-link-button" type="button" onClick={() => onEditContent(item)}>
            编辑内容
          </button>
        ) : null}
        {showWorkbenchActions ? (
          <Link className="ghost-button incident-link-button" to={getKnowledgeWorkbenchLink(item.id, "content")}>
            治理内容
          </Link>
        ) : null}
        <button className="ghost-button incident-link-button" type="button" onClick={() => onDelete?.(item.id)}>
          删除文档
        </button>
      </div>
    </div>
  );
};

const cmdbNameToIdMap: Record<string, string> = {
  "MES 订单履约系统": "cmdb-biz-001",
  "一厂 MES 应用服务": "chain-node-mes-service-001",
  "MES 网关应用主机": "cmdb-host-001",
  "MES Redis 会话缓存": "chain-node-mes-middleware-001",
  "MES 交易库主实例": "cmdb-db-001",
  "报工批量导入任务": "chain-node-mes-job-001",
  "QMS 质量追溯系统": "cmdb-biz-002",
  "二厂 QMS 追溯服务": "chain-node-qms-service-001",
  "QMS 追溯应用主机": "cmdb-host-002",
  "追溯查询缓存节点": "chain-node-qms-middleware-001",
  "QMS 追溯库主实例": "cmdb-db-002",
  "批次复判查询任务": "chain-node-qms-job-001",
};

const cmdbIdToNameMap = Object.fromEntries(
  Object.entries(cmdbNameToIdMap).map(([name, resourceId]) => [resourceId, name]),
) as Record<string, string>;

const alertToCmdbFallbackMap: Record<string, string> = {
  "alert-001": "cmdb-host-001",
  "alert-002": "cmdb-db-001",
  "alert-003": "cmdb-host-002",
};

type TopologyVisualNode = {
  id: string;
  name: string;
  type: string;
  status: string;
  relationLabel?: string;
  alertLevel?: "critical" | "warning" | "none";
  x: number;
  y: number;
};

type CmdbListContext = {
  alertCount: number;
  primaryAlertId?: string;
  primaryAlertTitle?: string;
  incidentCount: number;
  primaryIncidentId?: string;
  primaryIncidentTitle?: string;
  latestChange: {
    title: string;
    happenedAt: string;
    owner: string;
    riskLevel: "low" | "medium" | "high";
  } | null;
  topologyRisk: "none" | "warning" | "critical";
  topologyHint: string;
};

type RankedRelationTarget = Awaited<ReturnType<typeof fetchCmdbList>>[number] & {
  relationScore: number;
  recommendationReasons: string[];
  targetContext: CmdbResourceContext | null;
  targetListContext: CmdbListContext;
};

type TopologyVisualEdge = {
  id: string;
  from: string;
  to: string;
  label: string;
};

type TopologyLabelMode = "key" | "all" | "none";

const topologyTypeBasePosition: Record<string, { x: number; y: number }> = {
  business_system: { x: 264, y: 146 },
  service: { x: 88, y: 56 },
  host: { x: 88, y: 218 },
  middleware: { x: 456, y: 56 },
  database: { x: 456, y: 188 },
  job: { x: 264, y: 280 },
};

const getDefaultTopologyVisual = (visual: { nodes: TopologyVisualNode[]; edges: TopologyVisualEdge[] }) => {
  const typeIndexMap = new Map<string, number>();

  return {
    ...visual,
    nodes: visual.nodes.map((node) => {
      const basePosition = topologyTypeBasePosition[node.type] ?? { x: 264, y: 146 };
      const typeIndex = typeIndexMap.get(node.type) ?? 0;
      typeIndexMap.set(node.type, typeIndex + 1);

      const offsetX = node.type === "service" || node.type === "host" || node.type === "middleware" ? typeIndex * 32 : typeIndex * 22;
      const offsetY = node.type === "business_system" || node.type === "database" ? typeIndex * 74 : typeIndex * 58;

      return {
        ...node,
        x: basePosition.x + offsetX,
        y: basePosition.y + offsetY,
      };
    }),
  };
};

const shouldShowTopologyEdgeLabel = ({
  edge,
  labelMode,
  focusNodeId,
  currentResourceId,
}: {
  edge: TopologyVisualEdge;
  labelMode: TopologyLabelMode;
  focusNodeId?: string | null;
  currentResourceId: string;
}) => {
  if (labelMode === "none") {
    return false;
  }
  if (labelMode === "all") {
    return true;
  }

  return (
    edge.from === focusNodeId ||
    edge.to === focusNodeId ||
    edge.from === currentResourceId ||
    edge.to === currentResourceId ||
    edge.label === "contains_service" ||
    edge.label === "served_by"
  );
};

const topologyEdgeLabelPartMap: Record<string, [string, string]> = {
  contains_service: ["承载", "应用"],
  depends_on: ["依赖", "下游"],
  served_by: ["由主机", "承载"],
  serves: ["承载", "上游"],
  connected_to: ["连接", "网关"],
  writes_to: ["写入", "下游"],
  routes_to: ["经代理", "转发"],
  reads_from: ["读取", "下游"],
  supports: ["支撑", "业务"],
  belongs_to: ["归属", "业务"],
};

const getTopologyEdgeLabelParts = (relationType: string) => {
  const mappedParts = topologyEdgeLabelPartMap[relationType];
  if (mappedParts) {
    return {
      sourceText: mappedParts[0],
      targetText: mappedParts[1],
    };
  }

  const label = getCmdbRelationLabel(relationType);
  const splitIndex = Math.max(1, Math.ceil(label.length / 2));
  return {
    sourceText: label.slice(0, splitIndex),
    targetText: label.slice(splitIndex) || label,
  };
};

const getTopologyEdgeLabelPosition = ({
  from,
  to,
  side,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  side: "source" | "target";
}) => {
  const fromX = from.x + 80;
  const fromY = from.y + 34;
  const toX = to.x + 80;
  const toY = to.y + 34;
  const deltaX = toX - fromX;
  const deltaY = toY - fromY;
  const distance = Math.max(Math.hypot(deltaX, deltaY), 1);
  const normalX = -deltaY / distance;
  const normalY = deltaX / distance;
  const isMostlyHorizontal = Math.abs(deltaX) >= Math.abs(deltaY);
  const progress = side === "source" ? 0.32 : 0.68;
  const sideOffset = side === "source" ? -22 : 22;
  const tangentOffset = isMostlyHorizontal ? (side === "source" ? -16 : 16) : 0;

  return {
    x: fromX + deltaX * progress + normalX * sideOffset + (deltaX / distance) * tangentOffset,
    y: fromY + deltaY * progress + normalY * sideOffset + (deltaY / distance) * tangentOffset,
  };
};

const cmdbTopologyVisualMap: Record<string, { nodes: TopologyVisualNode[]; edges: TopologyVisualEdge[] }> = {
  "cmdb-biz-001": {
    nodes: [
      { id: "cmdb-biz-001", name: "MES 订单履约系统", type: "business_system", status: "warning", alertLevel: "critical", x: 320, y: 170 },
      { id: "chain-node-mes-service-001", name: "一厂 MES 应用服务", type: "service", status: "degraded", alertLevel: "warning", x: 96, y: 52 },
      { id: "cmdb-host-001", name: "MES 网关应用主机", type: "host", status: "warning", alertLevel: "warning", x: 96, y: 170 },
      { id: "chain-node-mes-middleware-001", name: "MES Redis 会话缓存", type: "middleware", status: "warning", alertLevel: "warning", x: 544, y: 52 },
      { id: "cmdb-db-001", name: "MES 交易库主实例", type: "database", status: "warning", alertLevel: "critical", x: 544, y: 170 },
      { id: "chain-node-mes-job-001", name: "报工批量导入任务", type: "job", status: "critical", alertLevel: "critical", x: 320, y: 288 },
    ],
    edges: [
      { id: "edge-biz-1", from: "cmdb-biz-001", to: "chain-node-mes-service-001", label: "contains_service" },
      { id: "edge-biz-2", from: "chain-node-mes-service-001", to: "cmdb-host-001", label: "served_by" },
      { id: "edge-biz-3", from: "chain-node-mes-service-001", to: "chain-node-mes-middleware-001", label: "depends_on" },
      { id: "edge-biz-4", from: "chain-node-mes-middleware-001", to: "cmdb-db-001", label: "depends_on" },
      { id: "edge-biz-5", from: "chain-node-mes-job-001", to: "cmdb-db-001", label: "writes_to" },
      { id: "edge-biz-6", from: "chain-node-mes-job-001", to: "cmdb-biz-001", label: "belongs_to" },
    ],
  },
  "cmdb-host-001": {
    nodes: [
      { id: "cmdb-biz-001", name: "MES 订单履约系统", type: "business_system", status: "warning", alertLevel: "critical", x: 320, y: 36 },
      { id: "chain-node-mes-service-001", name: "一厂 MES 应用服务", type: "service", status: "degraded", alertLevel: "warning", x: 88, y: 52 },
      { id: "cmdb-host-001", name: "MES 网关应用主机", type: "host", status: "running", alertLevel: "warning", x: 320, y: 170 },
      { id: "chain-node-mes-middleware-001", name: "MES Redis 会话缓存", type: "middleware", status: "warning", alertLevel: "warning", x: 560, y: 52 },
      { id: "cmdb-db-001", name: "MES 交易库主实例", type: "database", status: "warning", alertLevel: "critical", x: 560, y: 84 },
      { id: "chain-node-mes-job-001", name: "报工批量导入任务", type: "job", status: "warning", alertLevel: "critical", x: 560, y: 256 },
    ],
    edges: [
      { id: "edge-0", from: "cmdb-biz-001", to: "chain-node-mes-service-001", label: "contains_service" },
      { id: "edge-1", from: "chain-node-mes-service-001", to: "cmdb-host-001", label: "served_by" },
      { id: "edge-2", from: "cmdb-host-001", to: "cmdb-db-001", label: "depends_on" },
      { id: "edge-3", from: "chain-node-mes-service-001", to: "chain-node-mes-middleware-001", label: "depends_on" },
      { id: "edge-4", from: "chain-node-mes-middleware-001", to: "cmdb-db-001", label: "depends_on" },
      { id: "edge-5", from: "chain-node-mes-job-001", to: "cmdb-db-001", label: "writes_to" },
    ],
  },
  "cmdb-db-001": {
    nodes: [
      { id: "cmdb-biz-001", name: "MES 订单履约系统", type: "business_system", status: "warning", alertLevel: "critical", x: 320, y: 36 },
      { id: "chain-node-mes-service-001", name: "一厂 MES 应用服务", type: "service", status: "degraded", alertLevel: "warning", x: 88, y: 52 },
      { id: "cmdb-db-001", name: "MES 交易库主实例", type: "database", status: "warning", alertLevel: "critical", x: 320, y: 170 },
      { id: "cmdb-host-001", name: "MES 网关应用主机", type: "host", status: "critical", alertLevel: "critical", x: 88, y: 170 },
      { id: "chain-node-mes-middleware-001", name: "MES Redis 会话缓存", type: "middleware", status: "warning", alertLevel: "warning", x: 560, y: 52 },
      { id: "chain-node-mes-job-001", name: "报工批量导入任务", type: "job", status: "warning", alertLevel: "critical", x: 560, y: 170 },
    ],
    edges: [
      { id: "edge-db-0", from: "cmdb-biz-001", to: "chain-node-mes-service-001", label: "contains_service" },
      { id: "edge-1", from: "cmdb-host-001", to: "cmdb-db-001", label: "depends_on" },
      { id: "edge-2", from: "chain-node-mes-service-001", to: "cmdb-host-001", label: "served_by" },
      { id: "edge-3", from: "chain-node-mes-service-001", to: "chain-node-mes-middleware-001", label: "depends_on" },
      { id: "edge-4", from: "chain-node-mes-middleware-001", to: "cmdb-db-001", label: "depends_on" },
      { id: "edge-5", from: "chain-node-mes-job-001", to: "cmdb-db-001", label: "writes_to" },
    ],
  },
  "cmdb-biz-002": {
    nodes: [
      { id: "cmdb-biz-002", name: "QMS 质量追溯系统", type: "business_system", status: "warning", alertLevel: "warning", x: 320, y: 170 },
      { id: "chain-node-qms-service-001", name: "二厂 QMS 追溯服务", type: "service", status: "degraded", alertLevel: "warning", x: 96, y: 52 },
      { id: "cmdb-host-002", name: "QMS 追溯应用主机", type: "host", status: "warning", alertLevel: "warning", x: 96, y: 170 },
      { id: "chain-node-qms-middleware-001", name: "追溯查询缓存节点", type: "middleware", status: "warning", alertLevel: "warning", x: 544, y: 52 },
      { id: "cmdb-db-002", name: "QMS 追溯库主实例", type: "database", status: "running", alertLevel: "none", x: 544, y: 170 },
      { id: "chain-node-qms-job-001", name: "批次复判查询任务", type: "job", status: "warning", alertLevel: "warning", x: 320, y: 288 },
    ],
    edges: [
      { id: "edge-qms-biz-1", from: "cmdb-biz-002", to: "chain-node-qms-service-001", label: "contains_service" },
      { id: "edge-qms-biz-2", from: "chain-node-qms-service-001", to: "cmdb-host-002", label: "served_by" },
      { id: "edge-qms-biz-3", from: "chain-node-qms-service-001", to: "chain-node-qms-middleware-001", label: "depends_on" },
      { id: "edge-qms-biz-4", from: "chain-node-qms-middleware-001", to: "cmdb-db-002", label: "depends_on" },
      { id: "edge-qms-biz-5", from: "chain-node-qms-job-001", to: "cmdb-db-002", label: "writes_to" },
      { id: "edge-qms-biz-6", from: "chain-node-qms-job-001", to: "cmdb-biz-002", label: "belongs_to" },
    ],
  },
  "cmdb-host-002": {
    nodes: [
      { id: "cmdb-biz-002", name: "QMS 质量追溯系统", type: "business_system", status: "warning", alertLevel: "warning", x: 320, y: 36 },
      { id: "chain-node-qms-service-001", name: "二厂 QMS 追溯服务", type: "service", status: "degraded", alertLevel: "warning", x: 88, y: 52 },
      { id: "cmdb-host-002", name: "QMS 追溯应用主机", type: "host", status: "warning", alertLevel: "warning", x: 320, y: 170 },
      { id: "chain-node-qms-middleware-001", name: "追溯查询缓存节点", type: "middleware", status: "warning", alertLevel: "warning", x: 88, y: 256 },
      { id: "cmdb-db-002", name: "QMS 追溯库主实例", type: "database", status: "running", alertLevel: "none", x: 560, y: 84 },
      { id: "chain-node-qms-job-001", name: "批次复判查询任务", type: "job", status: "warning", alertLevel: "warning", x: 560, y: 256 },
    ],
    edges: [
      { id: "edge-qms-0", from: "cmdb-biz-002", to: "chain-node-qms-service-001", label: "contains_service" },
      { id: "edge-qms-1", from: "chain-node-qms-service-001", to: "cmdb-host-002", label: "served_by" },
      { id: "edge-qms-2", from: "cmdb-host-002", to: "cmdb-db-002", label: "depends_on" },
      { id: "edge-qms-3", from: "chain-node-qms-service-001", to: "chain-node-qms-middleware-001", label: "depends_on" },
      { id: "edge-qms-4", from: "chain-node-qms-middleware-001", to: "cmdb-db-002", label: "depends_on" },
      { id: "edge-qms-5", from: "chain-node-qms-job-001", to: "cmdb-db-002", label: "writes_to" },
    ],
  },
  "cmdb-db-002": {
    nodes: [
      { id: "cmdb-biz-002", name: "QMS 质量追溯系统", type: "business_system", status: "warning", alertLevel: "warning", x: 320, y: 36 },
      { id: "chain-node-qms-service-001", name: "二厂 QMS 追溯服务", type: "service", status: "degraded", alertLevel: "warning", x: 88, y: 52 },
      { id: "cmdb-db-002", name: "QMS 追溯库主实例", type: "database", status: "running", alertLevel: "none", x: 320, y: 170 },
      { id: "cmdb-host-002", name: "QMS 追溯应用主机", type: "host", status: "warning", alertLevel: "warning", x: 88, y: 170 },
      { id: "chain-node-qms-middleware-001", name: "追溯查询缓存节点", type: "middleware", status: "warning", alertLevel: "warning", x: 560, y: 52 },
      { id: "chain-node-qms-job-001", name: "批次复判查询任务", type: "job", status: "warning", alertLevel: "warning", x: 560, y: 170 },
    ],
    edges: [
      { id: "edge-qms-db-0", from: "cmdb-biz-002", to: "chain-node-qms-service-001", label: "contains_service" },
      { id: "edge-qms-db-1", from: "cmdb-host-002", to: "cmdb-db-002", label: "depends_on" },
      { id: "edge-qms-db-2", from: "chain-node-qms-service-001", to: "cmdb-host-002", label: "served_by" },
      { id: "edge-qms-db-3", from: "chain-node-qms-service-001", to: "chain-node-qms-middleware-001", label: "depends_on" },
      { id: "edge-qms-db-4", from: "chain-node-qms-middleware-001", to: "cmdb-db-002", label: "depends_on" },
      { id: "edge-qms-db-5", from: "chain-node-qms-job-001", to: "cmdb-db-002", label: "writes_to" },
    ],
  },
};

const cmdbListStatusTone: Record<string, string> = {
  running: "badge-success",
  warning: "badge-warning",
  critical: "badge-danger",
  degraded: "badge-warning",
};

const resolveRelatedCmdbResourceIds = (resourceId?: string, resourceName?: string) => {
  const primaryResourceId =
    resourceId ||
    (resourceName ? cmdbNameToIdMap[resourceName] : "") ||
    "";
  if (!primaryResourceId) {
    return [] as string[];
  }

  const chainResourceIds = cmdbChainResourceIdsByResourceId[primaryResourceId] ?? [];
  return Array.from(new Set([primaryResourceId, ...chainResourceIds]));
};

const buildCmdbListContextFromResourceContext = (
  context: CmdbResourceContext,
): CmdbListContext => ({
  alertCount: context.relatedAlerts.length,
  primaryAlertId: context.relatedAlerts[0]?.id,
  primaryAlertTitle: context.relatedAlerts[0]?.title,
  incidentCount: context.relatedIncidents.length,
  primaryIncidentId: context.relatedIncidents[0]?.id,
  primaryIncidentTitle: context.relatedIncidents[0]?.title,
  latestChange: context.latestChange,
  topologyRisk: context.topologyRisk,
  topologyHint: context.topologyHint,
});

const getFallbackCmdbResourceContext = (detail: CmdbInstanceDetail): CmdbResourceContext => ({
  ...emptyCmdbResourceContext,
  ownerSummary: {
    ...emptyCmdbResourceContext.ownerSummary,
    ownerTeam: detail.ownerTeamName,
  },
  fieldAccessNotes: [
    `当前资源 ${detail.name} 仍沿用默认字段访问说明，后续建议按模型与团队边界继续细化。`,
  ],
});

const getFallbackCmdbListContext = (item: { name: string }): CmdbListContext => ({
  alertCount: 0,
  primaryAlertId: undefined,
  primaryAlertTitle: undefined,
  incidentCount: 0,
  primaryIncidentId: undefined,
  primaryIncidentTitle: undefined,
  latestChange: null,
  topologyRisk: "none",
  topologyHint: `${item.name} 当前未发现拓扑侧高风险联动。`,
});

const getRelationPathRecommendationReasons = ({
  pathGroup,
  sourceType,
  targetType,
}: {
  pathGroup?: string;
  sourceType: string;
  targetType: string;
}) => {
  const reasons: Array<{ label: string; score: number }> = [];

  if (pathGroup === "service_stack") {
    if (sourceType === "business_system" && targetType === "service") {
      reasons.push({ label: "命中业务系统主链下一跳", score: 40 });
    }
    if (sourceType === "service" && targetType === "host") {
      reasons.push({ label: "命中服务到主机主链", score: 36 });
    }
    if (sourceType === "service" && targetType === "middleware") {
      reasons.push({ label: "命中服务到中间件主链", score: 32 });
    }
    if (sourceType === "host" && targetType === "database") {
      reasons.push({ label: "命中主机到数据库主链", score: 40 });
    }
    if (sourceType === "middleware" && targetType === "database") {
      reasons.push({ label: "命中中间件到数据库主链", score: 40 });
    }
    if (sourceType === "database" && targetType === "host") {
      reasons.push({ label: "可回看数据库上游主机", score: 24 });
    }
  }

  if (pathGroup === "batch_support") {
    if (sourceType === "job" && targetType === "database") {
      reasons.push({ label: "命中批处理支链数据库", score: 40 });
    }
    if (sourceType === "job" && targetType === "business_system") {
      reasons.push({ label: "可补齐作业归属业务", score: 24 });
    }
  }

  return reasons;
};

const buildRankedRelationTarget = ({
  relationDef,
  sourceItem,
  targetItem,
  targetContext,
  targetListContext,
}: {
  relationDef: CmdbModelDetail["outboundRelations"][number] | null;
  sourceItem: Pick<CmdbInstanceDetail, "id" | "resourceType" | "orgName" | "ownerTeamName">;
  targetItem: Awaited<ReturnType<typeof fetchCmdbList>>[number];
  targetContext: CmdbResourceContext | null;
  targetListContext: CmdbListContext;
}): RankedRelationTarget => {
  let score = 0;
  const reasons: string[] = [];

  getRelationPathRecommendationReasons({
    pathGroup: relationDef?.pathGroup,
    sourceType: sourceItem.resourceType,
    targetType: targetItem.resourceType,
  }).forEach((reason) => {
    score += reason.score;
    reasons.push(reason.label);
  });

  if (targetItem.orgName === sourceItem.orgName) {
    score += 18;
    reasons.push("同组织实例");
  }
  if (targetItem.ownerTeamName === sourceItem.ownerTeamName) {
    score += 6;
    reasons.push("同责任团队");
  }
  if (targetItem.status === "running") {
    score += 8;
    reasons.push("运行状态稳定");
  } else if (targetItem.status === "warning") {
    score += 4;
    reasons.push("当前已有预警");
  }

  if (targetContext?.relatedIncidents.length) {
    score += 18;
    reasons.push(`${targetContext.relatedIncidents.length} 条 Incident`);
  } else if (targetContext?.relatedAlerts.length) {
    score += 12;
    reasons.push(`${targetContext.relatedAlerts.length} 条关联告警`);
  }

  if (targetContext?.recentChanges.length) {
    const highRiskChange = targetContext.recentChanges.some((change) => change.riskLevel === "high");
    score += highRiskChange ? 10 : 5;
    reasons.push(highRiskChange ? "存在高风险变更" : "存在近期变更");
  }

  if (targetListContext.topologyRisk === "critical") {
    score += 14;
    reasons.push("拓扑风险高");
  } else if (targetListContext.topologyRisk === "warning") {
    score += 8;
    reasons.push("拓扑需关注");
  }

  return {
    ...targetItem,
    relationScore: score,
    recommendationReasons: reasons.slice(0, 3),
    targetContext,
    targetListContext,
  };
};

const formatRecommendationReasons = (
  reasons: string[],
  emptyText = "当前未命中特殊推荐因子。",
) => (reasons.length > 0 ? reasons.join(" / ") : emptyText);

const formatRelationTargetSummary = (
  target: Pick<RankedRelationTarget, "orgName" | "recommendationReasons"> | null | undefined,
  emptyText = "当前未命中可直接推荐的补链对象。",
) => (target ? `${target.orgName} · ${formatRecommendationReasons(target.recommendationReasons)}` : emptyText);

const renderRecommendationReasonBadges = (
  target: Pick<RankedRelationTarget, "id" | "recommendationReasons"> | null | undefined,
  keyPrefix: string,
  emptyText = "当前未命中特殊推荐因子。",
) => (
  <div className="cmdb-evidence-list">
    {target && target.recommendationReasons.length > 0 ? (
      target.recommendationReasons.map((reason) => <span key={`${keyPrefix}-${target.id}-${reason}`}>{reason}</span>)
    ) : (
      <span>{emptyText}</span>
    )}
  </div>
);

const renderRecommendedTargetCaption = (
  target: Pick<RankedRelationTarget, "name" | "orgName"> | null | undefined,
  emptyText = "当前没有命中可直接推荐的目标实例，建议到下方候选区继续补链。",
) => (
  <span className="field-help">
    {target ? `推荐目标：${target.name} · ${target.orgName}` : emptyText}
  </span>
);

const renderRecommendationEvidenceToggle = (
  target: Pick<RankedRelationTarget, "id" | "recommendationReasons"> | null | undefined,
  keyPrefix: string,
  emptyText = "当前未命中特殊推荐因子。",
) => (
  <details className="cmdb-recommendation-details">
    <summary>查看推荐依据</summary>
    {renderRecommendationReasonBadges(target, keyPrefix, emptyText)}
  </details>
);

const getRecommendationLead = (
  target: Pick<RankedRelationTarget, "orgName" | "recommendationReasons"> | null | undefined,
  emptyText = "当前未命中可直接推荐的补链对象。",
) => {
  if (!target) {
    return emptyText;
  }

  const leadReason = target.recommendationReasons[0];
  return leadReason ? `${target.orgName} · ${leadReason}` : target.orgName;
};

const buildDynamicCmdbListContextMap = (
  items: Awaited<ReturnType<typeof fetchCmdbList>>,
  alerts: AlertSummary[],
  incidents: IncidentSummary[],
) => {
  const alertBuckets = new Map<string, AlertSummary[]>();
  const incidentBuckets = new Map<string, IncidentSummary[]>();

  alerts.forEach((alert) => {
    resolveRelatedCmdbResourceIds(alert.rootResourceId, alert.rootResourceName).forEach((resourceId) => {
      alertBuckets.set(resourceId, [...(alertBuckets.get(resourceId) ?? []), alert]);
    });
  });

  incidents.forEach((incident) => {
    resolveRelatedCmdbResourceIds(
      alertToCmdbFallbackMap[incident.sourceAlertId],
      undefined,
    ).forEach((resourceId) => {
      incidentBuckets.set(resourceId, [...(incidentBuckets.get(resourceId) ?? []), incident]);
    });
  });

  return Object.fromEntries(
    items.map((item) => {
      const relatedAlerts = alertBuckets.get(item.id) ?? [];
      const relatedIncidents = incidentBuckets.get(item.id) ?? [];
      const hasCriticalAlert = relatedAlerts.some((alert) => alert.severity === "critical");
      const hasHighAlert = relatedAlerts.some((alert) => alert.severity === "high");
      const topologyRisk =
        item.status === "critical" || hasCriticalAlert || relatedIncidents.length > 0
          ? "critical"
          : item.status === "warning" || item.status === "degraded" || hasHighAlert || relatedAlerts.length > 0
            ? "warning"
            : "none";

      const topologyHint =
        relatedAlerts.length > 0
          ? `${item.name} 当前已关联 ${relatedAlerts.length} 条告警，建议优先结合主链上下游继续判断影响面。`
          : relatedIncidents.length > 0
            ? `${item.name} 当前已有 ${relatedIncidents.length} 条 Incident 挂接，建议优先确认责任边界和升级路径。`
            : `${item.name} 当前未发现拓扑侧高风险联动。`;

      return [
        item.id,
        {
          alertCount: relatedAlerts.length,
          primaryAlertId: relatedAlerts[0]?.id,
          primaryAlertTitle: relatedAlerts[0]?.title,
          incidentCount: relatedIncidents.length,
          primaryIncidentId: relatedIncidents[0]?.id,
          primaryIncidentTitle: relatedIncidents[0]?.title,
          latestChange: null,
          topologyRisk,
          topologyHint,
        },
      ];
    }),
  ) as Record<string, CmdbListContext>;
};

const buildDynamicCmdbResourceContext = (
  detail: CmdbInstanceDetail,
  alerts: AlertSummary[],
  incidents: IncidentSummary[],
) => {
  const relatedAlerts = alerts.filter((alert) =>
    resolveRelatedCmdbResourceIds(alert.rootResourceId, alert.rootResourceName).includes(detail.id),
  );
  const relatedIncidents = incidents
    .filter((incident) =>
      resolveRelatedCmdbResourceIds(alertToCmdbFallbackMap[incident.sourceAlertId], undefined).includes(detail.id),
    )
    .map((incident) => ({
      id: incident.id,
      title: incident.title,
      status: incident.status,
      assignee: incident.assignee,
    }));

  return {
    ownerSummary: {
      ownerTeam: detail.ownerTeamName,
      ownerRole: "资源责任人",
      escalationPath: `${detail.ownerTeamName} -> 总部值班经理`,
      supportWindow: "待补充",
    },
    relatedAlerts: relatedAlerts.map((alert) => ({
      id: alert.id,
      title: alert.title,
      severity: alert.severity,
      status: alert.status,
    })),
    relatedIncidents,
    recentChanges: [],
    fieldAccessNotes: [`当前资源 ${detail.name} 仍沿用默认字段访问说明，后续建议按模型与团队边界继续细化。`],
    latestChange: null,
    topologyRisk:
      detail.status === "critical" || relatedIncidents.length > 0
        ? "critical"
        : detail.status === "warning" || detail.status === "degraded" || relatedAlerts.length > 0
          ? "warning"
          : "none",
    topologyHint:
      relatedAlerts.length > 0
        ? `${detail.name} 当前已关联 ${relatedAlerts.length} 条告警，建议优先结合主链上下游继续判断影响面。`
        : relatedIncidents.length > 0
          ? `${detail.name} 当前已有 ${relatedIncidents.length} 条 Incident 挂接，建议优先确认责任边界和升级路径。`
          : `${detail.name} 当前未发现拓扑侧高风险联动。`,
  };
};

const emptyCmdbResourceContext: CmdbResourceContext = {
  ownerSummary: {
    ownerTeam: "",
    ownerRole: "资源责任人",
    escalationPath: "待补充",
    supportWindow: "待补充",
  },
  relatedAlerts: [],
  relatedIncidents: [],
  recentChanges: [],
  fieldAccessNotes: ["当前未发现额外字段治理说明。"],
  latestChange: null,
  topologyRisk: "none",
  topologyHint: "当前未发现拓扑侧高风险联动。",
};

const cmdbRiskTone: Record<string, string> = {
  none: "badge-success",
  low: "badge-info",
  medium: "badge-warning",
  high: "badge-danger",
  warning: "badge-warning",
  critical: "badge-danger",
};

const cmdbRiskLabel: Record<string, string> = {
  none: "稳定",
  low: "低风险",
  medium: "中风险",
  high: "高风险",
  warning: "需关注",
  critical: "高风险拓扑",
};

const cmdbRelationLabelMap: Record<string, string> = {
  contains_service: "承载应用",
  depends_on: "依赖下游",
  served_by: "由主机承载",
  serves: "承载上游",
  connected_to: "连接网关",
  writes_to: "写入下游",
  routes_to: "经代理转发",
  reads_from: "读取下游",
  supports: "支撑业务",
  belongs_to: "归属业务",
};

const cmdbPathGroupMetaMap: Record<string, { title: string; path: string; detail: string }> = {
  service_stack: {
    title: "业务系统链",
    path: "业务系统 -> 应用服务 -> 主机 / 中间件 -> 数据库",
    detail: "适合承接应用故障、缓存放大、数据库瓶颈和责任归属判断，是当前排障最核心的默认路径。",
  },
  device_chain: {
    title: "产线设备链",
    path: "产线 -> 工位 -> OT 设备 -> 工业网关",
    detail: "适合把现场设备和工艺链路收敛到同一条默认查看路径里。",
  },
  network_path: {
    title: "网络承载链",
    path: "业务系统 -> 应用服务 -> 网络设备 -> 园区/机房",
    detail: "适合把业务侧异常继续下钻到承载和网络层。",
  },
};

const getCmdbRelationLabel = (relationType: string) => cmdbRelationLabelMap[relationType] ?? relationType;
const getCmdbPathGroupMeta = (pathGroup: string) =>
  cmdbPathGroupMetaMap[pathGroup] ?? {
    title: pathGroup.replace(/_/g, " "),
    path: "待补默认路径",
    detail: "当前路径组尚未补充默认链路说明。",
  };

const getCmdbFieldDraftValue = (field: CmdbModelDetail["fields"][number], currentValue?: string) => {
  if (typeof currentValue === "string" && currentValue.length > 0) {
    return currentValue;
  }

  if (field.dataType === "boolean") {
    return "false";
  }

  if (field.dataType === "enum") {
    return field.enumOptions?.[0] ?? "";
  }

  return "";
};

const analyticsHeadlineCards = [
  {
    label: "今日活动告警",
    value: "14",
    detail: "其中 4 条已完成压缩去重，当前仍需值班判断的高优告警 3 条。",
  },
  {
    label: "在途 Incident",
    value: "3",
    detail: "1 个处于待验证，2 个仍在处理中，均已补充责任组和处置动作。",
  },
  {
    label: "已回写结论",
    value: "5",
    detail: "今日已有 5 条结论完成回写，其中 2 条已沉淀为知识预案或经验条目。",
  },
  {
    label: "规则治理动作",
    value: "7",
    detail: "包含映射规则启停、调试回放和字段授权相关审计动作。",
  },
] as const;

const analyticsTrendItems = [
  { label: "告警成立率", value: "78%", trend: "较昨日 +6%", detail: "命中规则后最终成立并进入处置的占比。" },
  { label: "平均转单时长", value: "11 分钟", trend: "较昨日 -4 分钟", detail: "从告警产生到转 Incident 的平均耗时。" },
  { label: "平均恢复时长", value: "39 分钟", trend: "较昨日 -9 分钟", detail: "从 Incident 创建到处置结论回写的平均时长。" },
  { label: "知识命中率", value: "64%", trend: "较昨日 +12%", detail: "高优告警在分析中能够命中知识条目的比例。" },
] as const;

const analyticsAttentionItems = [
  {
    title: "MES 交易链路数据库压力仍是今日最高风险",
    detail: "数据库连接数逼近上限已关联 Incident、知识预案与拓扑高风险，适合作为晨会第一优先项。",
    actions: [
      { label: "进入告警判断", to: "/alerts/alert-002" },
      { label: "进入资源影响链", to: "/cmdb/instances/cmdb-db-001" },
      { label: "进入工单闭环", to: "/incidents/inc-3001" },
    ],
  },
  {
    title: "规则治理已直接影响一厂数据库告警的资源定位",
    detail: "MES Webhook 资源匹配规则启用后，数据库域告警定位与责任路由更加稳定，建议持续复盘命中效果。",
    actions: [
      { label: "进入事件治理", to: "/events/mapping" },
      { label: "进入知识预案", to: getKnowledgeDocumentLink("kb-hit-002") },
    ],
  },
] as const;

const analyticsDomainRows = [
  { domain: "数据库域", alerts: 4, incidents: 2, recovered: "1 / 2 已回落", owner: "数据库平台组" },
  { domain: "MES 应用域", alerts: 5, incidents: 1, recovered: "1 / 1 已缓解", owner: "MES 平台组" },
  { domain: "网络与边缘域", alerts: 3, incidents: 0, recovered: "持续观察", owner: "网络运维组" },
] as const;

const analyticsReviewSections = [
  {
    title: "晨会建议顺序",
    items: [
      "先看高优告警是否已经形成 Incident，再看是否已有明确结论和责任人。",
      "再看数据库、MES 应用和网络域的风险分布，确认是否存在跨域扩散。",
      "最后看规则治理、知识命中和字段授权审计，判断治理动作是否真正改善主链路。",
    ],
  },
  {
    title: "今日治理收获",
    items: [
      "告警详情到 CMDB 拓扑分析、知识库和 Incident 的链路已打通，值班切换成本明显下降。",
      "知识库已能从告警命中直接落到预案详情，处置人员不再只看到说明文字。",
      "CMDB 拓扑分析已具备缩放、平移、节点固定详情，适合晨会复盘影响面。",
    ],
  },
] as const;

const LoginPage = ({
  onLogin,
  branding,
}: {
  onLogin: (username: string, password: string) => Promise<void>;
  branding: BrandingState;
}) => {
  const [username, setUsername] = useState("hq_admin");
  const [password, setPassword] = useState("Admin@123");
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setError("");
    try {
      await onLogin(username, password);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "登录失败");
    }
  };

  const brandLogo = getBrandLogoAsset(branding.activeLogoId);

  return (
    <div className="login-shell">
      <div className="login-panel">
      <div className="brand-hero">
          <div className="brand-mark" style={{ background: brandLogo.background }}>{brandLogo.text}</div>
          <div>
            <p className="eyebrow">{branding.appName}</p>
            <h1>{branding.platformTitle}</h1>
          </div>
        </div>
        <div>
          <p className="muted">
            当前提供两套演示账号，用于验证“总厂看全量、子厂看隔离”的权限壳和页面差异。
          </p>
        </div>
        <form
          className="login-form"
          onSubmit={(event) => {
            event.preventDefault();
            void handleLogin();
          }}
        >
          <label className="field">
            <span>用户名</span>
            <input
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
          <label className="field">
            <span>密码</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <div className="credential-list">
            <button
              type="button"
              className="ghost-button"
              onClick={() => {
                setUsername("hq_admin");
                setPassword("Admin@123");
              }}
            >
              填充总部经理
            </button>
            <button
              type="button"
              className="ghost-button"
              onClick={() => {
                setUsername("plant_operator");
                setPassword("Operator@123");
              }}
            >
              填充子厂值班员
            </button>
          </div>
          <div className="panel-inline-tip">
            <strong>演示账号</strong>
            <span>`hq_admin / Admin@123`</span>
            <span>`plant_operator / Operator@123`</span>
          </div>
          {error ? <div className="error-banner">{error}</div> : null}
          <button type="submit" className="primary-button">
            登录进入平台
          </button>
        </form>
      </div>
    </div>
  );
};

const DashboardPage = ({ activeTenantScope }: { activeTenantScope: TenantMockScope }) => (
  <div className="dashboard-layout">
    <section className="panel panel-highlight dashboard-focus-panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Overview</p>
          <h2>当前推进重点</h2>
          <p className="muted">{"值班主入口，按“接单 -> 研判 -> 下钻 -> 闭环”的顺序推进即可。"}</p>
        </div>
        <span className="badge badge-success">{activeTenantScope.shortLabel} · 前端 mock</span>
      </div>
      <section className="panel-inline-tip">
        <strong>当前租户视角</strong>
        <span>{activeTenantScope.description}</span>
      </section>
      <FlowSequenceCard
        className="dashboard-flow-sequence"
        activeTone="analysis"
        steps={[
          {
            index: "01",
            shortLabel: "接单",
            code: "ALERT",
            title: "先接工单或源告警",
            summary: "先确认高优告警和在途 Incident，判断当前是否已有人接手、影响是否扩大，以及哪一条最值得优先处理。",
            actionLabel: "进入工单处置",
            to: "/incidents",
            tone: "alert",
          },
          {
            index: "02",
            shortLabel: "研判",
            code: "ANALYSIS",
            title: "再做智能告警研判",
            summary: "进入告警研判快速确认根因候选、规则变更、影响范围和当前建议动作，先把判断范围收紧。",
            actionLabel: "进入告警研判",
            to: "/alerts",
            tone: "analysis",
          },
          {
            index: "03",
            shortLabel: "下钻",
            code: "CMDB / INSIGHT / KNOW",
            title: "再下钻资源、指标与知识",
            summary: "继续去 CMDB 拓扑分析、智能指标洞察和知识库补充资源影响、指标异常链路和处置预案证据。",
            actionLabel: "进入资源影响链",
            to: "/cmdb/instances",
            tone: "cmdb",
          },
          {
            index: "04",
            shortLabel: "闭环",
            code: "CLOSURE",
            title: "最后回写工单与知识",
            summary: "故障处理完成后，回到 Incident 记录结论、同步来源告警状态，并把经验沉淀到知识库与运营复盘。",
            actionLabel: "进入工单处置",
            to: "/incidents",
            tone: "closure",
          },
        ]}
      />
    </section>
    <div className="page-grid page-grid-wide incident-detail-layout">
    <section className="panel dashboard-equal-panel">
      <h2>已预留能力</h2>
      <div className="info-card-grid info-card-grid-3">
        <article className="field-card"><strong>映射规则管理</strong><span className="field-help">统一治理告警入站规则。</span></article>
        <article className="field-card"><strong>映射调试台</strong><span className="field-help">解释事件如何命中资源与团队。</span></article>
        <article className="field-card"><strong>智能告警研判</strong><span className="field-help">聚合待处理告警、关联线索和联动状态。</span></article>
        <article className="field-card"><strong>指标洞察页</strong><span className="field-help">围绕关键核心指标观察异常、趋势和前置信号。</span></article>
        <article className="field-card"><strong>预测性风险设备</strong><span className="field-help">后续承接预测性维护能力。</span></article>
        <article className="field-card"><strong>产线健康 / VIN 追溯</strong><span className="field-help">作为行业扩展入口预留。</span></article>
      </div>
    </section>
    <section className="panel dashboard-equal-panel">
      <h2>当前可见范围</h2>
      <div className="info-card-grid info-card-grid-3 dashboard-visible-grid">
        <article className="field-card">
          <strong>当前视角</strong>
          <span className="field-help">{activeTenantScope.label}</span>
        </article>
        <article className="field-card">
          <strong>数据范围</strong>
          <span className="field-help">{getTenantScopeSummary(activeTenantScope)}</span>
        </article>
        <article className="field-card">
          <strong>推荐角色</strong>
          <span className="field-help">{activeTenantScope.recommendedRole}</span>
        </article>
      </div>
    </section>
    </div>
  </div>
);

const HelpSupportPage = ({ session }: { session: UserSession }) => {
  const [activeSectionKey, setActiveSectionKey] = useState<(typeof helpSections)[number]["key"]>("overview");

  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const sections = helpSections
      .map((item) => ({
        key: item.key,
        element: document.getElementById(`help-section-${item.key}`),
      }))
      .filter(
        (
          item,
        ): item is {
          key: (typeof helpSections)[number]["key"];
          element: HTMLElement;
        } => Boolean(item.element),
      );

    if (sections.length === 0) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const nextVisible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!nextVisible) {
          return;
        }
        const matched = sections.find((item) => item.element === nextVisible.target);
        if (matched) {
          setActiveSectionKey(matched.key);
        }
      },
      {
        root: null,
        rootMargin: "-120px 0px -48% 0px",
        threshold: [0.12, 0.3, 0.5],
      },
    );

    sections.forEach((item) => observer.observe(item.element));
    return () => observer.disconnect();
  }, []);

  const getScrollableParent = (element: HTMLElement | null): HTMLElement | null => {
    if (!element || typeof window === "undefined") {
      return null;
    }

    let current = element.parentElement;
    while (current) {
      const style = window.getComputedStyle(current);
      const overflowY = style.overflowY;
      if (["auto", "scroll", "overlay"].includes(overflowY) && current.scrollHeight > current.clientHeight) {
        return current;
      }
      current = current.parentElement;
    }

    return null;
  };

  const getScrollOffset = (scrollContainer?: HTMLElement | null) => {
    if (typeof document === "undefined") {
      return HELP_SECTION_SCROLL_GAP;
    }

    const topbar = document.querySelector(".topbar");
    const stickyNav = document.getElementById("help-support-nav");
    const containerTop = scrollContainer?.getBoundingClientRect().top || 0;
    const obstructionBottom = Math.max(
      topbar?.getBoundingClientRect().bottom || 0,
      stickyNav?.getBoundingClientRect().bottom || 0,
    );

    return Math.max(HELP_SECTION_SCROLL_GAP, obstructionBottom - containerTop + HELP_SECTION_SCROLL_GAP);
  };

  const scrollToSection = (sectionKey: (typeof helpSections)[number]["key"]) => {
    if (typeof document === "undefined") {
      return;
    }

    const target = document.getElementById(`help-section-${sectionKey}`);
    if (!target) {
      return;
    }

    const scrollContainer = getScrollableParent(target);
    const scrollOffset = getScrollOffset(scrollContainer);

    if (scrollContainer) {
      const containerRect = scrollContainer.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const nextTop = scrollContainer.scrollTop + (targetRect.top - containerRect.top) - scrollOffset;
      scrollContainer.scrollTo({
        top: Math.max(0, nextTop),
        behavior: "smooth",
      });
      return;
    }

    const targetRect = target.getBoundingClientRect();
    const nextTop = window.scrollY + targetRect.top - scrollOffset;
    window.scrollTo({
      top: Math.max(0, nextTop),
      behavior: "smooth",
    });
  };

  return (
    <div className="help-layout">
      <section className="panel help-anchor-nav" id="help-support-nav">
        <div className="help-anchor-topline">
          <div className="help-anchor-intro">
            <h2>页内导航</h2>
            <p className="muted">本页统一按“总览、路径、模块、团队、角色、FAQ”六段组织，适合首轮演示、培训和权限口径确认。</p>
          </div>
          <div className="help-anchor-meta">
            <div className="help-anchor-note">
              <span className="field-label">当前角色</span>
              <strong>{session.user.displayName}</strong>
              <span>优先显示总部统览、子厂隔离和值班协同相关口径。</span>
            </div>
            <div className="help-anchor-note help-anchor-note-accent">
              <span className="field-label">阅读建议</span>
              <strong>先看平台使用视角，再看对应 section</strong>
              <span>前一块用于理解平台能力，后一块用于理解值班排障路径。</span>
            </div>
          </div>
        </div>
        <div className="help-anchor-grid">
          {helpSections.map((item, index) => (
            <button
              key={item.key}
              type="button"
              className={`help-anchor-button${activeSectionKey === item.key ? " help-anchor-button-active" : ""}`}
              onClick={() => scrollToSection(item.key)}
            >
              <span className="help-anchor-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="help-anchor-copy">
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="help-section-shell" id="help-section-overview">
        <article className="help-card help-large-card help-overview-card-accent help-intro-card">
          <span className="field-label">Platform Usage</span>
          <h3>平台使用视角</h3>
          <p>这一块用于解释平台能力怎么组织，适合首次演示、培训和向团队说明“这个平台由哪些模块组成、模块之间如何串起来”。</p>
          <p className="field-help">当前这里讲的是平台能力位置：{"智能指标洞察 -> 事件接入治理 -> 标准事件 -> 智能告警研判 -> CMDB 拓扑定位 -> Incident 闭环 -> 知识沉淀"}。如果你更关心值班人员拿到故障后怎么排查，请直接看下方“故障排障视角”。</p>
        </article>
      </section>
      <section className="help-section-shell" id="help-section-journey">
        <article className="help-card help-large-card help-overview-card-accent help-intro-card">
          <span className="field-label">Troubleshooting Journey</span>
          <h3>故障排障视角</h3>
          <p>这里讲的是值班人员的实际排障路径，也是更接近日常操作的建议使用路径。推荐按{"“工单 / 告警 -> 智能告警研判 -> CMDB / 指标 / 知识 -> Incident 回写 / 知识沉淀”"}的顺序理解故障处理方式。</p>
          <p className="field-help">如果你是值班人员，建议优先从这里开始阅读：先接单，再进入智能研判，然后按需要下钻证据页，最后回到工单和知识完成闭环，这样最贴近真实排障动作。</p>
          <FlowSequenceCard className="help-journey-sequence" steps={helpJourneyFlowSteps} />
        </article>
      </section>
      <section className="help-section-shell" id="help-section-modules">
        <article className="help-card help-large-card help-overview-card-accent help-intro-card">
          <span className="field-label">Module Guide</span>
          <h3>模块导览</h3>
          <p>按“主入口、信号 / 上下文 / 知识、治理 / 场景 / 复盘”三层顺序理解每个模块该看什么，当前更适合把它当作“先去哪，再补什么信息”的阅读地图。</p>
          <div className="help-module-showcase-grid">
            <article className="help-module-card help-large-card help-module-card-priority">
              <span className="field-label">主入口 01</span>
              <h3>工作台</h3>
              <p>查看当前值班主线、在途异常和需要优先推进的动作，适合作为进入平台后的第一落点，并快速判断哪些事项已经进入 CMDB 影响确认或 Incident 闭环。</p>
              <p className="field-help">常看入口：当前推进重点、值班路径总览、CMDB 影响入口、Incident 推进入口。</p>
            </article>
            <article className="help-module-card help-large-card help-module-card-priority">
              <span className="field-label">主入口 02</span>
              <h3>智能告警研判</h3>
              <p>查看根资源、责任团队、规则变更、审计线索、处置编排和时间线，适合先做告警判断，再决定是否进入 CMDB 影响链或升级为 Incident。</p>
              <p className="field-help">常看入口：告警详情、时间线、处置编排、CMDB 下钻、建单联动。</p>
            </article>
            <article className="help-module-card help-large-card help-module-card-priority">
              <span className="field-label">主入口 03</span>
              <h3>工单处置中心</h3>
              <p>查看 Incident 状态推进、处置备注、升级协同和结论回写，当前以平台 Incident 作为主工作面，并把状态、评论和结论按策略回写来源告警及第三方 ITSM。</p>
              <p className="field-help">常看入口：工单列表、工单详情、处置结论、ITSM 对接与同步策略。</p>
            </article>
            <article className="help-module-card help-large-card help-module-card-standard">
              <span className="field-label">信号层</span>
              <h3>智能指标洞察</h3>
              <p>查看关键指标、异常趋势和前置信号，适合先判断哪里出现波动、哪组指标先失稳，再决定是否继续下钻到 CMDB 资源链路或进入 Incident 判断。</p>
              <p className="field-help">常看入口：指标总览、异常趋势、优先观察、来源状态、关联资源入口。</p>
            </article>
            <article className="help-module-card help-large-card help-module-card-featured">
              <span className="field-label">上下文层</span>
              <h3>CMDB 与拓扑</h3>
              <p>查看模型、字段、实例和拓扑关系，适合做资源确认、责任归属和字段授权验证。当前更新逻辑是先定义模型、字段类型和模型关系，再由实例自动承接拓扑，并通过第三方 CMDB 同步持续补齐数据。</p>
              <p className="field-help">常看入口：模型目录、实例详情、关系拓扑、CMDB 同步、字段可见性。</p>
            </article>
            <article className="help-module-card help-large-card help-module-card-standard">
              <span className="field-label">知识层</span>
              <h3>知识库</h3>
              <p>查看告警命中规则、处置预案和经验沉淀，适合在研判后快速补足解释和处置动作，并承接 Incident 结论回写后的经验沉淀。</p>
              <p className="field-help">常看入口：命中规则、预案详情、使用建议、工单结论沉淀。</p>
            </article>
            <article className="help-module-card help-large-card help-module-card-standard">
              <span className="field-label">治理层</span>
              <h3>事件接入治理</h3>
              <p>查看原始事件、标准事件、映射规则和调试回放，适合做平台接入核对、规则调试和标准化治理，同时确保事件能稳定映射到 CMDB 资源、责任团队与后续 Incident 路由。</p>
              <p className="field-help">常看入口：原始事件、标准事件、映射规则、调试回放、资源与团队映射结果。</p>
            </article>
            <article className="help-module-card help-large-card help-module-card-standard">
              <span className="field-label">场景层</span>
              <h3>IOT 行业场景</h3>
              <p>查看产线健康场景如何映射到告警、CMDB、工单、知识和运营分析，适合讲行业落地链路，也适合解释资源影响判断和 ITSM 闭环如何在真实产线场景里串起来。</p>
              <p className="field-help">常看入口：产线健康、场景架构图、CMDB 影响链、Incident 闭环入口。</p>
            </article>
            <article className="help-module-card help-large-card help-module-card-standard">
              <span className="field-label">复盘层</span>
              <h3>运营分析</h3>
              <p>查看闭环效率、治理问题和复盘建议，适合晨会、周会和跨团队治理回看，重点回看 CMDB 资源判断是否准确、Incident 与外部 ITSM 回写是否一致。</p>
              <p className="field-help">常看入口：晨会总览、效率变化、重点问题、复盘建议、闭环一致性回看。</p>
            </article>
          </div>
          <article className="help-module-card help-large-card help-module-card-featured help-module-card-wide help-system-card-compact">
            <h3>系统设置</h3>
            <p>统一承接平台品牌与治理壳，覆盖平台 Logo、图标库和审计日志壳，也为后续补充 CMDB / ITSM 级别的全局配置、审计与治理策略预留入口。</p>
            <p className="field-help">常看入口：平台 Logo、图标/Logo 插件库、审计日志壳、全局治理配置入口。</p>
          </article>
        </article>
      </section>
      <section className="help-section-shell" id="help-section-teams">
        <article className="help-card help-large-card help-overview-card-accent help-intro-card">
          <span className="field-label">Team Management</span>
          <h3>团队管理</h3>
          <p>团队管理负责解释告警应如何路由到团队，而不是直接落到个人，同时明确字段授权和升级路径的基本边界。</p>
          <div className="help-flow-grid">
            <article className="help-overview-stage-card">
              <span className="help-overview-stage-badge">01</span>
              <div className="help-overview-stage-copy">
                <strong>团队路由</strong>
                <p>告警先经过映射规则，再匹配负责团队和值班角色，避免工单直接落到个人账号。</p>
              </div>
            </article>
            <article className="help-overview-stage-card">
              <span className="help-overview-stage-badge">02</span>
              <div className="help-overview-stage-copy">
                <strong>字段授权</strong>
                <p>供应商名称、维保到期等敏感字段应绑定到团队负责人或资源域负责人，而不是全员开放。</p>
              </div>
            </article>
            <article className="help-overview-stage-card">
              <span className="help-overview-stage-badge">03</span>
              <div className="help-overview-stage-copy">
                <strong>升级路径</strong>
                <p>当问题超出值班团队处置边界时，再按升级路径进入跨团队协同和 Incident 闭环。</p>
              </div>
            </article>
          </div>
        </article>
      </section>
      <section className="help-section-shell" id="help-section-roles">
        <article className="help-card help-large-card help-overview-card-accent help-intro-card help-roles-card-compact">
          <span className="field-label">Role Support</span>
          <h3>角色支持</h3>
          <p>角色支持用于解释总部、子厂和值班负责人在帮助页中各自更应该关注什么内容，以及为什么看到的字段和入口会不同。</p>
          <div className="help-role-grid">
            <article className="help-support-card help-large-card help-role-card-standard help-role-card-compact">
              <strong>总部视角</strong>
              <p>查看全量组织态势、跨子厂规则治理、共享平台事件与协同工单推进。</p>
              <p className="field-help">更关注全局态势、规则治理、跨团队协调。</p>
            </article>
            <article className="help-support-card help-large-card help-role-card-standard help-role-card-compact">
              <strong>子厂视角</strong>
              <p>只看本组织授权范围内的数据，适合值班处置、资源核对和影响范围确认。</p>
              <p className="field-help">更关注本组织事件、值班判断和资源确认。</p>
            </article>
            <article className="help-support-card help-large-card help-role-card-focus help-role-card-compact">
              <strong>字段级权限</strong>
              <p>供应商名称、维保到期、联系人等敏感字段按负责人开放，无权限时脱敏或隐藏。</p>
              <p className="field-help">更关注字段显示规则、敏感信息保护和审批边界。</p>
            </article>
          </div>
        </article>
      </section>
      <section className="help-section-shell" id="help-section-faq">
        <article className="help-card help-large-card help-overview-card-accent help-intro-card">
          <span className="field-label">FAQ</span>
          <h3>FAQ</h3>
          <p>把帮助页里最常见的阅读疑问统一收在这里，便于先快速达成一致口径，再回到具体模块页做核对。</p>
          <div className="help-flow-grid">
            {helpFaqItems.map((item, index) => (
              <article key={item.key} className="help-overview-stage-card">
                <span className="help-overview-stage-badge">{String(index + 1).padStart(2, "0")}</span>
                <div className="help-overview-stage-copy">
                  <strong>{item.title}</strong>
                  <p>{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
};

const SettingsShell = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <div className="settings-layout">
    <aside className="panel settings-sidebar">
      <div className="settings-sidebar-intro">
        <p className="eyebrow">Settings</p>
        <h2>系统设置</h2>
        <p className="muted">左侧固定导航负责切换设置模块，右侧统一承接当前内容，保持后台型操作链路更稳定。</p>
      </div>
      <nav className="settings-nav-grid">
        {settingsNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `settings-nav-card${isActive ? " settings-nav-card-active" : ""}`}
          >
            <strong>{item.label}</strong>
            <span>{item.description}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
    <div className="settings-content">
      <section className="panel settings-hero">
        <p className="eyebrow">Current View</p>
        <h2>{title}</h2>
        <p className="muted">{description}</p>
      </section>
      {children}
    </div>
  </div>
);

const TeamManagementContent = ({ session }: { session: UserSession }) => (
  <div className="page-grid page-grid-wide team-management-layout">
    <section className="panel panel-highlight team-hero-panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Summary</p>
          <p className="muted">当前页统一承接团队边界、团队路由和通知升级说明，不再重复显示独立的 Team Management 标题。</p>
        </div>
      </div>
      <div className="team-header-grid">
        <article className="field-card">
          <span className="field-label">当前身份</span>
          <strong>{session.user.displayName}</strong>
          <span className="field-help">当前页面归属系统设置，用于统一查看团队边界和通知逻辑。</span>
        </article>
        <article className="field-card">
          <span className="field-label">模块定位</span>
          <strong>团队治理与当前视角</strong>
          <span className="field-help">把团队治理与当前角色视角放在同一行，减少理解跳转。</span>
        </article>
      </div>
      <div className="team-summary-grid">
        <article className="help-support-card team-summary-card">
          <strong>团队路由</strong>
          <p>告警进入平台后先经过映射规则，再匹配负责团队和值班角色，避免工单直接落到个人。</p>
        </article>
        <article className="help-support-card team-summary-card">
          <strong>字段授权</strong>
          <p>供应商名称、维保到期等敏感字段应绑定到团队负责人或资源域负责人，而不是全员开放。</p>
        </article>
        <article className="help-support-card team-summary-card">
          <strong>升级路径</strong>
          <p>团队管理页后续将承接值班班次、升级路径和通知模板，这一轮先预留页面逻辑。</p>
        </article>
      </div>
    </section>
    {mockTeams.map((team) => (
      <section className="panel team-card-panel" key={team.id}>
        <div className="panel-header">
          <div>
            <h3>{team.name}</h3>
            <p className="muted">{team.id}</p>
          </div>
          <span className="badge badge-success">已接入路由预留</span>
        </div>
        <div className="field-grid">
          <div className="field-card">
            <span className="field-label">负责人</span>
            <strong>{team.owner}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">值班角色</span>
            <strong>{team.oncallRole}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">负责组织范围</span>
            <strong>{team.orgScope}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">负责资源域</span>
            <strong>{team.resourceDomains}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">通知方式</span>
            <strong>{team.contact}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">映射入口</span>
            <strong>{team.mappingEntry}</strong>
          </div>
        </div>
      </section>
    ))}
  </div>
);

const SettingsTeamPage = ({ session }: { session: UserSession }) => (
  <SettingsShell
    title="团队管理"
    description="团队管理放入系统设置，用于统一查看责任团队、值班角色、组织范围、资源域和通知边界。"
  >
    <div className="settings-page-grid settings-page-grid-full">
      <TeamManagementContent session={session} />
    </div>
  </SettingsShell>
);

type MetricAuxiliaryView = "status" | "create";

const ConnectorsPage = ({
  userKey,
  activeTenantScope,
}: {
  userKey: AppUserKey | null;
  activeTenantScope: TenantMockScope;
}) => {
  const location = useLocation();
  const [items, setItems] = useState<ConnectorSummary[]>([]);
  const [metricVisibleColumns, setMetricVisibleColumns] = useState<string[]>([
    "index",
    "system",
    "org",
    "status",
    "ai",
    "signal",
    "alerts",
    "layers",
    "detail",
  ]);
  const [draft, setDraft] = useState<ConnectorDraft>({
    name: "新接入源",
    connectorType: "generic_webhook",
    sourceSystem: "new-system",
    ownerTeamName: "平台可观测组",
    orgName: "汽车集团总部",
    inboundMode: "webhook",
    mappingProfileName: "Prometheus Alertmanager",
    enabled: true,
  });
  const [statusMessage, setStatusMessage] = useState("");
  const [auxiliaryView, setAuxiliaryView] = useState<MetricAuxiliaryView>("status");
  const [metricAuxiliaryOpen, setMetricAuxiliaryOpen] = useState(false);
  const [metricBindingOpen, setMetricBindingOpen] = useState(false);

  useEffect(() => {
    if (!userKey) {
      return;
    }
    void fetchConnectors(userKey, activeTenantScope.id).then(setItems);
  }, [activeTenantScope.id, userKey]);

  const createConnector = async () => {
    const created = await createConnectorRequest(draft);
    setItems((current) => [created, ...current]);
    setStatusMessage(`已新增接入源 ${created.id}`);
  };

  const toggleConnector = async (connector: ConnectorSummary) => {
    const updated = await updateConnectorRequest(connector.id, {
      enabled: !connector.enabled,
    });
    setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setStatusMessage(`${updated.name} 已${updated.enabled ? "启用" : "停用"}`);
  };

  const metricSearchParams = new URLSearchParams(location.search);
  const explicitSystemId = metricSearchParams.get("system") || "";
  const requestedAlertId = metricSearchParams.get("fromAlert") || "";
  const alertMetricContext = requestedAlertId ? metricAlertContextMap[requestedAlertId] : null;
  const resolvedSystemId = explicitSystemId || alertMetricContext?.systemId || "";
  const selectedBusinessSystem = resolvedSystemId
    ? metricBusinessSystems.find((item) => item.id === resolvedSystemId) ?? null
    : null;
  const metricSystemList = useMemo(
    () =>
      metricBusinessSystems.map((item) => {
        const derivedAlerts = Object.entries(metricAlertContextMap).filter(([, context]) => context.systemId === item.id);
        const evidenceCount = derivedAlerts.reduce(
          (count, [alertId]) => count + (metricAlertEvidenceMap[alertId]?.length ?? 0),
          0,
        );
        return {
          ...item,
          derivedAlertCount: derivedAlerts.length,
          evidenceCount,
          layerCount: item.layers.length,
          watchLabel: item.earlyWarnings[0],
        };
      }),
    [],
  );
  const activeMetricSignals = selectedBusinessSystem ? metricSignalItems : [];
  const primaryMetric = activeMetricSignals[0] ?? null;
  const primaryBand = primaryMetric ? buildMetricBand(primaryMetric.baselineUpper, primaryMetric.baselineLower, 760, 280) : "";
  const primaryLine = primaryMetric ? buildMetricPolyline(primaryMetric.points, 760, 280) : "";
  const metricJourneySteps = selectedBusinessSystem
    ? [
        {
          index: "01",
          shortLabel: "指标异常",
          code: "METRIC",
          tone: "analysis",
          summary: "先从主指标曲线和动态基线识别异常是否开始持续偏离正常区间。",
        },
        {
          index: "02",
          shortLabel: "AI 判断",
          code: "AI",
          tone: "insight",
          summary: selectedBusinessSystem.aiDecision,
        },
        {
          index: "03",
          shortLabel: "预警生成",
          code: "ALERT",
          tone: "alert",
          summary: selectedBusinessSystem.earlyWarnings[1] ?? "满足持续时间与阈值后，生成可继续联动的预警信号。",
        },
        {
          index: "04",
          shortLabel: "继续下钻",
          code: "DRILL",
          tone: "cmdb",
          summary: "按需要进入告警、CMDB 或标准事件，确认风险是否已进入后续链路。",
        },
      ]
    : [];
  const metricColumnOptions = [
    { key: "index", label: "序号" },
    { key: "system", label: "业务系统" },
    { key: "org", label: "组织" },
    { key: "status", label: "状态" },
    { key: "ai", label: "AI 主判断" },
    { key: "signal", label: "前置信号" },
    { key: "alerts", label: "派生告警" },
    { key: "layers", label: "分层覆盖" },
    { key: "detail", label: "查看详情" },
  ];
  const {
    page: metricTablePage,
    setPage: setMetricTablePage,
    pageSize: metricTablePageSize,
    setPageSize: setMetricTablePageSize,
    totalPages: metricTotalPages,
    pagedItems: pagedMetricSystemList,
    pageStart: metricPageStart,
    pageEnd: metricPageEnd,
  } = useTablePagination({ items: metricSystemList });

  return (
    <div className="settings-page-grid settings-page-grid-full integrations-layout">
      <section className="panel settings-primary-panel">
        <div className="panel-header">
          <div>
            <h2>{selectedBusinessSystem ? "业务系统详情" : "业务系统列表"}</h2>
            <p className="muted">
              {selectedBusinessSystem
                ? `当前查看 ${selectedBusinessSystem.name}，重点看 AI 判断、关键指标和下钻入口。`
                : "首页只做业务系统筛选与优先级判断，选中后再看详情。"}
            </p>
          </div>
          {statusMessage ? <span className="badge badge-success">{statusMessage}</span> : null}
        </div>
        {!selectedBusinessSystem ? (
          <>
            <div className="info-card-grid info-card-grid-4">
              <article className="help-support-card">
                <strong>业务系统总数</strong>
                <p>{metricSystemList.length} 个业务系统已建立指标观察入口，首页只做对象筛选与优先级判断。</p>
              </article>
              <article className="help-support-card">
                <strong>预警中系统</strong>
                <p>{metricSystemList.filter((item) => item.healthStatus === "预警中").length} 个业务系统当前存在持续偏移或前置信号，建议优先打开详情。</p>
              </article>
              <article className="help-support-card">
                <strong>派生告警</strong>
                <p>{metricSystemList.reduce((count, item) => count + item.derivedAlertCount, 0)} 条告警由指标链路派生，适合与告警研判页联动回看。</p>
              </article>
              <article className="help-support-card">
                <strong>查看方式</strong>
                <p>先选业务系统，再进详情页看 AI 判断、关键指标和下钻入口。</p>
              </article>
            </div>
            <TableToolbar
              columnSettings={(
                <ColumnSettingsPopover
                  options={metricColumnOptions}
                  visibleKeys={metricVisibleColumns}
                  defaultKeys={["index", "system", "org", "status", "ai", "signal", "alerts", "layers", "detail"]}
                  onToggle={(key, checked) => setMetricVisibleColumns((prev) => (checked ? [...prev, key] : prev.filter((entry) => entry !== key)))}
                  onSelectAll={() => setMetricVisibleColumns(metricColumnOptions.map((item) => item.key))}
                  onReset={() => setMetricVisibleColumns(["index", "system", "org", "status", "ai", "signal", "alerts", "layers", "detail"])}
                />
              )}
              pageSizeValue={metricTablePageSize}
              onPageSizeChange={setMetricTablePageSize}
              summary={`当前显示 ${metricPageStart}-${metricPageEnd} / ${metricSystemList.length} 条，第 ${metricTablePage} / ${metricTotalPages} 页`}
            />
            <TableShell className="alert-list-table-shell">
              <table className="data-table alert-list-table table-min-1120">
                <thead>
                  <tr>
                    {metricVisibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
                    {metricVisibleColumns.includes("system") ? <th className="table-content-head">业务系统</th> : null}
                    {metricVisibleColumns.includes("org") ? <th className="table-compact-head">组织</th> : null}
                    {metricVisibleColumns.includes("status") ? <th className="table-compact-head">状态</th> : null}
                    {metricVisibleColumns.includes("ai") ? <th>AI 主判断</th> : null}
                    {metricVisibleColumns.includes("signal") ? <th>前置信号</th> : null}
                    {metricVisibleColumns.includes("alerts") ? <th className="table-compact-head">派生告警</th> : null}
                    {metricVisibleColumns.includes("layers") ? <th className="table-compact-head">分层覆盖</th> : null}
                    {metricVisibleColumns.includes("detail") ? <th className="table-compact-head">查看详情</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {pagedMetricSystemList.map((item, index) => (
                    <tr key={item.id}>
                      {metricVisibleColumns.includes("index") ? <td className="table-index-cell">{metricPageStart + index}</td> : null}
                      {metricVisibleColumns.includes("system") ? (
                        <td className="table-content-cell">
                          <div className="cmdb-list-cell-stack">
                            <strong>{item.name}</strong>
                            <span>{item.summary}</span>
                          </div>
                        </td>
                      ) : null}
                      {metricVisibleColumns.includes("org") ? <td className="table-compact-cell">{item.orgName}</td> : null}
                      {metricVisibleColumns.includes("status") ? <td className="table-compact-cell"><span className={`badge ${item.healthStatus === "预警中" ? "badge-warning" : "badge-success"}`}>{item.healthStatus}</span></td> : null}
                      {metricVisibleColumns.includes("ai") ? (
                        <td>
                          <div className="cmdb-list-cell-stack">
                            <span>{item.aiDecision}</span>
                          </div>
                        </td>
                      ) : null}
                      {metricVisibleColumns.includes("signal") ? (
                        <td>
                          <div className="cmdb-list-cell-stack">
                            <span>{item.watchLabel}</span>
                            <span>{item.earlyWarnings[1] ?? "已进入持续观察"}</span>
                          </div>
                        </td>
                      ) : null}
                      {metricVisibleColumns.includes("alerts") ? (
                        <td className="table-compact-cell">
                          <div className="cmdb-list-cell-stack">
                            <span>{item.derivedAlertCount} 条</span>
                            <span>{item.generatedAlertId}</span>
                          </div>
                        </td>
                      ) : null}
                      {metricVisibleColumns.includes("layers") ? (
                        <td className="table-compact-cell">
                          <div className="cmdb-list-cell-stack">
                            <span>{item.layerCount} 层</span>
                            <span>{item.evidenceCount} 组证据</span>
                          </div>
                        </td>
                      ) : null}
                      {metricVisibleColumns.includes("detail") ? (
                        <td className="table-compact-cell">
                          <div className="table-row-actions">
                            <Link className="ghost-button" to={`/integrations/connectors?system=${encodeURIComponent(item.id)}#metric-business-system`}>
                              进入详情
                            </Link>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableShell>
            <TablePagination
              summary={`显示 ${metricPageStart}-${metricPageEnd} / ${metricSystemList.length}`}
              onPrevious={() => setMetricTablePage((prev) => Math.max(1, prev - 1))}
              onNext={() => setMetricTablePage((prev) => Math.min(metricTotalPages, prev + 1))}
              previousDisabled={metricTablePage === 1}
              nextDisabled={metricTablePage === metricTotalPages}
            />
          </>
        ) : (
          <>
            <section className="panel metric-priority-card" id="metric-business-system">
              <div className="panel-header">
                <div>
                  <h2>{selectedBusinessSystem.name}</h2>
                  <p className="muted">{selectedBusinessSystem.summary}</p>
                </div>
                <div className="inline-actions">
                  <Link className="ghost-button" to="/integrations/connectors">返回业务系统列表</Link>
                  <span className="badge badge-warning">{selectedBusinessSystem.healthStatus}</span>
                  <span className="badge badge-info">{selectedBusinessSystem.orgName}</span>
                </div>
              </div>
              <div className="metric-system-switch-strip" role="tablist" aria-label="业务链切换">
                {metricBusinessSystems.map((system) => {
                  const isActive = system.id === selectedBusinessSystem.id;
                  return (
                    <Link
                      key={system.id}
                      className={`metric-system-switch-card${isActive ? " metric-system-switch-card-active" : ""}`}
                      to={`/integrations/connectors?system=${encodeURIComponent(system.id)}#metric-business-system`}
                      role="tab"
                      aria-selected={isActive}
                    >
                      <span className="field-label">{system.orgName}</span>
                      <strong>{system.name}</strong>
                      <span>{system.generatedAlertId} · {system.healthStatus}</span>
                    </Link>
                  );
                })}
              </div>
              {alertMetricContext ? (
                <section className="panel-inline-tip">
                  <strong>{alertMetricContext.mode === "metric_derived_alert" ? "指标派生告警" : "外部告警"}</strong>
                  <span>{alertMetricContext.message} {alertMetricContext.prompt}</span>
                </section>
              ) : null}
              {metricJourneySteps.length > 0 ? (
                <section className="metric-journey-strip" aria-label="信号推进链">
                  <div className="incident-sequence-tags metric-journey-tags" aria-label="信号推进链步骤">
                    {metricJourneySteps.map((item, index) => (
                      <Fragment key={`${item.index}-${item.shortLabel}`}>
                        <div className={`incident-sequence-tag incident-sequence-tag-${item.tone} metric-journey-tag`}>
                          <span>{item.index}</span>
                          <strong>
                            {item.shortLabel}
                            <em>{item.code}</em>
                          </strong>
                        </div>
                        {index < metricJourneySteps.length - 1 ? (
                          <span className="incident-sequence-tag-arrow metric-journey-tag-arrow" aria-hidden="true">
                            ➜
                          </span>
                        ) : null}
                      </Fragment>
                    ))}
                  </div>
                </section>
              ) : null}
              <div className="metric-priority-layout">
                <article className="analysis-hub-card metric-priority-main-card">
                  <span className="field-label">业务系统 AI 判断</span>
                  <strong>{selectedBusinessSystem.aiDecision}</strong>
                  <p>{selectedBusinessSystem.earlyWarnings[0]}</p>
                  <div className="inline-actions">
                    <Link className="ghost-button" to={selectedBusinessSystem.id === "qms-traceability" ? "/cmdb/instances/cmdb-biz-002" : "/cmdb/instances/cmdb-biz-001"}>查看资源模型</Link>
                    <Link className="ghost-button" to={`/alerts/${selectedBusinessSystem.generatedAlertId}`}>进入已生成告警判断</Link>
                    <Link className="ghost-button" to={`/events/${selectedBusinessSystem.generatedEventId}`}>进入标准事件详情</Link>
                  </div>
                </article>
                <div className="metric-priority-side">
                  <div className="info-card-grid info-card-grid-3">
                    {metricHeadlineCards.map((item) => (
                      <article className="field-card metric-headline-card" key={item.label}>
                        <span className="field-label">{item.label}</span>
                        <strong>{item.value}</strong>
                        <span className="field-help">{item.detail}</span>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          {primaryMetric ? (
            <section className="panel metric-chart-hero">
              <div className="panel-header">
                <div>
                  <h2>{primaryMetric.name}</h2>
                  <p className="muted">{primaryMetric.insight}</p>
                </div>
                <div className="metric-chart-hero-meta">
                  <span className="badge badge-danger">{primaryMetric.anomalyLevel}</span>
                  <span className="badge badge-info">关联 {primaryMetric.resource}</span>
                </div>
              </div>
              <div className="metric-chart-board">
                <div className="metric-chart-axis">
                  <span>高位</span>
                  <span>动态基线</span>
                  <span>低位</span>
                </div>
                <svg className="metric-chart-svg" viewBox="0 0 760 280" role="img" aria-label={`${primaryMetric.name} 动态基线图`}>
                  <defs>
                    <linearGradient id="metric-band" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="rgba(92,157,255,0.34)" />
                      <stop offset="100%" stopColor="rgba(92,157,255,0.06)" />
                    </linearGradient>
                    <linearGradient id="metric-line" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#5c9dff" />
                      <stop offset="100%" stopColor="#ff7d7d" />
                    </linearGradient>
                  </defs>
                  {[52, 102, 152, 202].map((y) => (
                    <line key={y} x1="18" y1={y} x2="742" y2={y} className="metric-chart-grid-line" />
                  ))}
                  <polygon points={primaryBand} className="metric-chart-band" />
                  <polyline points={primaryLine} className="metric-chart-line" />
                  {primaryMetric.points.map((point, index) => {
                    const values = primaryMetric.points;
                    const maxValue = Math.max(...values);
                    const minValue = Math.min(...values);
                    const range = Math.max(maxValue - minValue, 1);
                    const x = 18 + (index * (760 - 36)) / Math.max(values.length - 1, 1);
                    const y = 280 - 18 - ((point - minValue) / range) * (280 - 36);
                    const upper = primaryMetric.baselineUpper[index] ?? point;
                    return (
                      <circle
                        key={`${point}-${index}`}
                        cx={x}
                        cy={y}
                        r={point > upper ? 4.2 : 3}
                        className={point > upper ? "metric-chart-point metric-chart-point-alert" : "metric-chart-point"}
                      />
                    );
                  })}
                </svg>
                <div className="metric-chart-footer">
                  <span>当前值 {primaryMetric.current}</span>
                  <span>动态基线 {primaryMetric.baseline}</span>
                  <span>趋势 {primaryMetric.trend}</span>
                </div>
              </div>
          <div className="metric-chart-insight-grid">
            <article className="field-card">
              <span className="field-label">联动入口</span>
              <strong>{primaryMetric.relatedAlert}</strong>
              <span className="field-help">当前偏离幅度已连续 27 分钟超过基线带。</span>
              <div className="inline-actions">
                    <Link className="ghost-button" to={`/alerts/${selectedBusinessSystem.generatedAlertId}`}>进入告警判断</Link>
                    <Link className="ghost-button" to={`/cmdb/instances/${selectedBusinessSystem.rootResourceId}`}>进入资源影响链</Link>
              </div>
            </article>
          </div>
            </section>
          ) : null}
          <div className="metric-signal-grid">
            {activeMetricSignals.map((item) => {
              const metricBand = buildMetricBand(item.baselineUpper, item.baselineLower, 320, 160, 14);
              const metricLine = buildMetricPolyline(item.points, 320, 160, 14);
              return (
                <article className="help-support-card metric-signal-card" key={item.name}>
                  <div className="panel-header">
                    <div>
                      <strong>{item.name}</strong>
                      <p className="muted">当前值 {item.current} · 动态基线 {item.baseline}</p>
                    </div>
                    <span className="badge badge-warning">{item.anomalyLevel}</span>
                  </div>
                  <div className="metric-mini-chart">
                    <svg viewBox="0 0 320 160" role="img" aria-label={`${item.name} 趋势图`}>
                      {[36, 72, 108].map((y) => (
                        <line key={y} x1="14" y1={y} x2="306" y2={y} className="metric-chart-grid-line" />
                      ))}
                      <polygon points={metricBand} className="metric-chart-band metric-chart-band-soft" />
                      <polyline points={metricLine} className="metric-chart-line metric-chart-line-soft" />
                    </svg>
                  </div>
                  <p>{item.insight}</p>
                  <div className="field-help">趋势：{item.trend}</div>
                  <div className="inline-actions">
                    {item.relatedAlert !== "未触发" ? (
                      <Link className="ghost-button" to={`/alerts/${item.relatedAlert}`}>进入关联告警判断</Link>
                    ) : null}
                    <Link className="ghost-button" to={`/integrations/connectors?system=${selectedBusinessSystem.id}${item.relatedAlert !== "未触发" ? `&fromAlert=${item.relatedAlert}` : ""}#metric-business-system`}>进入业务系统指标链</Link>
                  </div>
                </article>
              );
            })}
          </div>
          <section className="panel metric-business-panel">
            <div className="panel-header">
              <div>
                <h2>风险定位与建模</h2>
                <p className="muted">当首屏已经确认存在持续偏离后，再回到这里判断风险落在哪一层、指标如何绑定 CMDB，以及是否已具备转事件/告警条件。</p>
              </div>
            </div>
            <div className="metric-layer-grid">
              {selectedBusinessSystem.layers.map((item) => (
                <article className="help-support-card metric-layer-card" key={`${selectedBusinessSystem.id}-${item.layer}`}>
                  <strong>{item.layer}</strong>
                  <p>{item.name}</p>
                  <div className="field-help">关系：{item.relation}</div>
                  <div className="field-help">核心指标：{item.metrics}</div>
                  <div className="field-help">责任团队：{item.ownerTeam}</div>
                  {item.name === "MES 交易库主实例" || item.name === "QMS 追溯库主实例" ? (
                    <div className="inline-actions">
                      <Link className="ghost-button" to={`/cmdb/instances/${selectedBusinessSystem.id === "qms-traceability" ? "cmdb-db-002" : "cmdb-db-001"}`}>查看资源模型</Link>
                    </div>
                  ) : null}
                  {item.name === "MES 网关应用主机" || item.name === "QMS 追溯应用主机" ? (
                    <div className="inline-actions">
                      <Link className="ghost-button" to={`/cmdb/instances/${selectedBusinessSystem.rootResourceId}`}>查看资源模型</Link>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
            <section className="panel settings-note-panel">
              <div className="panel-header">
                <div>
                  <h2>指标建模与 CMDB 绑定</h2>
                  <p className="muted">
                    {metricBindingOpen
                      ? "已展开当前业务系统的指标绑定明细，用于核对来源、绑定方式和转告警策略。"
                      : "这块改为二级明细区，默认不展开，只有需要核对指标绑定和转告警规则时再打开。"}
                  </p>
                </div>
                <div className="inline-actions">
                  <button className="ghost-button" type="button" onClick={() => setMetricBindingOpen((current) => !current)}>
                    {metricBindingOpen ? "收起绑定明细" : "展开绑定明细"}
                  </button>
                </div>
              </div>
              {metricBindingOpen ? (
                <div className="metric-binding-grid">
                  {selectedBusinessSystem.metricBindings.map((item) => (
                    <article className="field-card metric-binding-card" key={`${selectedBusinessSystem.id}-${item.metric}`}>
                      <span className="field-label">{item.metric}</span>
                      <strong>{item.scope}</strong>
                      <span className="field-help">来源：{item.source}</span>
                      <span className="field-help">绑定方式：{item.bindMode}</span>
                      <span className="field-help">CMDB 模型：{item.cmdbModel}</span>
                      <span className="field-help">AI 策略：{item.aiPolicy}</span>
                      <span className="field-help">转告警策略：{item.alertPolicy}</span>
                    </article>
                  ))}
                </div>
              ) : null}
            </section>
          </section>
          </>
        )}
      </section>
      <section className="panel settings-note-panel">
          <div className="panel-header">
            <div>
              <h2>指标来源与补充接入</h2>
              <p className="muted">
                {selectedBusinessSystem && !metricAuxiliaryOpen
                  ? "详情页默认收起，只有在需要核对来源健康或补充接入时再展开。"
                : "二级操作区，需要时再展开。"}
              </p>
            </div>
          {selectedBusinessSystem ? (
            <div className="inline-actions">
              <button className="ghost-button" type="button" onClick={() => setMetricAuxiliaryOpen((current) => !current)}>
                {metricAuxiliaryOpen ? "收起指标来源区" : "展开指标来源区"}
              </button>
            </div>
          ) : null}
        </div>
        {!selectedBusinessSystem || metricAuxiliaryOpen ? (
          <>
            <div className="inline-actions metric-secondary-tabs">
              <button
                type="button"
                className={`ghost-button${auxiliaryView === "status" ? " metric-secondary-tab-active" : ""}`}
                onClick={() => setAuxiliaryView("status")}
              >
                指标来源状态
              </button>
              <button
                type="button"
                className={`ghost-button${auxiliaryView === "create" ? " metric-secondary-tab-active" : ""}`}
                onClick={() => setAuxiliaryView("create")}
              >
                补充指标来源
              </button>
            </div>
            {auxiliaryView === "status" ? (
              <div className="connector-status-list">
                {items.map((item) => (
                  <article className="help-support-card" key={item.id}>
                    <strong>{item.name}</strong>
                    <p>{item.sourceSystem} · {item.connectorType}</p>
                    <div className="field-help">最近心跳：{item.lastHeartbeatAt}</div>
                    <div className="field-help">组织：{item.orgName} · 团队：{item.ownerTeamName}</div>
                    <div className="inline-actions">
                      <span className={`badge ${item.enabled ? "badge-success" : "badge-muted"}`}>{item.enabled ? "启用" : "停用"}</span>
                      <button className="ghost-button" onClick={() => void toggleConnector(item)}>
                        {item.enabled ? "停用" : "启用"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <>
                <div className="editor-grid">
                  <label className="field">
                    <span>接入源名称</span>
                    <input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} />
                  </label>
                  <label className="field">
                    <span>接入类型</span>
                    <select value={draft.connectorType} onChange={(event) => setDraft((current) => ({ ...current, connectorType: event.target.value }))}>
                      <option value="generic_webhook">generic_webhook</option>
                      <option value="prometheus_alertmanager">prometheus_alertmanager</option>
                      <option value="mes_webhook">mes_webhook</option>
                      <option value="zabbix_api">zabbix_api</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>来源系统</span>
                    <input value={draft.sourceSystem} onChange={(event) => setDraft((current) => ({ ...current, sourceSystem: event.target.value }))} />
                  </label>
                  <label className="field">
                    <span>组织</span>
                    <select value={draft.orgName} onChange={(event) => setDraft((current) => ({ ...current, orgName: event.target.value }))}>
                      <option value="汽车集团总部">汽车集团总部</option>
                      <option value="一厂">一厂</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>归属团队</span>
                    <input value={draft.ownerTeamName} onChange={(event) => setDraft((current) => ({ ...current, ownerTeamName: event.target.value }))} />
                  </label>
                  <label className="field">
                    <span>接入方式</span>
                    <select value={draft.inboundMode} onChange={(event) => setDraft((current) => ({ ...current, inboundMode: event.target.value }))}>
                      <option value="webhook">webhook</option>
                      <option value="polling">polling</option>
                      <option value="agent_push">agent_push</option>
                    </select>
                  </label>
                  <label className="field field-span-full">
                    <span>映射 Profile</span>
                    <input
                      value={draft.mappingProfileName}
                      onChange={(event) => setDraft((current) => ({ ...current, mappingProfileName: event.target.value }))}
                    />
                  </label>
                  <label className="field-card checkbox-card">
                    <span className="field-label">初始状态</span>
                    <strong>{draft.enabled ? "启用" : "停用"}</strong>
                    <input
                      type="checkbox"
                      checked={draft.enabled}
                      onChange={(event) => setDraft((current) => ({ ...current, enabled: event.target.checked }))}
                    />
                  </label>
                </div>
                <div className="inline-actions">
                  <button className="primary-button" onClick={() => void createConnector()}>创建接入源</button>
                  <Link className="ghost-button" to="/events/mapping">进入事件映射规则</Link>
                </div>
              </>
            )}
          </>
        ) : null}
      </section>
    </div>
  );
};

const KnowledgeLibraryPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { openConfirm, confirmDialog } = useConfirmDialog();
  const [selectedKnowledgeId, setSelectedKnowledgeId] = useState<string>(knowledgeDocuments[0]?.id ?? "");
  const [categories, setCategories] = useState<KnowledgeCategory[]>(() => readKnowledgeCategories());
  const [documents, setDocuments] = useState<KnowledgeDocument[]>(() => readKnowledgeDocumentsState());
  const [bindings, setBindings] = useState<KnowledgeBinding[]>(() => readKnowledgeBindingsState());
  const [customPreviews, setCustomPreviews] = useState<Record<string, KnowledgeDocumentPreview>>(() => readCustomKnowledgePreviews());
  const [keyword, setKeyword] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [selectedDocType, setSelectedDocType] = useState<KnowledgeDocType | "all">("all");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [selectedRule, setSelectedRule] = useState<string>("all");
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadCategoryId, setUploadCategoryId] = useState<string>(readKnowledgeCategories().find((item) => item.parentId)?.id ?? readKnowledgeCategories()[0]?.id ?? "");
  const [uploadDocType, setUploadDocType] = useState<KnowledgeDocType>("troubleshooting_manual");
  const [uploadTags, setUploadTags] = useState("");
  const [uploadSummary, setUploadSummary] = useState("");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadFileSize, setUploadFileSize] = useState("0 KB");
  const [statusMessage, setStatusMessage] = useState("");
  const [editingKnowledgeId, setEditingKnowledgeId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editDocType, setEditDocType] = useState<KnowledgeDocType>("troubleshooting_manual");
  const [editTags, setEditTags] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editSystems, setEditSystems] = useState("");
  const [editModels, setEditModels] = useState("");
  const [editingBindingDocumentId, setEditingBindingDocumentId] = useState("");
  const [bindingRules, setBindingRules] = useState("");
  const [bindingTags, setBindingTags] = useState("");
  const [bindingKeywords, setBindingKeywords] = useState("");
  const [bindingSystems, setBindingSystems] = useState("");
  const [bindingModels, setBindingModels] = useState("");
  const [bindingTeams, setBindingTeams] = useState("");
  const [editingContentDocumentId, setEditingContentDocumentId] = useState("");
  const [contentIntro, setContentIntro] = useState("");
  const [contentChecks, setContentChecks] = useState("");
  const [contentSteps, setContentSteps] = useState("");
  const [contentDecisionHints, setContentDecisionHints] = useState("");
  const [contentRiskWarnings, setContentRiskWarnings] = useState("");
  const [contentAttachments, setContentAttachments] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [visibleColumns, setVisibleColumns] = useState<string[]>([
    "index",
    "title",
    "category",
    "docType",
    "tags",
    "ruleCount",
    "ownerTeam",
    "updatedAt",
    "actions",
  ]);
  const autoOpenedWorkbenchKeyRef = useRef("");
  const metadataEditorRef = useRef<HTMLElement | null>(null);
  const bindingEditorRef = useRef<HTMLElement | null>(null);
  const contentEditorRef = useRef<HTMLElement | null>(null);

  const categoryMap = useMemo(() => buildKnowledgeCategoryMap(categories), [categories]);
  const knowledgeParentCategories = useMemo(() => getKnowledgeParentCategories(categories), [categories]);
  const workbenchMode = useMemo<KnowledgeWorkbenchMode | null>(() => {
    const mode = new URLSearchParams(location.search).get("mode");
    if (mode === "bindings" || mode === "content" || mode === "metadata") {
      return mode;
    }
    return null;
  }, [location.search]);

  const knowledgeRows = useMemo(
    () => buildKnowledgeLibraryRecordList(documents, customPreviews, categories, bindings),
    [documents, customPreviews, categories, bindings],
  );

  const allTags = useMemo(
    () => Array.from(new Set(knowledgeRows.flatMap((item) => item.tags))).sort((left, right) => left.localeCompare(right, "zh-CN")),
    [knowledgeRows],
  );

  const allRules = useMemo(
    () => Array.from(new Set(knowledgeRows.flatMap((item) => item.linkedRuleNames))).sort((left, right) => left.localeCompare(right, "zh-CN")),
    [knowledgeRows],
  );
  const categoryDescriptions = useMemo<Record<string, string>>(
    () => ({
      "kb-category-emergency": "适合值班快速止血，优先收口高风险故障的临时处置动作与升级路径。",
      "kb-category-troubleshooting": "围绕应用、主机、中间件和数据库排查顺序整理，适合分析根因和定位证据。",
      "kb-category-experience": "沉淀经验复盘、巡检技巧和运行基线，帮助团队把一次处置转成长期能力。",
      "kb-category-standard": "统一 SOP、值班制度、变更窗口和标准作业说明，减少跨团队解释成本。",
    }),
    [],
  );
  const categoryAppearance = useMemo<Record<string, { icon: string; tone: string; eyebrow: string }>>(
    () => ({
      "kb-category-emergency": { icon: "EM", tone: "emergency", eyebrow: "Emergency" },
      "kb-category-troubleshooting": { icon: "TS", tone: "troubleshooting", eyebrow: "Troubleshooting" },
      "kb-category-experience": { icon: "EX", tone: "experience", eyebrow: "Experience" },
      "kb-category-standard": { icon: "ST", tone: "standard", eyebrow: "Standard" },
    }),
    [],
  );

  const filteredRows = useMemo(
    () =>
      knowledgeRows.filter((item) => {
        const normalizedKeyword = keyword.trim().toLowerCase();
        const matchesKeyword =
          normalizedKeyword.length === 0 ||
          item.title.toLowerCase().includes(normalizedKeyword) ||
          item.summary.toLowerCase().includes(normalizedKeyword) ||
          item.tags.some((tag) => tag.toLowerCase().includes(normalizedKeyword)) ||
          item.keywords.some((entry) => entry.toLowerCase().includes(normalizedKeyword));
        const matchesCategory =
          selectedCategoryId === "all" ||
          item.categoryId === selectedCategoryId ||
          item.category.parentId === selectedCategoryId;
        const matchesDocType = selectedDocType === "all" || item.docType === selectedDocType;
        const matchesTag = selectedTag === "all" || item.tags.includes(selectedTag);
        const matchesRule = selectedRule === "all" || item.linkedRuleNames.includes(selectedRule);
        return matchesKeyword && matchesCategory && matchesDocType && matchesTag && matchesRule;
      }),
    [knowledgeRows, keyword, selectedCategoryId, selectedDocType, selectedTag, selectedRule],
  );
  const activeParentCategoryId = useMemo(() => {
    if (selectedCategoryId === "all") {
      return "all";
    }
    const selectedCategory = categoryMap[selectedCategoryId];
    if (!selectedCategory) {
      return "all";
    }
    return selectedCategory.parentId ?? selectedCategory.id;
  }, [categoryMap, selectedCategoryId]);
  const exampleKnowledge = useMemo(
    () => knowledgeRows.find((item) => item.title.includes("网关连接池争抢排查手册")) ?? knowledgeRows[0] ?? null,
    [knowledgeRows],
  );
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const pagedRows = useMemo(
    () => filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [currentPage, filteredRows, pageSize],
  );
  const pageStart = filteredRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const pageEnd = filteredRows.length === 0 ? 0 : Math.min(currentPage * pageSize, filteredRows.length);

  useEffect(() => {
    const hashId = location.hash.replace("#", "");
    if (!hashId) {
      return;
    }
    const matched = knowledgeRows.find((item) => item.id === hashId);
    if (matched) {
      setSelectedKnowledgeId(matched.id);
      requestAnimationFrame(() => {
        document.getElementById(hashId)?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }, [location.hash, knowledgeRows]);

  useEffect(() => {
    if (!knowledgeRows.some((item) => item.id === selectedKnowledgeId)) {
      setSelectedKnowledgeId(knowledgeRows[0]?.id ?? "");
    }
  }, [knowledgeRows, selectedKnowledgeId]);

  useEffect(() => {
    if (editingKnowledgeId && !documents.some((item) => item.id === editingKnowledgeId)) {
      setEditingKnowledgeId("");
    }
  }, [documents, editingKnowledgeId]);

  useEffect(() => {
    if (editingBindingDocumentId && !documents.some((item) => item.id === editingBindingDocumentId)) {
      setEditingBindingDocumentId("");
    }
  }, [documents, editingBindingDocumentId]);

  useEffect(() => {
    if (editingContentDocumentId && !documents.some((item) => item.id === editingContentDocumentId)) {
      setEditingContentDocumentId("");
    }
  }, [documents, editingContentDocumentId]);

  useEffect(() => {
    if (!categories.some((item) => item.id === uploadCategoryId && item.parentId)) {
      setUploadCategoryId(categories.find((item) => item.parentId)?.id ?? categories[0]?.id ?? "");
    }
  }, [categories, uploadCategoryId]);

  useEffect(() => {
    setCurrentPage(1);
  }, [keyword, selectedCategoryId, selectedDocType, selectedTag, selectedRule, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(KNOWLEDGE_CATEGORIES_KEY, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(KNOWLEDGE_DOCUMENTS_STATE_KEY, JSON.stringify(documents));
    const customDocuments = documents.filter((item) => !knowledgeDocuments.some((base) => base.id === item.id));
    window.localStorage.setItem(KNOWLEDGE_CUSTOM_DOCUMENTS_KEY, JSON.stringify(customDocuments));
  }, [documents]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(KNOWLEDGE_BINDINGS_STATE_KEY, JSON.stringify(bindings));
  }, [bindings]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(KNOWLEDGE_CUSTOM_PREVIEWS_KEY, JSON.stringify(customPreviews));
  }, [customPreviews]);

  useEffect(() => {
    if (editingKnowledgeId) {
      metadataEditorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [editingKnowledgeId]);

  useEffect(() => {
    if (editingBindingDocumentId) {
      bindingEditorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [editingBindingDocumentId]);

  useEffect(() => {
    if (editingContentDocumentId) {
      contentEditorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [editingContentDocumentId]);

  const selectedKnowledge =
    filteredRows.find((item) => item.id === selectedKnowledgeId) ??
    knowledgeRows.find((item) => item.id === selectedKnowledgeId) ??
    filteredRows[0] ??
    knowledgeRows[0];

  const recommendedHits = knowledgeHitRecords
    .filter((item) => item.sourceType === "alert")
    .sort((left, right) => right.score - left.score)
    .slice(0, 4)
    .map((item) => ({
      ...item,
      document: knowledgeRows.find((candidate) => candidate.id === item.documentId),
      matchedBy:
        buildKnowledgeHitReasonsFromBindings((knowledgeRows.find((candidate) => candidate.id === item.documentId)?.bindings ?? []))
          .concat(item.matchedBy)
          .filter((entry, index, array) => array.indexOf(entry) === index)
          .slice(0, 3),
    }))
    .filter((item) => item.document);

  const overviewCards = [
    {
      label: "文档总数",
      value: `${knowledgeRows.length} 篇`,
      detail: "覆盖排查手册、应急预案、运维经验、Runbook 和标准文档。",
    },
    {
      label: "应急预案",
      value: `${knowledgeRows.filter((item) => item.docType === "emergency_plan").length} 份`,
      detail: "支持数据库止血、应用降级和紧急处置链路。",
    },
    {
      label: "规则绑定",
      value: `${bindings.filter((item) => item.bindingType === "alert_rule").length} 条`,
      detail: "告警规则、标签、关键词、模型和业务系统可共同参与命中。",
    },
    {
      label: "近 24 小时命中",
      value: `${knowledgeHitRecords.length} 次`,
      detail: "保留命中来源和推荐依据，方便告警、Incident 和知识库统一查看。",
    },
  ];

  const columnOptions = [
    { key: "index", label: "序号" },
    { key: "title", label: "文档名称" },
    { key: "category", label: "目录" },
    { key: "docType", label: "类型" },
    { key: "tags", label: "标签" },
    { key: "ruleCount", label: "关联规则" },
    { key: "ownerTeam", label: "维护团队" },
    { key: "updatedAt", label: "更新时间" },
    { key: "systems", label: "适用业务" },
    { key: "actions", label: "操作" },
  ];

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const sizeMb = file.size / (1024 * 1024);
    setUploadFileName(file.name);
    setUploadFileSize(sizeMb < 0.1 ? `${(file.size / 1024).toFixed(1)} KB` : `${sizeMb.toFixed(1)} MB`);
    event.target.value = "";
  };

  const handleSelectKnowledge = (id: string) => {
    setSelectedKnowledgeId(id);
    navigate(`#${id}`, { replace: true });
  };

  const handleDeleteKnowledge = (id: string) => {
    setBindings((prev) => prev.filter((item) => item.documentId !== id));
    setDocuments((prev) => prev.filter((item) => item.id !== id));
    setCustomPreviews((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setStatusMessage("已删除当前知识文档。");
  };

  const handleDownloadKnowledge = (item: KnowledgeLibraryDocumentRecord) => {
    downloadTextFile(
      toSafeDownloadFileName(item.fileName || item.title),
      buildKnowledgeDocumentExport(item),
    );
    setStatusMessage(`已下载《${item.title}》`);
  };

  const handleStartEditKnowledge = (item: KnowledgeLibraryDocumentRecord) => {
    setEditingKnowledgeId(item.id);
    setEditTitle(item.title);
    setEditCategoryId(item.categoryId);
    setEditDocType(item.docType);
    setEditTags(item.tags.join("，"));
    setEditSummary(item.summary);
    setEditSystems(item.applicableSystems.join("，"));
    setEditModels(item.applicableModelIds.join("，"));
    setStatusMessage(`正在编辑《${item.title}》`);
  };

  const handleSaveEditKnowledge = () => {
    if (!editingKnowledgeId || !editTitle.trim() || !editCategoryId) {
      setStatusMessage("请先补齐文档名称和所属目录。");
      return;
    }
    setDocuments((prev) =>
      prev.map((item) =>
        item.id === editingKnowledgeId
          ? {
              ...item,
              title: editTitle.trim(),
              categoryId: editCategoryId,
              docType: editDocType,
              summary: editSummary.trim() || item.summary,
              tags: editTags.split(/[，,]/).map((entry) => entry.trim()).filter(Boolean),
              keywords: editTags.split(/[，,]/).map((entry) => entry.trim()).filter(Boolean),
              applicableSystems: editSystems.split(/[，,]/).map((entry) => entry.trim()).filter(Boolean),
              applicableModelIds: editModels.split(/[，,]/).map((entry) => entry.trim()).filter(Boolean),
              ownerTeam: categoryMap[editCategoryId]?.ownerTeam ?? item.ownerTeam,
              updatedAt: "2026-04-19",
            }
          : item,
      ),
    );
    setCustomPreviews((prev) => ({
      ...prev,
      ...(editingKnowledgeId
        ? {
            [editingKnowledgeId]: {
              ...(prev[editingKnowledgeId] ?? knowledgeDocumentPreviewMap[editingKnowledgeId] ?? {
                documentId: editingKnowledgeId,
                checks: [],
                steps: [],
                decisionHints: [],
                riskWarnings: [],
                attachments: [],
              }),
              documentId: editingKnowledgeId,
              intro: editSummary.trim() || prev[editingKnowledgeId]?.intro || "待补充文档预览内容。",
            },
          }
        : {}),
    }));
    setStatusMessage("已保存文档元数据。");
    setEditingKnowledgeId("");
  };

  const handleCancelEditKnowledge = () => {
    setEditingKnowledgeId("");
    setStatusMessage("已取消当前文档编辑。");
  };

  const handleStartEditBindings = (item: KnowledgeLibraryDocumentRecord) => {
    const filterBindings = (type: KnowledgeBindingType) =>
      item.bindings.filter((entry) => entry.bindingType === type).map((entry) => entry.bindingValue).join("，");
    setEditingBindingDocumentId(item.id);
    setBindingRules(filterBindings("alert_rule"));
    setBindingTags(filterBindings("tag"));
    setBindingKeywords(filterBindings("keyword"));
    setBindingSystems(filterBindings("system"));
    setBindingModels(filterBindings("model"));
    setBindingTeams(filterBindings("team"));
    setStatusMessage(`正在治理《${item.title}》的命中依据`);
  };

  const handleSaveBindings = () => {
    if (!editingBindingDocumentId) {
      return;
    }
    const makeBindings = (
      type: KnowledgeBindingType,
      raw: string,
      baseWeight: number,
      descriptionPrefix: string,
    ) =>
      raw
        .split(/[，,]/)
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry, index) => ({
          id: `kb-bind-custom-${editingBindingDocumentId}-${type}-${index}-${entry}`,
          documentId: editingBindingDocumentId,
          bindingType: type,
          bindingValue: entry,
          weight: Math.max(baseWeight - index * 4, 10),
          description: `${descriptionPrefix}${entry}`,
        } satisfies KnowledgeBinding));

    const preservedBindings = bindings.filter((item) => item.documentId !== editingBindingDocumentId);
    const nextBindings = [
      ...preservedBindings,
      ...makeBindings("alert_rule", bindingRules, 100, "显式绑定规则："),
      ...makeBindings("tag", bindingTags, 72, "标签命中："),
      ...makeBindings("keyword", bindingKeywords, 58, "关键词命中："),
      ...makeBindings("system", bindingSystems, 36, "业务系统命中："),
      ...makeBindings("model", bindingModels, 42, "模型命中："),
      ...makeBindings("team", bindingTeams, 22, "团队命中："),
    ];
    setBindings(nextBindings);
    setStatusMessage("已保存命中依据配置。");
    setEditingBindingDocumentId("");
  };

  const handleCancelBindings = () => {
    setEditingBindingDocumentId("");
    setStatusMessage("已取消命中依据编辑。");
  };

  const handleStartEditContent = (item: KnowledgeLibraryDocumentRecord) => {
    setEditingContentDocumentId(item.id);
    setContentIntro(item.preview.intro);
    setContentChecks(item.preview.checks.join("\n"));
    setContentSteps(item.preview.steps.join("\n"));
    setContentDecisionHints(item.preview.decisionHints.join("\n"));
    setContentRiskWarnings(item.preview.riskWarnings.join("\n"));
    setContentAttachments(item.preview.attachments.join("，"));
    setStatusMessage(`正在编辑《${item.title}》的文档内容`);
  };

  const handleSaveContent = () => {
    if (!editingContentDocumentId) {
      return;
    }
    setCustomPreviews((prev) => ({
      ...prev,
      [editingContentDocumentId]: {
        ...(prev[editingContentDocumentId] ?? knowledgeDocumentPreviewMap[editingContentDocumentId] ?? {
          documentId: editingContentDocumentId,
          checks: [],
          steps: [],
          decisionHints: [],
          riskWarnings: [],
          attachments: [],
        }),
        documentId: editingContentDocumentId,
        intro: contentIntro.trim() || "待补充文档预览内容。",
        checks: contentChecks.split("\n").map((entry) => entry.trim()).filter(Boolean),
        steps: contentSteps.split("\n").map((entry) => entry.trim()).filter(Boolean),
        decisionHints: contentDecisionHints.split("\n").map((entry) => entry.trim()).filter(Boolean),
        riskWarnings: contentRiskWarnings.split("\n").map((entry) => entry.trim()).filter(Boolean),
        attachments: contentAttachments.split(/[，,]/).map((entry) => entry.trim()).filter(Boolean),
      },
    }));
    setStatusMessage("已保存文档内容。");
    setEditingContentDocumentId("");
  };

  const handleCancelContent = () => {
    setEditingContentDocumentId("");
    setStatusMessage("已取消文档内容编辑。");
  };

  const handleUploadKnowledge = () => {
    if (!uploadTitle.trim() || !uploadCategoryId || !uploadDocType) {
      setStatusMessage("请先补齐文档名称、目录和文档类型。");
      return;
    }
    const nextId = `kb-upload-${Date.now()}`;
    const nextDocument: KnowledgeDocument = {
      id: nextId,
      title: uploadTitle.trim(),
      docType: uploadDocType,
      categoryId: uploadCategoryId,
      summary: uploadSummary.trim() || "待补充摘要",
      tags: uploadTags
        .split(/[，,]/)
        .map((item) => item.trim())
        .filter(Boolean),
      keywords: uploadTags
        .split(/[，,]/)
        .map((item) => item.trim())
        .filter(Boolean),
      ownerTeam: categoryMap[uploadCategoryId]?.ownerTeam ?? "平台治理组",
      ownerUser: "当前用户",
      applicableSystems: [],
      applicableModelIds: [],
      fileName: uploadFileName || `${uploadTitle.trim()}.md`,
      fileType: uploadFileName.split(".").pop() || "mock",
      fileSize: uploadFileSize,
      version: "v1.0",
      status: "published",
      updatedAt: "2026-04-19",
    };
    setCustomPreviews((prev) => ({
      ...prev,
      [nextId]: {
        documentId: nextId,
        intro: uploadSummary.trim() || "待补充文档预览内容。",
        checks: ["待补充检查项"],
        steps: ["待补充步骤"],
        decisionHints: ["待补充判断依据"],
        riskWarnings: ["待补充风险提示"],
        attachments: uploadFileName ? [uploadFileName] : [],
      },
    }));
    setDocuments((prev) => [nextDocument, ...prev]);
    setSelectedKnowledgeId(nextId);
    navigate(`#${nextId}`, { replace: true });
    setUploadTitle("");
    setUploadTags("");
    setUploadSummary("");
    setUploadFileName("");
    setUploadFileSize("0 KB");
    setShowUploadPanel(false);
    setStatusMessage("已上传知识文档，并纳入当前目录。");
  };

  useEffect(() => {
    if (!workbenchMode) {
      autoOpenedWorkbenchKeyRef.current = "";
      return;
    }
    const targetId = location.hash.replace("#", "") || selectedKnowledge?.id || "";
    if (!targetId) {
      return;
    }
    const target = knowledgeRows.find((item) => item.id === targetId);
    if (!target) {
      return;
    }
    const autoOpenKey = `${location.pathname}${location.search}${location.hash}`;
    if (autoOpenedWorkbenchKeyRef.current === autoOpenKey) {
      return;
    }
    setSelectedKnowledgeId(target.id);
    if (workbenchMode === "bindings") {
      handleStartEditBindings(target);
    } else if (workbenchMode === "content") {
      handleStartEditContent(target);
    } else {
      handleStartEditKnowledge(target);
    }
    autoOpenedWorkbenchKeyRef.current = autoOpenKey;
  }, [knowledgeRows, location.hash, location.pathname, location.search, selectedKnowledge, workbenchMode]);

  return (
    <div className="settings-page-grid settings-page-grid-full integrations-layout">
      {confirmDialog}
      <section className="panel settings-primary-panel">
        <div className="panel-header">
          <div>
            <h2>知识总览</h2>
            <p className="muted">把排查手册、应急预案、运维经验和标准文档统一收口，再通过规则、标签和关键词命中到告警与 Incident。</p>
          </div>
          <div className="inline-actions">
            {statusMessage ? <span className="badge badge-success">{statusMessage}</span> : null}
            <button className="ghost-button" type="button" onClick={() => setShowUploadPanel((prev) => !prev)}>
              {showUploadPanel ? "收起上传面板" : "上传知识文档"}
            </button>
            <button
              className="ghost-button"
              type="button"
              onClick={() => {
                navigate("/knowledge/categories");
              }}
            >
              目录维护
            </button>
          </div>
        </div>
        <section className="panel knowledge-panel-highlight knowledge-operations-lead">
          <div className="knowledge-operations-lead-main">
            <span className="field-label">Knowledge Operations Center</span>
            <strong>运维知识中心</strong>
            <p>首页负责看推荐、筛目录、查文档和上传；阅读区负责预览内容和解释命中依据，避免再把知识库做成单纯的静态命中卡片页。</p>
          </div>
          <div className="knowledge-operations-lead-side">
            <span className="field-help">目录树 + 文档表 + 规则命中推荐</span>
            <div className="inline-actions">
              <button className="primary-button" type="button" onClick={() => setShowUploadPanel(true)}>上传文档</button>
              <button
                className="ghost-button"
                type="button"
                onClick={() => {
                  navigate("/knowledge/categories");
                }}
              >
                查看目录治理
              </button>
            </div>
          </div>
        </section>
        <div className="info-card-grid info-card-grid-4">
          {overviewCards.map((item) => (
            <article className="field-card metric-headline-card" key={item.label}>
              <span className="field-label">{item.label}</span>
              <strong>{item.value}</strong>
              <span className="field-help">{item.detail}</span>
            </article>
          ))}
        </div>
        {showUploadPanel ? (
          <section className="panel knowledge-upload-panel">
            <div className="panel-header">
              <div>
                <h2>上传知识文档</h2>
                <p className="muted">先选择目录和文档类型，再补齐摘要、标签和文件占位信息。当前先落到共享 mock 数据，保证平台内展示一致。</p>
              </div>
            </div>
            <div className="editor-grid">
              <label className="field">
                <span>文档名称</span>
                <input value={uploadTitle} onChange={(event) => setUploadTitle(event.target.value)} placeholder="例如：数据库连接耗尽应急预案" />
              </label>
              <label className="field">
                <span>所属目录</span>
                <select value={uploadCategoryId} onChange={(event) => setUploadCategoryId(event.target.value)}>
                  {categories
                    .filter((item) => item.parentId)
                    .map((item) => (
                      <option key={item.id} value={item.id}>{getKnowledgeCategoryPath(item.id, categoryMap)}</option>
                    ))}
                </select>
              </label>
              <label className="field">
                <span>文档类型</span>
                <select value={uploadDocType} onChange={(event) => setUploadDocType(event.target.value as KnowledgeDocType)}>
                  {Object.entries(knowledgeDocTypeLabelMap).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>标签</span>
                <input value={uploadTags} onChange={(event) => setUploadTags(event.target.value)} placeholder="连接池，慢 SQL，QMS" />
              </label>
              <label className="field field-span-full">
                <span>摘要</span>
                <input value={uploadSummary} onChange={(event) => setUploadSummary(event.target.value)} placeholder="简要说明适用场景和主要内容" />
              </label>
              <label className="field field-span-full">
                <span>上传文件</span>
                <input type="file" onChange={handleFileChange} />
                <span className="field-help">{uploadFileName ? `${uploadFileName} · ${uploadFileSize}` : "当前未选择文件，支持先按 mock 方式录入元数据。"}</span>
              </label>
            </div>
            <div className="inline-actions">
              <button className="ghost-button" type="button" onClick={() => setShowUploadPanel(false)}>取消</button>
              <button className="primary-button" type="button" onClick={handleUploadKnowledge}>确认上传</button>
            </div>
          </section>
        ) : null}
        {editingKnowledgeId ? (
          <section className="panel knowledge-upload-panel knowledge-edit-panel" ref={metadataEditorRef}>
            <div className="panel-header">
              <div>
                <h2>编辑知识文档</h2>
                <p className="muted">这里先治理文档元数据，让首页表格、右侧阅读区和独立详情页保持一套最新内容，不再只是提示态。</p>
              </div>
            </div>
            <div className="editor-grid">
              <label className="field">
                <span>文档名称</span>
                <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} />
              </label>
              <label className="field">
                <span>所属目录</span>
                <select value={editCategoryId} onChange={(event) => setEditCategoryId(event.target.value)}>
                  {categories
                    .filter((item) => item.parentId)
                    .map((item) => (
                      <option key={item.id} value={item.id}>{getKnowledgeCategoryPath(item.id, categoryMap)}</option>
                    ))}
                </select>
              </label>
              <label className="field">
                <span>文档类型</span>
                <select value={editDocType} onChange={(event) => setEditDocType(event.target.value as KnowledgeDocType)}>
                  {Object.entries(knowledgeDocTypeLabelMap).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>标签</span>
                <input value={editTags} onChange={(event) => setEditTags(event.target.value)} placeholder="连接池，慢 SQL，QMS" />
              </label>
              <label className="field field-span-full">
                <span>摘要</span>
                <input value={editSummary} onChange={(event) => setEditSummary(event.target.value)} />
              </label>
              <label className="field">
                <span>适用业务</span>
                <input value={editSystems} onChange={(event) => setEditSystems(event.target.value)} placeholder="mes-order-system，qms-traceability" />
              </label>
              <label className="field">
                <span>适用模型</span>
                <input value={editModels} onChange={(event) => setEditModels(event.target.value)} placeholder="cmdb-model-host，cmdb-model-db" />
              </label>
            </div>
            <div className="inline-actions">
              <button className="ghost-button" type="button" onClick={handleCancelEditKnowledge}>取消</button>
              <button className="primary-button" type="button" onClick={handleSaveEditKnowledge}>保存修改</button>
            </div>
          </section>
        ) : null}
        {editingBindingDocumentId ? (
          <section className="panel knowledge-upload-panel knowledge-binding-panel" ref={bindingEditorRef}>
            <div className="panel-header">
              <div>
                <h2>编辑命中依据</h2>
                <p className="muted">这里先治理规则、标签、关键词、模型、业务系统和团队绑定，让推荐带、列表统计和详情里的命中依据共用同一份配置。</p>
              </div>
            </div>
            <div className="editor-grid">
              <label className="field">
                <span>关联规则</span>
                <input value={bindingRules} onChange={(event) => setBindingRules(event.target.value)} placeholder="应用响应时间持续抬升，数据库连接耗尽前置预警" />
              </label>
              <label className="field">
                <span>标签</span>
                <input value={bindingTags} onChange={(event) => setBindingTags(event.target.value)} placeholder="连接池，QMS，慢 SQL" />
              </label>
              <label className="field">
                <span>关键词</span>
                <input value={bindingKeywords} onChange={(event) => setBindingKeywords(event.target.value)} placeholder="查询延迟，批量任务限流" />
              </label>
              <label className="field">
                <span>业务系统</span>
                <input value={bindingSystems} onChange={(event) => setBindingSystems(event.target.value)} placeholder="mes-order-system，qms-traceability" />
              </label>
              <label className="field">
                <span>适用模型</span>
                <input value={bindingModels} onChange={(event) => setBindingModels(event.target.value)} placeholder="cmdb-model-host，cmdb-model-db" />
              </label>
              <label className="field">
                <span>责任团队</span>
                <input value={bindingTeams} onChange={(event) => setBindingTeams(event.target.value)} placeholder="数据库平台组，质量平台组" />
              </label>
            </div>
            <div className="inline-actions">
              <button className="ghost-button" type="button" onClick={handleCancelBindings}>取消</button>
              <button className="primary-button" type="button" onClick={handleSaveBindings}>保存命中依据</button>
            </div>
          </section>
        ) : null}
        {editingContentDocumentId ? (
          <section className="panel knowledge-upload-panel knowledge-content-panel" ref={contentEditorRef}>
            <div className="panel-header">
              <div>
                <h2>编辑文档内容</h2>
                <p className="muted">这里治理知识文档本身的正文摘要、检查项、处置步骤、判断依据、风险提示和附件，让内容维护不再依赖手改 mock 常量。</p>
              </div>
            </div>
            <div className="editor-grid">
              <label className="field field-span-full">
                <span>文档预览</span>
                <textarea rows={3} value={contentIntro} onChange={(event) => setContentIntro(event.target.value)} />
              </label>
              <label className="field">
                <span>建议先核对</span>
                <textarea rows={6} value={contentChecks} onChange={(event) => setContentChecks(event.target.value)} placeholder="每行一条" />
              </label>
              <label className="field">
                <span>处置步骤</span>
                <textarea rows={6} value={contentSteps} onChange={(event) => setContentSteps(event.target.value)} placeholder="每行一条" />
              </label>
              <label className="field">
                <span>判断依据</span>
                <textarea rows={5} value={contentDecisionHints} onChange={(event) => setContentDecisionHints(event.target.value)} placeholder="每行一条" />
              </label>
              <label className="field">
                <span>风险提示</span>
                <textarea rows={5} value={contentRiskWarnings} onChange={(event) => setContentRiskWarnings(event.target.value)} placeholder="每行一条" />
              </label>
              <label className="field field-span-full">
                <span>附件</span>
                <input value={contentAttachments} onChange={(event) => setContentAttachments(event.target.value)} placeholder="MES 网关连接池参数基线表，批量导入窗口排班清单" />
              </label>
            </div>
            <div className="inline-actions">
              <button className="ghost-button" type="button" onClick={handleCancelContent}>取消</button>
              <button className="primary-button" type="button" onClick={handleSaveContent}>保存文档内容</button>
            </div>
          </section>
        ) : null}
        <section className="panel knowledge-panel-highlight knowledge-hit-strip-panel">
          <div className="panel-header">
            <div>
              <h2>规则命中推荐</h2>
              <p className="muted">先看高优命中结论，再进入目录与文档列表，不让推荐区继续抢占整页主阅读空间。</p>
            </div>
          </div>
          <div className="knowledge-hit-grid knowledge-hit-grid-compact">
            {recommendedHits.map((item) => {
              const isHighWeight = item.score >= 90;
              return (
                <article
                  className={`analysis-hub-card knowledge-hit-card ${
                    isHighWeight ? "knowledge-hit-card-high" : "knowledge-hit-card-medium"
                  }${item.document?.id === selectedKnowledge?.id ? " knowledge-hit-card-active" : ""}`}
                  id={item.document?.id}
                  key={item.id}
                >
                  <div className="knowledge-hit-main">
                    <span className="field-label">{item.matchedBy[0] ?? "规则命中"}</span>
                    <strong>{item.document?.title}</strong>
                    <p>{item.document?.summary}</p>
                    <div className="field-help">命中来源：{item.sourceTitle} · 推荐分 {item.score}</div>
                  </div>
                  <div className="inline-actions knowledge-hit-actions">
                    {item.sourceType === "alert" ? <Link className="ghost-button incident-link-button" to={`/alerts/${item.sourceId}`}>回到告警详情</Link> : null}
                    {item.sourceType === "incident" ? <Link className="ghost-button incident-link-button" to={`/incidents/${item.sourceId}`}>回到 Incident</Link> : null}
                    {item.document ? (
                      <button className="ghost-button incident-link-button" type="button" onClick={() => handleSelectKnowledge(item.document!.id)}>
                        查看文档
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        {exampleKnowledge ? (
          <section className="panel knowledge-example-card">
            <div className="knowledge-example-main">
              <span className="field-label">示例文档 / 推荐先看</span>
              <strong>{exampleKnowledge.title}</strong>
              <p>{exampleKnowledge.summary}</p>
              <div className="knowledge-example-meta">
                <span className="badge badge-info">{knowledgeDocTypeLabelMap[exampleKnowledge.docType]}</span>
                <span className="badge badge-muted">{exampleKnowledge.categoryPath}</span>
                <span className="badge badge-success">适合首次了解知识库怎么用</span>
              </div>
            </div>
            <div className="knowledge-example-side">
              <span className="field-help">这篇示例文档更适合作为“怎么使用知识库”的引导，不和正式文档列表抢位置。</span>
              <div className="inline-actions">
                <button className="primary-button" type="button" onClick={() => handleSelectKnowledge(exampleKnowledge.id)}>查看示例文档</button>
                <Link className="ghost-button" to={getKnowledgeWorkbenchLink(exampleKnowledge.id, "bindings")}>进入治理工作台</Link>
              </div>
            </div>
          </section>
        ) : null}
        <section className="knowledge-library-shell">
          <aside className="panel knowledge-directory-panel">
            <div className="panel-header">
              <div>
                <h2>文档分类</h2>
                <p className="muted">左侧优先按一级目录理解知识范围，再通过二级标签快速切到具体文档分区。</p>
              </div>
            </div>
            <div className="knowledge-directory-scroll">
              <div className="knowledge-directory-actions">
                <article className={`knowledge-category-overview${selectedCategoryId === "all" ? " knowledge-category-overview-active" : ""}`}>
                  <button className="ghost-button knowledge-directory-parent" type="button" onClick={() => setSelectedCategoryId("all")}>
                    全部文档
                  </button>
                  <p>先看平台知识全量范围，再逐步收敛到某个一级目录或二级标签。</p>
                  <div className="knowledge-directory-metrics">
                    <span>{knowledgeRows.length} 篇文档</span>
                    <span>{knowledgeParentCategories.length} 个一级目录</span>
                  </div>
                </article>
                {knowledgeParentCategories.map((parent) => {
                  const childCategories = categories
                    .filter((item) => item.parentId === parent.id)
                    .sort((left, right) => left.sortOrder - right.sortOrder);
                  const appearance = categoryAppearance[parent.id] ?? { icon: "KB", tone: "default", eyebrow: "Knowledge" };
                  return (
                    <article
                      className={`knowledge-directory-group knowledge-directory-group-${appearance.tone}${activeParentCategoryId === parent.id ? " knowledge-directory-group-active" : ""}`}
                      key={parent.id}
                    >
                      <div className="knowledge-directory-group-head">
                        <span className={`knowledge-directory-icon knowledge-directory-icon-${appearance.tone}`}>{appearance.icon}</span>
                        <div className="knowledge-directory-title-block">
                          <span className="field-label">{appearance.eyebrow}</span>
                          <button
                            className={`ghost-button knowledge-directory-parent${selectedCategoryId === parent.id ? " incident-link-button-active" : ""}`}
                            type="button"
                            onClick={() => setSelectedCategoryId(parent.id)}
                          >
                            {parent.name}
                          </button>
                        </div>
                      </div>
                      <p>{categoryDescriptions[parent.id] ?? "围绕该一级目录统一查看文档范围、标签和维护边界。"}</p>
                      <div className="knowledge-directory-metrics">
                        <span>{knowledgeRows.filter((row) => row.category.parentId === parent.id || row.categoryId === parent.id).length} 篇文档</span>
                        <span>{childCategories.length} 个二级标签</span>
                      </div>
                      <div className="knowledge-directory-children">
                        {childCategories.map((item) => (
                          <button
                            className={`ghost-button knowledge-directory-child${selectedCategoryId === item.id ? " incident-link-button-active" : ""}`}
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedCategoryId(item.id)}
                          >
                            <span>{item.name}</span>
                            <small>{knowledgeRows.filter((row) => row.categoryId === item.id).length}</small>
                          </button>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
              <article className="field-card knowledge-directory-summary-card" id="knowledge-directory-governance">
                <span className="field-label">分类与治理边界</span>
                <strong>左侧是面向使用者的文档分类，不把目录治理动作塞进首屏主阅读区。</strong>
                <span className="field-help">目录维护继续保留独立治理页；当前首页优先负责分类导航、列表浏览和文档进入。</span>
              </article>
            </div>
          </aside>
          <div className="knowledge-library-main">
            <section className="panel knowledge-list-panel">
              <div className="panel-header">
                <div>
                  <h2>知识文档</h2>
                  <p className="muted">右侧优先做文档浏览和筛选，表格内保留序号、横向滚动和分页控制，阅读详情继续交给独立详情页或治理态。</p>
                </div>
              </div>
              <div className="knowledge-list-summary">
                <span className="badge badge-info">
                  当前范围：{selectedCategoryId === "all" ? "全部文档" : categoryMap[selectedCategoryId]?.name ?? "未分类"}
                </span>
                <span className="badge badge-muted">文档总数 {filteredRows.length}</span>
                <span className="badge badge-muted">当前页 {currentPage} / {totalPages}</span>
                <span className="badge badge-success">每页 {pageSize} 条</span>
              </div>
              <div className="knowledge-toolbar">
                <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索文档、标签或关键词" />
                <select value={selectedDocType} onChange={(event) => setSelectedDocType(event.target.value as KnowledgeDocType | "all")}>
                  <option value="all">全部类型</option>
                  {Object.entries(knowledgeDocTypeLabelMap).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <select value={selectedTag} onChange={(event) => setSelectedTag(event.target.value)}>
                  <option value="all">全部标签</option>
                  {allTags.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <select value={selectedRule} onChange={(event) => setSelectedRule(event.target.value)}>
                  <option value="all">全部规则</option>
                  {allRules.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
              <TableToolbar
                className="knowledge-list-controls"
                columnSettings={(
                  <ColumnSettingsPopover
                    options={columnOptions}
                    visibleKeys={visibleColumns}
                    defaultKeys={["index", "title", "category", "docType", "tags", "ruleCount", "ownerTeam", "updatedAt", "actions"]}
                    onToggle={(key, checked) => {
                      setVisibleColumns((prev) =>
                        checked ? [...prev, key] : prev.filter((entry) => entry !== key || key === "actions")
                      );
                    }}
                    onSelectAll={() => setVisibleColumns(columnOptions.map((item) => item.key))}
                    onReset={() => setVisibleColumns(["index", "title", "category", "docType", "tags", "ruleCount", "ownerTeam", "updatedAt", "actions"])}
                  />
                )}
                pageSizeValue={pageSize}
                onPageSizeChange={setPageSize}
                summary={`当前显示 ${pageStart}-${pageEnd} / ${filteredRows.length} 条，第 ${currentPage} / ${totalPages} 页`}
              />
              <TableShell className="knowledge-list-shell knowledge-list-shell-scroll">
                <table className="data-table knowledge-list-table table-min-1040">
                  <thead>
                    <tr>
                      {visibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
                      {visibleColumns.includes("title") ? <th>文档名称</th> : null}
                      {visibleColumns.includes("category") ? <th>目录</th> : null}
                      {visibleColumns.includes("docType") ? <th>类型</th> : null}
                      {visibleColumns.includes("tags") ? <th>标签</th> : null}
                      {visibleColumns.includes("ruleCount") ? <th>关联规则</th> : null}
                      {visibleColumns.includes("ownerTeam") ? <th>维护团队</th> : null}
                      {visibleColumns.includes("updatedAt") ? <th>更新时间</th> : null}
                      {visibleColumns.includes("systems") ? <th>适用业务</th> : null}
                      {visibleColumns.includes("actions") ? <th className="table-compact-head">操作</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map((item, index) => (
                      <tr key={item.id}>
                        {visibleColumns.includes("index") ? <td className="table-index-cell">{pageStart + index}</td> : null}
                        {visibleColumns.includes("title") ? (
                          <td>
                            <div className="cmdb-list-cell-stack">
                              <button className="table-link-button" type="button" onClick={() => handleSelectKnowledge(item.id)}>{item.title}</button>
                              <span>{item.summary}</span>
                            </div>
                          </td>
                        ) : null}
                        {visibleColumns.includes("category") ? <td>{item.categoryPath}</td> : null}
                        {visibleColumns.includes("docType") ? <td>{knowledgeDocTypeLabelMap[item.docType]}</td> : null}
                        {visibleColumns.includes("tags") ? (
                          <td>
                            <div className="knowledge-inline-tags">
                              {item.tags.slice(0, 3).map((tag) => (
                                <span className="badge badge-muted" key={`${item.id}-${tag}`}>{tag}</span>
                              ))}
                            </div>
                          </td>
                        ) : null}
                        {visibleColumns.includes("ruleCount") ? <td>{item.linkedRuleNames.length || item.bindings.length}</td> : null}
                        {visibleColumns.includes("ownerTeam") ? <td>{item.ownerTeam}</td> : null}
                        {visibleColumns.includes("updatedAt") ? <td>{item.updatedAt}</td> : null}
                        {visibleColumns.includes("systems") ? <td>{item.applicableSystems.map((entry) => knowledgeSystemLabelMap[entry] ?? entry).join(" / ") || "通用"}</td> : null}
                        {visibleColumns.includes("actions") ? (
                          <td className="table-compact-cell">
                            <div className="table-row-actions knowledge-table-actions">
                              <button className="ghost-button" type="button" onClick={() => handleSelectKnowledge(item.id)}>查看</button>
                              <button className="ghost-button" type="button" onClick={() => handleStartEditKnowledge(item)}>编辑</button>
                              <button
                                className="ghost-button danger-button"
                                type="button"
                                onClick={() =>
                                  openConfirm({
                                    title: "确认删除知识文档",
                                    description: `《${item.title}》删除后将同时移除命中依据和自定义预览内容，是否继续？`,
                                    confirmLabel: "确认删除",
                                    tone: "danger",
                                    onConfirm: () => {
                                      handleDeleteKnowledge(item.id);
                                    },
                                  })
                                }
                              >
                                删除
                              </button>
                              <details className="table-actions-more">
                                <summary className="ghost-button">更多</summary>
                                <div className="table-actions-more-menu">
                                  <button className="ghost-button" type="button" onClick={() => handleDownloadKnowledge(item)}>下载</button>
                                  <button className="ghost-button" type="button" onClick={() => handleStartEditBindings(item)}>绑定</button>
                                  <button className="ghost-button" type="button" onClick={() => handleStartEditContent(item)}>内容</button>
                                </div>
                              </details>
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                    {pagedRows.length === 0 ? (
                      <tr>
                        <td className="knowledge-empty-cell" colSpan={visibleColumns.length}>
                          当前筛选条件下没有匹配文档，建议放宽目录或标签条件后再查看。
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </TableShell>
                  <TablePagination
                    summary={`显示 ${pageStart}-${pageEnd} / ${filteredRows.length}`}
                    onPrevious={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    onNext={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                    previousDisabled={currentPage === 1}
                    nextDisabled={currentPage === totalPages}
                  />
            </section>
          </div>
        </section>
        <div className="page-grid page-grid-wide">
          <section className="panel settings-note-panel">
            <h2>知识治理建议</h2>
            <ul className="plain-list">
              <li>规则绑定优先做显式绑定，再补标签、关键词和模型命中，避免推荐理由太泛。</li>
              <li>知识首页负责查找与阅读，目录维护应继续独立为治理页，不和阅读视图混屏。</li>
              <li>高频命中文档应定期补版本号、维护团队和最后更新时间，避免预案过旧。</li>
            </ul>
          </section>
          <section className="panel settings-note-panel">
            <h2>后续扩展</h2>
            <ul className="plain-list">
              <li>下一步可以把目录维护独立成页面，支持新增一级目录、子目录排序和导入导出。</li>
              <li>文档详情可继续拆成独立路由，并接入 PDF/Office 预览和版本历史。</li>
              <li>告警、Incident、CMDB 的知识推荐可统一复用同一套绑定与命中评分逻辑。</li>
            </ul>
          </section>
        </div>
      </section>
      <section className="panel settings-note-panel">
        <h2>使用建议</h2>
        <div className="settings-readable-grid knowledge-advice-grid">
          <article className="help-support-card">
            <strong>告警命中</strong>
            <p>当告警已能明确映射到资源和责任域时，优先命中知识规则，再把推荐依据和文档阅读入口一起带到详情页。</p>
          </article>
          <article className="help-support-card">
            <strong>工单沉淀</strong>
            <p>Incident 结论应继续回写知识库，逐步形成“告警到预案到工单结论”的闭环知识链，而不是只留在工单文本里。</p>
          </article>
          <article className="help-support-card">
            <strong>共享数据</strong>
            <p>知识目录、文档、命中记录和规则绑定都应共享给告警、Incident 和 CMDB 页面，避免同一文档多处手写。</p>
          </article>
        </div>
      </section>
    </div>
  );
};

const KnowledgeDocumentDetailPage = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { openConfirm, confirmDialog } = useConfirmDialog();
  const [statusMessage, setStatusMessage] = useState("");
  const detail = getKnowledgeRecordById(id);

  if (!detail) {
    return (
      <div className="page-grid page-grid-wide">
        <section className="panel settings-primary-panel">
          <div className="panel-header">
            <div>
              <h2>知识文档详情</h2>
              <p className="muted">当前文档不存在或已被删除，请返回知识库首页重新选择。</p>
            </div>
            <div className="inline-actions">
              <Link className="ghost-button" to="/knowledge/library">回知识库首页</Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-grid page-grid-wide">
      {confirmDialog}
      <section className="panel panel-highlight incident-detail-full-span">
        <div className="panel-header">
          <div>
            <h2>知识文档详情</h2>
            <p className="muted">当前页用于独立阅读单篇知识文档，便于告警、Incident 和后续 CMDB 直接落到具体文档，而不是只能回首页再定位。</p>
          </div>
          <div className="inline-actions">
            {statusMessage ? <span className="badge badge-success">{statusMessage}</span> : null}
            <button className="ghost-button" type="button" onClick={() => navigate(-1)}>返回上页</button>
            <Link className="ghost-button" to={getKnowledgeWorkbenchLink(detail.id, "bindings")}>进入知识治理</Link>
            <Link className="ghost-button" to="/knowledge/library">回知识库首页</Link>
          </div>
        </div>
      </section>
      <section className="panel settings-primary-panel incident-detail-full-span knowledge-detail-page-panel">
        <KnowledgeDocumentDetailView
          item={detail}
          showSourceActions
          showWorkbenchActions
          onDownload={(item) => {
            downloadTextFile(toSafeDownloadFileName(item.fileName || item.title), buildKnowledgeDocumentExport(item));
            setStatusMessage(`已下载《${item.title}》`);
          }}
          onDelete={() =>
            openConfirm({
              title: "确认删除知识文档",
              description: `《${detail.title}》删除后将返回知识库首页，相关命中依据和自定义预览内容会一并移除。`,
              confirmLabel: "确认删除",
              tone: "danger",
              onConfirm: () => {
                deleteKnowledgeDocumentFromStorage(detail.id);
                navigate("/knowledge/library", { replace: true });
              },
            })
          }
        />
      </section>
    </div>
  );
};

const KnowledgeCategoryManagementPage = () => {
  const navigate = useNavigate();
  const { openConfirm, confirmDialog } = useConfirmDialog();
  const [categories, setCategories] = useState<KnowledgeCategory[]>(() => readKnowledgeCategories());
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => readKnowledgeCategories()[0]?.id ?? "");
  const [statusMessage, setStatusMessage] = useState("");

  const categoryMap = useMemo(() => buildKnowledgeCategoryMap(categories), [categories]);
  const selectedCategory = categories.find((item) => item.id === selectedCategoryId) ?? categories[0] ?? null;
  const childCategories = selectedCategory ? categories.filter((item) => item.parentId === selectedCategory.id) : [];
  const siblingCategories = selectedCategory
    ? categories
        .filter((item) => item.parentId === selectedCategory.parentId)
        .sort((left, right) => left.sortOrder - right.sortOrder)
    : [];

  useEffect(() => {
    if (!categories.some((item) => item.id === selectedCategoryId)) {
      setSelectedCategoryId(categories[0]?.id ?? "");
    }
  }, [categories, selectedCategoryId]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(KNOWLEDGE_CATEGORIES_KEY, JSON.stringify(categories));
  }, [categories]);

  const updateCategory = (id: string, updater: (item: KnowledgeCategory) => KnowledgeCategory) => {
    setCategories((prev) => prev.map((item) => (item.id === id ? updater(item) : item)));
  };

  const moveCategory = (id: string, direction: "up" | "down") => {
    setCategories((prev) => {
      const target = prev.find((item) => item.id === id);
      if (!target) {
        return prev;
      }
      const siblings = prev
        .filter((item) => item.parentId === target.parentId)
        .sort((left, right) => left.sortOrder - right.sortOrder);
      const index = siblings.findIndex((item) => item.id === id);
      const swapIndex = direction === "up" ? index - 1 : index + 1;
      if (index < 0 || swapIndex < 0 || swapIndex >= siblings.length) {
        return prev;
      }
      const current = siblings[index];
      const swap = siblings[swapIndex];
      return prev.map((item) => {
        if (item.id === current.id) {
          return { ...item, sortOrder: swap.sortOrder };
        }
        if (item.id === swap.id) {
          return { ...item, sortOrder: current.sortOrder };
        }
        return item;
      });
    });
    setStatusMessage(direction === "up" ? "已上移目录。" : "已下移目录。");
  };

  const addCategory = (parentId: string | null) => {
    const siblings = categories.filter((item) => item.parentId === parentId);
    const nextCategory: KnowledgeCategory = {
      id: `kb-cat-custom-${Date.now()}`,
      parentId,
      name: parentId ? "新建子目录" : "新建一级目录",
      code: `KB-CUSTOM-${Date.now().toString().slice(-6)}`,
      description: parentId ? "待补充子目录说明。" : "待补充一级目录说明。",
      sortOrder: (siblings[siblings.length - 1]?.sortOrder ?? 0) + 1,
      ownerTeam: parentId ? categoryMap[parentId]?.ownerTeam ?? "平台治理组" : "平台治理组",
      defaultTags: [],
      allowedDocTypes: ["troubleshooting_manual", "emergency_plan"],
    };
    setCategories((prev) => [...prev, nextCategory]);
    setSelectedCategoryId(nextCategory.id);
    setStatusMessage(parentId ? "已新增子目录。" : "已新增一级目录。");
  };

  const deleteCategory = (id: string) => {
    const hasChildren = categories.some((item) => item.parentId === id);
    if (hasChildren) {
      setStatusMessage("当前目录下仍有子目录，请先清理子目录。");
      return;
    }
    const hasDocs = knowledgeDocuments.some((item) => item.categoryId === id) || readCustomKnowledgeDocuments().some((item) => item.categoryId === id);
    if (hasDocs) {
      setStatusMessage("当前目录仍有关联文档，请先迁移文档。");
      return;
    }
    setCategories((prev) => prev.filter((item) => item.id !== id));
    setStatusMessage("已删除当前目录。");
  };

  const exportCategories = () => {
    if (typeof window === "undefined") {
      return;
    }
    const blob = new Blob([JSON.stringify(categories, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "knowledge-categories.json";
    anchor.click();
    URL.revokeObjectURL(url);
    setStatusMessage("已导出目录配置 JSON。");
  };

  const importCategories = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    void file.text().then((text) => {
      try {
        const parsed = JSON.parse(text) as KnowledgeCategory[];
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error("invalid");
        }
        setCategories(parsed);
        setSelectedCategoryId(parsed[0]?.id ?? "");
        setStatusMessage("已导入目录配置。");
      } catch {
        setStatusMessage("目录导入失败，请检查 JSON 格式。");
      }
    });
    event.target.value = "";
  };

  return (
    <div className="page-grid page-grid-wide">
      {confirmDialog}
      <section className="panel panel-highlight incident-detail-full-span">
        <div className="panel-header">
          <div>
            <h2>知识目录维护</h2>
            <p className="muted">目录治理从知识首页独立出来，专门处理一级目录、子目录、排序和导入导出，不再和文档阅读混在一起。</p>
          </div>
          <div className="inline-actions">
            {statusMessage ? <span className="badge badge-success">{statusMessage}</span> : null}
            <button className="ghost-button" type="button" onClick={() => navigate("/knowledge/library")}>回知识库首页</button>
          </div>
        </div>
      </section>
      <section className="panel settings-primary-panel incident-detail-full-span knowledge-governance-layout">
        <aside className="knowledge-governance-sidebar">
          <div className="panel-header">
            <div>
              <h2>目录树</h2>
              <p className="muted">先选中目录，再在右侧修改名称、说明、默认标签和允许文档类型。</p>
            </div>
          </div>
          <div className="knowledge-governance-actions">
            <button className="primary-button" type="button" onClick={() => addCategory(null)}>新增一级目录</button>
            <button className="ghost-button" type="button" onClick={exportCategories}>导出目录</button>
            <label className="ghost-button knowledge-import-button">
              <input type="file" accept="application/json" onChange={importCategories} />
              <span>导入目录</span>
            </label>
          </div>
          <div className="knowledge-governance-tree">
            {getKnowledgeParentCategories(categories).map((parent) => (
              <article className="knowledge-governance-tree-group" key={parent.id}>
                <button
                  className={`ghost-button knowledge-governance-tree-parent${selectedCategoryId === parent.id ? " incident-link-button-active" : ""}`}
                  type="button"
                  onClick={() => setSelectedCategoryId(parent.id)}
                >
                  {parent.name}
                </button>
                <div className="knowledge-governance-tree-children">
                  {categories
                    .filter((item) => item.parentId === parent.id)
                    .sort((left, right) => left.sortOrder - right.sortOrder)
                    .map((item) => (
                      <button
                        className={`ghost-button knowledge-governance-tree-child${selectedCategoryId === item.id ? " incident-link-button-active" : ""}`}
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedCategoryId(item.id)}
                      >
                        <span>{item.name}</span>
                        <small>{item.ownerTeam}</small>
                      </button>
                    ))}
                </div>
              </article>
            ))}
          </div>
        </aside>
        <div className="knowledge-governance-main">
          {selectedCategory ? (
            <>
              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h2>{selectedCategory.name}</h2>
                    <p className="muted">{selectedCategory.parentId ? `当前路径：${getKnowledgeCategoryPath(selectedCategory.id, categoryMap)}` : "当前为一级目录。"}</p>
                  </div>
                  <div className="inline-actions">
                    <button className="ghost-button" type="button" onClick={() => addCategory(selectedCategory.id)}>新增子目录</button>
                    <button className="ghost-button" type="button" onClick={() => moveCategory(selectedCategory.id, "up")}>上移</button>
                    <button className="ghost-button" type="button" onClick={() => moveCategory(selectedCategory.id, "down")}>下移</button>
                    <button
                      className="ghost-button danger-button"
                      type="button"
                      onClick={() =>
                        openConfirm({
                          title: "确认删除知识目录",
                          description: `将删除目录“${selectedCategory.name}”。删除前系统仍会校验是否存在子目录或关联文档。`,
                          confirmLabel: "确认删除",
                          tone: "danger",
                          onConfirm: () => {
                            deleteCategory(selectedCategory.id);
                          },
                        })
                      }
                    >
                      删除目录
                    </button>
                  </div>
                </div>
                <div className="editor-grid">
                  <label className="field">
                    <span>目录名称</span>
                    <input value={selectedCategory.name} onChange={(event) => updateCategory(selectedCategory.id, (item) => ({ ...item, name: event.target.value }))} />
                  </label>
                  <label className="field">
                    <span>目录编码</span>
                    <input value={selectedCategory.code} onChange={(event) => updateCategory(selectedCategory.id, (item) => ({ ...item, code: event.target.value }))} />
                  </label>
                  <label className="field">
                    <span>默认维护团队</span>
                    <input value={selectedCategory.ownerTeam} onChange={(event) => updateCategory(selectedCategory.id, (item) => ({ ...item, ownerTeam: event.target.value }))} />
                  </label>
                  <label className="field">
                    <span>排序</span>
                    <input
                      type="number"
                      value={selectedCategory.sortOrder}
                      onChange={(event) => updateCategory(selectedCategory.id, (item) => ({ ...item, sortOrder: Number(event.target.value) || item.sortOrder }))}
                    />
                  </label>
                  <label className="field field-span-full">
                    <span>目录说明</span>
                    <input value={selectedCategory.description} onChange={(event) => updateCategory(selectedCategory.id, (item) => ({ ...item, description: event.target.value }))} />
                  </label>
                  <label className="field field-span-full">
                    <span>默认标签</span>
                    <input
                      value={selectedCategory.defaultTags.join("，")}
                      onChange={(event) =>
                        updateCategory(selectedCategory.id, (item) => ({
                          ...item,
                          defaultTags: event.target.value.split(/[，,]/).map((entry) => entry.trim()).filter(Boolean),
                        }))
                      }
                    />
                  </label>
                  <label className="field field-span-full">
                    <span>允许文档类型</span>
                    <div className="knowledge-column-settings-options">
                      {Object.entries(knowledgeDocTypeLabelMap).map(([value, label]) => (
                        <label key={`${selectedCategory.id}-${value}`}>
                          <input
                            type="checkbox"
                            checked={selectedCategory.allowedDocTypes.includes(value as KnowledgeDocType)}
                            onChange={(event) =>
                              updateCategory(selectedCategory.id, (item) => ({
                                ...item,
                                allowedDocTypes: event.target.checked
                                  ? [...item.allowedDocTypes, value as KnowledgeDocType]
                                  : item.allowedDocTypes.filter((entry) => entry !== value),
                              }))
                            }
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </label>
                </div>
              </section>
              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h2>治理快照</h2>
                    <p className="muted">用来快速确认当前目录所在层级、兄弟目录顺序和下级目录数量。</p>
                  </div>
                </div>
                <div className="info-card-grid info-card-grid-4">
                  <article className="field-card">
                    <span className="field-label">层级</span>
                    <strong>{selectedCategory.parentId ? "二级目录" : "一级目录"}</strong>
                    <span className="field-help">{selectedCategory.parentId ? "当前作为具体知识归档入口使用。" : "当前作为目录组承载多个子目录。"}</span>
                  </article>
                  <article className="field-card">
                    <span className="field-label">下级目录</span>
                    <strong>{childCategories.length}</strong>
                    <span className="field-help">当前目录下可继续细分的子目录数量。</span>
                  </article>
                  <article className="field-card">
                    <span className="field-label">同级排序</span>
                    <strong>{siblingCategories.findIndex((item) => item.id === selectedCategory.id) + 1} / {siblingCategories.length}</strong>
                    <span className="field-help">支持上移、下移调整目录顺序。</span>
                  </article>
                  <article className="field-card">
                    <span className="field-label">允许类型</span>
                    <strong>{selectedCategory.allowedDocTypes.length}</strong>
                    <span className="field-help">{selectedCategory.allowedDocTypes.map((item) => knowledgeDocTypeLabelMap[item]).join(" / ") || "未配置"}</span>
                  </article>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
};

const CmdbListPage = ({
  userKey,
  activeTenantScope,
}: {
  userKey: AppUserKey | null;
  activeTenantScope: TenantMockScope;
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState<CmdbInstanceSummary[]>([]);
  const [models, setModels] = useState<CmdbModelSummary[]>([]);
  const [alerts, setAlerts] = useState<AlertSummary[]>([]);
  const [incidents, setIncidents] = useState<IncidentSummary[]>([]);
  const [contextMap, setContextMap] = useState<Record<string, CmdbResourceContext>>({});
  const [createModelId, setCreateModelId] = useState("");
  const [createModelDetail, setCreateModelDetail] = useState<CmdbModelDetail | null>(null);
  const [createStatusMessage, setCreateStatusMessage] = useState("");
  const [selectedModelFilter, setSelectedModelFilter] = useState("all");
  const [instanceListView, setInstanceListView] = useState<"risk" | "chain" | "model">("model");
  const [cmdbVisibleColumns, setCmdbVisibleColumns] = useState<string[]>([
    "index",
    "name",
    "model",
    "org",
    "domain",
    "status",
    "owner",
    "alerts",
    "incidents",
    "change",
    "risk",
    "actions",
  ]);
  const [createForm, setCreateForm] = useState({
    name: "",
    code: "",
    orgName: "一厂",
    status: "running",
    ownerTeamName: "一厂应用保障组",
    fieldValues: {} as Record<string, string>,
  });

  useEffect(() => {
    if (!userKey) {
      return;
    }
    void fetchCmdbList(userKey, activeTenantScope.id).then(setItems);
    void fetchAlerts(userKey, activeTenantScope.id).then(setAlerts);
    void fetchIncidents(userKey, activeTenantScope.id).then(setIncidents);
    void fetchCmdbContexts(userKey, activeTenantScope.id).then(setContextMap);
  }, [activeTenantScope.id, userKey]);

  useEffect(() => {
    void fetchCmdbModels().then(setModels);
  }, []);

  const allowedAlertIds = getAllowedAlertIdSet(alerts, activeTenantScope);
  const visibleAlerts = filterAlertsByTenantScope(alerts, activeTenantScope);
  const visibleIncidents = filterIncidentsByTenantScope(incidents, allowedAlertIds);
  const visibleItems = filterCmdbItemsByTenantScope(items, activeTenantScope);
  const dynamicListContextMap = buildDynamicCmdbListContextMap(visibleItems, visibleAlerts, visibleIncidents);
  const mergedListContextMap = Object.fromEntries(
    visibleItems.map((item) => {
      const serverContext = contextMap[item.id];
      return [
        item.id,
        serverContext
          ? buildCmdbListContextFromResourceContext(serverContext)
          : dynamicListContextMap[item.id] ?? getFallbackCmdbListContext(item),
      ];
    }),
  ) as Record<string, CmdbListContext>;
  const enrichedItems = [...visibleItems]
    .map((item) => {
      const context = mergedListContextMap[item.id] ?? getFallbackCmdbListContext(item);

      return {
        ...item,
        listContext: context,
      };
    })
    .sort((left, right) => {
      const leftRiskScore =
        (left.status === "critical" ? 40 : left.status === "warning" || left.status === "degraded" ? 24 : 0) +
        (left.listContext.topologyRisk === "critical" ? 18 : left.listContext.topologyRisk === "warning" ? 10 : 0) +
        left.listContext.alertCount * 6 +
        left.listContext.incidentCount * 4 +
        (left.listContext.latestChange?.riskLevel === "high" ? 5 : left.listContext.latestChange?.riskLevel === "medium" ? 2 : 0);
      const rightRiskScore =
        (right.status === "critical" ? 40 : right.status === "warning" || right.status === "degraded" ? 24 : 0) +
        (right.listContext.topologyRisk === "critical" ? 18 : right.listContext.topologyRisk === "warning" ? 10 : 0) +
        right.listContext.alertCount * 6 +
        right.listContext.incidentCount * 4 +
        (right.listContext.latestChange?.riskLevel === "high" ? 5 : right.listContext.latestChange?.riskLevel === "medium" ? 2 : 0);

      return rightRiskScore - leftRiskScore;
    });

  const riskyResources = enrichedItems.filter(
    (item) =>
      item.status === "critical" ||
      item.status === "warning" ||
      item.status === "degraded" ||
      item.listContext.topologyRisk !== "none" ||
      item.listContext.alertCount > 0 ||
      item.listContext.incidentCount > 0,
  );
  const resourcesWithAlerts = enrichedItems.filter((item) => item.listContext.alertCount > 0);
  const resourcesWithIncidents = enrichedItems.filter((item) => item.listContext.incidentCount > 0);
  const filteredItems =
    selectedModelFilter === "all"
      ? enrichedItems
      : enrichedItems.filter((item) => item.modelId === selectedModelFilter);
  const prioritizedItems =
    instanceListView === "risk"
      ? [...enrichedItems].sort((left, right) => {
          const leftScore =
            (left.status === "critical" ? 40 : left.status === "warning" || left.status === "degraded" ? 24 : 0) +
            (left.listContext.topologyRisk === "critical" ? 18 : left.listContext.topologyRisk === "warning" ? 10 : 0) +
            left.listContext.alertCount * 6 +
            left.listContext.incidentCount * 4;
          const rightScore =
            (right.status === "critical" ? 40 : right.status === "warning" || right.status === "degraded" ? 24 : 0) +
            (right.listContext.topologyRisk === "critical" ? 18 : right.listContext.topologyRisk === "warning" ? 10 : 0) +
            right.listContext.alertCount * 6 +
            right.listContext.incidentCount * 4;
          return rightScore - leftScore;
        })
      : filteredItems;
  const cmdbTableItems = instanceListView === "risk" ? prioritizedItems : filteredItems;
  const {
    page: cmdbTablePage,
    setPage: setCmdbTablePage,
    pageSize: cmdbTablePageSize,
    setPageSize: setCmdbTablePageSize,
    totalPages: cmdbTableTotalPages,
    pagedItems: pagedCmdbTableItems,
    pageStart: cmdbTablePageStart,
    pageEnd: cmdbTablePageEnd,
  } = useTablePagination({
    items: cmdbTableItems,
    resetDeps: [selectedModelFilter, instanceListView],
  });
  const cmdbColumnOptions = [
    { key: "index", label: "序号" },
    { key: "name", label: "资源名称" },
    { key: "model", label: "所属模型" },
    { key: "org", label: "组织" },
    { key: "domain", label: "资源域" },
    { key: "status", label: "状态" },
    { key: "owner", label: "责任团队" },
    { key: "alerts", label: "关联告警" },
    { key: "incidents", label: "关联 Incident" },
    { key: "change", label: "最近变更" },
    { key: "risk", label: "拓扑风险" },
    { key: "actions", label: "操作" },
  ];
  const modelGroupedItems = models.map((model) => {
    const instances = enrichedItems.filter((item) => item.modelId === model.id);
    const riskCount = instances.filter(
      (item) =>
        item.status === "critical" ||
        item.status === "warning" ||
        item.status === "degraded" ||
        item.listContext.topologyRisk !== "none",
    ).length;

    return {
      model,
      instances,
      riskCount,
      alertCount: instances.reduce((total, item) => total + item.listContext.alertCount, 0),
      incidentCount: instances.reduce((total, item) => total + item.listContext.incidentCount, 0),
    };
  }).filter((group) => group.instances.length > 0);
  const chainGroupedItems = cmdbConfirmationChains.map((chain) => {
    const expectedStages = [
      { key: "business_system", title: "业务系统", resourceId: chain.businessSystemId, resourceName: chain.businessSystemName },
      { key: "service", title: "应用服务", resourceId: chain.serviceId, resourceName: chain.serviceName },
      { key: "host", title: "应用主机", resourceId: chain.hostId, resourceName: chain.hostName },
      { key: "database", title: "数据库", resourceId: chain.databaseId, resourceName: chain.databaseName },
    ] as const;
    const relatedIds = expectedStages.map((stage) => stage.resourceId);
    const relatedInstances = relatedIds
      .map((resourceId) => enrichedItems.find((item) => item.id === resourceId))
      .filter(Boolean) as typeof enrichedItems;
    const missingStages = expectedStages.filter(
      (stage) => !relatedInstances.some((item) => item.id === stage.resourceId),
    );
    const riskCount = relatedInstances.filter(
      (item) =>
        item.status === "critical" ||
        item.status === "warning" ||
        item.status === "degraded" ||
        item.listContext.topologyRisk !== "none",
    ).length;
    const prioritizedInstances = [...relatedInstances].sort((left, right) => {
      const leftScore =
        (left.status === "critical" ? 40 : left.status === "warning" || left.status === "degraded" ? 24 : 0) +
        (left.listContext.topologyRisk === "critical" ? 18 : left.listContext.topologyRisk === "warning" ? 10 : 0) +
        left.listContext.alertCount * 6 +
        left.listContext.incidentCount * 4 +
        (left.listContext.latestChange?.riskLevel === "high" ? 5 : left.listContext.latestChange?.riskLevel === "medium" ? 2 : 0);
      const rightScore =
        (right.status === "critical" ? 40 : right.status === "warning" || right.status === "degraded" ? 24 : 0) +
        (right.listContext.topologyRisk === "critical" ? 18 : right.listContext.topologyRisk === "warning" ? 10 : 0) +
        right.listContext.alertCount * 6 +
        right.listContext.incidentCount * 4 +
        (right.listContext.latestChange?.riskLevel === "high" ? 5 : right.listContext.latestChange?.riskLevel === "medium" ? 2 : 0);

      return rightScore - leftScore || left.name.localeCompare(right.name, "zh-CN");
    });

    return {
      ...chain,
      expectedStages,
      relatedInstances,
      missingStages,
      riskCount,
      completionCount: expectedStages.length - missingStages.length,
      totalStageCount: expectedStages.length,
      priorityInstance: prioritizedInstances[0] ?? null,
      alertCount: relatedInstances.reduce((total, item) => total + item.listContext.alertCount, 0),
      incidentCount: relatedInstances.reduce((total, item) => total + item.listContext.incidentCount, 0),
    };
  });
  const chainGovernanceCards = chainGroupedItems.map((chain) => {
    const businessInstance = chain.relatedInstances.find((item) => item.id === chain.businessSystemId) ?? null;
    const hostInstance = chain.relatedInstances.find((item) => item.id === chain.hostId) ?? null;
    const databaseInstance = chain.relatedInstances.find((item) => item.id === chain.databaseId) ?? null;
    const priorityContext = chain.priorityInstance ? contextMap[chain.priorityInstance.id] ?? null : null;
    const businessContext = businessInstance ? contextMap[businessInstance.id] ?? null : null;
    const hostContext = hostInstance ? contextMap[hostInstance.id] ?? null : null;
    const databaseContext = databaseInstance ? contextMap[databaseInstance.id] ?? null : null;
    const businessAlertCount = businessInstance?.listContext.alertCount ?? businessContext?.relatedAlerts.length ?? 0;
    const hostAlertCount = hostInstance?.listContext.alertCount ?? hostContext?.relatedAlerts.length ?? 0;
    const databaseChangeCount = databaseContext?.recentChanges.length ?? 0;
    const databaseIncidentCount = databaseInstance?.listContext.incidentCount ?? databaseContext?.relatedIncidents.length ?? 0;
    const databaseOwnerTeam = databaseContext?.ownerSummary.ownerTeam ?? "数据库平台组";
    const businessOwnerTeam = businessContext?.ownerSummary.ownerTeam ?? chain.businessSystemName;
    const hostOwnerTeam = hostContext?.ownerSummary.ownerTeam ?? "应用值班组";
    const toReasonItem = (item: { label: string; to: string } | null): item is { label: string; to: string } => item !== null;
    const relationTone =
      hostInstance?.listContext.topologyRisk === "critical" || (databaseInstance?.listContext.alertCount ?? 0) > 0
        ? "critical"
        : chain.riskCount > 0
          ? "warning"
          : "stable";
    const fieldTone =
      businessAlertCount > 0
        ? "warning"
        : hostAlertCount > 0 || databaseChangeCount > 0
          ? "attention"
          : "stable";
    const ownerTone =
      databaseIncidentCount > 0
        ? "critical"
        : chain.alertCount > 0 || chain.riskCount > 0
          ? "warning"
          : "stable";
    const relationReasons = [
      chain.riskCount > 0
        ? {
            label: `${chain.riskCount} 个风险实例`,
            to: buildCmdbDetailPath(chain.businessSystemId),
          }
        : null,
      (databaseInstance?.listContext.alertCount ?? 0) > 0 && databaseInstance
        ? {
            label: `${databaseInstance.listContext.alertCount} 条数据库告警`,
            to: buildCmdbDetailPath(databaseInstance.id, hostInstance?.id),
          }
        : null,
      hostInstance?.listContext.topologyRisk === "critical" && hostInstance
        ? {
            label: "主机侧拓扑高风险",
            to: buildCmdbDetailPath(hostInstance.id, businessInstance?.id),
          }
        : null,
    ].filter(toReasonItem);
    const fieldReasons = [
      (businessContext?.relatedAlerts.length ?? 0) > 0 && businessInstance
        ? {
            label: `${businessAlertCount} 条业务系统告警`,
            to: buildCmdbDetailPath(businessInstance.id),
          }
        : null,
      hostAlertCount > 0 && hostInstance
        ? {
            label: `${hostAlertCount} 条主机侧告警`,
            to: buildCmdbDetailPath(hostInstance.id, businessInstance?.id),
          }
        : null,
      databaseChangeCount > 0 && databaseInstance
        ? {
            label: `${databaseChangeCount} 次近期变更`,
            to: buildCmdbDetailPath(databaseInstance.id, hostInstance?.id),
          }
        : null,
    ].filter(toReasonItem);
    const ownerReasons = [
      databaseIncidentCount > 0 && databaseInstance
        ? {
            label: `${databaseIncidentCount} 条 Incident`,
            to: buildCmdbDetailPath(databaseInstance.id, hostInstance?.id),
          }
        : null,
      chain.alertCount > 0 && businessInstance
        ? {
            label: `${chain.alertCount} 条链路告警`,
            to: buildCmdbDetailPath(businessInstance.id),
          }
        : null,
      hostContext?.ownerSummary.ownerTeam && hostInstance
        ? {
            label: `应用责任 ${hostContext.ownerSummary.ownerTeam}`,
            to: `${buildCmdbDetailPath(hostInstance.id, businessInstance?.id)}#cmdb-instance-relations`,
          }
        : null,
    ].filter(toReasonItem);
    const firstMissingStage = chain.missingStages[0] ?? null;
    const fallbackFocusInstance =
      chain.priorityInstance ?? businessInstance ?? hostInstance ?? databaseInstance ?? chain.relatedInstances[0] ?? null;
    const summaryTone =
      firstMissingStage
        ? "warning"
        : chain.priorityInstance?.listContext.topologyRisk === "critical" ||
            chain.priorityInstance?.status === "critical" ||
            (chain.priorityInstance?.listContext.incidentCount ?? 0) > 0
          ? "critical"
          : chain.riskCount > 0 || chain.alertCount > 0
            ? "warning"
            : "stable";
    const summaryTo = fallbackFocusInstance
      ? buildCmdbDetailPath(
          fallbackFocusInstance.id,
          fallbackFocusInstance.id === chain.businessSystemId ? undefined : chain.businessSystemId,
        )
      : "/cmdb/instances";
    const summaryReasons = firstMissingStage
      ? [
          { label: `${chain.completionCount} / ${chain.totalStageCount} 节点已入链`, to: summaryTo },
          { label: `首个缺口 · ${firstMissingStage.title}`, to: summaryTo },
          fallbackFocusInstance
            ? { label: `建议从 ${fallbackFocusInstance.name} 继续补链`, to: summaryTo }
            : null,
        ].filter(toReasonItem)
      : [
          { label: `${chain.completionCount} / ${chain.totalStageCount} 节点已补齐`, to: summaryTo },
          chain.priorityInstance ? { label: `优先判断 ${chain.priorityInstance.name}`, to: summaryTo } : null,
          priorityContext?.latestChange ? { label: `最近变更 · ${priorityContext.latestChange.title}`, to: summaryTo } : null,
          (chain.priorityInstance?.listContext.incidentCount ?? 0) > 0 && chain.priorityInstance
            ? { label: `${chain.priorityInstance.listContext.incidentCount} 条 Incident`, to: summaryTo }
            : null,
          (chain.priorityInstance?.listContext.alertCount ?? 0) > 0 && chain.priorityInstance
            ? { label: `${chain.priorityInstance.listContext.alertCount} 条告警`, to: summaryTo }
            : null,
        ].filter(toReasonItem);

    return {
      key: chain.key,
      summary: {
        title: "主链补齐摘要",
        tone: summaryTone,
        statusLabel:
          firstMissingStage
            ? "优先补链"
            : summaryTone === "critical"
              ? "优先判断"
              : summaryTone === "warning"
                ? "继续核对"
                : "结构完整",
        headline: firstMissingStage
          ? `${chain.label} 当前还缺 ${firstMissingStage.title}`
          : `${chain.label} 当前主链已补齐`,
        summary: firstMissingStage
          ? `当前主链已挂上 ${chain.completionCount} / ${chain.totalStageCount} 个关键节点，建议先从 ${
              fallbackFocusInstance?.name ?? chain.businessSystemName
            } 进入，继续补 ${firstMissingStage.title}。`
          : chain.priorityInstance
            ? `${chain.priorityInstance.name} 当前承接主链最高优先级信号，建议先核对它的告警、Incident、变更和拓扑上下游。`
            : "当前主链结构已补齐，可继续查看风险最高节点的告警、工单和责任边界。",
        reasonSummary: summaryReasons,
        to: summaryTo,
        actionLabel: firstMissingStage ? "进入主链补链" : "进入主链判断",
      },
      relation: {
        title: "待补关系",
        tone: relationTone,
        statusLabel:
          relationTone === "critical"
            ? "需立即处理"
            : relationTone === "warning"
            ? "建议补齐"
            : "运行稳定",
        summary: hostInstance?.listContext.topologyRisk === "critical" || databaseInstance?.listContext.alertCount
          ? chain.hostHint
          : chain.businessHint,
        reasonSummary:
          relationReasons.length > 0
            ? relationReasons
            : [{ label: "当前未发现新增关系风险", to: buildCmdbDetailPath(chain.businessSystemId) }],
        to: hostInstance
          ? buildCmdbModelMaintainPath(hostInstance.modelId ?? businessInstance?.modelId ?? "", {
              tab: "relations",
              pathGroup: "service_stack",
              fromInstanceId: hostInstance.id,
              fromInstanceName: hostInstance.name,
            })
          : "/cmdb/models",
      },
      field: {
        title: "待补字段",
        tone: fieldTone,
        statusLabel:
          fieldTone === "warning" || fieldTone === "attention"
            ? "建议补齐"
            : "运行稳定",
        summary: businessAlertCount > 0
          ? `建议优先核对 ${businessInstance?.name ?? chain.businessSystemName} 的系统编码、责任窗口，以及 ${hostInstance?.name ?? chain.hostName} 的部署环境与应用入口字段。`
          : `建议优先补齐 ${chain.businessSystemName} 的业务口径字段，以及 ${chain.databaseName} 的实例编码、主从角色和接入边界字段。`,
        reasonSummary:
          fieldReasons.length > 0
            ? fieldReasons
            : [{ label: "当前未发现字段侧异常触发", to: buildCmdbDetailPath(chain.businessSystemId) }],
        to: businessInstance?.modelId
          ? buildCmdbModelMaintainPath(businessInstance.modelId, {
              tab: "fields",
              fromInstanceId: businessInstance.id,
              fromInstanceName: businessInstance.name,
            })
          : "/cmdb/models",
      },
      owner: {
        title: "待补责任归属",
        tone: ownerTone,
        statusLabel:
          ownerTone === "critical"
            ? "需立即处理"
            : ownerTone === "warning"
            ? "建议补齐"
            : "运行稳定",
        summary: databaseIncidentCount > 0
          ? `当前数据库侧已进入 Incident，但仍建议核对 ${databaseOwnerTeam} 与 ${businessOwnerTeam} 的升级路径是否一致。`
          : `当前主链尚未完全进入 Incident 闭环，建议补齐 ${databaseOwnerTeam}、${hostOwnerTeam} 与业务系统负责人的责任边界。`,
        reasonSummary:
          ownerReasons.length > 0
            ? ownerReasons
            : [{ label: "当前未发现责任链冲突", to: buildCmdbDetailPath(chain.businessSystemId) }],
        to: databaseInstance ? `/cmdb/instances/${databaseInstance.id}` : "/cmdb/instances",
      },
    };
  });
  const chainSequenceCards = chainGroupedItems.map((chain) => {
    const sequenceItems = chain.relatedInstances.map((item, index) => ({
      key: `${chain.key}-${item.id}`,
      title: item.name,
      detail: getCmdbSequenceDetailLabel(item.resourceType),
      stateLabel:
        item.resourceType === "business_system"
          ? "主链起点"
          : item.resourceType === "service"
            ? "主链服务"
          : item.listContext.topologyRisk === "critical" || item.status === "critical"
            ? "高风险"
            : item.listContext.alertCount > 0 || item.listContext.incidentCount > 0
              ? "已绑定"
              : "需关注",
      stateTone:
        item.resourceType === "business_system" || item.resourceType === "service"
          ? "badge-info"
          : item.listContext.topologyRisk === "critical" || item.status === "critical"
            ? "badge-danger"
            : item.listContext.alertCount > 0 || item.listContext.incidentCount > 0
              ? "badge-success"
              : "badge-warning",
      tone:
        item.resourceType === "business_system"
          ? ("upstream" as const)
          : item.resourceType === "service"
            ? ("focus" as const)
          : item.listContext.topologyRisk === "critical" || item.status === "critical"
            ? ("bound" as const)
            : item.resourceType === "database" && item.listContext.alertCount === 0 && item.listContext.incidentCount === 0
              ? ("expected" as const)
              : ("focus" as const),
      to: `/cmdb/instances/${item.id}`,
      hint: item.listContext.topologyHint,
    }));

    return {
      key: chain.key,
      label: chain.label,
      sequenceItems,
    };
  });
  const activeChainCount = chainGroupedItems.filter((chain) => chain.riskCount > 0 || chain.alertCount > 0 || chain.incidentCount > 0).length;
  const filteredModelGroups =
    selectedModelFilter === "all"
      ? modelGroupedItems
      : modelGroupedItems.filter((group) => group.model.id === selectedModelFilter);
  const activeModelGroup =
    selectedModelFilter === "all"
      ? null
      : modelGroupedItems.find((group) => group.model.id === selectedModelFilter) ?? null;
  const searchParams = new URLSearchParams(location.search);
  const createMode = searchParams.get("mode") === "create";
  const sourceAlertId = searchParams.get("fromAlert") || "";
  const sourceEventId = searchParams.get("fromEvent") || "";
  const suggestedResourceId =
    (sourceAlertId ? alertToCmdbFallbackMap[sourceAlertId] : "") ||
    (sourceEventId ? eventToCmdbMap[sourceEventId] : "") ||
    "";
  const suggestedResource = suggestedResourceId ? enrichedItems.find((item) => item.id === suggestedResourceId) ?? null : null;
  const suggestedTitle =
    (sourceAlertId ? alertIdToTitleMap[sourceAlertId] : "") ||
    (sourceEventId ? eventIdToTitleMap[sourceEventId] : "") ||
    "当前来源";
  const suggestedDomain = suggestedResource?.resourceDomain ?? (sourceAlertId === "alert-002" || sourceEventId === "evt-2002" ? "database" : "service");
  const suggestedModelName =
    suggestedDomain === "database"
      ? "数据库模型"
      : suggestedDomain === "it_infra"
        ? "主机模型"
        : suggestedDomain === "mes"
          ? "业务系统模型"
          : "应用服务模型";

  useEffect(() => {
    if (models.length === 0) {
      return;
    }
    const suggestedModel =
      models.find((item) => item.resourceDomain === suggestedDomain) ??
      models[0];
    setCreateModelId((current) => current || suggestedModel.id);
  }, [models, suggestedDomain]);

  useEffect(() => {
    if (!createModelId) {
      return;
    }
    void fetchCmdbModelDetail(createModelId).then((detail) => {
      setCreateModelDetail(detail);
      setCreateForm((current) => {
        const nextFieldValues: Record<string, string> = {};
        detail.fields.forEach((field) => {
          nextFieldValues[field.fieldKey] = getCmdbFieldDraftValue(field, current.fieldValues[field.fieldKey]);
        });
        return {
          ...current,
          fieldValues: nextFieldValues,
        };
      });
    });
  }, [createModelId]);

  const handleCreateInstance = async () => {
    if (!createModelDetail) {
      return;
    }

    const created = await createCmdbInstanceRequest({
      modelId: createModelDetail.id,
      name: createForm.name || `${createModelDetail.name}实例`,
      code: createForm.code || `AUTO-${Date.now()}`,
      orgName: createForm.orgName,
      resourceDomain: createModelDetail.resourceDomain,
      status: createForm.status,
      ownerTeamName: createForm.ownerTeamName,
      fieldValues: createForm.fieldValues,
    });

    setCreateStatusMessage(`已创建 ${created.name}，正在进入实例详情。`);
    setItems((current) => [created, ...current]);
    navigate(`/cmdb/instances/${created.id}`);
  };

  return (
    <div className="page-grid page-grid-wide">
      <section className="panel panel-highlight incident-detail-full-span cmdb-workbench-hero">
        <div className="panel-header">
          <div>
            <h2>CMDB 实例列表</h2>
            <p className="muted">模型驱动的资源实例入口。这里先看实例属于哪个模型、当前风险落在哪条链路，再决定进入字段核对、拓扑下钻还是告警 / Incident 联动。</p>
          </div>
          <div className="inline-actions">
            <Link className="ghost-button" to="/cmdb/models">模型目录</Link>
            <Link className="ghost-button" to="/cmdb/relations">关系拓扑</Link>
            <Link className="ghost-button" to="/cmdb/sync">CMDB 对接</Link>
          </div>
        </div>
        <div className="cmdb-hero-grid">
          <article className="cmdb-hero-copy">
            <span className="field-label">Instance Runtime</span>
            <h3>不要把实例页当资源台账页读</h3>
            <p>实例不是孤立对象。每条实例记录都应该来自某个模型，并且能自动带出字段结构、可用关系和默认拓扑路径。值班时优先看“属于哪个模型、是否挂上关系、是否已进入告警 / Incident 上下文”。</p>
          </article>
          <div className="field-grid cmdb-hero-metrics">
            <article className="field-card">
              <span className="field-label">有风险实例</span>
              <strong>{riskyResources.length}</strong>
              <span className="field-help">建议优先进入已带风险上下文的实例详情。</span>
            </article>
            <article className="field-card">
              <span className="field-label">关联告警实例</span>
              <strong>{resourcesWithAlerts.length}</strong>
              <span className="field-help">这些实例已进入告警主链，可继续回看证据和拓扑。</span>
            </article>
            <article className="field-card">
              <span className="field-label">关联 Incident 实例</span>
              <strong>{resourcesWithIncidents.length}</strong>
              <span className="field-help">需要同步关注工单推进、责任团队和回写状态。</span>
            </article>
            <article className="field-card">
              <span className="field-label">查看原则</span>
              <strong>先模型，再实例，再拓扑</strong>
              <span className="field-help">字段授权仍在详情页结合角色继续判定。</span>
            </article>
          </div>
        </div>
      </section>

      <FlowSequenceCard steps={cmdbInstanceFlowSteps} activeTone="cmdb" className="cmdb-sequence-panel" />

      {createMode ? (
        <section className="panel incident-detail-full-span cmdb-runtime-panel">
          <div className="panel-header">
            <div>
              <h2>待补录资源上下文</h2>
              <p className="muted">当前工作流需要先把实例补齐，再回到告警、事件或工单主链继续下钻。</p>
            </div>
          </div>
          <div className="cmdb-board-grid">
            <article className="cmdb-spotlight-card cmdb-spotlight-card-accent">
              <span className="field-label">来源对象</span>
              <strong>{sourceAlertId ? `告警 ${sourceAlertId}` : sourceEventId ? `标准事件 ${sourceEventId}` : "手动补录"}</strong>
              <p>{suggestedTitle}</p>
            </article>
            <article className="cmdb-spotlight-card">
              <span className="field-label">建议模型</span>
              <strong>{suggestedModelName}</strong>
              <p>资源域建议：{suggestedDomain}。先沿着这个模型补字段和关系，再进入运行态联动。</p>
            </article>
            <article className="cmdb-spotlight-card">
              <span className="field-label">推荐主资源</span>
              <strong>{suggestedResource?.name ?? "待新建实例"}</strong>
              <p>{suggestedResource ? `可先沿用 ${suggestedResource.id} 的结构继续补值。` : "当前未识别出稳定实例，建议先建实例，再补关系。"}</p>
            </article>
          </div>
          <div className="inline-actions">
            <Link className="ghost-button" to="/cmdb/models">查看模型目录 ↗</Link>
            {suggestedResource ? <Link className="ghost-button" to={`/cmdb/instances/${suggestedResource.id}`}>查看推荐资源 ↗</Link> : null}
          </div>
        </section>
      ) : null}

      {createMode ? (
        <section className="panel incident-detail-full-span cmdb-composer-panel">
          <div className="panel-header">
            <div>
              <h2>新建资源实例</h2>
              <p className="muted">按模型动态生成字段表单。先补最小实例，再回到告警、事件和工单主链继续联动。</p>
            </div>
            {createStatusMessage ? <span className="badge badge-success">{createStatusMessage}</span> : null}
          </div>
          <div className="cmdb-composer-grid">
            <div className="cmdb-form-shell">
              <div className="editor-grid">
                <label className="field">
                  <span>选择模型</span>
                  <select value={createModelId} onChange={(event) => setCreateModelId(event.target.value)}>
                    {models.map((model) => (
                      <option key={model.id} value={model.id}>{model.name}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>实例名称</span>
                  <input
                    value={createForm.name}
                    onChange={(event) => setCreateForm((current) => ({ ...current, name: event.target.value }))}
                    placeholder="例如：MES 网关应用主机 02"
                  />
                </label>
                <label className="field">
                  <span>实例编码</span>
                  <input
                    value={createForm.code}
                    onChange={(event) => setCreateForm((current) => ({ ...current, code: event.target.value }))}
                    placeholder="例如：HOST-MES-002"
                  />
                </label>
                <label className="field">
                  <span>所属组织</span>
                  <input
                    value={createForm.orgName}
                    onChange={(event) => setCreateForm((current) => ({ ...current, orgName: event.target.value }))}
                  />
                </label>
                <label className="field">
                  <span>状态</span>
                  <select value={createForm.status} onChange={(event) => setCreateForm((current) => ({ ...current, status: event.target.value }))}>
                    <option value="running">running</option>
                    <option value="warning">warning</option>
                    <option value="critical">critical</option>
                    <option value="degraded">degraded</option>
                  </select>
                </label>
                <label className="field">
                  <span>责任团队</span>
                  <input
                    value={createForm.ownerTeamName}
                    onChange={(event) => setCreateForm((current) => ({ ...current, ownerTeamName: event.target.value }))}
                  />
                </label>
              </div>
              <section>
                <h2>模型字段</h2>
                <div className="field-grid">
                  {createModelDetail?.fields.map((field) => {
                    const value = createForm.fieldValues[field.fieldKey] ?? "";
                    const updateFieldValue = (nextValue: string) =>
                      setCreateForm((current) => ({
                        ...current,
                        fieldValues: {
                          ...current.fieldValues,
                          [field.fieldKey]: nextValue,
                        },
                      }));

                    return (
                      <label className={`field${field.dataType === "json" ? " field-span-full" : ""}`} key={field.id}>
                        <span>{field.fieldName} · {field.dataType}{field.required ? " · 必填" : ""}</span>
                        {field.dataType === "enum" ? (
                          <select value={value} onChange={(event) => updateFieldValue(event.target.value)}>
                            {(field.enumOptions ?? []).map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        ) : field.dataType === "boolean" ? (
                          <select value={value || "false"} onChange={(event) => updateFieldValue(event.target.value)}>
                            <option value="false">false</option>
                            <option value="true">true</option>
                          </select>
                        ) : field.dataType === "number" ? (
                          <input
                            type="number"
                            value={value}
                            onChange={(event) => updateFieldValue(event.target.value)}
                            placeholder={field.description}
                          />
                        ) : field.dataType === "date" ? (
                          <input
                            type="date"
                            value={value}
                            onChange={(event) => updateFieldValue(event.target.value)}
                          />
                        ) : field.dataType === "datetime" ? (
                          <input
                            type="datetime-local"
                            value={value}
                            onChange={(event) => updateFieldValue(event.target.value)}
                          />
                        ) : field.dataType === "json" ? (
                          <textarea
                            rows={4}
                            value={value}
                            onChange={(event) => updateFieldValue(event.target.value)}
                            placeholder='例如：{"owner":"ops","tags":["mes","prod"]}'
                          />
                        ) : (
                          <input
                            value={value}
                            onChange={(event) => updateFieldValue(event.target.value)}
                            placeholder={field.description}
                          />
                        )}
                        <span className="field-help">
                          {field.description}
                          {field.visibility !== "visible" ? ` · ${field.visibility}` : ""}
                          {field.isArray ? " · 数组字段" : ""}
                          {field.dataType === "enum" && (field.enumOptions?.length ?? 0) > 0
                            ? ` · 可选值 ${field.enumOptions?.join(" / ")}`
                            : ""}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
              <div className="inline-actions">
                <button className="primary-button" type="button" onClick={() => void handleCreateInstance()}>
                  创建实例
                </button>
              </div>
            </div>
            <aside className="cmdb-side-column">
              <section className="panel settings-note-panel">
                <h2>当前模型说明</h2>
                {createModelDetail ? (
                  <div className="info-card-grid info-card-grid-1">
                    <article className="field-card">
                      <span className="field-label">{createModelDetail.code}</span>
                      <strong>{createModelDetail.name}</strong>
                      <span className="field-help">{createModelDetail.description}</span>
                    </article>
                    <article className="field-card">
                      <span className="field-label">字段与关系</span>
                      <strong>{createModelDetail.fieldCount} 字段 · {createModelDetail.relationCount} 关系</strong>
                      <span className="field-help">实例创建后将自动沿用该模型的字段结构和可用关系。</span>
                    </article>
                  </div>
                ) : (
                  <section className="panel-inline-tip">
                    <strong>模型加载中</strong>
                    <span>正在读取字段结构与关系定义。</span>
                  </section>
                )}
              </section>
            </aside>
          </div>
        </section>
      ) : null}

      <section className="panel incident-detail-full-span cmdb-runtime-panel">
        <div className="panel-header">
          <div>
            <h2>值班视图</h2>
            <p className="muted">同一批实例可以按风险、业务主链或模型来读，避免只剩一张大表强迫用户自己重组上下文。</p>
          </div>
        </div>
        <div className="cmdb-workbench-switch" role="tablist" aria-label="实例列表视图切换">
          <button
            className={`cmdb-workbench-mode-card${instanceListView === "risk" ? " cmdb-workbench-mode-card-active" : ""}`}
            type="button"
            onClick={() => setInstanceListView("risk")}
          >
            <span className="field-label">值班模式</span>
            <strong>风险优先</strong>
            <span className="field-help">聚焦高风险实例、活动告警和在途 Incident。</span>
          </button>
          <button
            className={`cmdb-workbench-mode-card${instanceListView === "chain" ? " cmdb-workbench-mode-card-active" : ""}`}
            type="button"
            onClick={() => setInstanceListView("chain")}
          >
            <span className="field-label">值班模式</span>
            <strong>业务主链优先</strong>
            <span className="field-help">按 MES / QMS 主链阅读业务系统、主机和数据库联动。</span>
          </button>
          <button
            className={`cmdb-workbench-mode-card${instanceListView === "model" ? " cmdb-workbench-mode-card-active" : ""}`}
            type="button"
            onClick={() => setInstanceListView("model")}
          >
            <span className="field-label">值班模式</span>
            <strong>当前模型优先</strong>
            <span className="field-help">先确定模型范围，再进入实例与模型治理入口。</span>
          </button>
        </div>
        <div className="cmdb-workbench-summary">
          {instanceListView === "risk" ? (
            <>
              <span className="badge badge-warning">{riskyResources.length} 个高优实例</span>
              <span className="badge badge-muted">{resourcesWithAlerts.length} 个实例已进入告警上下文</span>
              <span className="badge badge-muted">{resourcesWithIncidents.length} 个实例已进入 Incident</span>
            </>
          ) : null}
          {instanceListView === "chain" ? (
            <>
              <span className="badge badge-info">{chainGroupedItems.length} 条业务主链</span>
              <span className="badge badge-warning">{activeChainCount} 条链路存在风险或活动事件</span>
              <span className="badge badge-muted">优先沿业务系统 → 主机 → 数据库判断影响范围</span>
            </>
          ) : null}
          {instanceListView === "model" ? (
            <>
              <span className="badge badge-info">{selectedModelFilter === "all" ? `${modelGroupedItems.length} 个模型组` : activeModelGroup?.model.name ?? "当前模型"}</span>
              <span className="badge badge-muted">{filteredModelGroups.reduce((total, group) => total + group.instances.length, 0)} 个实例</span>
              <span className="badge badge-muted">先定模型，再看样本实例和模型治理入口</span>
            </>
          ) : null}
        </div>
        {instanceListView === "risk" ? (
          <div className="cmdb-instance-priority-grid">
            {prioritizedItems.slice(0, 6).map((item) => (
              <article className="cmdb-instance-priority-card" key={item.id}>
                <div className="inline-actions">
                  <span className={`badge ${cmdbListStatusTone[item.status] ?? "badge-info"}`}>{item.status}</span>
                  <span className={`badge ${cmdbRiskTone[item.listContext.topologyRisk] ?? "badge-info"}`}>
                    {cmdbRiskLabel[item.listContext.topologyRisk] ?? item.listContext.topologyRisk}
                  </span>
                </div>
                <strong>{item.name}</strong>
                <p>{item.modelName ?? item.resourceType} · {item.orgName} · {item.ownerTeamName}</p>
                <div className="cmdb-model-focus-metrics">
                  <span className="badge badge-muted">{item.listContext.alertCount} 条告警</span>
                  <span className="badge badge-muted">{item.listContext.incidentCount} 条 Incident</span>
                </div>
                <div className="inline-actions">
                  <Link className="ghost-button" to={`/cmdb/instances/${item.id}`}>查看实例</Link>
                  {item.modelId ? (
                    <Link className="ghost-button" to={buildCmdbModelMaintainPath(item.modelId, { tab: "relations", fromInstanceId: item.id, fromInstanceName: item.name })}>
                      回模型治理
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : null}
        {instanceListView === "chain" ? (
          <div className="cmdb-confirmation-rail">
            {chainGroupedItems.map((chain) => {
              const governance = chainGovernanceCards.find((item) => item.key === chain.key);
              const sequence = chainSequenceCards.find((item) => item.key === chain.key);
              return (
                <article className="cmdb-chain-governance-card" key={`instance-${chain.key}`}>
                  <article className="cmdb-confirmation-band">
                    <div className="cmdb-confirmation-band-head">
                      <span className="badge badge-info">{chain.label}</span>
                      <div className="inline-actions">
                        <span className={`badge ${chain.riskCount > 0 ? "badge-warning" : "badge-success"}`}>
                          {chain.riskCount > 0 ? `${chain.riskCount} 个风险实例` : "运行稳定"}
                        </span>
                        <span className="badge badge-muted">{chain.alertCount} 条告警</span>
                        <span className="badge badge-muted">{chain.incidentCount} 条 Incident</span>
                      </div>
                    </div>
                    <div className="cmdb-confirmation-sequence">
                      {sequence?.sequenceItems.map((item, index) => (
                        <Fragment key={item.key}>
                          <Link className={`cmdb-confirmation-segment cmdb-topology-pill cmdb-topology-pill-${item.tone}`} to={item.to}>
                            <div className="cmdb-path-sequence-node-head">
                              <span className={`badge ${item.stateTone}`}>{item.stateLabel}</span>
                            </div>
                            <span className="field-label">{item.detail}</span>
                            <strong>{item.title}</strong>
                            <span className="field-help">{item.hint}</span>
                          </Link>
                          {index < sequence.sequenceItems.length - 1 ? <span className="cmdb-confirmation-arrow" aria-hidden="true">→</span> : null}
                        </Fragment>
                      ))}
                    </div>
                  </article>
                  {governance?.summary ? (
                    <article className={`cmdb-chain-summary-card cmdb-chain-summary-card-${governance.summary.tone}`}>
                      <div className="cmdb-chain-summary-main">
                        <div className="cmdb-chain-governance-head">
                          <span className="field-label">{governance.summary.title}</span>
                          <span className={`badge ${governance.summary.tone === "critical" ? "badge-danger" : governance.summary.tone === "warning" || governance.summary.tone === "attention" ? "badge-warning" : "badge-success"}`}>
                            {governance.summary.statusLabel}
                          </span>
                        </div>
                        <strong>{governance.summary.headline}</strong>
                        <p>{governance.summary.summary}</p>
                      </div>
                      <div className="cmdb-chain-summary-side">
                        <div className="cmdb-chain-governance-reasons">
                          {governance.summary.reasonSummary.map((reason) => (
                            <Link className="badge badge-muted" key={reason.label} to={reason.to}>{reason.label}</Link>
                          ))}
                        </div>
                        <div className="inline-actions">
                          <Link className="ghost-button" to={governance.summary.to}>{governance.summary.actionLabel}</Link>
                        </div>
                      </div>
                    </article>
                  ) : null}
                  {governance ? (
                    <div className="cmdb-chain-governance-grid">
                      <article className={`cmdb-chain-governance-item cmdb-chain-governance-item-${governance.relation.tone}`}>
                        <div className="cmdb-chain-governance-head">
                          <span className="field-label">{governance.relation.title}</span>
                          <span className={`badge ${governance.relation.tone === "critical" ? "badge-danger" : governance.relation.tone === "warning" || governance.relation.tone === "attention" ? "badge-warning" : "badge-success"}`}>
                            {governance.relation.statusLabel}
                          </span>
                        </div>
                        <strong>{chain.label}</strong>
                        <p>{governance.relation.summary}</p>
                        <div className="cmdb-chain-governance-reasons">
                          {governance.relation.reasonSummary.map((reason) => (
                            <Link className="badge badge-muted" key={reason.label} to={reason.to}>{reason.label}</Link>
                          ))}
                        </div>
                        <Link className="ghost-button" to={governance.relation.to}>去补关系</Link>
                      </article>
                      <article className={`cmdb-chain-governance-item cmdb-chain-governance-item-${governance.field.tone}`}>
                        <div className="cmdb-chain-governance-head">
                          <span className="field-label">{governance.field.title}</span>
                          <span className={`badge ${governance.field.tone === "critical" ? "badge-danger" : governance.field.tone === "warning" || governance.field.tone === "attention" ? "badge-warning" : "badge-success"}`}>
                            {governance.field.statusLabel}
                          </span>
                        </div>
                        <strong>{chain.businessSystemName}</strong>
                        <p>{governance.field.summary}</p>
                        <div className="cmdb-chain-governance-reasons">
                          {governance.field.reasonSummary.map((reason) => (
                            <Link className="badge badge-muted" key={reason.label} to={reason.to}>{reason.label}</Link>
                          ))}
                        </div>
                        <Link className="ghost-button" to={governance.field.to}>去看字段</Link>
                      </article>
                      <article className={`cmdb-chain-governance-item cmdb-chain-governance-item-${governance.owner.tone}`}>
                        <div className="cmdb-chain-governance-head">
                          <span className="field-label">{governance.owner.title}</span>
                          <span className={`badge ${governance.owner.tone === "critical" ? "badge-danger" : governance.owner.tone === "warning" || governance.owner.tone === "attention" ? "badge-warning" : "badge-success"}`}>
                            {governance.owner.statusLabel}
                          </span>
                        </div>
                        <strong>{chain.databaseName}</strong>
                        <p>{governance.owner.summary}</p>
                        <div className="cmdb-chain-governance-reasons">
                          {governance.owner.reasonSummary.map((reason) => (
                            <Link className="badge badge-muted" key={reason.label} to={reason.to}>{reason.label}</Link>
                          ))}
                        </div>
                        <Link className="ghost-button" to={governance.owner.to}>去看责任链</Link>
                      </article>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : null}
      </section>

      <section className="panel incident-detail-full-span cmdb-runtime-panel">
        <div className="panel-header">
          <div>
            <h2>按模型看实例</h2>
            <p className="muted">先确定当前要治理哪类模型，再进入该模型下的实例与字段、关系治理入口。</p>
          </div>
        </div>
        <div className="cmdb-filter-strip" role="tablist" aria-label="按模型筛选实例">
          <button
            className={`cmdb-filter-chip${selectedModelFilter === "all" ? " cmdb-filter-chip-active" : ""}`}
            type="button"
            onClick={() => setSelectedModelFilter("all")}
          >
            全部模型
          </button>
          {models.map((model) => (
            <button
              key={model.id}
              className={`cmdb-filter-chip${selectedModelFilter === model.id ? " cmdb-filter-chip-active" : ""}`}
              type="button"
              onClick={() => setSelectedModelFilter(model.id)}
            >
              {model.name}
            </button>
          ))}
        </div>
        <div className="cmdb-workbench-summary">
          <span className="badge badge-info">
            {selectedModelFilter === "all" ? "全部模型" : activeModelGroup?.model.name ?? "当前模型"}
          </span>
          <span className="badge badge-muted">{filteredModelGroups.length} 个模型分组</span>
          <span className="badge badge-muted">
            {filteredModelGroups.reduce((total, group) => total + group.instances.length, 0)} 个实例
          </span>
          <span className="badge badge-muted">
            {filteredModelGroups.reduce((total, group) => total + group.riskCount, 0)} 个风险实例
          </span>
        </div>
        <div className="cmdb-instance-group-grid">
          {filteredModelGroups.map((group) => {
            const sampleItems = group.instances.slice(0, 3);
            const governanceTone =
              group.riskCount > 0 || group.alertCount > 0
                ? "warning"
                : group.incidentCount > 0
                  ? "attention"
                  : "stable";
            const governanceLabel =
              governanceTone === "warning"
                ? "需补关系"
                : governanceTone === "attention"
                  ? "需核字段"
                  : "运行稳定";

            return (
              <article className={`cmdb-instance-group-card cmdb-instance-group-card-${governanceTone}`} key={group.model.id}>
                <div className="panel-header">
                  <div>
                    <h2>{group.model.name}</h2>
                    <p className="muted">{group.model.description}</p>
                  </div>
                  <div className="inline-actions">
                    <span className="badge badge-info">{group.instances.length} 个实例</span>
                    <span className={`badge ${group.riskCount > 0 ? "badge-warning" : "badge-success"}`}>
                      {group.riskCount > 0 ? `${group.riskCount} 个风险实例` : "运行稳定"}
                    </span>
                  </div>
                </div>
                <div className="cmdb-model-focus-metrics">
                  <span className="badge badge-info">{group.model.code}</span>
                  <span className={`badge ${governanceTone === "warning" ? "badge-warning" : governanceTone === "attention" ? "badge-info" : "badge-success"}`}>
                    {governanceLabel}
                  </span>
                  <span className="badge badge-muted">{group.alertCount} 条告警</span>
                  <span className="badge badge-muted">{group.incidentCount} 条 Incident</span>
                </div>
                <div className="cmdb-instance-group-samples">
                  {sampleItems.map((item) => (
                    <Link className="cmdb-instance-group-sample" key={item.id} to={`/cmdb/instances/${item.id}`}>
                      <div className="cmdb-path-sequence-node-head">
                        <span className={`badge ${item.listContext.topologyRisk === "critical" || item.status === "critical" ? "badge-danger" : item.listContext.alertCount > 0 || item.listContext.incidentCount > 0 ? "badge-warning" : "badge-success"}`}>
                          {item.listContext.topologyRisk === "critical" || item.status === "critical" ? "高风险" : item.listContext.alertCount > 0 || item.listContext.incidentCount > 0 ? "需关注" : "运行稳定"}
                        </span>
                      </div>
                      <strong>{item.name}</strong>
                      <span>{item.orgName} · {item.status}</span>
                    </Link>
                  ))}
                </div>
                <div className="inline-actions">
                  <Link
                    className="ghost-button"
                    to={buildCmdbModelMaintainPath(group.model.id, { tab: "fields" })}
                  >
                    进模型字段治理
                  </Link>
                  <Link
                    className="ghost-button"
                    to={buildCmdbModelMaintainPath(group.model.id, { tab: "relations", pathGroup: "service_stack" })}
                  >
                    进模型关系治理
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="panel incident-detail-full-span cmdb-runtime-panel">
        <div className="panel-header">
          <div>
            <h2>运行态实例表</h2>
            <p className="muted">表格区承接当前视图下的运行态明细；先在上方按风险、主链或模型收口，再在这里进入实例、字段和关系治理。</p>
          </div>
        </div>
        <section className="panel-inline-tip">
          <strong>当前租户视角</strong>
          <span>{activeTenantScope.label}，当前按 {getTenantScopeSummary(activeTenantScope)} 过滤实例与上下文。</span>
        </section>
        <TableToolbar
          columnSettings={(
            <ColumnSettingsPopover
              options={cmdbColumnOptions}
              visibleKeys={cmdbVisibleColumns}
              defaultKeys={["index", "name", "model", "org", "domain", "status", "owner", "alerts", "incidents", "change", "risk", "actions"]}
              onToggle={(key, checked) => {
                setCmdbVisibleColumns((prev) =>
                  checked ? [...prev, key] : prev.filter((entry) => entry !== key || key === "actions")
                );
              }}
              onSelectAll={() => setCmdbVisibleColumns(cmdbColumnOptions.map((item) => item.key))}
              onReset={() => setCmdbVisibleColumns(["index", "name", "model", "org", "domain", "status", "owner", "alerts", "incidents", "change", "risk", "actions"])}
            />
          )}
          pageSizeValue={cmdbTablePageSize}
          onPageSizeChange={setCmdbTablePageSize}
          summary={`当前显示 ${cmdbTablePageStart}-${cmdbTablePageEnd} / ${cmdbTableItems.length} 条，第 ${cmdbTablePage} / ${cmdbTableTotalPages} 页`}
        />
        <TableShell className="cmdb-table-shell">
          <table className="data-table cmdb-runtime-table table-min-1360">
            <thead>
              <tr>
                {cmdbVisibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
                {cmdbVisibleColumns.includes("name") ? <th>资源名称</th> : null}
                {cmdbVisibleColumns.includes("model") ? <th>所属模型</th> : null}
                {cmdbVisibleColumns.includes("org") ? <th>组织</th> : null}
                {cmdbVisibleColumns.includes("domain") ? <th>资源域</th> : null}
                {cmdbVisibleColumns.includes("status") ? <th>状态</th> : null}
                {cmdbVisibleColumns.includes("owner") ? <th>责任团队</th> : null}
                {cmdbVisibleColumns.includes("alerts") ? <th>关联告警</th> : null}
                {cmdbVisibleColumns.includes("incidents") ? <th>关联 Incident</th> : null}
                {cmdbVisibleColumns.includes("change") ? <th>最近变更</th> : null}
                {cmdbVisibleColumns.includes("risk") ? <th>拓扑风险</th> : null}
                {cmdbVisibleColumns.includes("actions") ? <th className="table-compact-head">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {pagedCmdbTableItems.map((item, index) => (
                <tr key={item.id}>
                  {cmdbVisibleColumns.includes("index") ? <td className="table-index-cell">{cmdbTablePageStart + index}</td> : null}
                  {cmdbVisibleColumns.includes("name") ? (
                    <td>
                      <Link to={`/cmdb/instances/${item.id}`}>{item.name}</Link>
                    </td>
                  ) : null}
                  {cmdbVisibleColumns.includes("model") ? (
                    <td>
                      <div className="cmdb-list-cell-stack">
                        <span>{item.modelName ?? item.resourceType}</span>
                        <span>{item.resourceType}</span>
                      </div>
                    </td>
                  ) : null}
                  {cmdbVisibleColumns.includes("org") ? <td>{item.orgName}</td> : null}
                  {cmdbVisibleColumns.includes("domain") ? <td>{item.resourceDomain}</td> : null}
                  {cmdbVisibleColumns.includes("status") ? <td><span className={`badge ${cmdbListStatusTone[item.status] ?? "badge-info"}`}>{item.status}</span></td> : null}
                  {cmdbVisibleColumns.includes("owner") ? <td>{item.ownerTeamName}</td> : null}
                  {cmdbVisibleColumns.includes("alerts") ? (
                    <td>
                      {item.listContext.alertCount > 0 ? (
                        <div className="cmdb-list-cell-stack">
                          <span>{item.listContext.alertCount} 条</span>
                          {item.listContext.primaryAlertId ? (
                            <Link to={`/alerts/${item.listContext.primaryAlertId}`}>
                              {item.listContext.primaryAlertTitle ?? item.listContext.primaryAlertId}
                            </Link>
                          ) : null}
                        </div>
                      ) : "无"}
                    </td>
                  ) : null}
                  {cmdbVisibleColumns.includes("incidents") ? (
                    <td>
                      {item.listContext.incidentCount > 0 ? (
                        <div className="cmdb-list-cell-stack">
                          <span>{item.listContext.incidentCount} 条</span>
                          {item.listContext.primaryIncidentId ? (
                            <Link to={`/incidents/${item.listContext.primaryIncidentId}`}>
                              {item.listContext.primaryIncidentTitle ?? item.listContext.primaryIncidentId}
                            </Link>
                          ) : null}
                        </div>
                      ) : "无"}
                    </td>
                  ) : null}
                  {cmdbVisibleColumns.includes("change") ? (
                    <td>
                      {item.listContext.latestChange ? (
                        <div className="cmdb-list-cell-stack">
                          <span className={`badge ${cmdbRiskTone[item.listContext.latestChange.riskLevel] ?? "badge-info"}`}>
                            {cmdbRiskLabel[item.listContext.latestChange.riskLevel] ?? item.listContext.latestChange.riskLevel}
                          </span>
                          <span>{item.listContext.latestChange.title}</span>
                          <span>{item.listContext.latestChange.happenedAt} · {item.listContext.latestChange.owner}</span>
                        </div>
                      ) : "无高风险变更"}
                    </td>
                  ) : null}
                  {cmdbVisibleColumns.includes("risk") ? (
                    <td>
                      <div className="cmdb-list-cell-stack">
                        <span className={`badge ${cmdbRiskTone[item.listContext.topologyRisk] ?? "badge-info"}`}>
                          {cmdbRiskLabel[item.listContext.topologyRisk] ?? item.listContext.topologyRisk}
                        </span>
                        <span>{item.listContext.topologyHint}</span>
                      </div>
                    </td>
                  ) : null}
                  {cmdbVisibleColumns.includes("actions") ? (
                    <td className="table-compact-cell">
                      <div className="table-row-actions cmdb-table-actions cmdb-table-actions-nowrap">
                        <Link className="ghost-button" to={`/cmdb/instances/${item.id}`}>
                          查看实例
                        </Link>
                        {item.modelId ? (
                          <Link
                            className="ghost-button"
                            to={buildCmdbModelMaintainPath(item.modelId, {
                              tab: "fields",
                              fromInstanceId: item.id,
                              fromInstanceName: item.name,
                            })}
                          >
                            字段治理
                          </Link>
                        ) : null}
                        {item.modelId ? (
                          <Link
                            className="ghost-button"
                            to={buildCmdbModelMaintainPath(item.modelId, {
                              tab: "relations",
                              pathGroup: "service_stack",
                              fromInstanceId: item.id,
                              fromInstanceName: item.name,
                            })}
                          >
                            关系治理
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
              {cmdbTableItems.length === 0 ? (
                <tr>
                  <td colSpan={cmdbVisibleColumns.length}>
                    <div className="panel-inline-tip">
                      <strong>当前模型筛选下暂无实例</strong>
                      <span>可以切回全部模型，或先创建该模型的实例再继续治理。</span>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </TableShell>
        <TablePagination
          summary={`显示 ${cmdbTablePageStart}-${cmdbTablePageEnd} / ${cmdbTableItems.length}`}
          onPrevious={() => setCmdbTablePage((prev) => Math.max(1, prev - 1))}
          onNext={() => setCmdbTablePage((prev) => Math.min(cmdbTableTotalPages, prev + 1))}
          previousDisabled={cmdbTablePage === 1}
          nextDisabled={cmdbTablePage === cmdbTableTotalPages}
        />
      </section>
    </div>
  );
};

const CmdbModelStudioPage = () => {
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; message: string } | null>(null);
  const [createModelPanelOpen, setCreateModelPanelOpen] = useState(false);
  const [models, setModels] = useState<CmdbModelSummary[]>([]);
  const [modelDraft, setModelDraft] = useState<CmdbModelDraft>({
    name: "MES 应用服务模型",
    code: "mes_app_service",
    resourceDomain: "service",
    description: "用于承接应用服务、运行节点和责任边界的轻量模型。",
  });

  useEffect(() => {
    void fetchCmdbModels().then(setModels);
  }, []);

  const handleCreateModel = async () => {
    try {
      const created = await createCmdbModelRequest(modelDraft);
      const items = await fetchCmdbModels();
      setModels(items);
      setFeedback({ tone: "success", message: `已创建模型 ${created.name} · ${created.code}` });
      setCreateModelPanelOpen(false);
      navigate(`/cmdb/models/${created.id}`);
    } catch (error) {
      setFeedback({ tone: "error", message: error instanceof Error ? error.message : "模型创建失败" });
    }
  };

  const registryCards =
    models.length > 0
      ? models
      : cmdbModelDraftCards.map((item, index) => ({
          id: `fallback-model-${index}`,
          code: item.title,
          name: item.title,
          resourceDomain: "service" as const,
          description: item.detail,
          instanceCount: 0,
          fieldCount: 0,
          relationCount: 0,
          status: "draft" as const,
        }));
  const sortedRegistryCards = [...registryCards].sort(
    (left, right) =>
      right.instanceCount + right.fieldCount + right.relationCount - (left.instanceCount + left.fieldCount + left.relationCount),
  );

  return (
    <div className="page-grid page-grid-wide">
      <section className="panel panel-highlight incident-detail-full-span cmdb-workbench-hero">
        <div className="panel-header">
          <div>
            <h2>模型目录</h2>
            <p className="muted">这里是模型浏览与创建入口；字段、关系和路径治理统一进入单模型维护页处理。</p>
          </div>
          <div className="inline-actions">
            {feedback ? <span className={`badge ${feedback.tone === "success" ? "badge-success" : "badge-danger"}`}>{feedback.message}</span> : null}
            <button className="primary-button" type="button" onClick={() => setCreateModelPanelOpen(true)}>新建模型</button>
          </div>
        </div>
        <article className="cmdb-hero-copy cmdb-hero-copy-wide">
          <span className="field-label">Model Catalog</span>
          <h3>先选模型，再进入模型维护；目录页不再承接具体定义工作面</h3>
          <p>模型目录只承担三件事：查看已有模型、创建新模型、进入单模型维护。真正的字段治理、关系治理和路径骨架维护，统一放到模型维护页里完成。</p>
        </article>
      </section>

      <section className="panel incident-detail-full-span cmdb-runtime-panel">
        <div className="panel-header">
          <div>
            <h2>模型目录</h2>
            <p className="muted">目录页只承接“浏览模型”和“进入维护”。创建模型、维护字段和关系都不再和列表小卡混在一起。</p>
          </div>
        </div>
        <article className="cmdb-model-catalog-lead">
          <div className="cmdb-model-catalog-lead-main">
            <span className="field-label">Catalog Entry</span>
            <strong>MODEL DRIVEN CMDB</strong>
            <p>先在这里确认当前有哪些模型，再进入单模型维护页继续做概览、字段和关系治理。目录页不再承接具体结构编辑工作面。</p>
          </div>
          <div className="cmdb-model-catalog-lead-side">
            <span className="badge badge-info">{sortedRegistryCards.length} 个模型</span>
            <span className="badge badge-muted">{sortedRegistryCards.reduce((total, item) => total + item.instanceCount, 0)} 个实例</span>
            <div className="inline-actions">
              <button className="primary-button" type="button" onClick={() => setCreateModelPanelOpen(true)}>新建模型</button>
              <Link className="ghost-button" to="/cmdb/instances">查看实例</Link>
            </div>
          </div>
        </article>
        <div className="info-card-grid info-card-grid-3 cmdb-compact-grid">
          {sortedRegistryCards.map((item) => (
            <article className="help-support-card cmdb-model-directory-card" key={item.id}>
              <strong>{item.name}</strong>
              <p>{item.description}</p>
              <div className="field-help">{item.code} · {item.resourceDomain}</div>
              <div className="field-help">{item.fieldCount} 字段 · {item.relationCount} 关系 · {item.instanceCount} 实例</div>
              <div className="inline-actions">
                {models.some((model) => model.id === item.id) ? (
                  <>
                    <Link className="ghost-button" to={`/cmdb/models/${item.id}`}>进入维护</Link>
                    <Link className="ghost-button" to="/cmdb/instances">查看实例</Link>
                  </>
                ) : (
                  <span className="badge badge-muted">演示占位模型</span>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
      {createModelPanelOpen ? (
        <div className="rule-editor-overlay" role="dialog" aria-modal="true" aria-labelledby="cmdb-create-model-title">
          <button
            type="button"
            className="rule-editor-backdrop"
            aria-label="关闭新建模型面板"
            onClick={() => setCreateModelPanelOpen(false)}
          />
          <section className="panel rule-editor-panel cmdb-editor-panel">
            <div className="panel-header">
              <div>
                <h2 id="cmdb-create-model-title">新建模型</h2>
                <p className="muted">这里只录入模型基础信息。创建成功后直接进入模型维护页，再继续做字段治理和关系治理。</p>
              </div>
              <button className="ghost-button" type="button" onClick={() => setCreateModelPanelOpen(false)}>关闭</button>
            </div>
            <div className="editor-grid">
              <label className="field">
                <span>模型名称</span>
                <input
                  value={modelDraft.name}
                  onChange={(event) => setModelDraft((current) => ({ ...current, name: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>模型编码</span>
                <input
                  value={modelDraft.code}
                  onChange={(event) => setModelDraft((current) => ({ ...current, code: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>主资源域</span>
                <select
                  value={modelDraft.resourceDomain}
                  onChange={(event) =>
                    setModelDraft((current) => ({
                      ...current,
                      resourceDomain: event.target.value as CmdbModelDraft["resourceDomain"],
                    }))
                  }
                >
                  <option value="mes">mes</option>
                  <option value="service">service</option>
                  <option value="database">database</option>
                  <option value="network">network</option>
                  <option value="ot_device">ot_device</option>
                  <option value="shared_platform">shared_platform</option>
                </select>
              </label>
              <label className="field field-span-full">
                <span>模型说明</span>
                <input
                  value={modelDraft.description}
                  onChange={(event) => setModelDraft((current) => ({ ...current, description: event.target.value }))}
                />
              </label>
            </div>
            <div className="inline-actions">
              <button className="primary-button" type="button" onClick={() => void handleCreateModel()}>
                创建并进入模型维护
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
};

const CmdbModelDetailPage = () => {
  const { id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { openConfirm, confirmDialog } = useConfirmDialog();
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; message: string } | null>(null);
  const [models, setModels] = useState<CmdbModelSummary[]>([]);
  const [activeModelDetail, setActiveModelDetail] = useState<CmdbModelDetail | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "fields" | "relations">("overview");
  const [editorPanel, setEditorPanel] = useState<null | "field" | "relation" | "types">(null);
  const [fieldPanelMode, setFieldPanelMode] = useState<"create" | "edit" | "view">("create");
  const [editingFieldId, setEditingFieldId] = useState("");
  const [editingRelationId, setEditingRelationId] = useState("");
  const [focusedModelRelationId, setFocusedModelRelationId] = useState<string | null>(null);
  const [fieldTableColumns, setFieldTableColumns] = useState({
    index: true,
    field: true,
    type: true,
    required: true,
    uniqueKey: true,
    visibility: true,
    description: true,
  });
  const [fieldView, setFieldView] = useState<"all" | "required" | "controlled" | "enum">("all");
  const [relationPathFilter, setRelationPathFilter] = useState("all");
  const [modelDraft, setModelDraft] = useState<CmdbModelDraft>({
    name: "MES 应用服务模型",
    code: "mes_app_service",
    resourceDomain: "service",
    description: "用于承接应用服务、运行节点和责任边界的轻量模型。",
  });
  const [fieldDraft, setFieldDraft] = useState<CmdbModelFieldDraft>({
    fieldKey: "serviceCode",
    fieldName: "服务编码",
    dataType: "string",
    required: true,
    uniqueKey: false,
    isArray: false,
    visibility: "visible",
    description: "用于补充当前模型的业务字段。",
    enumOptions: [],
  });
  const [relationDraft, setRelationDraft] = useState<CmdbModelRelationDraft>({
    relationKey: "depends_on",
    relationName: "依赖下游",
    toModelId: "cmdb-model-db",
    cardinality: "one_to_many",
    pathGroup: "service_stack",
    description: "用于补充当前模型到目标模型的主链依赖关系。",
  });
  const resolveModelStage = (model: CmdbModelSummary | CmdbModelDetail | null) => {
    if (!model) {
      return "other" as const;
    }
    const text = `${model.name} ${model.code} ${model.resourceDomain}`.toLowerCase();
    if (text.includes("business_system") || text.includes("业务系统") || text.includes("biz")) {
      return "business" as const;
    }
    if (text.includes("database") || text.includes("数据库")) {
      return "database" as const;
    }
    if (text.includes("host") || text.includes("主机") || text.includes("service")) {
      return "host" as const;
    }
    return "other" as const;
  };

  const refreshModels = async () => {
    const items = await fetchCmdbModels();
    setModels(items);
  };

  const refreshActiveModel = async (modelId: string) => {
    const detail = await fetchCmdbModelDetail(modelId);
    setActiveModelDetail(detail);
    return detail;
  };

  useEffect(() => {
    void refreshModels();
  }, []);

  useEffect(() => {
    if (!id) {
      return;
    }
    void refreshActiveModel(id);
  }, [id]);

  useEffect(() => {
    if (!activeModelDetail) {
      return;
    }

    setModelDraft({
      name: activeModelDetail.name,
      code: activeModelDetail.code,
      resourceDomain: activeModelDetail.resourceDomain,
      description: activeModelDetail.description,
    });

    const defaultTargetModelId = models.find((item) => item.id !== activeModelDetail.id)?.id ?? "";
    setRelationDraft((current) => ({
      ...current,
      toModelId:
        current.toModelId && current.toModelId !== activeModelDetail.id
          ? current.toModelId
          : defaultTargetModelId,
    }));
  }, [activeModelDetail, models]);

  useEffect(() => {
    if (!activeModelDetail) {
      return;
    }

    const searchParams = new URLSearchParams(location.search);
    const requestedTab = searchParams.get("tab");
    const requestedPathGroup = searchParams.get("pathGroup");
    const requestedRelationKey = searchParams.get("relationKey");

    if (requestedTab === "overview" || requestedTab === "fields" || requestedTab === "relations") {
      setActiveTab(requestedTab);
    }

    if (requestedPathGroup) {
      setRelationPathFilter(requestedPathGroup);
    }

    if (requestedRelationKey) {
      const matchedRelation = activeModelDetail.outboundRelations.find((relation) => relation.relationKey === requestedRelationKey);
      if (matchedRelation) {
        setActiveTab("relations");
        setRelationPathFilter(matchedRelation.pathGroup || requestedPathGroup || "all");
        setFocusedModelRelationId(matchedRelation.id);
      }
    } else {
      setFocusedModelRelationId(null);
    }
  }, [activeModelDetail, location.search]);

  const handleStartEditField = (field: CmdbModelDetail["fields"][number]) => {
    setEditingFieldId(field.id);
    setFieldPanelMode("edit");
    setEditorPanel("field");
    setFieldDraft({
      fieldKey: field.fieldKey,
      fieldName: field.fieldName,
      dataType: field.dataType,
      required: field.required,
      uniqueKey: field.uniqueKey,
      isArray: field.isArray,
      visibility: field.visibility,
      description: field.description,
      enumOptions: field.enumOptions ?? [],
    });
  };

  const handleViewField = (field: CmdbModelDetail["fields"][number]) => {
    setEditingFieldId(field.id);
    setFieldPanelMode("view");
    setEditorPanel("field");
    setFieldDraft({
      fieldKey: field.fieldKey,
      fieldName: field.fieldName,
      dataType: field.dataType,
      required: field.required,
      uniqueKey: field.uniqueKey,
      isArray: field.isArray,
      visibility: field.visibility,
      description: field.description,
      enumOptions: field.enumOptions ?? [],
    });
  };

  const handleStartEditRelation = (relation: CmdbModelDetail["outboundRelations"][number]) => {
    setEditingRelationId(relation.id);
    setEditorPanel("relation");
    setRelationDraft({
      relationKey: relation.relationKey,
      relationName: relation.relationName,
      toModelId: relation.toModelId,
      cardinality: relation.cardinality,
      pathGroup: relation.pathGroup,
      description: relation.description,
    });
  };

  const handleUpdateModel = async () => {
    if (!activeModelDetail) {
      return;
    }

    try {
      const updated = await updateCmdbModelRequest(activeModelDetail.id, modelDraft);
      setActiveModelDetail(updated);
      await refreshModels();
      setFeedback({ tone: "success", message: `已更新模型 ${updated.name} · ${updated.code}` });
    } catch (error) {
      setFeedback({ tone: "error", message: error instanceof Error ? error.message : "模型更新失败" });
    }
  };

  const handleDeleteModel = async () => {
    if (!activeModelDetail) {
      return;
    }

    try {
      const updated = await deleteCmdbModelRequest(activeModelDetail.id);
      setModels(updated);
      const nextModel = updated[0] ?? null;
      setFeedback({ tone: "success", message: `已移除模型 ${activeModelDetail.name}` });
      if (nextModel) {
        navigate(`/cmdb/models/${nextModel.id}`, { replace: true });
        return;
      }
      setActiveModelDetail(null);
      navigate("/cmdb/models", { replace: true });
    } catch (error) {
      setFeedback({ tone: "error", message: error instanceof Error ? error.message : "模型删除失败" });
    }
  };

  const handleCreateField = async () => {
    if (!activeModelDetail) {
      return;
    }

    try {
      const updated = await createCmdbModelFieldRequest(activeModelDetail.id, fieldDraft);
      setActiveModelDetail(updated);
      await refreshModels();
      setFeedback({ tone: "success", message: `已新增字段 ${fieldDraft.fieldName}` });
      closeEditorPanel();
    } catch (error) {
      setFeedback({ tone: "error", message: error instanceof Error ? error.message : "模型字段创建失败" });
    }
  };

  const handleUpdateField = async () => {
    if (!activeModelDetail || !editingFieldId) {
      return;
    }

    try {
      const updated = await updateCmdbModelFieldRequest(activeModelDetail.id, editingFieldId, fieldDraft);
      setActiveModelDetail(updated);
      await refreshModels();
      setFeedback({ tone: "success", message: `已更新字段 ${fieldDraft.fieldName}` });
      closeEditorPanel();
    } catch (error) {
      setFeedback({ tone: "error", message: error instanceof Error ? error.message : "模型字段更新失败" });
    }
  };

  const handleDeleteField = async (fieldId: string, fieldLabel: string) => {
    if (!activeModelDetail) {
      return;
    }

    try {
      const updated = await deleteCmdbModelFieldRequest(activeModelDetail.id, fieldId);
      setActiveModelDetail(updated);
      await refreshModels();
      setFeedback({ tone: "success", message: `已移除字段 ${fieldLabel}` });
      if (editingFieldId === fieldId) {
        closeEditorPanel();
      }
    } catch (error) {
      setFeedback({ tone: "error", message: error instanceof Error ? error.message : "模型字段删除失败" });
    }
  };

  const handleCreateRelation = async () => {
    if (!activeModelDetail) {
      return;
    }

    try {
      const updated = await createCmdbModelRelationRequest(activeModelDetail.id, relationDraft);
      setActiveModelDetail(updated);
      await refreshModels();
      setFeedback({ tone: "success", message: `已新增关系 ${relationDraft.relationName}` });
      closeEditorPanel();
    } catch (error) {
      setFeedback({ tone: "error", message: error instanceof Error ? error.message : "模型关系创建失败" });
    }
  };

  const handleUpdateRelation = async () => {
    if (!activeModelDetail || !editingRelationId) {
      return;
    }

    try {
      const updated = await updateCmdbModelRelationRequest(activeModelDetail.id, editingRelationId, relationDraft);
      setActiveModelDetail(updated);
      await refreshModels();
      setFeedback({ tone: "success", message: `已更新关系 ${relationDraft.relationName}` });
      closeEditorPanel();
    } catch (error) {
      setFeedback({ tone: "error", message: error instanceof Error ? error.message : "模型关系更新失败" });
    }
  };

  const handleDeleteRelation = async (relationId: string, relationLabel: string) => {
    if (!activeModelDetail) {
      return;
    }

    try {
      const updated = await deleteCmdbModelRelationRequest(activeModelDetail.id, relationId);
      setActiveModelDetail(updated);
      await refreshModels();
      setFeedback({ tone: "success", message: `已移除关系 ${relationLabel}` });
      if (editingRelationId === relationId) {
        closeEditorPanel();
      }
    } catch (error) {
      setFeedback({ tone: "error", message: error instanceof Error ? error.message : "模型关系删除失败" });
    }
  };

  const selectedModelPathGroups = Array.from(
    new Set(
      [
        ...(activeModelDetail?.outboundRelations.map((relation) => relation.pathGroup) ?? []),
        ...(activeModelDetail?.inboundRelations.map((relation) => relation.pathGroup) ?? []),
      ].filter(Boolean),
    ),
  );
  const maskedOrHiddenFieldCount = activeModelDetail?.fields.filter((field) => field.visibility !== "visible").length ?? 0;
  const enumFieldCount = activeModelDetail?.fields.filter((field) => field.dataType === "enum").length ?? 0;
  const openFieldEditor = () => {
    setEditingFieldId("");
    setFieldPanelMode("create");
    setEditorPanel("field");
  };
  const openRelationEditor = () => {
    setEditingRelationId("");
    setEditorPanel("relation");
  };
  const closeEditorPanel = () => {
    setEditorPanel(null);
    setFieldPanelMode("create");
    setEditingFieldId("");
    setEditingRelationId("");
  };

  const editorPanelTitle =
    editorPanel === "field"
      ? fieldPanelMode === "view"
        ? "查看模型字段"
        : fieldPanelMode === "edit"
          ? "编辑模型字段"
          : "新增模型字段"
      : editorPanel === "relation"
        ? editingRelationId
          ? "编辑模型关系"
          : "新增模型关系"
        : "字段类型";
  const editorPanelSummary =
    editorPanel === "field"
      ? fieldPanelMode === "view"
        ? "字段查看以只读方式打开，避免主页面长时间堆叠字段说明。"
        : "字段编辑仅在需要时打开，主页面优先用于查看当前模型结构和治理状态。"
      : editorPanel === "relation"
        ? "关系编辑仅在需要时打开，主页面优先用于查看路径骨架和关系分布。"
        : "字段类型作为字段建模参考说明，不再和模型结构页长期同屏。";
  const activeModelName = activeModelDetail?.name ?? "模型维护";
  const activeModelCode = activeModelDetail?.code ?? "--";
  const activeModelSummary = models.find((item) => item.id === activeModelDetail?.id) ?? null;
  const activeModelStage = resolveModelStage(activeModelDetail ?? activeModelSummary);
  const relationTargetOptions = models.filter((item) => item.id !== activeModelDetail?.id);
  const businessStageModel = models.find((item) => resolveModelStage(item) === "business") ?? null;
  const hostStageModel = models.find((item) => resolveModelStage(item) === "host") ?? null;
  const databaseStageModel = models.find((item) => resolveModelStage(item) === "database") ?? null;
  const modelChainSegments = [
    { key: "business", label: "业务系统", model: businessStageModel },
    { key: "host", label: "主机 / 服务", model: hostStageModel },
    { key: "database", label: "数据库", model: databaseStageModel },
  ] as const;
  const peerModelCards = models.filter((item) => item.id !== activeModelDetail?.id).slice(0, 4);
  const outboundPathGroups = Array.from(new Set(activeModelDetail?.outboundRelations.map((relation) => relation.pathGroup) ?? []));
  const inboundPathGroups = Array.from(new Set(activeModelDetail?.inboundRelations.map((relation) => relation.pathGroup) ?? []));
  const relationPathOptions = Array.from(new Set([...outboundPathGroups, ...inboundPathGroups].filter(Boolean)));
  const filteredFields =
    activeModelDetail?.fields.filter((field) => {
      if (fieldView === "required") {
        return field.required;
      }
      if (fieldView === "controlled") {
        return field.visibility !== "visible";
      }
      if (fieldView === "enum") {
        return field.dataType === "enum";
      }
      return true;
    }) ?? [];
  const {
    page: fieldTablePage,
    setPage: setFieldTablePage,
    pageSize: fieldTablePageSize,
    setPageSize: setFieldTablePageSize,
    totalPages: fieldTableTotalPages,
    pagedItems: pagedFields,
    pageStart: fieldTablePageStart,
    pageEnd: fieldTablePageEnd,
  } = useTablePagination({
    items: filteredFields,
    resetDeps: [fieldView, activeModelDetail?.id],
  });
  const filteredOutboundRelations =
    activeModelDetail?.outboundRelations.filter((relation) => relationPathFilter === "all" || relation.pathGroup === relationPathFilter) ?? [];
  const filteredInboundRelations =
    activeModelDetail?.inboundRelations.filter((relation) => relationPathFilter === "all" || relation.pathGroup === relationPathFilter) ?? [];
  const maintenanceCards = [
    {
      key: "overview",
      label: "概览治理",
      value: `${activeModelDetail?.fieldCount ?? 0} 字段 / ${activeModelDetail?.relationCount ?? 0} 关系`,
      detail: "先确认模型名称、资源域、路径组和结构口径。",
      actionLabel: "查看概览",
      action: () => setActiveTab("overview"),
    },
    {
      key: "fields",
      label: "字段治理",
      value: `${activeModelDetail?.fields.length ?? 0} 个字段`,
      detail: "收紧必填、唯一、枚举与字段可见性定义。",
      actionLabel: "维护字段",
      action: () => setActiveTab("fields"),
    },
    {
      key: "relations",
      label: "关系治理",
      value: `${activeModelDetail?.outboundRelations.length ?? 0} 出边 / ${activeModelDetail?.inboundRelations.length ?? 0} 入边`,
      detail: "按路径组维护默认主链和上游约束。",
      actionLabel: "维护关系",
      action: () => setActiveTab("relations"),
    },
  ] as const;
  const recommendedUpstreamModel =
    activeModelStage === "host"
      ? businessStageModel
      : activeModelStage === "database"
        ? hostStageModel
        : null;
  const recommendedDownstreamModel =
    activeModelStage === "business"
      ? hostStageModel
      : activeModelStage === "host"
        ? databaseStageModel
        : null;
  const recommendedRelationPreset =
    activeModelStage === "business"
      ? { relationKey: "contains_service", relationName: "包含应用服务", pathGroup: "service_stack" }
      : activeModelStage === "host"
        ? { relationKey: "depends_on", relationName: "依赖数据库", pathGroup: "service_stack" }
        : activeModelStage === "database"
          ? { relationKey: "supports", relationName: "支撑业务系统", pathGroup: "service_stack" }
          : null;
  const activeChainHints = cmdbConfirmationChains.map((chain) => {
    if (activeModelStage === "business") {
      return { key: chain.key, label: chain.label, focus: chain.businessSystemName, hint: chain.businessHint };
    }
    if (activeModelStage === "host") {
      return { key: chain.key, label: chain.label, focus: chain.hostName, hint: chain.hostHint };
    }
    if (activeModelStage === "database") {
      return { key: chain.key, label: chain.label, focus: chain.databaseName, hint: chain.databaseHint };
    }
    return { key: chain.key, label: chain.label, focus: chain.businessSystemName, hint: chain.businessHint };
  });
  const modelContextSearchParams = new URLSearchParams(location.search);
  const fromInstanceId = modelContextSearchParams.get("fromInstance") || "";
  const fromInstanceName = modelContextSearchParams.get("fromInstanceName") || "";

  return (
    <div className="page-grid page-grid-wide cmdb-maintain-shell">
      {confirmDialog}
      <section className="panel panel-highlight incident-detail-full-span cmdb-workbench-hero cmdb-maintain-header">
        <div className="panel-header">
          <div>
            <h2>{activeModelName}</h2>
            <p className="muted">这里是单模型维护页，只处理当前模型的概览、字段和关系；模型选择和新建入口统一回到模型目录页。</p>
          </div>
          <div className="inline-actions">
            {feedback ? <span className={`badge ${feedback.tone === "success" ? "badge-success" : "badge-danger"}`}>{feedback.message}</span> : null}
            <Link className="ghost-button" to="/cmdb/models">回模型目录</Link>
            <Link className="ghost-button" to="/cmdb/instances">查看实例</Link>
            <button className="ghost-button" type="button" onClick={() => setEditorPanel("types")}>字段类型参考</button>
          </div>
        </div>
        <article className="cmdb-hero-copy cmdb-hero-copy-wide">
          <span className="field-label">Model Maintenance</span>
          <h3>单模型维护只保留结构治理，不再把模型目录和编辑表单混在同一页</h3>
          <p>当前页面围绕一个模型展开，优先处理模型基础信息、字段结构、关系骨架和默认路径组。这样实例层就能只专注具体对象和绑定关系，而不是再回头改结构。</p>
        </article>
        <article className="cmdb-focus-band">
          <div className="cmdb-focus-band-main">
            <span className="field-label">当前模型</span>
            <strong>{activeModelName}</strong>
            <p>
              {activeModelDetail
                ? `${activeModelDetail.description} 当前优先维护字段结构、主路径分组和模型关系，再让实例层只做具体绑定。`
                : "正在加载模型详情。"}
            </p>
            <div className="cmdb-model-focus-metrics">
              <span className="badge badge-info">{activeModelCode}</span>
              <span className="badge badge-success">{activeModelDetail?.status ?? activeModelSummary?.status ?? "draft"}</span>
              <span className="badge badge-info">{activeModelDetail?.resourceDomain ?? activeModelSummary?.resourceDomain ?? "service"}</span>
              <span className="badge badge-muted">{activeModelDetail?.instanceCount ?? activeModelSummary?.instanceCount ?? 0} 个实例</span>
            </div>
          </div>
          <div className="cmdb-focus-band-side">
            <article className="cmdb-model-focus-card">
              <span className="field-label">路径骨架</span>
              <strong>{selectedModelPathGroups.length > 0 ? `${selectedModelPathGroups.length} 条默认路径组` : "待配置默认路径组"}</strong>
              <p>{selectedModelPathGroups.length > 0 ? selectedModelPathGroups.join(" / ") : "建议至少保留一个业务主链路径组，避免实例页只剩无序关系。"}</p>
            </article>
            <article className="cmdb-model-focus-card">
              <span className="field-label">结构治理</span>
              <strong>{maskedOrHiddenFieldCount} 个受控字段 · {enumFieldCount} 个枚举字段</strong>
              <p>字段定义不只是录入模板，也决定后续字段授权、筛选行为和实例阅读方式。</p>
            </article>
          </div>
        </article>
        <section className="cmdb-model-switch-band">
          <div className="panel-header">
            <div>
              <h2>模型主链</h2>
              <p className="muted">在模型层直接对照业务系统、主机、数据库三段标准主链，避免只在实例页才看到链路。</p>
            </div>
          </div>
          <div className="cmdb-model-switch-row">
            {modelChainSegments.map((segment, index) => {
              const isActive = segment.model?.id === activeModelDetail?.id;
              return (
                <Fragment key={segment.key}>
                  <button
                    className={`cmdb-model-switch-chip${isActive ? " cmdb-model-switch-chip-active" : ""}`}
                    type="button"
                    disabled={!segment.model}
                    onClick={() => {
                      if (segment.model) {
                        navigate(`/cmdb/models/${segment.model.id}`);
                      }
                    }}
                  >
                    <span className="field-label">{segment.label}</span>
                    <strong>{segment.model?.name ?? "待补模型"}</strong>
                    <span className="field-help">{segment.model ? `${segment.model.fieldCount} 字段 · ${segment.model.relationCount} 关系` : "当前暂无对应模型"}</span>
                  </button>
                  {index < modelChainSegments.length - 1 ? <span className="cmdb-model-switch-arrow" aria-hidden="true">→</span> : null}
                </Fragment>
              );
            })}
          </div>
          {peerModelCards.length > 0 ? (
            <div className="cmdb-model-peer-row">
              {peerModelCards.map((item) => (
                <button
                  className="cmdb-model-peer-card"
                  key={item.id}
                  type="button"
                  onClick={() => navigate(`/cmdb/models/${item.id}`)}
                >
                  <span className="field-label">{item.resourceDomain}</span>
                  <strong>{item.name}</strong>
                  <span className="field-help">{item.code}</span>
                </button>
              ))}
            </div>
          ) : null}
        </section>
      </section>

      <FlowSequenceCard steps={cmdbModelFlowSteps} activeTone="cmdb" className="cmdb-sequence-panel" />

      <section className="panel incident-detail-full-span cmdb-runtime-panel">
        {fromInstanceId ? (
          <section className="panel-inline-tip">
            <strong>来自实例回跳</strong>
            <span>{`${fromInstanceName || fromInstanceId} 正在回看当前模型的关系定义和约束。`}</span>
          </section>
        ) : null}
        <div className="cmdb-maintain-tab-strip" role="tablist" aria-label="模型维护视图">
          <button
            className={`cmdb-maintain-tab${activeTab === "overview" ? " cmdb-maintain-tab-active" : ""}`}
            type="button"
            onClick={() => setActiveTab("overview")}
          >
            概览
          </button>
          <button
            className={`cmdb-maintain-tab${activeTab === "fields" ? " cmdb-maintain-tab-active" : ""}`}
            type="button"
            onClick={() => setActiveTab("fields")}
          >
            字段
          </button>
          <button
            className={`cmdb-maintain-tab${activeTab === "relations" ? " cmdb-maintain-tab-active" : ""}`}
            type="button"
            onClick={() => setActiveTab("relations")}
          >
            关系
          </button>
        </div>
        {!activeModelDetail ? (
          <section className="panel-inline-tip">
            <strong>模型加载中</strong>
            <span>正在获取当前模型的字段结构和关系定义。</span>
          </section>
        ) : null}
        {activeModelDetail && activeTab === "overview" ? (
          <div className="cmdb-runtime-stack">
            <section className="panel settings-primary-panel">
              <div className="panel-header">
                <div>
                  <h2>模型概览</h2>
                  <p className="muted">这里维护当前模型的基础信息和结构摘要，不再承担跨模型切换。</p>
                </div>
              </div>
              <div className="cmdb-maintain-entry-grid">
                {maintenanceCards.map((item) => (
                  <article className="cmdb-maintain-entry-card" key={item.key}>
                    <span className="field-label">{item.label}</span>
                    <strong>{item.value}</strong>
                    <p>{item.detail}</p>
                    <button className="ghost-button" type="button" onClick={item.action}>
                      {item.actionLabel}
                    </button>
                  </article>
                ))}
              </div>
              <div className="cmdb-form-shell">
                <div className="editor-grid">
                  <label className="field">
                    <span>模型名称</span>
                    <input
                      value={modelDraft.name}
                      onChange={(event) => setModelDraft((current) => ({ ...current, name: event.target.value }))}
                    />
                  </label>
                  <label className="field">
                    <span>模型编码</span>
                    <input
                      value={modelDraft.code}
                      onChange={(event) => setModelDraft((current) => ({ ...current, code: event.target.value }))}
                    />
                  </label>
                  <label className="field">
                    <span>主资源域</span>
                    <select
                      value={modelDraft.resourceDomain}
                      onChange={(event) =>
                        setModelDraft((current) => ({
                          ...current,
                          resourceDomain: event.target.value as CmdbModelDraft["resourceDomain"],
                        }))
                      }
                    >
                      <option value="mes">mes</option>
                      <option value="service">service</option>
                      <option value="database">database</option>
                      <option value="network">network</option>
                      <option value="ot_device">ot_device</option>
                      <option value="shared_platform">shared_platform</option>
                    </select>
                  </label>
                  <label className="field field-span-full">
                    <span>模型说明</span>
                    <input
                      value={modelDraft.description}
                      onChange={(event) => setModelDraft((current) => ({ ...current, description: event.target.value }))}
                    />
                  </label>
                </div>
                <div className="inline-actions">
                  <button className="primary-button" type="button" onClick={() => void handleUpdateModel()}>
                    保存当前模型
                  </button>
                </div>
              </div>
            </section>

            <section className="panel settings-note-panel">
              <div className="panel-header">
                <div>
                  <h2>结构摘要</h2>
                  <p className="muted">把字段、关系、实例与路径组汇总在一行可扫读的治理卡里。</p>
                </div>
              </div>
              <div className="field-grid">
                <article className="field-card">
                  <span className="field-label">字段数</span>
                  <strong>{activeModelDetail.fieldCount}</strong>
                  <span className="field-help">其中 {enumFieldCount} 个枚举字段，{maskedOrHiddenFieldCount} 个受控字段。</span>
                </article>
                <article className="field-card">
                  <span className="field-label">关系数</span>
                  <strong>{activeModelDetail.relationCount}</strong>
                  <span className="field-help">{activeModelDetail.outboundRelations.length} 条出边，{activeModelDetail.inboundRelations.length} 条入边。</span>
                </article>
                <article className="field-card">
                  <span className="field-label">实例数</span>
                  <strong>{activeModelDetail.instanceCount}</strong>
                  <span className="field-help">实例录入、路径化拓扑和关系维护都会沿用当前模型结构。</span>
                </article>
                <article className="field-card">
                  <span className="field-label">路径组</span>
                  <strong>{selectedModelPathGroups.length}</strong>
                  <span className="field-help">{selectedModelPathGroups.length > 0 ? selectedModelPathGroups.join(" / ") : "建议至少维护一个主路径组"}</span>
                </article>
                <article className="field-card">
                  <span className="field-label">治理动作</span>
                  <strong>新增字段 / 新增关系 / 删除模型</strong>
                  <span className="field-help">新增动作下沉到这里，避免页头、概览卡和治理页同时出现重复入口。</span>
                  <div className="inline-actions">
                    <button className="ghost-button" type="button" onClick={openFieldEditor}>新增字段</button>
                    <button className="ghost-button" type="button" onClick={openRelationEditor}>新增关系</button>
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() =>
                        openConfirm({
                          title: "确认删除模型",
                          description: `模型“${activeModelName}”删除后将回到模型目录。若仍有关联字段、关系或实例约束，后端会继续阻止删除。`,
                          confirmLabel: "确认删除模型",
                          tone: "danger",
                          onConfirm: () => handleDeleteModel(),
                        })
                      }
                    >
                      删除模型
                    </button>
                  </div>
                </article>
              </div>
              <div className="cmdb-board-grid">
                <article className="cmdb-spotlight-card cmdb-spotlight-card-accent">
                  <span className="field-label">字段模板</span>
                  <strong>模型骨架定义实例录入表单</strong>
                  <p>字段配置决定实例详情里的表单形态、列表阅读方式和资源字段可见性口径。</p>
                </article>
                <article className="cmdb-spotlight-card">
                  <span className="field-label">默认路径</span>
                  <strong>{outboundPathGroups.length > 0 ? outboundPathGroups.join(" / ") : "待补默认路径"}</strong>
                  <p>路径组定义实例详情里默认展开的主链，不让拓扑一打开就变成无序散图。</p>
                </article>
                <article className="cmdb-spotlight-card">
                  <span className="field-label">入边约束</span>
                  <strong>{inboundPathGroups.length > 0 ? inboundPathGroups.join(" / ") : "待补上游约束"}</strong>
                  <p>入边关系帮助约束谁能连到当前模型，避免实例绑定时关系边界持续发散。</p>
                </article>
              </div>
            </section>
          </div>
        ) : null}

        {activeModelDetail && activeTab === "fields" ? (
          <section className="panel settings-primary-panel">
            <div className="panel-header">
              <div>
                <h2>字段结构</h2>
                <p className="muted">压缩常用治理列，把动作统一收进操作列；不常看的列可用列设置按需开关。</p>
              </div>
              <div className="inline-actions">
                <button className="primary-button" type="button" onClick={openFieldEditor}>新增字段</button>
              </div>
            </div>
            <TableToolbar
              columnSettings={(
                <ColumnSettingsPopover
                  options={[
                    { key: "index", label: "序号" },
                    { key: "field", label: "字段" },
                    { key: "type", label: "类型" },
                    { key: "required", label: "必填" },
                    { key: "uniqueKey", label: "唯一" },
                    { key: "visibility", label: "可见性" },
                    { key: "description", label: "说明" },
                  ]}
                  visibleKeys={Object.entries(fieldTableColumns).filter(([, value]) => value).map(([key]) => key)}
                  defaultKeys={["index", "field", "type", "required", "uniqueKey", "visibility", "description"]}
                  onToggle={(key, checked) => {
                    setFieldTableColumns((current) => ({ ...current, [key]: checked }));
                  }}
                  onSelectAll={() => {
                    setFieldTableColumns({
                      index: true,
                      field: true,
                      type: true,
                      required: true,
                      uniqueKey: true,
                      visibility: true,
                      description: true,
                    });
                  }}
                  onReset={() => {
                    setFieldTableColumns({
                      index: true,
                      field: true,
                      type: true,
                      required: true,
                      uniqueKey: true,
                      visibility: true,
                      description: true,
                    });
                  }}
                />
              )}
              pageSizeValue={fieldTablePageSize}
              onPageSizeChange={setFieldTablePageSize}
              summary={`当前显示 ${Object.values(fieldTableColumns).filter(Boolean).length} 列 / ${fieldTablePageStart}-${fieldTablePageEnd} / ${filteredFields.length} 个字段`}
            />
            <div className="cmdb-filter-strip" role="tablist" aria-label="字段治理筛选">
              <button
                className={`cmdb-filter-chip${fieldView === "all" ? " cmdb-filter-chip-active" : ""}`}
                type="button"
                onClick={() => setFieldView("all")}
              >
                全部字段
              </button>
              <button
                className={`cmdb-filter-chip${fieldView === "required" ? " cmdb-filter-chip-active" : ""}`}
                type="button"
                onClick={() => setFieldView("required")}
              >
                必填字段
              </button>
              <button
                className={`cmdb-filter-chip${fieldView === "controlled" ? " cmdb-filter-chip-active" : ""}`}
                type="button"
                onClick={() => setFieldView("controlled")}
              >
                受控字段
              </button>
              <button
                className={`cmdb-filter-chip${fieldView === "enum" ? " cmdb-filter-chip-active" : ""}`}
                type="button"
                onClick={() => setFieldView("enum")}
              >
                枚举字段
              </button>
            </div>
            <TableShell className="cmdb-field-table-shell table-shell-scroll-y">
              <table className="data-table cmdb-field-table table-min-1040">
                <thead>
                  <tr>
                    {fieldTableColumns.index ? <th className="table-index-head">序号</th> : null}
                    {fieldTableColumns.field ? <th>字段</th> : null}
                    {fieldTableColumns.type ? <th>类型</th> : null}
                    {fieldTableColumns.required ? <th>必填</th> : null}
                    {fieldTableColumns.uniqueKey ? <th>唯一</th> : null}
                    {fieldTableColumns.visibility ? <th>可见性</th> : null}
                    {fieldTableColumns.description ? <th>说明</th> : null}
                    <th className="table-compact-head">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedFields.map((field, index) => (
                    <tr key={field.id}>
                      {fieldTableColumns.index ? <td className="table-index-cell">{fieldTablePageStart + index}</td> : null}
                      {fieldTableColumns.field ? (
                        <td>
                          <div className="cmdb-list-cell-stack">
                            <span>{field.fieldName}</span>
                            <span>{field.fieldKey}</span>
                          </div>
                        </td>
                      ) : null}
                      {fieldTableColumns.type ? <td>{field.dataType}{field.isArray ? "[]" : ""}</td> : null}
                      {fieldTableColumns.required ? <td>{field.required ? "是" : "否"}</td> : null}
                      {fieldTableColumns.uniqueKey ? <td>{field.uniqueKey ? "是" : "否"}</td> : null}
                      {fieldTableColumns.visibility ? <td>{field.visibility}</td> : null}
                      {fieldTableColumns.description ? <td>{field.description}</td> : null}
                      <td className="table-compact-cell">
                        <div className="table-row-actions cmdb-table-actions cmdb-table-actions-nowrap">
                          <button className="ghost-button" type="button" onClick={() => handleViewField(field)}>
                            查看
                          </button>
                          <button className="ghost-button" type="button" onClick={() => handleStartEditField(field)}>
                            编辑
                          </button>
                          <button
                            className="ghost-button"
                            type="button"
                            onClick={() =>
                              openConfirm({
                                title: "确认删除模型字段",
                                description: `字段“${field.fieldName}”删除后，将不再出现在实例录入、列表展示和字段权限控制里。`,
                                confirmLabel: "确认删除字段",
                                tone: "danger",
                                onConfirm: () => handleDeleteField(field.id, field.fieldName),
                              })
                            }
                          >
                            删除
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredFields.length === 0 ? (
                    <tr>
                      <td colSpan={Object.values(fieldTableColumns).filter(Boolean).length + 1}>
                        <div className="panel-inline-tip">
                          <strong>当前筛选下暂无字段</strong>
                          <span>可以切回全部字段，或继续新增字段补齐当前模型结构。</span>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </TableShell>
            <TablePagination
              summary={`显示 ${fieldTablePageStart}-${fieldTablePageEnd} / ${filteredFields.length}`}
              onPrevious={() => setFieldTablePage((prev) => Math.max(1, prev - 1))}
              onNext={() => setFieldTablePage((prev) => Math.min(fieldTableTotalPages, prev + 1))}
              previousDisabled={fieldTablePage === 1}
              nextDisabled={fieldTablePage === fieldTableTotalPages}
            />
          </section>
        ) : null}

        {activeModelDetail && activeTab === "relations" ? (
          <div className="cmdb-runtime-stack">
            <section className="panel settings-primary-panel">
              <div className="panel-header">
                <div>
                  <h2>模型关系</h2>
                  <p className="muted">先维护当前模型的出边和入边约束，再让实例层只处理具体绑定关系。</p>
                </div>
                <div className="inline-actions">
                  <button className="primary-button" type="button" onClick={openRelationEditor}>新增关系</button>
                </div>
              </div>
              <div className="field-grid">
                <article className="field-card">
                  <span className="field-label">出边关系</span>
                  <strong>{activeModelDetail.outboundRelations.length}</strong>
                  <span className="field-help">{outboundPathGroups.length > 0 ? outboundPathGroups.join(" / ") : "待补默认主链"}</span>
                </article>
                <article className="field-card">
                  <span className="field-label">入边关系</span>
                  <strong>{activeModelDetail.inboundRelations.length}</strong>
                  <span className="field-help">{inboundPathGroups.length > 0 ? inboundPathGroups.join(" / ") : "待补上游约束"}</span>
                </article>
                <article className="field-card">
                  <span className="field-label">目标模型数</span>
                  <strong>{new Set(activeModelDetail.outboundRelations.map((relation) => relation.toModelId)).size}</strong>
                  <span className="field-help">用于观察当前模型已经连接到多少类目标模型。</span>
                </article>
              </div>
              <div className="cmdb-relation-recommend-grid">
                <article className="cmdb-relation-recommend-card">
                  <span className="field-label">主链推荐</span>
                  <strong>
                    {recommendedRelationPreset
                      ? `${recommendedRelationPreset.relationName} · ${recommendedRelationPreset.pathGroup}`
                      : "当前模型未命中标准主链角色"}
                  </strong>
                  <p>
                    {recommendedRelationPreset
                      ? `当前模型位于主链的 ${activeModelStage === "business" ? "业务系统层" : activeModelStage === "host" ? "主机层" : "数据库层"}，建议优先维护标准主链关系，保证实例页默认路径稳定可读。`
                      : "建议先确认当前模型属于业务系统、主机还是数据库层，再决定主链关系口径。"}
                  </p>
                  {recommendedRelationPreset ? (
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() => {
                        setRelationDraft((current) => ({
                          ...current,
                          relationKey: recommendedRelationPreset.relationKey,
                          relationName: recommendedRelationPreset.relationName,
                          pathGroup: recommendedRelationPreset.pathGroup,
                          toModelId: recommendedDownstreamModel?.id ?? recommendedUpstreamModel?.id ?? current.toModelId,
                        }));
                        setEditingRelationId("");
                        setEditorPanel("relation");
                      }}
                    >
                      带入推荐关系
                    </button>
                  ) : null}
                </article>
                <article className="cmdb-relation-recommend-card">
                  <span className="field-label">邻接模型</span>
                  <strong>
                    {recommendedUpstreamModel || recommendedDownstreamModel
                      ? [recommendedUpstreamModel?.name, recommendedDownstreamModel?.name].filter(Boolean).join(" / ")
                      : "暂无标准邻接模型"}
                  </strong>
                  <p>
                    {recommendedUpstreamModel || recommendedDownstreamModel
                      ? `建议优先与 ${[recommendedUpstreamModel?.name, recommendedDownstreamModel?.name].filter(Boolean).join("、")} 建立标准关系，再扩展边界节点。`
                      : "当前没有匹配到标准邻接模型，建议先回模型目录补齐三段主链模型。"}
                  </p>
                </article>
              </div>
              <div className="cmdb-chain-hint-grid">
                {activeChainHints.map((item) => (
                  <article className="cmdb-chain-hint-card" key={item.key}>
                    <span className="badge badge-info">{item.label}</span>
                    <strong>{item.focus}</strong>
                    <p>{item.hint}</p>
                  </article>
                ))}
              </div>
              <div className="cmdb-filter-strip" role="tablist" aria-label="关系路径筛选">
                <button
                  className={`cmdb-filter-chip${relationPathFilter === "all" ? " cmdb-filter-chip-active" : ""}`}
                  type="button"
                  onClick={() => setRelationPathFilter("all")}
                >
                  全部路径
                </button>
                {relationPathOptions.map((pathGroup) => (
                  <button
                    key={pathGroup}
                    className={`cmdb-filter-chip${relationPathFilter === pathGroup ? " cmdb-filter-chip-active" : ""}`}
                    type="button"
                    onClick={() => setRelationPathFilter(pathGroup)}
                  >
                    {pathGroup}
                  </button>
                ))}
              </div>
            </section>

            <section className="panel settings-note-panel">
              <div className="panel-header">
                <div>
                  <h2>出边关系</h2>
                  <p className="muted">当前模型允许主动连出的关系，会直接影响实例详情里的相邻可绑目标。</p>
                </div>
              </div>
              <div className="info-card-grid info-card-grid-1">
                {filteredOutboundRelations.length > 0 ? filteredOutboundRelations.map((relation) => (
                  <article className={`field-card${focusedModelRelationId === relation.id ? " cmdb-model-relation-card-focused" : ""}`} key={relation.id}>
                    <span className="field-label">{relation.pathGroup}</span>
                    <strong>{relation.relationName}</strong>
                    <span className="field-help">{relation.fromModelName} {"->"} {relation.toModelName}</span>
                    <span className="field-help">{relation.cardinality} · {relation.direction}</span>
                    <span className="field-help">{relation.description}</span>
                    <div className="inline-actions">
                      <button className="ghost-button" type="button" onClick={() => setFocusedModelRelationId(relation.id)}>
                        定位当前关系
                      </button>
                      <button className="ghost-button" type="button" onClick={() => handleStartEditRelation(relation)}>
                        编辑关系
                      </button>
                      <button
                        className="ghost-button"
                        type="button"
                        onClick={() =>
                          openConfirm({
                            title: "确认删除模型关系",
                            description: `关系“${relation.relationName}”删除后，实例层将无法继续使用这条关系进行绑定。`,
                            confirmLabel: "确认删除关系",
                            tone: "danger",
                            onConfirm: () => handleDeleteRelation(relation.id, relation.relationName),
                          })
                        }
                      >
                        移除关系
                      </button>
                    </div>
                  </article>
                )) : (
                  <section className="panel-inline-tip">
                    <strong>{relationPathFilter === "all" ? "暂无出边关系" : "当前路径组下暂无出边关系"}</strong>
                    <span>建议先补一条主链关系，保证实例详情页默认路径可读。</span>
                  </section>
                )}
              </div>
            </section>

            <section className="panel settings-note-panel">
              <div className="panel-header">
                <div>
                  <h2>入边关系</h2>
                  <p className="muted">用于描述哪些上游模型可以连接到当前模型，当前页以只读为主，删除动作仍可在这里完成。</p>
                </div>
              </div>
              <div className="info-card-grid info-card-grid-1">
                {filteredInboundRelations.length > 0 ? filteredInboundRelations.map((relation) => (
                  <article className={`field-card${focusedModelRelationId === relation.id ? " cmdb-model-relation-card-focused" : ""}`} key={relation.id}>
                    <span className="field-label">{relation.pathGroup}</span>
                    <strong>{relation.relationName}</strong>
                    <span className="field-help">{relation.fromModelName} {"->"} {relation.toModelName}</span>
                    <span className="field-help">{relation.cardinality} · {relation.direction}</span>
                    <span className="field-help">{relation.description}</span>
                    <div className="inline-actions">
                      <button
                        className="ghost-button"
                        type="button"
                        onClick={() =>
                          openConfirm({
                            title: "确认删除模型关系",
                            description: `关系“${relation.relationName}”删除后，实例层将无法继续使用这条关系进行绑定。`,
                            confirmLabel: "确认删除关系",
                            tone: "danger",
                            onConfirm: () => handleDeleteRelation(relation.id, relation.relationName),
                          })
                        }
                      >
                        移除关系
                      </button>
                    </div>
                  </article>
                )) : (
                  <section className="panel-inline-tip">
                    <strong>{relationPathFilter === "all" ? "暂无入边关系" : "当前路径组下暂无入边关系"}</strong>
                    <span>当前模型暂未被其他模型引用，后续可从上游模型里补充关系定义。</span>
                  </section>
                )}
              </div>
            </section>
          </div>
        ) : null}
      </section>
      {editorPanel ? (
        <div className="rule-editor-overlay" role="dialog" aria-modal="true" aria-labelledby="cmdb-editor-title">
          <button
            type="button"
            className="rule-editor-backdrop"
            aria-label="关闭 CMDB 编辑面板"
            onClick={closeEditorPanel}
          />
          <section className="panel rule-editor-panel cmdb-editor-panel">
            <div className="panel-header">
              <div>
                <h2 id="cmdb-editor-title">{editorPanelTitle}</h2>
                <p className="muted">{editorPanelSummary}</p>
              </div>
              <button className="ghost-button" type="button" onClick={closeEditorPanel}>关闭</button>
            </div>
            {editorPanel === "field" ? (
              <>
                <div className="mapping-editor-hints">
                  <span className="badge badge-info">字段先定义结构，再由实例录入表单自动承接</span>
                  <span className="badge badge-info">敏感字段的可见性会直接影响实例详情阅读方式</span>
                  <span className="badge badge-muted">枚举字段建议优先用于状态、角色和值班窗口</span>
                </div>
                <div className="editor-grid">
                  <label className="field">
                    <span>字段标识</span>
                    <input
                      value={fieldDraft.fieldKey}
                      disabled={fieldPanelMode === "view"}
                      onChange={(event) => setFieldDraft((current) => ({ ...current, fieldKey: event.target.value }))}
                    />
                  </label>
                  <label className="field">
                    <span>字段名称</span>
                    <input
                      value={fieldDraft.fieldName}
                      disabled={fieldPanelMode === "view"}
                      onChange={(event) => setFieldDraft((current) => ({ ...current, fieldName: event.target.value }))}
                    />
                  </label>
                  <label className="field">
                    <span>数据类型</span>
                    <select
                      value={fieldDraft.dataType}
                      disabled={fieldPanelMode === "view"}
                      onChange={(event) =>
                        setFieldDraft((current) => ({
                          ...current,
                          dataType: event.target.value as CmdbModelFieldDraft["dataType"],
                        }))
                      }
                    >
                      <option value="string">string</option>
                      <option value="text">text</option>
                      <option value="number">number</option>
                      <option value="boolean">boolean</option>
                      <option value="date">date</option>
                      <option value="datetime">datetime</option>
                      <option value="enum">enum</option>
                      <option value="json">json</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>可见性</span>
                    <select
                      value={fieldDraft.visibility}
                      disabled={fieldPanelMode === "view"}
                      onChange={(event) =>
                        setFieldDraft((current) => ({
                          ...current,
                          visibility: event.target.value as CmdbModelFieldDraft["visibility"],
                        }))
                      }
                    >
                      <option value="visible">visible</option>
                      <option value="masked">masked</option>
                      <option value="hidden">hidden</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>是否必填</span>
                    <select
                      value={fieldDraft.required ? "true" : "false"}
                      disabled={fieldPanelMode === "view"}
                      onChange={(event) =>
                        setFieldDraft((current) => ({
                          ...current,
                          required: event.target.value === "true",
                        }))
                      }
                    >
                      <option value="true">是</option>
                      <option value="false">否</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>是否唯一</span>
                    <select
                      value={fieldDraft.uniqueKey ? "true" : "false"}
                      disabled={fieldPanelMode === "view"}
                      onChange={(event) =>
                        setFieldDraft((current) => ({
                          ...current,
                          uniqueKey: event.target.value === "true",
                        }))
                      }
                    >
                      <option value="false">否</option>
                      <option value="true">是</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>数组字段</span>
                    <select
                      value={fieldDraft.isArray ? "true" : "false"}
                      disabled={fieldPanelMode === "view"}
                      onChange={(event) =>
                        setFieldDraft((current) => ({
                          ...current,
                          isArray: event.target.value === "true",
                        }))
                      }
                    >
                      <option value="false">否</option>
                      <option value="true">是</option>
                    </select>
                  </label>
                  {fieldDraft.dataType === "enum" ? (
                    <label className="field">
                      <span>枚举值</span>
                      <input
                        value={fieldDraft.enumOptions?.join(", ") ?? ""}
                        disabled={fieldPanelMode === "view"}
                        onChange={(event) =>
                          setFieldDraft((current) => ({
                            ...current,
                            enumOptions: event.target.value
                              .split(",")
                              .map((item) => item.trim())
                              .filter(Boolean),
                          }))
                        }
                      />
                    </label>
                  ) : null}
                  <label className="field field-span-full">
                    <span>字段说明</span>
                    <input
                      value={fieldDraft.description}
                      disabled={fieldPanelMode === "view"}
                      onChange={(event) => setFieldDraft((current) => ({ ...current, description: event.target.value }))}
                    />
                  </label>
                </div>
                <section className="panel settings-note-panel">
                  <h2>字段类型参考</h2>
                  <div className="info-card-grid info-card-grid-1">
                    {cmdbFieldTypeCards.map((item) => (
                      <article className="field-card" key={item.title}>
                        <span className="field-label">{item.sample}</span>
                        <strong>{item.title}</strong>
                        <span className="field-help">{item.detail}</span>
                      </article>
                    ))}
                  </div>
                </section>
                <div className="inline-actions">
                  {fieldPanelMode !== "create" ? (
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() => {
                        if (fieldPanelMode === "view") {
                          closeEditorPanel();
                          return;
                        }
                        setEditingFieldId("");
                        setFieldPanelMode("create");
                      }}
                    >
                      {fieldPanelMode === "view" ? "关闭查看" : "取消编辑"}
                    </button>
                  ) : null}
                  {fieldPanelMode !== "view" ? (
                    <button className="primary-button" type="button" onClick={() => void (editingFieldId ? handleUpdateField() : handleCreateField())}>
                      {editingFieldId ? "保存字段修改" : "保存模型字段"}
                    </button>
                  ) : null}
                </div>
              </>
            ) : null}
            {editorPanel === "relation" ? (
              <>
                <div className="mapping-editor-hints">
                  <span className="badge badge-info">模型先定义可用关系，实例层只做具体绑定</span>
                  <span className="badge badge-info">路径组决定实例详情页默认展示顺序</span>
                  <span className="badge badge-muted">关系基数优先约束治理边界，不直接暴露复杂图规则</span>
                </div>
                <div className="editor-grid">
                  <label className="field">
                    <span>关系标识</span>
                    <input
                      value={relationDraft.relationKey}
                      onChange={(event) => setRelationDraft((current) => ({ ...current, relationKey: event.target.value }))}
                    />
                  </label>
                  <label className="field">
                    <span>关系名称</span>
                    <input
                      value={relationDraft.relationName}
                      onChange={(event) => setRelationDraft((current) => ({ ...current, relationName: event.target.value }))}
                    />
                  </label>
                  <label className="field">
                    <span>目标模型</span>
                    <select
                      value={relationDraft.toModelId}
                      onChange={(event) => setRelationDraft((current) => ({ ...current, toModelId: event.target.value }))}
                    >
                      <option value="">请选择目标模型</option>
                      {relationTargetOptions.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>基数</span>
                    <select
                      value={relationDraft.cardinality}
                      onChange={(event) =>
                        setRelationDraft((current) => ({
                          ...current,
                          cardinality: event.target.value as CmdbModelRelationDraft["cardinality"],
                        }))
                      }
                    >
                      <option value="one_to_one">one_to_one</option>
                      <option value="one_to_many">one_to_many</option>
                      <option value="many_to_many">many_to_many</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>路径组</span>
                    <input
                      value={relationDraft.pathGroup}
                      onChange={(event) => setRelationDraft((current) => ({ ...current, pathGroup: event.target.value }))}
                    />
                  </label>
                  <label className="field field-span-full">
                    <span>关系说明</span>
                    <input
                      value={relationDraft.description}
                      onChange={(event) => setRelationDraft((current) => ({ ...current, description: event.target.value }))}
                    />
                  </label>
                </div>
                <div className="inline-actions">
                  {editingRelationId ? (
                    <button className="ghost-button" type="button" onClick={() => setEditingRelationId("")}>
                      取消编辑
                    </button>
                  ) : null}
                  <button className="primary-button" type="button" onClick={() => void (editingRelationId ? handleUpdateRelation() : handleCreateRelation())}>
                    {editingRelationId ? "保存关系修改" : "保存模型关系"}
                  </button>
                </div>
              </>
            ) : null}
            {editorPanel === "types" ? (
              <section className="panel settings-note-panel">
                <h2>字段类型</h2>
                <p className="muted">首版先收在少量稳定类型，优先保证录入、筛选和展示一致。</p>
                <div className="info-card-grid info-card-grid-1">
                  {cmdbFieldTypeCards.map((item) => (
                    <article className="field-card" key={item.title}>
                      <span className="field-label">{item.sample}</span>
                      <strong>{item.title}</strong>
                      <span className="field-help">{item.detail}</span>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
          </section>
        </div>
      ) : null}
    </div>
  );
};

const CmdbRelationWorkbenchPage = () => (
  <div className="page-grid page-grid-wide">
    <section className="panel panel-highlight incident-detail-full-span cmdb-workbench-hero">
      <div className="panel-header">
        <div>
          <h2>关系拓扑</h2>
          <p className="muted">维护模型关系和实例关系，保证实例详情页能按已定义路径自动生成拓扑关系。</p>
        </div>
        <div className="inline-actions">
          <button className="primary-button" type="button">新建关系</button>
          <Link className="ghost-button" to="/cmdb/models">回模型目录</Link>
        </div>
      </div>
      <div className="cmdb-hero-grid">
        <article className="cmdb-hero-copy">
          <span className="field-label">Path First Topology</span>
          <h3>关系页先定义“怎么走”，再定义“连到谁”</h3>
          <p>一个模型可以和多个模型有关联，但值班人员不会在详情页里看一张无序大图。这里先维护默认展示路径，再让实例详情页自动按路径展示拓扑。</p>
        </article>
        <div className="info-card-grid info-card-grid-3 cmdb-compact-grid">
          {cmdbRelationRuleCards.map((item) => (
            <article className="help-support-card" key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>

    <FlowSequenceCard steps={cmdbRelationFlowSteps} activeTone="cmdb" className="cmdb-sequence-panel" />

    <section className="panel incident-detail-full-span cmdb-runtime-panel">
      <div className="panel-header">
        <div>
          <h2>默认展示路径</h2>
          <p className="muted">这组路径决定实例详情页优先展开哪条关系链，而不是把所有已知关系一次性平铺出来。</p>
        </div>
      </div>
      <div className="cmdb-path-grid">
        {cmdbPathTemplateCards.map((item) => (
          <article className="cmdb-path-card" key={item.title}>
            <span className="field-label">Path Template</span>
            <strong>{item.title}</strong>
            <div className="cmdb-path-line">{item.path}</div>
            <p>{item.detail}</p>
          </article>
        ))}
      </div>
    </section>

    <section className="panel incident-detail-full-span cmdb-runtime-panel">
      <div className="panel-header">
        <div>
          <h2>待确认关系</h2>
          <p className="muted">先把模型主链路关系定义清楚，再逐步补齐实例绑定和边界节点。</p>
        </div>
      </div>
      <div className="cmdb-confirmation-rail">
        {cmdbConfirmationChains.map((chain) => (
          <article className="cmdb-confirmation-band" key={chain.key}>
            <div className="cmdb-confirmation-band-head">
              <span className="badge badge-info">{chain.label}</span>
              <div className="inline-actions">
                <Link className="ghost-button" to={buildCmdbDetailPath(chain.businessSystemId)}>
                  查看业务系统
                </Link>
                <Link className="ghost-button" to={`${buildCmdbDetailPath(chain.businessSystemId)}#cmdb-instance-relations`}>
                  去补实例关系
                </Link>
              </div>
            </div>
            <Link className="cmdb-confirmation-segment" to={buildCmdbDetailPath(chain.businessSystemId)}>
              <span className="field-label">业务系统</span>
              <strong>{chain.businessSystemName}</strong>
              <span className="field-help">{chain.businessHint}</span>
            </Link>
            <span className="cmdb-confirmation-arrow" aria-hidden="true">→</span>
            <Link className="cmdb-confirmation-segment" to={buildCmdbDetailPath(chain.serviceId, chain.businessSystemId)}>
              <span className="field-label">应用服务</span>
              <strong>{chain.serviceName}</strong>
              <span className="field-help">建议确认服务节点已成为业务系统链的稳定入口，再继续核对主机与缓存依赖。</span>
            </Link>
            <span className="cmdb-confirmation-arrow" aria-hidden="true">→</span>
            <Link className="cmdb-confirmation-segment" to={buildCmdbDetailPath(chain.hostId, chain.businessSystemId)}>
              <span className="field-label">应用主机</span>
              <strong>{chain.hostName}</strong>
              <span className="field-help">{chain.hostHint}</span>
            </Link>
            <span className="cmdb-confirmation-arrow" aria-hidden="true">→</span>
            <Link className="cmdb-confirmation-segment" to={buildCmdbDetailPath(chain.databaseId, chain.hostId)}>
              <span className="field-label">数据库</span>
              <strong>{chain.databaseName}</strong>
              <span className="field-help">{chain.databaseHint}</span>
            </Link>
          </article>
        ))}
      </div>
    </section>
  </div>
);

const CmdbSyncPage = () => {
  const [syncPanelOpen, setSyncPanelOpen] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState("");
  const [syncVisibleColumns, setSyncVisibleColumns] = useState<string[]>([
    "index",
    "name",
    "type",
    "endpoint",
    "scope",
    "status",
  ]);
  const [syncSources, setSyncSources] = useState([
    {
      id: "sync-source-001",
      name: "总部 CMDB 主数据源",
      type: "API",
      endpoint: "https://cmdb.autoops.local/api/v1",
      scope: "模型 + 实例",
      status: "enabled",
    },
    {
      id: "sync-source-002",
      name: "一厂资产台账导入",
      type: "CSV",
      endpoint: "/imports/plant-1-assets.csv",
      scope: "实例补齐",
      status: "draft",
    },
  ]);
  const [syncDraft, setSyncDraft] = useState({
    name: "二厂 CMDB 同步源",
    type: "API",
    endpoint: "https://plant-2.autoops.local/cmdb",
    scope: "实例 + 关系",
    status: "draft",
  });
  const syncColumnOptions = [
    { key: "index", label: "序号" },
    { key: "name", label: "同步源名称" },
    { key: "type", label: "来源类型" },
    { key: "endpoint", label: "接入地址" },
    { key: "scope", label: "同步范围" },
    { key: "status", label: "状态" },
  ];
  const {
    page: syncTablePage,
    setPage: setSyncTablePage,
    pageSize: syncTablePageSize,
    setPageSize: setSyncTablePageSize,
    totalPages: syncTotalPages,
    pagedItems: pagedSyncSources,
    pageStart: syncPageStart,
    pageEnd: syncPageEnd,
  } = useTablePagination({
    items: syncSources,
    resetDeps: [syncSources.length],
  });

  const handleCreateSyncSource = () => {
    const created = {
      id: `sync-source-${Date.now()}`,
      ...syncDraft,
    };
    setSyncSources((current) => [created, ...current]);
    setSyncFeedback(`已新增同步源 ${created.name}，后续可继续补同步映射与鉴权信息。`);
    setSyncPanelOpen(false);
  };

  return (
  <div className="page-grid page-grid-wide">
    <section className="panel panel-highlight incident-detail-full-span cmdb-workbench-hero">
      <div className="panel-header">
        <div>
          <h2>CMDB 对接</h2>
          <p className="muted">支持外部 CMDB 同步，但平台模型、实例和排障主视角仍保留在本平台统一承接。</p>
        </div>
        <div className="inline-actions">
          {syncFeedback ? <span className="badge badge-success">{syncFeedback}</span> : null}
          <button className="primary-button" type="button" onClick={() => setSyncPanelOpen(true)}>新增同步源</button>
        </div>
      </div>
      <div className="cmdb-hero-grid">
        <article className="cmdb-hero-copy">
          <span className="field-label">Sync Strategy</span>
          <h3>外部数据补齐，不替代平台模型</h3>
          <p>同步页的目标不是把平台彻底变成外部 CMDB 的镜像，而是把外部实例和字段值补齐到平台已定义好的模型、字段和关系结构里。</p>
        </article>
        <div className="info-card-grid info-card-grid-3 cmdb-compact-grid">
          {cmdbSyncSourceCards.map((item) => (
            <article className="help-support-card" key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
    <section className="panel incident-detail-full-span cmdb-runtime-panel">
      <div className="panel-header">
        <div>
          <h2>已配置同步源</h2>
          <p className="muted">先把同步源最小信息补齐，再进入字段映射、鉴权和冲突策略细化。</p>
        </div>
      </div>
      <TableToolbar
        columnSettings={(
          <ColumnSettingsPopover
            options={syncColumnOptions}
            visibleKeys={syncVisibleColumns}
            defaultKeys={["index", "name", "type", "endpoint", "scope", "status"]}
            onToggle={(key, checked) => {
              setSyncVisibleColumns((prev) => (checked ? [...prev, key] : prev.filter((entry) => entry !== key)));
            }}
            onSelectAll={() => setSyncVisibleColumns(syncColumnOptions.map((item) => item.key))}
            onReset={() => setSyncVisibleColumns(["index", "name", "type", "endpoint", "scope", "status"])}
          />
        )}
        pageSizeValue={syncTablePageSize}
        onPageSizeChange={setSyncTablePageSize}
        summary={`当前显示 ${syncPageStart}-${syncPageEnd} / ${syncSources.length} 条，第 ${syncTablePage} / ${syncTotalPages} 页`}
      />
      <TableShell className="cmdb-table-shell">
        <table className="data-table cmdb-runtime-table table-min-1360">
          <thead>
            <tr>
              {syncVisibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
              {syncVisibleColumns.includes("name") ? <th>同步源名称</th> : null}
              {syncVisibleColumns.includes("type") ? <th>来源类型</th> : null}
              {syncVisibleColumns.includes("endpoint") ? <th>接入地址</th> : null}
              {syncVisibleColumns.includes("scope") ? <th>同步范围</th> : null}
              {syncVisibleColumns.includes("status") ? <th>状态</th> : null}
            </tr>
          </thead>
          <tbody>
            {pagedSyncSources.map((source, index) => (
              <tr key={source.id}>
                {syncVisibleColumns.includes("index") ? <td className="table-index-cell">{syncPageStart + index}</td> : null}
                {syncVisibleColumns.includes("name") ? (
                  <td>
                    <div className="cmdb-list-cell-stack">
                      <span>{source.name}</span>
                      <span>{source.id}</span>
                    </div>
                  </td>
                ) : null}
                {syncVisibleColumns.includes("type") ? <td>{source.type}</td> : null}
                {syncVisibleColumns.includes("endpoint") ? <td>{source.endpoint}</td> : null}
                {syncVisibleColumns.includes("scope") ? <td>{source.scope}</td> : null}
                {syncVisibleColumns.includes("status") ? <td>{source.status}</td> : null}
              </tr>
            ))}
            {syncSources.length === 0 ? (
              <tr>
                <td className="knowledge-empty-cell" colSpan={syncVisibleColumns.length}>当前还没有同步源。</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </TableShell>
      <TablePagination
        summary={`显示 ${syncPageStart}-${syncPageEnd} / ${syncSources.length}`}
        onPrevious={() => setSyncTablePage((prev) => Math.max(1, prev - 1))}
        onNext={() => setSyncTablePage((prev) => Math.min(syncTotalPages, prev + 1))}
        previousDisabled={syncTablePage === 1}
        nextDisabled={syncTablePage === syncTotalPages}
      />
    </section>
    <section className="panel incident-detail-full-span cmdb-runtime-panel">
      <div className="panel-header">
        <div>
          <h2>同步策略</h2>
          <p className="muted">先明确平台模型与外部字段如何对齐，再决定实例覆盖、合并和冲突处理规则。</p>
        </div>
      </div>
      <div className="field-grid">
        <article className="field-card">
          <span className="field-label">主来源</span>
          <strong>平台模型优先，外部数据补齐</strong>
          <span className="field-help">平台先定义模型和关系，外部 CMDB 负责补齐实例与字段值，责任组与资源域允许平台补写。</span>
        </article>
        <article className="field-card">
          <span className="field-label">实例冲突</span>
          <strong>按 assetCode 合并</strong>
          <span className="field-help">同编码实例自动归并，避免重复资源污染拓扑。</span>
        </article>
        <article className="field-card">
          <span className="field-label">失败回放</span>
          <strong>保留同步日志</strong>
          <span className="field-help">后续可在审计壳中查看字段覆盖与冲突记录。</span>
        </article>
      </div>
    </section>
    {syncPanelOpen ? (
      <div className="rule-editor-overlay" role="dialog" aria-modal="true" aria-labelledby="cmdb-sync-source-title">
        <button
          type="button"
          className="rule-editor-backdrop"
          aria-label="关闭同步源面板"
          onClick={() => setSyncPanelOpen(false)}
        />
        <section className="panel rule-editor-panel cmdb-editor-panel">
          <div className="panel-header">
            <div>
              <h2 id="cmdb-sync-source-title">新增同步源</h2>
              <p className="muted">当前版本先补最小同步源信息，后续再继续扩展鉴权方式、字段映射和调度策略。</p>
            </div>
            <button className="ghost-button" type="button" onClick={() => setSyncPanelOpen(false)}>关闭</button>
          </div>
          <div className="editor-grid">
            <label className="field">
              <span>同步源名称</span>
              <input value={syncDraft.name} onChange={(event) => setSyncDraft((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <label className="field">
              <span>来源类型</span>
              <select value={syncDraft.type} onChange={(event) => setSyncDraft((current) => ({ ...current, type: event.target.value }))}>
                <option value="API">API</option>
                <option value="CSV">CSV</option>
                <option value="DB">DB</option>
              </select>
            </label>
            <label className="field">
              <span>接入地址</span>
              <input value={syncDraft.endpoint} onChange={(event) => setSyncDraft((current) => ({ ...current, endpoint: event.target.value }))} />
            </label>
            <label className="field">
              <span>同步范围</span>
              <select value={syncDraft.scope} onChange={(event) => setSyncDraft((current) => ({ ...current, scope: event.target.value }))}>
                <option value="模型 + 实例">模型 + 实例</option>
                <option value="实例 + 关系">实例 + 关系</option>
                <option value="实例补齐">实例补齐</option>
              </select>
            </label>
            <label className="field">
              <span>状态</span>
              <select value={syncDraft.status} onChange={(event) => setSyncDraft((current) => ({ ...current, status: event.target.value }))}>
                <option value="draft">draft</option>
                <option value="enabled">enabled</option>
              </select>
            </label>
          </div>
          <div className="inline-actions">
            <button className="primary-button" type="button" onClick={handleCreateSyncSource}>保存同步源</button>
          </div>
        </section>
      </div>
    ) : null}
  </div>
  );
};

const visibilityTone = {
  visible: "badge-success",
  masked: "badge-warning",
  hidden: "badge-muted",
} as const;

const topologyStatusTone: Record<string, string> = {
  running: "badge-success",
  warning: "badge-warning",
  critical: "badge-danger",
  degraded: "badge-warning",
};

const getCmdbSequenceDetailLabel = (resourceType: string) => {
  switch (resourceType) {
    case "business_system":
      return "业务系统";
    case "service":
      return "应用服务";
    case "host":
      return "应用主机";
    case "middleware":
      return "中间件";
    case "database":
      return "数据库";
    case "job":
      return "作业任务";
    default:
      return resourceType;
  }
};

const getTopologyNodePriority = (resourceType: string) => {
  switch (resourceType) {
    case "business_system":
      return 10;
    case "service":
      return 20;
    case "host":
      return 30;
    case "middleware":
      return 40;
    case "database":
      return 50;
    case "job":
      return 60;
    default:
      return 90;
  }
};

const buildDynamicTopologyVisual = (
  detail: CmdbInstanceDetail,
  instanceDetailsMap: Record<string, CmdbInstanceDetail>,
  fallbackVisual: { nodes: TopologyVisualNode[]; edges: TopologyVisualEdge[] } | undefined,
  listContextMap: Record<
    string,
    {
      alertCount: number;
      incidentCount: number;
      topologyRisk: "none" | "warning" | "critical";
    }
  >,
) => {
  const currentDetail = instanceDetailsMap[detail.id] ?? detail;
  const inboundRelations = Object.values(instanceDetailsMap).flatMap((item) =>
    item.relations
      .filter((relation) => relation.targetId === detail.id)
      .map((relation) => ({
        id: relation.id,
        fromInstanceId: item.id,
        relationType: relation.relationType,
        targetId: relation.targetId,
      })),
  );
  const directlyRelatedIds = new Set([
    detail.id,
    ...currentDetail.relations.map((relation) => relation.targetId),
    ...inboundRelations.map((relation) => relation.fromInstanceId),
  ]);

  const secondHopRelations = Array.from(directlyRelatedIds).flatMap((resourceId) => {
    const item = instanceDetailsMap[resourceId];
    if (!item) {
      return [];
    }
    return item.relations
      .filter(
        (relation) =>
          relation.targetId === detail.id ||
          directlyRelatedIds.has(relation.targetId) ||
          relation.relationType === "writes_to" ||
          relation.relationType === "belongs_to",
      )
      .map((relation) => ({
        id: relation.id,
        fromInstanceId: item.id,
        relationType: relation.relationType,
        targetId: relation.targetId,
      }));
  });

  const edgeMap = new Map<string, TopologyVisualEdge>();
  [...currentDetail.relations.map((relation) => ({
    id: relation.id,
    fromInstanceId: detail.id,
    relationType: relation.relationType,
    targetId: relation.targetId,
  })), ...inboundRelations, ...secondHopRelations].forEach((relation) => {
    edgeMap.set(relation.id, {
      id: relation.id,
      from: relation.fromInstanceId,
      to: relation.targetId,
      label: relation.relationType,
    });
  });

  const nodeIds = new Set<string>([
    detail.id,
    ...Array.from(edgeMap.values()).flatMap((edge) => [edge.from, edge.to]),
  ]);
  const fallbackNodeById = new Map((fallbackVisual?.nodes ?? []).map((node) => [node.id, node]));
  const typeGroups = new Map<string, string[]>();
  Array.from(nodeIds)
    .sort((left, right) => {
      const leftDetail = instanceDetailsMap[left] ?? (left === detail.id ? detail : null);
      const rightDetail = instanceDetailsMap[right] ?? (right === detail.id ? detail : null);
      return getTopologyNodePriority(leftDetail?.resourceType ?? fallbackNodeById.get(left)?.type ?? "") -
        getTopologyNodePriority(rightDetail?.resourceType ?? fallbackNodeById.get(right)?.type ?? "") ||
        left.localeCompare(right, "zh-CN");
    })
    .forEach((resourceId) => {
      const instance = instanceDetailsMap[resourceId] ?? (resourceId === detail.id ? detail : null);
      const groupKey = instance?.resourceType ?? fallbackNodeById.get(resourceId)?.type ?? "other";
      typeGroups.set(groupKey, [...(typeGroups.get(groupKey) ?? []), resourceId]);
    });

  const xPositionMap: Record<string, number> = {
    business_system: 88,
    service: 208,
    host: 328,
    middleware: 448,
    database: 568,
    job: 328,
    other: 328,
  };
  const yBaseMap: Record<string, number> = {
    business_system: 52,
    service: 84,
    host: 170,
    middleware: 84,
    database: 170,
    job: 288,
    other: 170,
  };
  const nodes = Array.from(nodeIds).map((resourceId) => {
    const instance = instanceDetailsMap[resourceId] ?? (resourceId === detail.id ? detail : null);
    const fallbackNode = fallbackNodeById.get(resourceId);
    const resourceType = instance?.resourceType ?? fallbackNode?.type ?? "unknown";
    const siblings = typeGroups.get(resourceType) ?? [resourceId];
    const siblingIndex = siblings.indexOf(resourceId);
    const context = listContextMap[resourceId];
    const baseY = yBaseMap[resourceType] ?? yBaseMap.other;
    const offsetY =
      siblings.length <= 1
        ? 0
        : siblingIndex * 96 - ((siblings.length - 1) * 48);

    return {
      id: resourceId,
      name: instance?.name ?? fallbackNode?.name ?? resourceId,
      type: resourceType,
      status: instance?.status ?? fallbackNode?.status ?? "running",
      alertLevel:
        context?.topologyRisk === "critical" || context?.alertCount
          ? "critical"
          : context?.topologyRisk === "warning" || context?.incidentCount
            ? "warning"
            : fallbackNode?.alertLevel ?? "none",
      x: xPositionMap[resourceType] ?? xPositionMap.other,
      y: baseY + offsetY,
    } satisfies TopologyVisualNode;
  });

  return {
    nodes,
    edges: Array.from(edgeMap.values()),
  };
};

const isKnownCmdbInstance = (
  resourceId: string,
  instanceIds?: Set<string>,
) => (instanceIds?.has(resourceId) ?? false) || Boolean(cmdbIdToNameMap[resourceId]);

const CmdbDetailPage = ({
  userKey,
  activeTenantScope,
}: {
  userKey: AppUserKey | null;
  activeTenantScope: TenantMockScope;
}) => {
  const { id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { openConfirm, confirmDialog } = useConfirmDialog();
  const [detail, setDetail] = useState<null | Awaited<ReturnType<typeof fetchCmdbDetail>>>(null);
  const [modelDetail, setModelDetail] = useState<CmdbModelDetail | null>(null);
  const [instanceOptions, setInstanceOptions] = useState<Awaited<ReturnType<typeof fetchCmdbList>>>([]);
  const [instanceDetailsMap, setInstanceDetailsMap] = useState<Record<string, CmdbInstanceDetail>>({});
  const [alerts, setAlerts] = useState<AlertSummary[]>([]);
  const [incidents, setIncidents] = useState<IncidentSummary[]>([]);
  const [contextMap, setContextMap] = useState<Record<string, CmdbResourceContext>>({});
  const [resourceContext, setResourceContext] = useState<CmdbResourceContext | null>(null);
  const [editingInstanceRelationId, setEditingInstanceRelationId] = useState("");
  const [instanceEditForm, setInstanceEditForm] = useState({
    name: "",
    code: "",
    orgName: "",
    status: "running",
    ownerTeamName: "",
  });
  const [relationDraft, setRelationDraft] = useState({
    relationKey: "",
    targetInstanceId: "",
  });
  const [relationFeedback, setRelationFeedback] = useState<{ tone: "success" | "error"; message: string } | null>(null);
  const [topologyScale, setTopologyScale] = useState(1);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusedRelationId, setFocusedRelationId] = useState<string | null>(null);
  const [focusedPathGroup, setFocusedPathGroup] = useState<string | null>(null);
  const [selectedRelationPathGroup, setSelectedRelationPathGroup] = useState<string>("all");
  const [topologyOffset, setTopologyOffset] = useState({ x: 0, y: 0 });
  const [topologyNodePositions, setTopologyNodePositions] = useState<Record<string, { x: number; y: number }>>({});
  const [topologyLabelMode, setTopologyLabelMode] = useState<TopologyLabelMode>("key");
  const dragStateRef = useRef<{
    active: boolean;
    kind: "canvas" | "node";
    nodeId: string | null;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    kind: "canvas",
    nodeId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  useEffect(() => {
    if (!userKey || !id) {
      return;
    }
    setResourceContext(null);
    void fetchCmdbDetail(id, userKey, activeTenantScope.id).then(setDetail);
    void fetchAlerts(userKey, activeTenantScope.id).then(setAlerts);
    void fetchIncidents(userKey, activeTenantScope.id).then(setIncidents);
    void fetchCmdbContexts(userKey, activeTenantScope.id).then(setContextMap);
    void fetchCmdbContext(id, userKey, activeTenantScope.id).then(setResourceContext);
  }, [activeTenantScope.id, id, userKey]);

  useEffect(() => {
    if (!detail?.modelId || !userKey) {
      return;
    }
    void fetchCmdbModelDetail(detail.modelId).then((data) => {
      setModelDetail(data);
      setRelationDraft((current) => ({
        ...current,
        relationKey: current.relationKey || data.outboundRelations[0]?.relationKey || "",
      }));
    });
    void fetchCmdbList(userKey, activeTenantScope.id).then(async (data) => {
      setInstanceOptions(data);
      const details = await Promise.all(
        data.map(async (item) => {
          try {
            return await fetchCmdbDetail(item.id, userKey, activeTenantScope.id);
          } catch {
            return null;
          }
        }),
      );
      setInstanceDetailsMap(
        Object.fromEntries(
          details
            .filter((item): item is CmdbInstanceDetail => Boolean(item))
            .map((item) => [item.id, item]),
        ),
      );
    });
  }, [activeTenantScope.id, detail?.modelId, userKey]);

  useEffect(() => {
    setSelectedNodeId(id || null);
    setHoveredNodeId(id || null);
    setFocusedRelationId(null);
    setFocusedPathGroup(null);
    setSelectedRelationPathGroup("all");
    setTopologyOffset({ x: 0, y: 0 });
  }, [id]);

  useEffect(() => {
    if (!detail) {
      return;
    }

    const defaultVisual = getDefaultTopologyVisual(cmdbTopologyVisualMap[detail.id] ?? cmdbTopologyVisualMap["cmdb-biz-001"]);
    setTopologyNodePositions(
      Object.fromEntries(defaultVisual.nodes.map((node) => [node.id, { x: node.x, y: node.y }])),
    );
    setTopologyLabelMode("key");
  }, [detail]);

  useEffect(() => {
    if (!detail) {
      return;
    }
    setInstanceEditForm({
      name: detail.name,
      code: detail.code,
      orgName: detail.orgName,
      status: detail.status,
      ownerTeamName: detail.ownerTeamName,
    });
  }, [detail]);

  useEffect(() => {
    if (!modelDetail) {
      return;
    }
    if (
      selectedRelationPathGroup !== "all" &&
      !modelDetail.outboundRelations.some((relation) => relation.pathGroup === selectedRelationPathGroup)
    ) {
      setSelectedRelationPathGroup("all");
    }
  }, [modelDetail, selectedRelationPathGroup]);

  useEffect(() => {
    const outboundRelations = (modelDetail?.outboundRelations ?? []).filter((relation) =>
      selectedRelationPathGroup === "all" ? true : relation.pathGroup === selectedRelationPathGroup,
    );

    if (outboundRelations.length === 0) {
      setRelationDraft((current) => {
        if (!current.relationKey && !current.targetInstanceId) {
          return current;
        }
        return {
          ...current,
          relationKey: "",
          targetInstanceId: "",
        };
      });
      return;
    }

    if (!outboundRelations.some((relation) => relation.relationKey === relationDraft.relationKey)) {
      setRelationDraft((current) => ({
        ...current,
        relationKey: outboundRelations[0]?.relationKey ?? "",
        targetInstanceId: "",
      }));
    }
  }, [modelDetail, relationDraft.relationKey, selectedRelationPathGroup]);

  useEffect(() => {
    const handleWindowMouseUp = () => {
      dragStateRef.current.active = false;
      dragStateRef.current.nodeId = null;
    };

    window.addEventListener("mouseup", handleWindowMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleWindowMouseUp);
    };
  }, []);

  if (!detail) {
    return <section className="panel"><h2>加载中</h2></section>;
  }

  if (!isResourceVisibleInTenantScope({ orgName: detail.orgName, resourceDomain: detail.resourceDomain }, activeTenantScope)) {
    return <PlaceholderPage title="当前视角无权查看该资源" description={`该 CMDB 资源不在 ${activeTenantScope.label} 的前端 mock 可见范围内。`} />;
  }

  const mergedListContextMap = Object.fromEntries(
    instanceOptions.map((item) => [
      item.id,
      contextMap[item.id]
        ? buildCmdbListContextFromResourceContext(contextMap[item.id])
        : getFallbackCmdbListContext(item),
    ]),
  ) as Record<string, CmdbListContext>;

  const topologyVisualRaw =
    buildDynamicTopologyVisual(detail, instanceDetailsMap, cmdbTopologyVisualMap[detail.id], mergedListContextMap) ??
    cmdbTopologyVisualMap[detail.id] ?? {
    nodes: [
      {
        id: detail.id,
        name: detail.name,
        type: detail.resourceType,
        status: detail.status,
        alertLevel: detail.status === "warning" || detail.status === "critical" ? "critical" : "none",
        x: 320,
        y: 170,
      },
      ...detail.relations.map((relation, index) => ({
        id: relation.targetId,
        name: relation.targetName,
        type: relation.targetType,
        status: index % 2 === 0 ? "warning" : "running",
        alertLevel: index % 2 === 0 ? "warning" : "none",
        relationLabel: relation.relationType,
        x: 120 + index * 180,
        y: index % 2 === 0 ? 72 : 268,
      })),
    ],
    edges: detail.relations.map((relation) => ({
      id: relation.id,
      from: detail.id,
      to: relation.targetId,
      label: relation.relationType,
    })),
  };
  const topologyVisualDefault = getDefaultTopologyVisual(topologyVisualRaw);
  const topologyVisual = {
    ...topologyVisualDefault,
    nodes: topologyVisualDefault.nodes.map((node) => ({
      ...node,
      x: topologyNodePositions[node.id]?.x ?? node.x,
      y: topologyNodePositions[node.id]?.y ?? node.y,
    })),
  };

  const nodeById = new Map(topologyVisual.nodes.map((node) => [node.id, node]));
  const knownCmdbInstanceIds = new Set([
    ...instanceOptions.map((item) => item.id),
    ...Object.keys(cmdbIdToNameMap),
    detail.id,
    ...detail.relations.map((relation) => relation.targetId),
  ]);
  const searchParams = new URLSearchParams(location.search);
  const previousResourceId = searchParams.get("from") || "";
  const breadcrumbTrail = searchParams
    .get("trail")
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean) ?? [];
  const activeNode =
    topologyVisual.nodes.find((node) => node.id === selectedNodeId) ??
    topologyVisual.nodes.find((node) => node.id === hoveredNodeId) ??
    topologyVisual.nodes.find((node) => node.id === detail.id) ??
    null;
  const activeNodeDetail =
    (activeNode?.id === detail.id ? detail : null) ??
    (activeNode?.id ? instanceDetailsMap[activeNode.id] ?? null : null);
  const resolvedResourceContext =
    resourceContext ??
    buildDynamicCmdbResourceContext(detail, alerts, incidents) ??
    getFallbackCmdbResourceContext(detail);
  const activeNodeContext =
    activeNode?.id === detail.id
      ? resolvedResourceContext
      : activeNode?.id
        ? contextMap[activeNode.id] ?? null
        : null;
  const previousResourceName =
    (previousResourceId ? cmdbIdToNameMap[previousResourceId] : "") || previousResourceId;
  const breadcrumbItems = [
    { id: "", label: "CMDB 实例列表", to: "/cmdb/instances" },
    ...breadcrumbTrail.map((resourceId) => ({
      id: resourceId,
      label: cmdbIdToNameMap[resourceId] || resourceId,
      to: buildCmdbDetailPath(resourceId),
    })),
    { id: detail.id, label: detail.name, to: buildCmdbDetailPath(detail.id) },
  ];
  const primaryAlert = resolvedResourceContext.relatedAlerts[0] ?? null;
  const primaryIncident = resolvedResourceContext.relatedIncidents[0] ?? null;
  const primaryChange = resolvedResourceContext.recentChanges[0] ?? null;
  const preferredDrillResource =
    [...detail.relations]
      .sort((left, right) => {
        const leftNode = nodeById.get(left.targetId);
        const rightNode = nodeById.get(right.targetId);
        const getScore = (
          relation: typeof left,
          node: TopologyVisualNode | undefined,
        ) => {
          let score = 0;
          if (node?.alertLevel === "critical") score += 30;
          else if (node?.alertLevel === "warning") score += 18;
          if (node?.status === "critical") score += 16;
          else if (node?.status === "warning" || node?.status === "degraded") score += 10;

          if (detail.resourceType === "business_system") {
            if (relation.targetType === "service") score += 36;
            if (relation.targetType === "host") score += 30;
            if (relation.targetType === "database") score += 12;
          } else if (detail.resourceType === "service") {
            if (relation.targetType === "host") score += 28;
            if (relation.targetType === "middleware") score += 24;
            if (relation.targetType === "database") score += 12;
          } else if (detail.resourceType === "host") {
            if (relation.targetType === "database") score += 20;
            if (relation.targetType === "business_system") score += 12;
          } else if (detail.resourceType === "middleware") {
            if (relation.targetType === "database") score += 24;
            if (relation.targetType === "service") score += 12;
          } else if (detail.resourceType === "job") {
            if (relation.targetType === "database") score += 28;
            if (relation.targetType === "business_system") score += 18;
          } else if (detail.resourceType === "database") {
            if (relation.targetType === "host") score += 20;
            if (relation.targetType === "middleware") score += 18;
            if (relation.targetType === "business_system") score += 10;
          } else {
            if (relation.targetType === "host" || relation.targetType === "database") score += 10;
          }

          if (relation.relationType === "depends_on" || relation.relationType === "writes_to" || relation.relationType === "routes_to") {
            score += 8;
          }
          if (relation.relationType === "contains_service" || relation.relationType === "served_by" || relation.relationType === "supports" || relation.relationType === "belongs_to") {
            score += 4;
          }

          return score;
        };

        return getScore(right, rightNode) - getScore(left, leftNode);
      })[0] ?? null;
  const relationPathGroupOptions = Array.from(
    new Set((modelDetail?.outboundRelations ?? []).map((relation) => relation.pathGroup).filter(Boolean)),
  );
  const availableRelationDefs = (modelDetail?.outboundRelations ?? []).filter((relation) =>
    selectedRelationPathGroup === "all" ? true : relation.pathGroup === selectedRelationPathGroup,
  );
  const selectedRelationDef =
    availableRelationDefs.find((relation) => relation.relationKey === relationDraft.relationKey) ??
    availableRelationDefs[0] ??
    null;
  const modelPathGroups = Array.from(
    new Set(
      [...(modelDetail?.inboundRelations ?? []), ...(modelDetail?.outboundRelations ?? [])]
        .map((relation) => relation.pathGroup)
        .filter(Boolean),
    ),
  );
  const pathGroupSections = (modelPathGroups.length > 0 ? modelPathGroups : ["default_path"]).map((pathGroup) => {
    const inboundDefs = (modelDetail?.inboundRelations ?? [])
      .filter((relation) => relation.pathGroup === pathGroup)
      .sort((left, right) => left.sortOrder - right.sortOrder);
    const outboundDefs = (modelDetail?.outboundRelations ?? [])
      .filter((relation) => relation.pathGroup === pathGroup)
      .sort((left, right) => left.sortOrder - right.sortOrder);
    const currentBindings = detail.relations.filter((relation) =>
      outboundDefs.some((definition) => definition.relationKey === relation.relationType),
    );
    const pathMeta = getCmdbPathGroupMeta(pathGroup);
    const modelLegSummary = [
      ...inboundDefs.map((relation) => `${relation.fromModelName} -> ${relation.relationName}`),
      modelDetail?.name ? `当前模型 ${modelDetail.name}` : "",
      ...outboundDefs.map((relation) => `${relation.relationName} -> ${relation.toModelName}`),
    ].filter(Boolean);

    return {
      pathGroup,
      pathMeta,
      inboundDefs,
      outboundDefs,
      currentBindings,
      modelLegSummary,
    };
  });
  const relationPathGroupMap = new Map(
    pathGroupSections.flatMap((section) =>
      section.currentBindings.map((relation) => [relation.id, section.pathGroup] as const),
    ),
  );
  const getPathGroupForRelationType = (relationType: string) =>
    pathGroupSections.find((section) =>
      section.outboundDefs.some((definition) => definition.relationKey === relationType),
    )?.pathGroup ?? null;
  const handleFocusRelation = (relationId: string) => {
    setFocusedRelationId(relationId);
    setFocusedPathGroup(relationPathGroupMap.get(relationId) ?? null);
    window.requestAnimationFrame(() => {
      document.getElementById("cmdb-instance-relations")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  const rankedRelationTargetsCache = new Map<string, RankedRelationTarget[]>();
  const getRankedRelationTargets = (
    relationDef: CmdbModelDetail["outboundRelations"][number] | null,
  ) => {
    const cacheKey = relationDef?.id ?? relationDef?.relationKey ?? "__all__";
    const cached = rankedRelationTargetsCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const rankedTargets = (instanceOptions as Awaited<ReturnType<typeof fetchCmdbList>>)
      .filter(
        (item) =>
          item.id !== detail.id &&
          (!relationDef || item.modelId === relationDef.toModelId),
      )
      .map((item) =>
        buildRankedRelationTarget({
          relationDef,
          sourceItem: detail,
          targetItem: item,
          targetContext: contextMap[item.id] ?? null,
          targetListContext: mergedListContextMap[item.id] ?? getFallbackCmdbListContext(item),
        }),
      )
    .sort((left, right) =>
      right.relationScore - left.relationScore || left.name.localeCompare(right.name, "zh-CN"),
    );
    rankedRelationTargetsCache.set(cacheKey, rankedTargets);
    return rankedTargets;
  };
  const availableRelationTargets = getRankedRelationTargets(selectedRelationDef);
  const recommendedRelationTarget = availableRelationTargets[0] ?? null;
  const highlightedRelationTargets = availableRelationTargets
    .filter((item, index) => index < 4 || item.id === relationDraft.targetInstanceId)
    .filter((item, index, list) => list.findIndex((candidate) => candidate.id === item.id) === index);
  const groupedRelationTargets = (() => {
    const recommended = recommendedRelationTarget ? [recommendedRelationTarget] : [];
    const sameOrg = availableRelationTargets.filter(
      (item) => item.id !== recommendedRelationTarget?.id && item.orgName === detail.orgName,
    );
    const others = availableRelationTargets.filter(
      (item) => item.id !== recommendedRelationTarget?.id && item.orgName !== detail.orgName,
    );

    return [
      recommended.length > 0 ? { label: "推荐目标", items: recommended } : null,
      sameOrg.length > 0 ? { label: `同组织候选 · ${detail.orgName}`, items: sameOrg } : null,
      others.length > 0 ? { label: "其他候选", items: others } : null,
    ].filter(Boolean) as Array<{ label: string; items: typeof availableRelationTargets }>;
  })();
  const nextHopSuggestionByPathGroup = new Map(
    pathGroupSections.map((section) => {
      const firstMissingRelationDef =
        section.outboundDefs.find(
          (definition) =>
            !section.currentBindings.some((binding) => binding.relationType === definition.relationKey),
        ) ?? null;
      const suggestedTarget = firstMissingRelationDef
        ? getRankedRelationTargets(firstMissingRelationDef)[0] ?? null
        : null;

      return [
        section.pathGroup,
        {
          firstMissingRelationDef,
          suggestedTarget,
        },
      ] as const;
    }),
  );
  const handleCreateRelation = async () => {
    if (!relationDraft.relationKey || !relationDraft.targetInstanceId) {
      setRelationFeedback({ tone: "error", message: "请先选择关系类型和目标实例。" });
      return;
    }

    try {
      const updated = await createCmdbInstanceRelationRequest(detail.id, relationDraft);
      setDetail(updated);
      setEditingInstanceRelationId("");
      const createdRelation =
        [...updated.relations].reverse().find(
          (relation) =>
            relation.relationType === relationDraft.relationKey &&
            relation.targetId === relationDraft.targetInstanceId,
        ) ?? null;
      setFocusedRelationId(createdRelation?.id ?? null);
      setFocusedPathGroup(createdRelation ? getPathGroupForRelationType(createdRelation.relationType) : null);
      setRelationFeedback({ tone: "success", message: "实例关系已创建，拓扑已刷新。" });
    } catch (error) {
      setRelationFeedback({ tone: "error", message: error instanceof Error ? error.message : "实例关系创建失败" });
    }
  };
  const handleUpdateBoundRelation = async () => {
    if (!editingInstanceRelationId) {
      return;
    }
    try {
      const updated = await updateCmdbInstanceRelationRequest(detail.id, editingInstanceRelationId, relationDraft);
      setDetail(updated);
      setFocusedRelationId(editingInstanceRelationId);
      setFocusedPathGroup(getPathGroupForRelationType(relationDraft.relationKey));
      setEditingInstanceRelationId("");
      setRelationFeedback({ tone: "success", message: "实例关系已更新，拓扑已刷新。" });
    } catch (error) {
      setRelationFeedback({ tone: "error", message: error instanceof Error ? error.message : "实例关系更新失败" });
    }
  };
  const handleDeleteRelation = async (relationId: string, relationLabel: string) => {
    try {
      const updated = await deleteCmdbInstanceRelationRequest(detail.id, relationId);
      setDetail(updated);
      if (editingInstanceRelationId === relationId) {
        setEditingInstanceRelationId("");
      }
      if (focusedRelationId === relationId) {
        setFocusedRelationId(null);
      }
      setRelationFeedback({ tone: "success", message: `实例关系已移除：${relationLabel}` });
    } catch (error) {
      setRelationFeedback({ tone: "error", message: error instanceof Error ? error.message : "实例关系删除失败" });
    }
  };
  const handleStartEditBoundRelation = (relation: CmdbInstanceDetail["relations"][number]) => {
    handleFocusRelation(relation.id);
    setEditingInstanceRelationId(relation.id);
    setRelationDraft({
      relationKey: relation.relationType,
      targetInstanceId: relation.targetId,
    });
  };
  const handleUpdateInstance = async () => {
    try {
      const updated = await updateCmdbInstanceRequest(detail.id, {
        ...instanceEditForm,
        fieldValues: {},
      });
      setDetail(updated);
      setRelationFeedback({ tone: "success", message: "实例基本信息已更新。" });
    } catch (error) {
      setRelationFeedback({ tone: "error", message: error instanceof Error ? error.message : "实例更新失败" });
    }
  };
  const handleDeleteInstance = async () => {
    try {
      await deleteCmdbInstanceRequest(detail.id);
      navigate("/cmdb/instances");
    } catch (error) {
      setRelationFeedback({ tone: "error", message: error instanceof Error ? error.message : "实例删除失败" });
    }
  };
  const visibleFieldCount = detail.fields.filter((field) => field.visibility === "visible").length;
  const maskedFieldCount = detail.fields.filter((field) => field.visibility === "masked").length;
  const hiddenFieldCount = detail.fields.filter((field) => field.visibility === "hidden").length;
  const prioritizedFields = [...detail.fields]
    .sort((left, right) => {
      const getFieldScore = (field: CmdbInstanceDetail["fields"][number]) => {
        let score = 0;
        const normalizedKey = `${field.key} ${field.label}`.toLowerCase();

        if (field.visibility === "visible") score += 30;
        if (field.visibility === "masked") score += 16;
        if (normalizedKey.includes("name") || normalizedKey.includes("名称")) score += 18;
        if (normalizedKey.includes("code") || normalizedKey.includes("编码")) score += 16;
        if (normalizedKey.includes("owner") || normalizedKey.includes("责任")) score += 14;
        if (normalizedKey.includes("env") || normalizedKey.includes("环境")) score += 12;
        if (normalizedKey.includes("ip")) score += 12;
        if (normalizedKey.includes("host")) score += 10;
        if (normalizedKey.includes("db") || normalizedKey.includes("库")) score += 10;
        if (normalizedKey.includes("asset")) score += 10;

        return score;
      };

      return getFieldScore(right) - getFieldScore(left) || left.label.localeCompare(right.label, "zh-CN");
    });
  const keyFields = prioritizedFields.slice(0, Math.min(4, prioritizedFields.length));
  const secondaryFields = prioritizedFields.slice(keyFields.length);
  const affectedNodeCount = topologyVisual.nodes.filter((node) => node.alertLevel === "critical" || node.alertLevel === "warning").length;
  const topologyRelationCount = topologyVisual.edges.length;
  const focusSummary = primaryAlert
    ? `当前优先围绕告警“${primaryAlert.title}”判断影响面，先看拓扑链路，再决定是否需要同步 Incident 或继续下钻数据库与业务系统。`
    : primaryIncident
      ? `当前资源已进入工单处置链路，建议先核对拓扑影响与责任升级路径，再补充字段授权与最近变更证据。`
      : primaryChange
        ? `当前无活动工单，优先结合最近变更与拓扑上下游判断风险是否已扩散，再决定是否补建告警或 Incident。`
        : "当前资源以拓扑与责任信息为主，适合用于确认影响链、责任归属和字段授权边界。";
  const fieldVisibilitySummary = hiddenFieldCount > 0
    ? `${visibleFieldCount} 项可直接查看，${maskedFieldCount} 项脱敏，${hiddenFieldCount} 项需更高权限。`
    : maskedFieldCount > 0
      ? `${visibleFieldCount} 项可直接查看，${maskedFieldCount} 项为脱敏展示。`
      : `${visibleFieldCount} 项字段当前可直接查看。`;
  const groupedEvidenceRelations = pathGroupSections.flatMap((section) =>
    section.currentBindings.map((relation) => ({
      key: `${section.pathGroup}-${relation.id}`,
      pathGroup: section.pathGroup,
      pathTitle: section.pathMeta.title,
      summary: `${detail.name} · ${getCmdbRelationLabel(relation.relationType)} · ${relation.targetName}`,
    })),
  );
  const pathExpandCards = pathGroupSections.map((section) => {
    const upstreamLine = section.inboundDefs.map((relation) => ({
      key: `path-inbound-${relation.id}`,
      title: relation.fromModelName,
      detail: getCmdbRelationLabel(relation.relationKey),
      tone: "upstream" as const,
      stateLabel: "主链上游",
      stateTone: "badge-muted",
    }));
    const currentLine = {
      key: `path-current-${section.pathGroup}`,
      title: detail.name,
      detail: modelDetail?.name ?? detail.resourceType,
      tone: "focus" as const,
      stateLabel: "当前实例",
      stateTone: "badge-info",
    };
    const downstreamLine = section.outboundDefs.map((relation) => {
      const matchedBinding =
        section.currentBindings.find((binding) => binding.relationType === relation.relationKey) ?? null;

      if (matchedBinding) {
        return {
          key: `path-bound-${matchedBinding.id}`,
          title: matchedBinding.targetName,
          detail: getCmdbRelationLabel(matchedBinding.relationType),
          tone: "bound" as const,
          stateLabel: "已绑定",
          stateTone: "badge-success",
          to: buildCmdbBreadcrumbPath(matchedBinding.targetId, detail.id, location.search),
        };
      }

      return {
        key: `path-expected-${relation.id}`,
        title: relation.toModelName,
        detail: `${relation.relationName} · 待绑定实例`,
        tone: "expected" as const,
        stateLabel: "待补",
        stateTone: "badge-warning",
      };
    });

    const sequenceItems = [...upstreamLine, currentLine, ...downstreamLine];
    const mainSequenceItems = sequenceItems.slice(0, Math.min(3, sequenceItems.length));
    const branchSequenceItems = sequenceItems.slice(mainSequenceItems.length);
    const nextHopSuggestion = nextHopSuggestionByPathGroup.get(section.pathGroup) ?? null;

    return {
      ...section,
      mainSequenceItems,
      branchSequenceItems,
      nextHopSuggestion,
    };
  });
  const completedPathCount = pathExpandCards.filter(
    (section) =>
      section.outboundDefs.length > 0 &&
      section.currentBindings.length === section.outboundDefs.length,
  ).length;
  const totalPathCount = pathExpandCards.length;
  const firstIncompletePathCard =
    pathExpandCards.find((section) => section.nextHopSuggestion?.firstMissingRelationDef) ?? null;
  const primaryPathSuggestion = firstIncompletePathCard?.nextHopSuggestion ?? null;
  const activeBoundRelationCount = detail.relations.length;
  const missingBoundRelationCount = Math.max(
    pathExpandCards.reduce(
      (total, section) => total + Math.max(section.outboundDefs.length - section.currentBindings.length, 0),
      0,
    ),
    0,
  );
  const primaryWorkbenchSuggestion =
    recommendedRelationTarget ?? primaryPathSuggestion?.suggestedTarget ?? null;
  const modelOverviewPath = detail.modelId
    ? buildCmdbModelMaintainPath(detail.modelId, {
        tab: "overview",
        fromInstanceId: detail.id,
        fromInstanceName: detail.name,
      })
    : "/cmdb/models";
  const modelRelationBasePath = detail.modelId
    ? buildCmdbModelMaintainPath(detail.modelId, {
        tab: "relations",
        fromInstanceId: detail.id,
        fromInstanceName: detail.name,
      })
    : "/cmdb/models";

  return (
    <div className="page-grid cmdb-detail-layout">
      {confirmDialog}
      <section className="panel panel-highlight cmdb-priority-panel">
        <nav className="cmdb-breadcrumbs" aria-label="CMDB 下钻路径">
          {breadcrumbItems.map((item, index) => (
            <span className="cmdb-breadcrumb-item" key={`${item.id || "list"}-${index}`}>
              {index === breadcrumbItems.length - 1 ? (
                <strong>{item.label}</strong>
              ) : (
                <Link to={item.to}>{item.label}</Link>
              )}
              {index < breadcrumbItems.length - 1 ? <span className="cmdb-breadcrumb-separator">/</span> : null}
            </span>
          ))}
        </nav>
        <div className="panel-header">
          <div>
            <h2>{detail.name}</h2>
            <p className="muted">{detail.code}</p>
          </div>
          <div className="inline-actions">
            {previousResourceId ? (
              <Link className="ghost-button" to={buildCmdbDetailPath(previousResourceId)}>
                返回上一个资源
              </Link>
            ) : null}
            <Link className="ghost-button" to="/cmdb/instances">返回资源列表</Link>
          </div>
        </div>
        <PagePurposeStrip>
          CMDB 在值班链路里不是“资源台账页”，而是承接告警下钻后的影响面、责任归属和继续联动入口。
        </PagePurposeStrip>
        {previousResourceId ? (
          <section className="panel-inline-tip">
            <strong>当前下钻来源</strong>
            <span>{`${previousResourceName} -> ${detail.name}`}</span>
          </section>
        ) : null}
        <div className="cmdb-priority-header">
          <div className="cmdb-priority-main">
            <div className="inline-actions">
              <span className={`badge ${cmdbListStatusTone[detail.status] ?? "badge-info"}`}>当前状态 {detail.status}</span>
              <span className={`badge ${affectedNodeCount > 2 ? "badge-danger" : affectedNodeCount > 1 ? "badge-warning" : "badge-success"}`}>
                拓扑 {affectedNodeCount > 2 ? "高风险" : affectedNodeCount > 1 ? "需关注" : "稳定"}
              </span>
              <span className="badge badge-info">{detail.resourceType}</span>
              <span className="badge badge-info">{detail.orgName}</span>
              <span className="badge badge-muted">{detail.resourceDomain}</span>
            </div>
            <h3>当前判断</h3>
            <p>{focusSummary}</p>
            <div className="cmdb-duty-tags">
              <span className="cmdb-duty-step cmdb-duty-step-alert">01 看当前告警 ALERT</span>
              <span className="cmdb-duty-arrow" aria-hidden="true">→</span>
              <span className="cmdb-duty-step cmdb-duty-step-topology">02 看拓扑影响 TOPOLOGY</span>
              <span className="cmdb-duty-arrow" aria-hidden="true">→</span>
              <span className="cmdb-duty-step cmdb-duty-step-owner">03 看责任归属 OWNER</span>
              <span className="cmdb-duty-arrow" aria-hidden="true">→</span>
              <span className="cmdb-duty-step cmdb-duty-step-ticket">04 决定工单闭环 INCIDENT</span>
            </div>
          </div>
          <div className="cmdb-priority-actions">
            <article className="debug-sample-card cmdb-action-card">
              <div className="debug-sample-card-main">
                <span className="field-label">主告警</span>
                <strong>{primaryAlert?.title ?? "暂无活动告警"}</strong>
                <p>{primaryAlert ? `严重度 ${primaryAlert.severity} · 状态 ${primaryAlert.status}` : "当前资源暂无需立即处理的活动告警。"} </p>
              </div>
              <div className="debug-sample-card-side">
                {primaryAlert ? <Link className="ghost-button" to={`/alerts/${primaryAlert.id}`}>进入告警研判 ↗</Link> : <span className="badge badge-muted">待触发</span>}
              </div>
            </article>
            <article className="debug-sample-card cmdb-action-card">
              <div className="debug-sample-card-main">
                <span className="field-label">在途 Incident</span>
                <strong>{primaryIncident?.title ?? "暂无在途工单"}</strong>
                <p>{primaryIncident ? `状态 ${primaryIncident.status} · 处理人 ${primaryIncident.assignee}` : "当前资源尚未进入 Incident 闭环。"} </p>
              </div>
              <div className="debug-sample-card-side">
                {primaryIncident ? <Link className="ghost-button" to={`/incidents/${primaryIncident.id}`}>进入工单处置 ↗</Link> : <span className="badge badge-muted">可待补建</span>}
              </div>
            </article>
            <article className="debug-sample-card cmdb-action-card">
              <div className="debug-sample-card-main">
                <span className="field-label">继续下钻</span>
                <strong>{preferredDrillResource?.targetName ?? "暂无相邻资源"}</strong>
                <p>{preferredDrillResource ? `关系 ${getCmdbRelationLabel(preferredDrillResource.relationType)} · 当前建议优先继续下钻这条链路。`
                  : "当前资源未配置更多相邻资源入口。"} </p>
              </div>
              <div className="debug-sample-card-side">
                {preferredDrillResource ? <Link className="ghost-button" to={buildCmdbBreadcrumbPath(preferredDrillResource.targetId, detail.id, location.search)}>进入优先下钻 ↗</Link> : <span className="badge badge-muted">无下钻</span>}
              </div>
            </article>
          </div>
        </div>
        <div className="field-grid incident-overview-grid cmdb-priority-overview-grid">
          <article className="field-card">
            <span className="field-label">拓扑影响</span>
            <strong>{affectedNodeCount} 个风险节点</strong>
            <span className="field-help">{topologyRelationCount} 条依赖关系当前可用于快速判断影响面。</span>
          </article>
          <article className="field-card">
            <span className="field-label">责任归属</span>
            <strong>{resolvedResourceContext.ownerSummary.ownerTeam}</strong>
            <span className="field-help">{resolvedResourceContext.ownerSummary.ownerRole}</span>
          </article>
          <article className="field-card">
            <span className="field-label">最近变更</span>
            <strong>{primaryChange?.title ?? "暂无高风险变更"}</strong>
            <span className="field-help">{primaryChange ? `${primaryChange.happenedAt} · ${primaryChange.owner}` : "当前未发现需要优先回看的变更记录。"}</span>
          </article>
          <article className="field-card">
            <span className="field-label">字段可见性</span>
            <strong>{detail.fieldVisibility.length > 0 ? `${detail.fieldVisibility.length} 项授权策略` : "按默认权限"}</strong>
            <span className="field-help">{fieldVisibilitySummary}</span>
          </article>
        </div>
        <div className="cmdb-path-summary-grid">
          <article className="field-card cmdb-path-summary-card">
            <span className="field-label">路径完成度</span>
            <strong>{completedPathCount} / {totalPathCount} 条默认路径已补齐</strong>
            <span className="field-help">
              {completedPathCount === totalPathCount
                ? "当前实例涉及的默认路径已经补齐，可优先转入告警、Incident 和字段治理联动。"
                : `仍有 ${Math.max(totalPathCount - completedPathCount, 0)} 条路径待继续补链。`}
            </span>
          </article>
          <article className="field-card cmdb-path-summary-card">
            <span className="field-label">首个待补路径</span>
            <strong>{firstIncompletePathCard?.pathMeta.title ?? "当前默认路径已补齐"}</strong>
            <span className="field-help">
              {primaryPathSuggestion?.firstMissingRelationDef
                ? `${primaryPathSuggestion.firstMissingRelationDef.relationName} · 待补 ${primaryPathSuggestion.firstMissingRelationDef.toModelName}`
                : "当前没有待补的默认路径关系。"}
            </span>
            {firstIncompletePathCard ? (
              <div className="inline-actions">
                <a className="ghost-button" href="#cmdb-instance-paths">查看路径卡</a>
              </div>
            ) : null}
          </article>
          <article className="field-card cmdb-path-summary-card">
            <span className="field-label">推荐补链目标</span>
            <strong>{primaryPathSuggestion?.suggestedTarget?.name ?? "当前无推荐目标"}</strong>
            <span className="field-help">{getRecommendationLead(primaryPathSuggestion?.suggestedTarget)}</span>
            {primaryPathSuggestion?.suggestedTarget ? (
              renderRecommendationEvidenceToggle(primaryPathSuggestion.suggestedTarget, "path-summary")
            ) : null}
            {primaryPathSuggestion?.suggestedTarget && firstIncompletePathCard ? (
              <div className="inline-actions">
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => {
                    setEditingInstanceRelationId("");
                    setRelationFeedback(null);
                    setSelectedRelationPathGroup(firstIncompletePathCard.pathGroup);
                    setRelationDraft({
                      relationKey: primaryPathSuggestion.firstMissingRelationDef?.relationKey ?? "",
                      targetInstanceId: primaryPathSuggestion.suggestedTarget?.id ?? "",
                    });
                    document.getElementById("cmdb-instance-relations")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                >
                  带入补链建议
                </button>
              </div>
            ) : null}
          </article>
        </div>
        <div className="cmdb-reading-nav-grid">
          <article className="field-card cmdb-reading-nav-card">
            <span className="field-label">主阅读区</span>
            <strong>路径化拓扑视图</strong>
            <p className="field-help">优先确认影响节点、下游去向和当前建议下钻对象。</p>
            <div className="inline-actions">
              <a className="ghost-button" href="#cmdb-instance-topology">进入拓扑阅读</a>
            </div>
          </article>
          <article className="field-card cmdb-reading-nav-card">
            <span className="field-label">主阅读区</span>
            <strong>默认路径展开</strong>
            <p className="field-help">先看模型默认骨架，再看当前实例已补到哪一跳。</p>
            <div className="inline-actions">
              <a className="ghost-button" href="#cmdb-instance-paths">进入默认路径</a>
              <a className="ghost-button" href="#cmdb-instance-bound-relations">看已绑定关系</a>
            </div>
          </article>
          <article className="field-card cmdb-reading-nav-card">
            <span className="field-label">次级治理区</span>
            <strong>关系治理与实例维护</strong>
            <p className="field-help">编辑实例、绑定相邻资源、核对约束和字段可见性都下沉到后续治理区。</p>
            <div className="inline-actions">
              <a className="ghost-button" href="#cmdb-instance-governance">进入治理区</a>
              <a className="ghost-button" href="#cmdb-instance-fields">看字段可见性</a>
            </div>
          </article>
        </div>
        {relationFeedback ? (
          <section className={`panel-inline-tip cmdb-inline-feedback cmdb-inline-feedback-${relationFeedback.tone}`}>
            <strong>{relationFeedback.tone === "success" ? "操作结果" : "操作失败"}</strong>
            <span>{relationFeedback.message}</span>
          </section>
        ) : null}
      </section>
      <section className="panel panel-highlight alert-section-card" id="cmdb-instance-topology">
        <div className="panel-header">
          <div>
            <h2>拓扑总览</h2>
            <p className="muted">这一层只负责给出整体影响范围、风险落点和可下钻对象。真正的业务链阅读与补链判断，以下方 `业务系统链视图` 为主。</p>
          </div>
          <div className="inline-actions">
            <button className="ghost-button" type="button" onClick={() => setTopologyScale((current) => Math.max(0.85, Number((current - 0.1).toFixed(2))))}>缩小</button>
            <button className="ghost-button" type="button" onClick={() => setTopologyScale((current) => Math.min(1.35, Number((current + 0.1).toFixed(2))))}>放大</button>
            <button className="ghost-button" type="button" onClick={() => setTopologyScale(1)}>重置</button>
          </div>
        </div>
        <div className="cmdb-topology-summary">
          <span className="badge badge-warning">{affectedNodeCount} 个风险节点</span>
          <span className="badge badge-muted">{topologyRelationCount} 条拓扑关系</span>
          <span className="badge badge-muted">{topologyVisual.nodes.length} 个可视节点</span>
          <span className="badge badge-info">{activeNode ? `当前焦点 ${activeNode.name}` : "优先看整体影响，再下钻主链"}</span>
          <span className="badge badge-muted">标签 {topologyLabelMode === "all" ? "全部显示" : topologyLabelMode === "none" ? "已隐藏" : "关键关系"}</span>
        </div>
        <div className="cmdb-topology-board">
          <div className="cmdb-topology-toolbar">
            <button className="ghost-button" type="button" onClick={() => setTopologyLabelMode("key")}>关键标签</button>
            <button className="ghost-button" type="button" onClick={() => setTopologyLabelMode("all")}>全部标签</button>
            <button className="ghost-button" type="button" onClick={() => setTopologyLabelMode("none")}>隐藏标签</button>
            <button
              className="ghost-button"
              type="button"
              onClick={() => {
                setTopologyNodePositions(
                  Object.fromEntries(topologyVisualDefault.nodes.map((node) => [node.id, { x: node.x, y: node.y }])),
                );
                setTopologyOffset({ x: 0, y: 0 });
              }}
            >
              重置布局
            </button>
          </div>
          <div
            className="cmdb-topology-viewport"
            onMouseDown={(event) => {
              const target = event.target as HTMLElement;
              if (target.closest(".cmdb-topology-node")) {
                return;
              }
              dragStateRef.current = {
                active: true,
                kind: "canvas",
                nodeId: null,
                startX: event.clientX,
                startY: event.clientY,
                originX: topologyOffset.x,
                originY: topologyOffset.y,
              };
            }}
            onMouseMove={(event) => {
              if (!dragStateRef.current.active) {
                return;
              }
              if (dragStateRef.current.kind === "node" && dragStateRef.current.nodeId) {
                const deltaX = (event.clientX - dragStateRef.current.startX) / topologyScale;
                const deltaY = (event.clientY - dragStateRef.current.startY) / topologyScale;
                setTopologyNodePositions((current) => ({
                  ...current,
                  [dragStateRef.current.nodeId as string]: {
                    x: Math.max(12, Math.min(516, dragStateRef.current.originX + deltaX)),
                    y: Math.max(12, Math.min(308, dragStateRef.current.originY + deltaY)),
                  },
                }));
                return;
              }
              const deltaX = event.clientX - dragStateRef.current.startX;
              const deltaY = event.clientY - dragStateRef.current.startY;
              setTopologyOffset({
                x: dragStateRef.current.originX + deltaX,
                y: dragStateRef.current.originY + deltaY,
              });
            }}
            onMouseUp={() => {
              dragStateRef.current.active = false;
              dragStateRef.current.nodeId = null;
            }}
            onMouseLeave={() => {
              dragStateRef.current.active = false;
              dragStateRef.current.nodeId = null;
            }}
          >
            <div
              className="cmdb-topology-stage"
              style={{ transform: `translate(${topologyOffset.x}px, ${topologyOffset.y}px) scale(${topologyScale})` }}
            >
            <svg className="cmdb-topology-lines" viewBox="0 0 680 360" aria-hidden="true">
              {topologyVisual.edges.map((edge) => {
                const from = nodeById.get(edge.from);
                const to = nodeById.get(edge.to);
                if (!from || !to) {
                  return null;
                }
                const shouldShowLabel = shouldShowTopologyEdgeLabel({
                  edge,
                  labelMode: topologyLabelMode,
                  focusNodeId: activeNode?.id ?? detail.id,
                  currentResourceId: detail.id,
                });
                const { sourceText, targetText } = getTopologyEdgeLabelParts(edge.label);
                const sourceLabelPosition = getTopologyEdgeLabelPosition({ from, to, side: "source" });
                const targetLabelPosition = getTopologyEdgeLabelPosition({ from, to, side: "target" });

                return (
                  <g key={edge.id}>
                    <line
                      x1={from.x + 80}
                      y1={from.y + 34}
                      x2={to.x + 80}
                      y2={to.y + 34}
                      className="cmdb-topology-line"
                    />
                    {shouldShowLabel ? (
                      <g className="cmdb-topology-line-label-group">
                        <text
                          x={sourceLabelPosition.x}
                          y={sourceLabelPosition.y}
                          className="cmdb-topology-line-label cmdb-topology-line-label-source"
                        >
                          {sourceText}
                        </text>
                        <text
                          x={targetLabelPosition.x}
                          y={targetLabelPosition.y}
                          className="cmdb-topology-line-label cmdb-topology-line-label-target"
                        >
                          {targetText}
                        </text>
                      </g>
                    ) : null}
                  </g>
                );
              })}
            </svg>
            {topologyVisual.nodes.map((node) => (
              <article
                key={node.id}
                className={`cmdb-topology-node cmdb-topology-node-${node.alertLevel ?? "none"}${node.id === detail.id ? " cmdb-topology-node-focus" : ""}${node.id === selectedNodeId ? " cmdb-topology-node-selected" : ""}`}
                style={{ left: node.x, top: node.y }}
                onMouseDown={(event) => {
                  event.stopPropagation();
                  setSelectedNodeId(node.id);
                  dragStateRef.current = {
                    active: true,
                    kind: "node",
                    nodeId: node.id,
                    startX: event.clientX,
                    startY: event.clientY,
                    originX: node.x,
                    originY: node.y,
                  };
                }}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId((current) => (current === node.id ? null : current))}
                onClick={() => setSelectedNodeId(node.id)}
              >
                <span className="field-label">{node.type}</span>
                {isKnownCmdbInstance(node.id, knownCmdbInstanceIds) && node.id !== detail.id ? (
                  <Link className="cmdb-topology-node-link" to={buildCmdbBreadcrumbPath(node.id, detail.id, location.search)}>{node.name}</Link>
                ) : (
                  <strong>{node.name}</strong>
                )}
                <div className="inline-actions">
                  <span className={`badge ${topologyStatusTone[node.status] ?? "badge-muted"}`}>{node.status}</span>
                  {node.id === detail.id ? <span className="badge badge-info">当前资源</span> : null}
                  {isKnownCmdbInstance(node.id, knownCmdbInstanceIds) && node.id !== detail.id ? <span className="badge badge-info">可下钻</span> : null}
                </div>
              </article>
            ))}
          </div>
          </div>
          {activeNode ? (
            <aside className="cmdb-topology-hover-card">
              <span className="field-label">{selectedNodeId ? "当前选中节点" : "当前悬停节点"}</span>
              <strong>{activeNode.name}</strong>
              <p>{activeNodeDetail?.code ?? activeNode.type} · 状态 {activeNode.status}</p>
              <div className="inline-actions">
                {activeNode.id === detail.id ? <span className="badge badge-info">当前资源</span> : null}
                {activeNode.alertLevel === "critical" ? <span className="badge badge-danger">高风险</span> : null}
                {activeNode.alertLevel === "warning" ? <span className="badge badge-warning">关注</span> : null}
                {isKnownCmdbInstance(activeNode.id, knownCmdbInstanceIds) && activeNode.id !== detail.id ? <span className="badge badge-info">可继续下钻</span> : null}
              </div>
              <div className="cmdb-topology-hover-details">
                <span>{activeNodeDetail?.orgName ?? detail.orgName} · {activeNodeDetail?.resourceDomain ?? detail.resourceDomain}</span>
                <span>责任团队：{activeNodeContext?.ownerSummary.ownerTeam ?? activeNodeDetail?.ownerTeamName ?? "待补充"}</span>
                <span>责任角色：{activeNodeContext?.ownerSummary.ownerRole ?? "待补充"}</span>
                <span>告警 / Incident：{activeNodeContext?.relatedAlerts.length ?? 0} / {activeNodeContext?.relatedIncidents.length ?? 0}</span>
                <span>最近变更：{activeNodeContext?.latestChange?.title ?? "暂无"}</span>
              </div>
              <div className="inline-actions">
                {selectedNodeId ? (
                  <button className="ghost-button" type="button" onClick={() => setSelectedNodeId(null)}>取消固定</button>
                ) : null}
                {activeNode.id === detail.id ? (
                  <a className="ghost-button" href="#cmdb-instance-governance">进入实例治理</a>
                ) : null}
                {isKnownCmdbInstance(activeNode.id, knownCmdbInstanceIds) && activeNode.id !== detail.id ? (
                  <Link className="ghost-button" to={buildCmdbBreadcrumbPath(activeNode.id, detail.id, location.search)}>查看该资源</Link>
                ) : null}
              </div>
            </aside>
          ) : null}
        </div>
        <section className="cmdb-single-band" id="cmdb-instance-paths">
          <div className="panel-header">
            <div>
              <h2>业务系统链视图</h2>
              <p className="muted">把路径化拓扑阅读和默认路径骨架合并到同一张链路卡里，先看业务系统链怎么走，再看当前实例补到了哪一步以及下一步该怎么补。</p>
            </div>
          </div>
          <div className="cmdb-path-grid">
            {pathExpandCards.map((section) => (
              <article
                className={`cmdb-path-card cmdb-path-card-anchored${focusedPathGroup === section.pathGroup ? " cmdb-path-card-focused" : ""}`}
                key={section.pathGroup}
              >
                <div className="cmdb-path-card-head">
                  <div className="cmdb-path-card-title">
                    <span className="field-label">{section.pathGroup}</span>
                    <strong>{section.pathMeta.title}</strong>
                    <p>{section.pathMeta.detail}</p>
                  </div>
                  <div className="cmdb-path-card-summary">
                    <span className={`badge ${section.currentBindings.length > 0 ? "badge-info" : "badge-muted"}`}>
                      {section.currentBindings.length > 0 ? `已绑定 ${section.currentBindings.length} 条` : "待绑定实例"}
                    </span>
                    <span className={`badge ${section.currentBindings.length === section.outboundDefs.length && section.outboundDefs.length > 0 ? "badge-success" : "badge-warning"}`}>
                      {section.currentBindings.length === section.outboundDefs.length && section.outboundDefs.length > 0 ? "主链已补齐" : "仍有待补链路"}
                    </span>
                  </div>
                </div>
                <div className="cmdb-path-line">{section.pathMeta.path}</div>
                <div className="cmdb-path-sequence">
                  {section.mainSequenceItems.map((item, index) => (
                    <Fragment key={item.key}>
                      {"to" in item && item.to ? (
                        <Link className={`cmdb-path-sequence-node cmdb-topology-pill cmdb-topology-pill-${item.tone}`} to={item.to}>
                          <div className="cmdb-path-sequence-node-head">
                            <span className={`badge ${item.stateTone}`}>{item.stateLabel}</span>
                          </div>
                          <span className="field-label">{item.detail}</span>
                          <strong>{item.title}</strong>
                        </Link>
                      ) : (
                        <div className={`cmdb-path-sequence-node cmdb-topology-pill cmdb-topology-pill-${item.tone}`}>
                          <div className="cmdb-path-sequence-node-head">
                            <span className={`badge ${item.stateTone}`}>{item.stateLabel}</span>
                          </div>
                          <span className="field-label">{item.detail}</span>
                          <strong>{item.title}</strong>
                        </div>
                      )}
                      {index < section.mainSequenceItems.length - 1 ? (
                        <span className="cmdb-path-sequence-arrow" aria-hidden="true">→</span>
                      ) : null}
                    </Fragment>
                  ))}
                </div>
                {section.branchSequenceItems.length > 0 ? (
                  <div className="cmdb-path-branch-block">
                    <span className="field-label">扩展节点 / 支链</span>
                    <div className="cmdb-path-branch-sequence">
                      {section.branchSequenceItems.map((item, index) => (
                        <Fragment key={item.key}>
                          {"to" in item && item.to ? (
                            <Link className={`cmdb-path-branch-node cmdb-topology-pill cmdb-topology-pill-${item.tone}`} to={item.to}>
                              <div className="cmdb-path-sequence-node-head">
                                <span className={`badge ${item.stateTone}`}>{item.stateLabel}</span>
                              </div>
                              <span className="field-label">{item.detail}</span>
                              <strong>{item.title}</strong>
                            </Link>
                          ) : (
                            <div className={`cmdb-path-branch-node cmdb-topology-pill cmdb-topology-pill-${item.tone}`}>
                              <div className="cmdb-path-sequence-node-head">
                                <span className={`badge ${item.stateTone}`}>{item.stateLabel}</span>
                              </div>
                              <span className="field-label">{item.detail}</span>
                              <strong>{item.title}</strong>
                            </div>
                          )}
                          {index < section.branchSequenceItems.length - 1 ? (
                            <span className="cmdb-path-sequence-arrow" aria-hidden="true">→</span>
                          ) : null}
                        </Fragment>
                      ))}
                    </div>
                  </div>
                ) : null}
                <div className="cmdb-path-stack">
                  <div className="cmdb-path-subsection">
                    <span className="field-label">下一跳补链建议</span>
                    {section.nextHopSuggestion?.firstMissingRelationDef ? (
                      <div className="cmdb-path-next-hop-card">
                        <strong>{section.nextHopSuggestion.firstMissingRelationDef.relationName}</strong>
                        <span className="field-help">
                          待补目标模型：{section.nextHopSuggestion.firstMissingRelationDef.toModelName}
                        </span>
                        {section.nextHopSuggestion.suggestedTarget ? (
                          <>
                            {renderRecommendedTargetCaption(section.nextHopSuggestion.suggestedTarget)}
                            <span className="field-help">
                              {getRecommendationLead(section.nextHopSuggestion.suggestedTarget)}
                            </span>
                            {renderRecommendationEvidenceToggle(section.nextHopSuggestion.suggestedTarget, section.pathGroup)}
                            <div className="inline-actions">
                              <button
                                className="ghost-button"
                                type="button"
                                onClick={() => {
                                  setEditingInstanceRelationId("");
                                  setRelationFeedback(null);
                                  setSelectedRelationPathGroup(section.pathGroup);
                                  setRelationDraft({
                                    relationKey: section.nextHopSuggestion?.firstMissingRelationDef?.relationKey ?? "",
                                    targetInstanceId: section.nextHopSuggestion?.suggestedTarget?.id ?? "",
                                  });
                                  document.getElementById("cmdb-instance-relations")?.scrollIntoView({ behavior: "smooth", block: "start" });
                                }}
                              >
                                带入这条建议
                              </button>
                              <Link className="ghost-button" to={buildCmdbBreadcrumbPath(section.nextHopSuggestion.suggestedTarget.id, detail.id, location.search)}>
                                查看推荐目标
                              </Link>
                            </div>
                          </>
                        ) : (
                          renderRecommendedTargetCaption(null)
                        )}
                      </div>
                    ) : (
                      <div className="cmdb-path-next-hop-card">
                        <strong>当前路径已补齐</strong>
                        <span className="field-help">这条默认路径的出边关系已经补齐，可继续回看扩展支链或转入处置联动。</span>
                      </div>
                    )}
                  </div>
                  <div className="cmdb-path-subsection">
                    <span className="field-label">主链骨架</span>
                    <div className="cmdb-evidence-list">
                      {section.modelLegSummary.length > 0 ? (
                        section.modelLegSummary.map((item) => <span key={item}>{item}</span>)
                      ) : (
                        <span>当前模型尚未补充这条路径的默认骨架。</span>
                      )}
                    </div>
                  </div>
                  <div className="cmdb-path-subsection">
                    <span className="field-label">当前绑定状态</span>
                    <div className="cmdb-evidence-list">
                      {section.currentBindings.length > 0 ? (
                        section.currentBindings.map((relation) => (
                          <button
                            className={`cmdb-path-binding-chip${focusedRelationId === relation.id ? " cmdb-path-binding-chip-active" : ""}`}
                            key={relation.id}
                            type="button"
                            onClick={() => handleFocusRelation(relation.id)}
                          >
                            <span>{getCmdbRelationLabel(relation.relationType)} · {relation.targetName}</span>
                            <span>定位到下方关系卡</span>
                          </button>
                        ))
                      ) : (
                        <span>当前实例在这条路径里还没有绑定相邻资源，可在下方补关系。</span>
                      )}
                    </div>
                  </div>
                  {section.currentBindings.length > 0 ? (
                    <div className="inline-actions">
                      <a className="ghost-button" href="#cmdb-instance-relations" onClick={() => setFocusedPathGroup(section.pathGroup)}>
                        查看该路径绑定
                      </a>
                      {detail.modelId ? (
                        <Link
                          className="ghost-button"
                          to={buildCmdbModelMaintainPath(detail.modelId, {
                            tab: "relations",
                            pathGroup: section.pathGroup,
                            fromInstanceId: detail.id,
                            fromInstanceName: detail.name,
                          })}
                        >
                          回模型路径定义
                        </Link>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="panel cmdb-readable-panel alert-section-card">
          <div className="panel-header">
            <div>
              <h2>继续处置入口</h2>
              <p className="muted">把当前值班最常用的动作和返回入口独立成单行大卡，避免和路径阅读互相抢节奏。</p>
            </div>
          </div>
          <div className="info-card-grid info-card-grid-3 cmdb-action-grid">
            <article className="field-card">
              <span className="field-label">责任团队</span>
              <strong>{resolvedResourceContext.ownerSummary.ownerTeam}</strong>
              <span className="field-help">{resolvedResourceContext.ownerSummary.ownerRole} · {resolvedResourceContext.ownerSummary.supportWindow}</span>
            </article>
            <article className="field-card">
              <span className="field-label">升级路径</span>
              <strong>{resolvedResourceContext.ownerSummary.escalationPath}</strong>
              <span className="field-help">用于高优事件升级协同与跨团队定位。</span>
            </article>
            <article className="field-card">
              <span className="field-label">回收动作</span>
              <strong>{previousResourceId ? previousResourceName : "资源态势视图"}</strong>
              <Link to={previousResourceId ? buildCmdbDetailPath(previousResourceId) : "/cmdb/instances"}>
                {previousResourceId ? "回到上一资源 ↗" : "回到资源列表 ↗"}
              </Link>
              <span className="field-help">处置完成后可直接回到来源资源或资源总览。</span>
            </article>
          </div>
        </section>
        <section className="panel cmdb-readable-panel alert-section-card" id="cmdb-instance-evidence">
          <div className="panel-header">
            <div>
              <h2>补充判断依据</h2>
              <p className="muted">关系、告警、Incident、变更和字段授权说明统一收成单独大卡，需要时再完整阅读。</p>
            </div>
          </div>
          <div className="info-card-grid info-card-grid-2">
            <article className="field-card">
              <span className="field-label">关系说明</span>
              <div className="cmdb-evidence-list">
                {groupedEvidenceRelations.length > 0 ? (
                  groupedEvidenceRelations.map((item) => (
                    <span key={item.key}>
                      {item.pathTitle} · {item.summary}
                    </span>
                  ))
                ) : (
                  topologyVisual.edges.map((edge) => {
                    const from = nodeById.get(edge.from);
                    const to = nodeById.get(edge.to);
                    return <span key={edge.id}>{from?.name ?? edge.from} · {getCmdbRelationLabel(edge.label)} · {to?.name ?? edge.to}</span>;
                  })
                )}
              </div>
            </article>
            <article className="field-card">
              <span className="field-label">字段授权说明</span>
              <div className="cmdb-evidence-list">
                {resolvedResourceContext.fieldAccessNotes.map((note) => <span key={note}>{note}</span>)}
              </div>
            </article>
            <article className="field-card">
              <span className="field-label">关联告警</span>
              <div className="cmdb-evidence-list">
                {resolvedResourceContext.relatedAlerts.length > 0 ? (
                  resolvedResourceContext.relatedAlerts.map((alert) => (
                    <span key={alert.id}>
                      <Link to={`/alerts/${alert.id}`}>{alert.title}</Link>
                      {` · ${alert.id} · 严重度 ${alert.severity} · 状态 ${alert.status}`}
                    </span>
                  ))
                ) : (
                  <span>当前资源暂无关联告警。</span>
                )}
              </div>
            </article>
            <article className="field-card">
              <span className="field-label">关联 Incident / 最近变更</span>
              <div className="cmdb-evidence-list">
                {resolvedResourceContext.relatedIncidents.length > 0 ? (
                  resolvedResourceContext.relatedIncidents.map((incident) => (
                    <span key={incident.id}>
                      <Link to={`/incidents/${incident.id}`}>{incident.title}</Link>
                      {` · ${incident.id} · 状态 ${incident.status} · 处理人 ${incident.assignee}`}
                    </span>
                  ))
                ) : (
                  <span>当前资源暂无关联 Incident。</span>
                )}
                {resolvedResourceContext.recentChanges.length > 0 ? (
                  resolvedResourceContext.recentChanges.map((change) => (
                    <span key={`${change.title}-${change.happenedAt}-${change.owner}`}>{change.title} · {change.happenedAt} · {change.owner} · 风险 {change.riskLevel}</span>
                  ))
                ) : (
                  <span>当前资源暂无最近变更记录。</span>
                )}
              </div>
            </article>
          </div>
        </section>
      </section>
      <section className="panel cmdb-readable-panel alert-section-card cmdb-relation-workbench" id="cmdb-instance-bound-relations">
        <div className="panel-header">
          <div>
            <h2>关系治理工作台</h2>
            <p className="muted">先在左侧看链路现状和下一步，再在右侧做绑定与约束确认，避免“阅读”和“修改”同时抢注意力。</p>
          </div>
          <div className="inline-actions">
            <a className="ghost-button" href="#cmdb-instance-relations">进入绑定区</a>
            <a className="ghost-button" href="#cmdb-instance-constraints">查看约束</a>
          </div>
        </div>
        <div className="cmdb-relation-workbench-summary">
          <article className="field-card cmdb-workbench-summary-card">
            <span className="field-label">已绑定关系</span>
            <strong>{activeBoundRelationCount} 条</strong>
            <span className="field-help">
              {activeBoundRelationCount > 0 ? "先回看已绑定链路，再决定是否需要改绑或补下一跳。" : "当前实例还没有相邻关系，建议先从右侧绑定区补第一跳。"}
            </span>
          </article>
          <article className="field-card cmdb-workbench-summary-card">
            <span className="field-label">待补关系</span>
            <strong>{missingBoundRelationCount} 条</strong>
            <span className="field-help">
              {missingBoundRelationCount > 0 ? "优先补默认路径里的缺口，不建议先补扩展支链。" : "默认路径关系已补齐，可按需回看编辑或扩展支链。"}
            </span>
          </article>
          <article className="field-card cmdb-workbench-summary-card">
            <span className="field-label">当前优先目标</span>
            <strong>{primaryWorkbenchSuggestion?.name ?? "待选择"}</strong>
            <span className="field-help">{getRecommendationLead(primaryWorkbenchSuggestion, "当前先在左侧确认现状，再到右侧选择关系目标。")}</span>
          </article>
        </div>
        <div className="cmdb-relation-workbench-grid">
          <section className="cmdb-relation-workbench-section cmdb-relation-workbench-section-primary">
            <div className="panel-header">
              <div>
                <h2>当前已绑定关系</h2>
                <p className="muted">这一列只负责读现状和判断下一步。先回看已绑定链路，再决定是否去右侧新增、编辑或确认关系约束。</p>
              </div>
            </div>
            <div className="cmdb-bound-relations-grid">
              {detail.relations.length > 0 ? (
                detail.relations.map((relation) => (
                  (() => {
                    const relationPathGroup = relationPathGroupMap.get(relation.id) ?? "未归组";
                    const nextHopSuggestion =
                      relationPathGroup === "未归组" ? null : nextHopSuggestionByPathGroup.get(relationPathGroup) ?? null;

                    return (
                      <article
                        className={`field-card cmdb-bound-relation-card${focusedRelationId === relation.id ? " cmdb-bound-relation-card-focused" : ""}`}
                        key={relation.id}
                      >
                        <div className="inline-actions">
                          <span className="field-label">{getCmdbRelationLabel(relation.relationType)}</span>
                          <span className="badge badge-muted">{relationPathGroup}</span>
                        </div>
                        <strong>{relation.targetName}</strong>
                        <span className="field-help">{relation.targetType} · {relation.targetId}</span>
                        {nextHopSuggestion?.firstMissingRelationDef ? (
                          <div className="cmdb-next-hop-card">
                            <span className="field-label">下一跳建议</span>
                            <strong>{nextHopSuggestion.firstMissingRelationDef.relationName}</strong>
                            <span className="field-help">
                              待补目标模型：{nextHopSuggestion.firstMissingRelationDef.toModelName}
                            </span>
                            {nextHopSuggestion.suggestedTarget ? (
                              <>
                                {renderRecommendedTargetCaption(nextHopSuggestion.suggestedTarget)}
                                <span className="field-help">
                                  {getRecommendationLead(nextHopSuggestion.suggestedTarget)}
                                </span>
                                {renderRecommendationEvidenceToggle(nextHopSuggestion.suggestedTarget, relation.id)}
                                <div className="inline-actions">
                                  <button
                                    className="ghost-button"
                                    type="button"
                                    onClick={() => {
                                      setEditingInstanceRelationId("");
                                      setRelationFeedback(null);
                                      setSelectedRelationPathGroup(relationPathGroup);
                                      setRelationDraft({
                                        relationKey: nextHopSuggestion.firstMissingRelationDef?.relationKey ?? "",
                                        targetInstanceId: nextHopSuggestion.suggestedTarget?.id ?? "",
                                      });
                                      document.getElementById("cmdb-instance-relations")?.scrollIntoView({ behavior: "smooth", block: "start" });
                                    }}
                                  >
                                    带入下一跳
                                  </button>
                                  <Link className="ghost-button" to={buildCmdbBreadcrumbPath(nextHopSuggestion.suggestedTarget.id, detail.id, location.search)}>
                                    查看推荐目标
                                  </Link>
                                </div>
                              </>
                            ) : (
                              <span className="field-help">当前没有命中可直接推荐的目标实例，建议先到下方候选区补链。</span>
                            )}
                          </div>
                        ) : (
                          <div className="cmdb-next-hop-card">
                            <span className="field-label">下一跳建议</span>
                            <span className="field-help">当前路径组的出边关系已补齐，可继续回看上游影响或扩展支链。</span>
                          </div>
                        )}
                        <div className="inline-actions">
                          <button className="ghost-button" type="button" onClick={() => handleFocusRelation(relation.id)}>
                            回看路径卡
                          </button>
                          {detail.modelId ? (
                            <Link
                              className="ghost-button"
                              to={buildCmdbModelMaintainPath(detail.modelId, {
                                tab: "relations",
                                pathGroup: relationPathGroupMap.get(relation.id) ?? undefined,
                                relationKey: relation.relationType,
                                fromInstanceId: detail.id,
                                fromInstanceName: detail.name,
                              })}
                            >
                              查看模型约束
                            </Link>
                          ) : null}
                          <button className="ghost-button" type="button" onClick={() => handleStartEditBoundRelation(relation)}>
                            编辑绑定
                          </button>
                          <Link className="ghost-button" to={buildCmdbBreadcrumbPath(relation.targetId, detail.id, location.search)}>
                            查看目标资源
                          </Link>
                          <button
                            className="ghost-button"
                            type="button"
                            onClick={() =>
                              openConfirm({
                                title: "确认移除实例绑定",
                                description: `将移除“${getCmdbRelationLabel(relation.relationType)} -> ${relation.targetName}”这条实例关系。`,
                                confirmLabel: "确认移除绑定",
                                tone: "danger",
                                onConfirm: () => handleDeleteRelation(relation.id, `${getCmdbRelationLabel(relation.relationType)} -> ${relation.targetName}`),
                              })
                            }
                          >
                            移除绑定
                          </button>
                        </div>
                      </article>
                    );
                  })()
                ))
              ) : (
                <section className="panel-inline-tip">
                  <strong>当前还没有实例关系</strong>
                  <span>先在右侧选择关系类型和目标实例，补齐当前资源的相邻绑定。</span>
                </section>
              )}
            </div>
          </section>
          <div className="cmdb-relation-workbench-side">
            <section className="cmdb-relation-workbench-section cmdb-relation-workbench-section-secondary" id="cmdb-instance-relations">
              <div className="panel-header">
                <div>
                  <h2>绑定相邻实例</h2>
                  <p className="muted">这是次级操作区。确认左侧现状后，再在这里选择关系和目标实例，创建后当前详情页会自动刷新拓扑。</p>
                </div>
                {relationFeedback ? (
                  <span className={`badge ${relationFeedback.tone === "success" ? "badge-success" : "badge-danger"}`}>{relationFeedback.message}</span>
                ) : null}
              </div>
              <div className="cmdb-form-shell">
                <div className="editor-grid">
                  <label className="field">
                    <span>路径组过滤</span>
                    <select
                      value={selectedRelationPathGroup}
                      onChange={(event) => {
                        setSelectedRelationPathGroup(event.target.value);
                        setRelationDraft((current) => ({
                          ...current,
                          relationKey: "",
                          targetInstanceId: "",
                        }));
                      }}
                    >
                      <option value="all">全部路径组</option>
                      {relationPathGroupOptions.map((pathGroup) => (
                        <option key={pathGroup} value={pathGroup}>
                          {getCmdbPathGroupMeta(pathGroup).title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>关系类型</span>
                    <select
                      value={relationDraft.relationKey}
                      onChange={(event) =>
                        setRelationDraft((current) => ({
                          ...current,
                          relationKey: event.target.value,
                          targetInstanceId: "",
                        }))
                      }
                    >
                      <option value="">请选择关系</option>
                      {availableRelationDefs.map((relation) => (
                        <option key={relation.id} value={relation.relationKey}>
                          {relation.relationName}
                        </option>
                      ))}
                    </select>
                    {selectedRelationDef ? (
                      <span className="field-help">
                        {getCmdbPathGroupMeta(selectedRelationDef.pathGroup).title} · {selectedRelationDef.cardinality} · {selectedRelationDef.direction}
                      </span>
                    ) : null}
                  </label>
                  <label className="field">
                    <span>目标实例</span>
                    <select
                      value={relationDraft.targetInstanceId}
                      onChange={(event) =>
                        setRelationDraft((current) => ({
                          ...current,
                          targetInstanceId: event.target.value,
                        }))
                      }
                    >
                      <option value="">请选择目标实例</option>
                      {groupedRelationTargets.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          {group.items.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} · {item.modelName ?? item.resourceType} · {item.orgName}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    {recommendedRelationTarget ? (
                      <span className="field-help">
                        推荐优先：{recommendedRelationTarget.name} · {recommendedRelationTarget.orgName} · {recommendedRelationTarget.status}
                        {recommendedRelationTarget.recommendationReasons.length > 0
                          ? ` · ${formatRecommendationReasons(recommendedRelationTarget.recommendationReasons)}`
                          : ""}
                      </span>
                    ) : (
                      <span className="field-help">当前筛选条件下没有匹配实例。</span>
                    )}
                  </label>
                </div>
                <div className="inline-actions">
                  {editingInstanceRelationId ? (
                    <button className="ghost-button" type="button" onClick={() => setEditingInstanceRelationId("")}>
                      取消编辑
                    </button>
                  ) : null}
                  <button className="primary-button" type="button" onClick={() => void (editingInstanceRelationId ? handleUpdateBoundRelation() : handleCreateRelation())}>
                    {editingInstanceRelationId ? "保存绑定修改" : "绑定关系"}
                  </button>
                </div>
              </div>
              {highlightedRelationTargets.length > 0 ? (
                <div className="cmdb-relation-candidate-strip">
                  {highlightedRelationTargets.map((item) => (
                    <article
                      key={item.id}
                      className={`field-card cmdb-relation-candidate-card${item.id === recommendedRelationTarget?.id ? " cmdb-relation-candidate-card-recommended" : ""}${item.id === relationDraft.targetInstanceId ? " cmdb-relation-candidate-card-selected" : ""}`}
                    >
                      <div className="inline-actions">
                        <span className="field-label">{item.modelName ?? item.resourceType}</span>
                        <span className={`badge ${item.targetListContext.topologyRisk === "critical" ? "badge-danger" : item.targetListContext.topologyRisk === "warning" ? "badge-warning" : "badge-success"}`}>
                          {item.targetListContext.topologyRisk === "critical" ? "高风险" : item.targetListContext.topologyRisk === "warning" ? "需关注" : "稳定"}
                        </span>
                        {item.id === recommendedRelationTarget?.id ? <span className="badge badge-info">推荐优先</span> : null}
                        {item.id === relationDraft.targetInstanceId ? <span className="badge badge-info">已选中</span> : null}
                      </div>
                      <strong>{item.name}</strong>
                      <span className="field-help">
                        {item.orgName} · {item.ownerTeamName} · 评分 {item.relationScore}
                      </span>
                      <span className="field-help">{getRecommendationLead(item, "当前未命中特殊推荐因子。")}</span>
                      {renderRecommendationEvidenceToggle(item, "candidate")}
                      <div className="inline-actions">
                        <button
                          className="ghost-button"
                          type="button"
                          onClick={() =>
                            setRelationDraft((current) => ({
                              ...current,
                              targetInstanceId: item.id,
                            }))
                          }
                        >
                          选中该目标
                        </button>
                        <Link className="ghost-button" to={buildCmdbBreadcrumbPath(item.id, detail.id, location.search)}>
                          查看目标资源
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              ) : null}
            </section>
            <section className="cmdb-relation-workbench-section cmdb-relation-workbench-section-secondary" id="cmdb-instance-constraints">
              <div className="panel-header">
                <div>
                  <h2>当前关系约束</h2>
                  <p className="muted">这里只负责做最后确认，避免把约束检查和链路阅读混在主列里。</p>
                </div>
              </div>
              <div className="cmdb-relation-constraint-grid">
                {selectedRelationDef ? (
                  <>
                    <article className="field-card">
                      <span className="field-label">{selectedRelationDef.pathGroup}</span>
                      <strong>{selectedRelationDef.relationName}</strong>
                      <span className="field-help">{selectedRelationDef.fromModelName} {"->"} {selectedRelationDef.toModelName}</span>
                      <span className="field-help">{selectedRelationDef.cardinality} · {selectedRelationDef.direction}</span>
                      {detail.modelId ? (
                        <div className="inline-actions">
                          <Link
                            className="ghost-button"
                            to={buildCmdbModelMaintainPath(detail.modelId, {
                              tab: "relations",
                              pathGroup: selectedRelationDef.pathGroup,
                              relationKey: selectedRelationDef.relationKey,
                              fromInstanceId: detail.id,
                              fromInstanceName: detail.name,
                            })}
                          >
                            去模型关系定义
                          </Link>
                        </div>
                      ) : null}
                    </article>
                    <article className="field-card">
                      <span className="field-label">可选目标</span>
                      <strong>{availableRelationTargets.length} 个实例</strong>
                      <span className="field-help">
                        仅显示与当前关系目标模型匹配的实例；排序优先主链方向、同组织，并叠加告警、Incident、近期变更与拓扑风险。
                      </span>
                      {recommendedRelationTarget ? (
                        <span className="field-help">
                          当前推荐 {recommendedRelationTarget.name}
                          {recommendedRelationTarget.recommendationReasons.length > 0
                            ? `，原因：${formatRecommendationReasons(recommendedRelationTarget.recommendationReasons)}`
                            : "。"}
                        </span>
                      ) : null}
                    </article>
                  </>
                ) : (
                  <section className="panel-inline-tip">
                    <strong>暂无可用关系</strong>
                    <span>
                      当前模型还没有配置可用出边关系，需先回模型维护页补关系。
                      {" "}
                      {detail.modelId ? (
                        <Link to={buildCmdbModelMaintainPath(detail.modelId, {
                          tab: "relations",
                          fromInstanceId: detail.id,
                          fromInstanceName: detail.name,
                        })}
                        >
                          前往模型关系治理 ↗
                        </Link>
                      ) : null}
                    </span>
                  </section>
                )}
              </div>
            </section>
          </div>
        </div>
      </section>
      <section className="panel cmdb-readable-panel alert-section-card" id="cmdb-instance-governance">
        <div className="panel-header">
          <div>
            <h2>治理与维护</h2>
            <p className="muted">这一段只在确认需要修改时进入。先看维护摘要，再决定是否编辑基础信息、回模型治理或执行删除。</p>
          </div>
        </div>
        <div className="cmdb-governance-summary-grid">
          <article className="field-card cmdb-governance-summary-card">
            <span className="field-label">实例概览</span>
            <strong>{detail.name}</strong>
            <span className="field-help">{detail.code} · {detail.orgName} · {detail.status}</span>
          </article>
          <article className="field-card cmdb-governance-summary-card">
            <span className="field-label">关系治理</span>
            <strong>{detail.relations.length} 条已绑定关系</strong>
            <span className="field-help">{availableRelationDefs.length} 条模型可用关系 · {availableRelationTargets.length} 个候选实例</span>
          </article>
          <article className="field-card cmdb-governance-summary-card">
            <span className="field-label">字段治理</span>
            <strong>{detail.fieldVisibility.length > 0 ? `${detail.fieldVisibility.length} 项字段策略` : "默认字段策略"}</strong>
            <span className="field-help">{visibleFieldCount} 项可见 · {maskedFieldCount} 项脱敏 · {hiddenFieldCount} 项隐藏</span>
          </article>
        </div>
        <div className="cmdb-detail-operate-grid">
          <article className="field-card cmdb-detail-operate-card cmdb-detail-operate-card-primary">
            <span className="field-label">实例维护</span>
            <strong>先看摘要，再决定是否编辑</strong>
            <p className="field-help">基础信息修改下沉到这里。若只是核对资源身份、责任团队和模型归属，优先看下面摘要即可，不必直接改表单。</p>
            <div className="cmdb-maintain-overview">
              <span>资源编码：{detail.code}</span>
              <span>责任团队：{detail.ownerTeamName}</span>
              <span>所属模型：{detail.modelName ?? detail.resourceType}</span>
            </div>
            <div className="editor-grid">
              <label className="field">
                <span>实例名称</span>
                <input value={instanceEditForm.name} onChange={(event) => setInstanceEditForm((current) => ({ ...current, name: event.target.value }))} />
              </label>
              <label className="field">
                <span>实例编码</span>
                <input value={instanceEditForm.code} onChange={(event) => setInstanceEditForm((current) => ({ ...current, code: event.target.value }))} />
              </label>
              <label className="field">
                <span>所属组织</span>
                <input value={instanceEditForm.orgName} onChange={(event) => setInstanceEditForm((current) => ({ ...current, orgName: event.target.value }))} />
              </label>
              <label className="field">
                <span>状态</span>
                <select value={instanceEditForm.status} onChange={(event) => setInstanceEditForm((current) => ({ ...current, status: event.target.value }))}>
                  <option value="running">running</option>
                  <option value="warning">warning</option>
                  <option value="critical">critical</option>
                  <option value="degraded">degraded</option>
                </select>
              </label>
              <label className="field field-span-full">
                <span>责任团队</span>
                <input value={instanceEditForm.ownerTeamName} onChange={(event) => setInstanceEditForm((current) => ({ ...current, ownerTeamName: event.target.value }))} />
              </label>
            </div>
            <div className="inline-actions">
              <button className="primary-button" type="button" onClick={() => void handleUpdateInstance()}>
                保存实例
              </button>
              <Link className="ghost-button" to={modelOverviewPath}>
                查看所属模型
              </Link>
              <a className="ghost-button" href="#cmdb-instance-fields">
                查看字段区
              </a>
            </div>
          </article>
          <article className="field-card cmdb-detail-operate-card cmdb-detail-operate-card-secondary">
            <span className="field-label">操作入口</span>
            <strong>关系、字段、模型、删除动作分开承接</strong>
            <p className="field-help">这张卡只保留跳转和高风险动作，避免编辑表单里同时塞入所有治理入口。</p>
            <div className="cmdb-model-focus-metrics">
              <span className="badge badge-info">{availableRelationDefs.length} 条模型可用关系</span>
              <span className="badge badge-muted">{availableRelationTargets.length} 个候选实例</span>
            </div>
            <div className="inline-actions">
              <a className="ghost-button" href="#cmdb-instance-relations">进入关系维护</a>
              <a className="ghost-button" href="#cmdb-instance-constraints">核对关系约束</a>
              <a className="ghost-button" href="#cmdb-instance-fields">查看字段治理</a>
              <Link className="ghost-button" to={modelRelationBasePath}>回模型关系治理</Link>
            </div>
            <div className="cmdb-danger-zone">
              <span className="field-label">高风险动作</span>
              <span className="field-help">删除前若仍有关系绑定，系统会直接阻止。建议仅在确认资源已退役后执行。</span>
              <div className="inline-actions">
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() =>
                    openConfirm({
                      title: "确认删除实例",
                      description: `实例“${detail.name}”删除后将返回 CMDB 实例列表。若当前仍存在绑定关系，后端会继续阻止删除。`,
                      confirmLabel: "确认删除实例",
                      tone: "danger",
                      onConfirm: () => handleDeleteInstance(),
                    })
                  }
                >
                  删除实例
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>
      <section className="panel cmdb-readable-panel" id="cmdb-instance-fields">
        <div className="panel-header">
          <div>
            <h2>资源字段与可见性</h2>
            <p className="muted">先看关键字段，再按需展开完整台账和权限边界，避免字段区重新占满阅读主线。</p>
          </div>
        </div>
        <div className="cmdb-governance-summary-grid">
          <article className="field-card cmdb-governance-summary-card">
            <span className="field-label">关键字段</span>
            <strong>{keyFields.length} 项优先展示</strong>
            <span className="field-help">优先展示身份、责任和环境类字段，适合快速核对资源口径。</span>
          </article>
          <article className="field-card cmdb-governance-summary-card">
            <span className="field-label">完整字段</span>
            <strong>{detail.fields.length} 项</strong>
            <span className="field-help">其余字段下沉到折叠区，只有需要时再完整展开。</span>
          </article>
          <article className="field-card cmdb-governance-summary-card">
            <span className="field-label">可见性分布</span>
            <strong>{visibleFieldCount} / {maskedFieldCount} / {hiddenFieldCount}</strong>
            <span className="field-help">分别对应可见、脱敏、隐藏三类字段策略。</span>
          </article>
        </div>
        <div className="field-grid incident-overview-grid cmdb-key-field-grid">
          {keyFields.map((field) => (
            <div key={field.key} className="field-card cmdb-key-field-card">
              <span className="field-label">{field.label}</span>
              <strong>{field.value}</strong>
              <span className={`badge ${visibilityTone[field.visibility]}`}>{field.visibility}</span>
              {field.reason ? <span className="field-help">{field.reason}</span> : null}
            </div>
          ))}
        </div>
        {secondaryFields.length > 0 ? (
          <details className="cmdb-field-details">
            <summary>查看其余字段与权限说明</summary>
            <div className="field-grid incident-overview-grid">
              {secondaryFields.map((field) => (
                <div key={field.key} className="field-card">
                  <span className="field-label">{field.label}</span>
                  <strong>{field.value}</strong>
                  <span className={`badge ${visibilityTone[field.visibility]}`}>{field.visibility}</span>
                  {field.reason ? <span className="field-help">{field.reason}</span> : null}
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </section>
    </div>
  );
};

const severityTone: Record<string, string> = {
  critical: "badge-danger",
  high: "badge-warning",
  medium: "badge-info",
  low: "badge-muted",
};

const alertStatusTone: Record<string, string> = {
  open: "badge-danger",
  acknowledged: "badge-warning",
  monitoring: "badge-info",
  resolved: "badge-success",
};

const runbookStatusTone: Record<string, string> = {
  pending: "badge-muted",
  in_progress: "badge-warning",
  ready: "badge-success",
};

const runbookStatusLabel: Record<AlertRunbookStep["status"], string> = {
  pending: "待安排",
  in_progress: "执行中",
  ready: "已就绪",
};

const getNextRunbookStatus = (
  status: AlertRunbookStep["status"],
): AlertRunbookStep["status"] | null => {
  switch (status) {
    case "pending":
      return "in_progress";
    case "in_progress":
      return "ready";
    case "ready":
    default:
      return null;
  }
};

const getRunbookActionLabel = (status: AlertRunbookStep["status"]) => {
  switch (status) {
    case "pending":
      return "开始执行";
    case "in_progress":
      return "标记就绪";
    case "ready":
    default:
      return "已完成";
  }
};

const resolveAlertCmdbTarget = (detail: AlertDetail) => {
  const topologyMappedItem = detail.topology.find((item) => item.resourceId || cmdbNameToIdMap[item.name]);
  return (
    alertToCmdbFallbackMap[detail.id] ||
    detail.rootResourceId ||
    cmdbNameToIdMap[detail.rootResourceName] ||
    topologyMappedItem?.resourceId ||
    (topologyMappedItem ? cmdbNameToIdMap[topologyMappedItem.name] : "") ||
    ""
  );
};

const resolveTopologyResourceId = (item: AlertDetail["topology"][number]) =>
  item.resourceId || cmdbNameToIdMap[item.name] || "";

const incidentStatusTone: Record<string, string> = {
  新建: "badge-info",
  处理中: "badge-warning",
  待验证: "badge-info",
  已解决: "badge-success",
};

const mapIncidentStatusToAlertStatus = (incidentStatus: string) => {
  switch (incidentStatus) {
    case "待验证":
      return "monitoring";
    case "已解决":
      return "resolved";
    case "新建":
    case "处理中":
    default:
      return "acknowledged";
  }
};

const resolveIncidentCmdbTarget = (detail: IncidentDetail) =>
  cmdbNameToIdMap[detail.rootResourceName] || alertToCmdbFallbackMap[detail.sourceAlertId] || "";

const AlertsPage = ({
  userKey,
  activeTenantScope,
}: {
  userKey: AppUserKey | null;
  activeTenantScope: TenantMockScope;
}) => {
  const [items, setItems] = useState<AlertSummary[]>([]);
  const [alertVisibleColumns, setAlertVisibleColumns] = useState<string[]>([
    "index",
    "title",
    "severity",
    "status",
    "resource",
    "org",
    "team",
    "ticket",
    "incident",
  ]);

  useEffect(() => {
    if (!userKey) {
      return;
    }
    void fetchAlerts(userKey, activeTenantScope.id).then(setItems);
  }, [activeTenantScope.id, userKey]);

  const visibleItems = filterAlertsByTenantScope(items, activeTenantScope);
  const criticalCount = visibleItems.filter((item) => item.severity === "critical").length;
  const pendingIncidentCount = visibleItems.filter((item) => !item.linkedIncidentId).length;
  const acknowledgedCount = visibleItems.filter((item) => item.status === "acknowledged").length;
  const metricDerivedCount = visibleItems.filter((item) => Boolean(metricAlertContextMap[item.id])).length;
  const sortedItems = useMemo(
    () =>
      [...visibleItems].sort((left, right) => {
        const getPriorityScore = (item: AlertSummary) => {
          let score = 0;
          if (item.severity === "critical") score += 40;
          if (!item.linkedIncidentId) score += 24;
          if (item.status === "acknowledged") score += 16;
          if (metricAlertContextMap[item.id]) score += 10;
          if (item.severity === "high") score += 6;
          return score;
        };

        return getPriorityScore(right) - getPriorityScore(left);
      }),
    [visibleItems],
  );
  const alertColumnOptions = [
    { key: "index", label: "序号" },
    { key: "title", label: "告警标题" },
    { key: "severity", label: "严重度" },
    { key: "status", label: "状态" },
    { key: "resource", label: "主资源" },
    { key: "org", label: "组织" },
    { key: "team", label: "责任团队" },
    { key: "ticket", label: "开单状态" },
    { key: "incident", label: "关联 Incident" },
  ];
  const priorityPickItems = sortedItems.slice(0, 3);
  const {
    page: alertTablePage,
    setPage: setAlertTablePage,
    pageSize: alertTablePageSize,
    setPageSize: setAlertTablePageSize,
    totalPages: alertTotalPages,
    pagedItems: pagedAlertItems,
    pageStart: alertPageStart,
    pageEnd: alertPageEnd,
  } = useTablePagination({
    items: sortedItems,
    resetDeps: [visibleItems],
  });

  return (
    <section className="panel alert-list-panel">
      <div className="panel-header">
        <div>
          <h2>告警列表</h2>
          <p className="muted">{"主链第 03 步：先选案，再进入详情完成判断、下钻和转工单决策。"}</p>
        </div>
      </div>
      <FlowSequenceCard
        activeTone="analysis"
        steps={[
          {
            index: "01",
            shortLabel: "洞察",
            code: "INSIGHT",
            title: "先回看风险洞察信号",
            summary: "先从智能指标洞察确认异常趋势、动态基线和前置信号，判断这条告警是突然爆发还是长期累积。",
            actionLabel: "进入指标洞察",
            to: "/integrations/connectors",
            tone: "insight",
          },
          {
            index: "02",
            shortLabel: "治理",
            code: "GOVERN",
            title: "再核对事件治理前置条件",
            summary: "再回到事件接入治理确认原始事件、映射规则、调试回放和标准事件是否可信，避免带着错误映射直接进入研判。",
            actionLabel: "进入事件治理",
            to: "/events",
            tone: "govern",
          },
          {
            index: "03",
            shortLabel: "研判",
            code: "ANALYSIS",
            title: "再看高优告警与拓扑判断",
            summary: "优先判断 critical 告警、未开单告警和指标派生链路，结合 CMDB 拓扑、规则变更和知识命中确认当前主判断。",
            actionLabel: "进入告警列表",
            to: "/alerts",
            tone: "analysis",
          },
          {
            index: "04",
            shortLabel: "闭环",
            code: "CLOSURE",
            title: "最后决定 Incident 闭环动作",
            summary: "进入详情后确认根因候选、影响范围和工单动作，决定是否转 Incident。",
            actionLabel: "进入工单处置",
            to: "/incidents",
            tone: "closure",
          },
        ]}
      />
      <div className="field-grid alert-list-summary-grid">
        <article className="field-card">
          <span className="field-label">待判断总量</span>
          <strong>{visibleItems.length}</strong>
          <span className="field-help">当前视角下待研判告警总数</span>
        </article>
        <article className="field-card">
          <span className="field-label">Critical</span>
          <strong>{criticalCount}</strong>
          <span className="field-help">优先处理的高风险告警</span>
        </article>
        <article className="field-card">
          <span className="field-label">未开单</span>
          <strong>{pendingIncidentCount}</strong>
          <span className="field-help">尚未进入 Incident 闭环</span>
        </article>
        <article className="field-card">
          <span className="field-label">已确认中</span>
          <strong>{acknowledgedCount}</strong>
          <span className="field-help">已进入值班确认阶段</span>
        </article>
        <article className="field-card">
          <span className="field-label">指标派生</span>
          <strong>{metricDerivedCount}</strong>
          <span className="field-help">适合继续下钻指标链路</span>
        </article>
      </div>
      <section className="panel-inline-tip alert-list-inline-tip">
        <strong>查看建议</strong>
        <span>列表页只负责快速排序与选择告警，根因证据、拓扑影响、指标链路和工单回写统一放到详情页承接。当前已按 {activeTenantScope.label} 收口。</span>
      </section>
      <div className="alert-priority-picks">
        {priorityPickItems.map((item, index) => (
          <article className="analysis-hub-card alert-priority-pick-card" key={`priority-${item.id}`}>
            <span className="field-label">优先处理 {String(index + 1).padStart(2, "0")}</span>
            <strong>{item.title}</strong>
            <p>
              {item.severity === "critical" ? "Critical" : item.severity === "high" ? "High" : "普通优先级"} ·
              {" "}
              {!item.linkedIncidentId ? "未开单" : "已关联网单"} ·
              {" "}
              {metricAlertContextMap[item.id] ? "指标派生，适合继续下钻指标链路" : "外部告警，优先判断映射与资源是否可信"}
            </p>
            <div className="inline-actions">
              <Link className="ghost-button" to={`/alerts/${item.id}`}>进入详情判断</Link>
              {item.linkedIncidentId ? <Link className="ghost-button" to={`/incidents/${item.linkedIncidentId}`}>查看 Incident</Link> : null}
            </div>
          </article>
        ))}
      </div>
      <TableToolbar
        className="alert-table-toolbar"
        columnSettings={(
          <ColumnSettingsPopover
            options={alertColumnOptions}
            visibleKeys={alertVisibleColumns}
            defaultKeys={["index", "title", "severity", "status", "resource", "org", "team", "ticket", "incident"]}
            onToggle={(key, checked) => {
              setAlertVisibleColumns((prev) => (checked ? [...prev, key] : prev.filter((entry) => entry !== key)));
            }}
            onSelectAll={() => setAlertVisibleColumns(alertColumnOptions.map((item) => item.key))}
            onReset={() => setAlertVisibleColumns(["index", "title", "severity", "status", "resource", "org", "team", "ticket", "incident"])}
          />
        )}
        pageSizeValue={alertTablePageSize}
        onPageSizeChange={setAlertTablePageSize}
        summary={`当前显示 ${alertPageStart}-${alertPageEnd} / ${sortedItems.length} 条，第 ${alertTablePage} / ${alertTotalPages} 页`}
      />
      <TableShell className="alert-list-table-shell">
      <table className="data-table alert-list-table table-min-1120">
        <thead>
          <tr>
            {alertVisibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
            {alertVisibleColumns.includes("title") ? <th>告警标题</th> : null}
            {alertVisibleColumns.includes("severity") ? <th>严重度</th> : null}
            {alertVisibleColumns.includes("status") ? <th>状态</th> : null}
            {alertVisibleColumns.includes("resource") ? <th>主资源</th> : null}
            {alertVisibleColumns.includes("org") ? <th>组织</th> : null}
            {alertVisibleColumns.includes("team") ? <th>责任团队</th> : null}
            {alertVisibleColumns.includes("ticket") ? <th>开单状态</th> : null}
            {alertVisibleColumns.includes("incident") ? <th>关联 Incident</th> : null}
          </tr>
        </thead>
        <tbody>
          {pagedAlertItems.map((item, index) => (
            <tr key={item.id}>
              {alertVisibleColumns.includes("index") ? <td className="table-index-cell">{alertPageStart + index}</td> : null}
              {alertVisibleColumns.includes("title") ? (
                <td>
                  <div className="cmdb-list-cell-stack">
                    <Link to={`/alerts/${item.id}`}>{item.title}</Link>
                    <span>
                      {metricAlertContextMap[item.id] ? "指标派生告警" : "外部告警"} ·
                      {" "}
                      {!item.linkedIncidentId
                        ? "当前仍未开单，建议优先确认是否需要转 Incident"
                        : "已有关联工单，建议先判断告警与工单结论是否一致"}
                    </span>
                  </div>
                </td>
              ) : null}
              {alertVisibleColumns.includes("severity") ? <td><span className={`badge ${severityTone[item.severity] ?? "badge-info"}`}>{item.severity}</span></td> : null}
              {alertVisibleColumns.includes("status") ? <td><span className={`badge ${alertStatusTone[item.status] ?? "badge-muted"}`}>{item.status}</span></td> : null}
              {alertVisibleColumns.includes("resource") ? (
                <td>
                  <div className="cmdb-list-cell-stack">
                    <span>{item.rootResourceName}</span>
                    <span>主资源对象</span>
                  </div>
                </td>
              ) : null}
              {alertVisibleColumns.includes("org") ? (
                <td>
                  <div className="cmdb-list-cell-stack">
                    <span>{item.orgName}</span>
                    <span>{userKey === "hq_admin" ? "总部可见范围" : "当前子厂授权范围"}</span>
                  </div>
                </td>
              ) : null}
              {alertVisibleColumns.includes("team") ? (
                <td>
                  <div className="cmdb-list-cell-stack">
                    <span>{item.assignedTeamName}</span>
                    <span>当前责任团队</span>
                  </div>
                </td>
              ) : null}
              {alertVisibleColumns.includes("ticket") ? (
                <td>
                  <div className="cmdb-list-cell-stack">
                    <span>{item.incidentStatus ?? "未开单"}</span>
                    <span>{item.linkedIncidentId ? "已进入闭环" : "仍需判断是否转单"}</span>
                  </div>
                </td>
              ) : null}
              {alertVisibleColumns.includes("incident") ? (
                <td>
                  {item.linkedIncidentId ? <Link to={`/incidents/${item.linkedIncidentId}`}>{item.linkedIncidentId}</Link> : "未关联"}
                </td>
              ) : null}
            </tr>
          ))}
          {sortedItems.length === 0 ? (
            <tr>
              <td className="knowledge-empty-cell" colSpan={alertVisibleColumns.length}>当前租户视角下没有可展示的告警。</td>
            </tr>
          ) : null}
        </tbody>
      </table>
      </TableShell>
      <TablePagination
        summary={`显示 ${alertPageStart}-${alertPageEnd} / ${sortedItems.length}`}
        onPrevious={() => setAlertTablePage((prev) => Math.max(1, prev - 1))}
        onNext={() => setAlertTablePage((prev) => Math.min(alertTotalPages, prev + 1))}
        previousDisabled={alertTablePage === 1}
        nextDisabled={alertTablePage === alertTotalPages}
      />
    </section>
  );
};

const AlertDetailPage = ({
  userKey,
  activeTenantScope,
}: {
  userKey: AppUserKey | null;
  activeTenantScope: TenantMockScope;
}) => {
  const { id = "" } = useParams();
  const [detail, setDetail] = useState<AlertDetail | null>(null);
  const [incidentState, setIncidentState] = useState<string | null>(null);
  const [orchestrationMessage, setOrchestrationMessage] = useState("");

  useEffect(() => {
    if (!userKey || !id) {
      return;
    }
    void fetchAlertDetail(id, userKey, activeTenantScope.id).then(setDetail);
  }, [activeTenantScope.id, id, userKey]);

  const timelineItems = useMemo(
    () =>
      detail
        ? [
        ...detail.changes.map((item) => ({
          id: `change-${item.id}`,
          happenedAt: `2026-04-14 ${item.happenedAt}`,
          title: item.title,
          type: "最近变更",
          detail: `${item.owner} · 风险 ${item.riskLevel}`,
        })),
        ...detail.relatedMappingChanges.map((item) => ({
          id: `mapping-${item.historyId}`,
          happenedAt: item.changedAt,
          title: item.summary,
          type: "规则变更",
          detail: `规则 ${item.ruleId} · 历史 ${item.historyId}${item.auditLogId ? ` · 审计 ${item.auditLogId}` : ""}`,
        })),
        ...detail.auditClues.map((item) => ({
          id: `audit-${item.auditLogId}`,
          happenedAt: item.happenedAt,
          title: item.action,
          type: "审计线索",
          detail: `审计 ${item.auditLogId} · ${item.detail}`,
        })),
        ...(detail.linkedIncidentId || incidentState
          ? [
              {
                id: `incident-${detail.linkedIncidentId ?? incidentState ?? "draft"}`,
                happenedAt: detail.openedAt,
                title: detail.linkedIncidentId ? `已关联 ${detail.linkedIncidentId}` : "已创建 Incident",
                type: "工单联动",
                detail: `告警状态 ${detail.status} · 开单状态 ${detail.incidentStatus ?? incidentState ?? "新建"}`,
              },
            ]
          : []),
      ].sort((left, right) => right.happenedAt.localeCompare(left.happenedAt))
        : [],
    [detail, incidentState],
  );

  if (!detail) {
    return <section className="panel"><h2>加载中</h2></section>;
  }

  if (!isResourceVisibleInTenantScope({ orgName: detail.orgName, resourceDomain: detail.resourceDomain }, activeTenantScope)) {
    return <PlaceholderPage title="当前视角无权查看该告警" description={`该告警不在 ${activeTenantScope.label} 的前端 mock 可见范围内。`} />;
  }

  const cmdbTargetId = resolveAlertCmdbTarget(detail);
  const metricContext = metricAlertContextMap[detail.id] ?? null;
  const metricEvidenceCards = metricAlertEvidenceMap[detail.id] ?? [];
  const cmdbTargetItem =
    detail.topology.find((item) => resolveTopologyResourceId(item) === cmdbTargetId) ??
    detail.topology.find((item) => resolveTopologyResourceId(item)) ??
    null;
  const topologyFocusSummary = cmdbTargetItem
    ? `${cmdbTargetItem.name} 当前是这条告警最适合进入 CMDB 下钻的主资源，建议先确认它的上下游影响链，再决定是否继续扩大到业务系统或数据库侧。`
    : "当前建议通过 CMDB 先确认影响链，再判断异常是否已向上下游继续扩散。";
  const topologyStepSummary = detail.id === "alert-002"
    ? "先在 CMDB 看数据库与上游主机的依赖链，再核对是否已经从数据库瓶颈放大到应用层。"
    : "先在 CMDB 看主机、数据库和服务侧链路是否共同支持当前判断，再决定是否继续扩大影响范围。";
  const incidentDraftLink = `/incidents/create?fromAlert=${encodeURIComponent(detail.id)}`;
  const existingIncidentLink = detail.linkedIncidentId ? `/incidents/${detail.linkedIncidentId}` : "/incidents";
  const resourceCreateLink = `/cmdb/instances?fromAlert=${encodeURIComponent(detail.id)}&mode=create`;
  const resourceAssociateLink = cmdbTargetId ? `/cmdb/instances/${cmdbTargetId}` : "/cmdb/instances";
  const syncedAlertStatusPreview = detail.incidentStatus ? mapIncidentStatusToAlertStatus(detail.incidentStatus) : detail.status;
  const incidentClosureHint = detail.incidentStatus === "待验证"
    ? "当前 Incident 已把来源告警推进到恢复验证阶段，建议继续观察恢复指标和业务反馈。"
    : detail.incidentStatus === "已解决"
      ? "当前 Incident 已完成闭环，来源告警应进入已解决状态，建议最后核对知识沉淀和审计线索。"
      : detail.linkedIncidentId
        ? "当前 Incident 仍在处理中，来源告警保持 acknowledged，建议继续回看工单执行与 runbook 完成度。"
        : "当前告警尚未进入 Incident 闭环，仍需决定是否升级建单。";
  const closureStageToneClass = detail.incidentStatus === "已解决"
    ? "alert-closure-stage-resolved"
    : detail.incidentStatus === "待验证"
      ? "alert-closure-stage-monitoring"
      : detail.linkedIncidentId
        ? "alert-closure-stage-active"
        : "alert-closure-stage-pending";
  const closureStageLabel = detail.incidentStatus === "已解决"
    ? "已完成闭环"
    : detail.incidentStatus === "待验证"
      ? "恢复验证中"
      : detail.linkedIncidentId
        ? "处理中"
        : "待进入闭环";

  const handleCreateIncident = async () => {
    const incident = await createIncident(detail.id, userKey ?? undefined, activeTenantScope.id);
    setIncidentState(`${incident.id} / ${incident.status}`);
    setOrchestrationMessage(`已转入 ${incident.id}，当前工单状态 ${incident.status}。`);
    setDetail((current) =>
      current
        ? {
            ...current,
            status: incident.sourceAlertStatus ?? current.status,
            incidentStatus: incident.status,
            linkedIncidentId: incident.id,
          }
        : current,
    );
  };

  const handleNotifyTeam = async () => {
    const updated = await notifyAlertTeamRequest(detail.id, userKey ?? undefined, activeTenantScope.id);
    setDetail(updated);
    setOrchestrationMessage(`已通知 ${updated.assignedTeamName}，并写入审计线索。`);
  };

  const handleAdvanceRunbook = async (step: AlertRunbookStep) => {
    const nextStatus = getNextRunbookStatus(step.status);
    if (!nextStatus) {
      setOrchestrationMessage(`步骤“${step.title}”当前已是 ${runbookStatusLabel[step.status]}。`);
      return;
    }

    const updated = await updateAlertRunbookStepRequest(
      detail.id,
      step.id,
      { status: nextStatus },
      userKey ?? undefined,
      activeTenantScope.id,
    );
    setDetail(updated);
    setOrchestrationMessage(`步骤“${step.title}”已更新为 ${runbookStatusLabel[nextStatus]}。`);
  };

  return (
    <div className="alert-detail-layout alert-detail-layout-wide">
      <section className="alert-detail-main">
      <section className="panel panel-highlight alert-overview-panel" id="alert-overview">
        <div className="panel-header">
          <div>
            <h2>{detail.title}</h2>
            <p className="muted">{detail.description}</p>
          </div>
          <div className="inline-actions">
            <span className={`badge ${severityTone[detail.severity] ?? "badge-info"}`}>{detail.severity}</span>
            {orchestrationMessage ? <span className="badge badge-success">{orchestrationMessage}</span> : null}
          </div>
        </div>
        <PagePurposeStrip>
          告警详情页先回答“这条告警是否真实成立、影响到哪里、该不该转 Incident”，再继续查看根因证据、拓扑影响和处置闭环。
        </PagePurposeStrip>
        {metricContext ? (
          <section className="panel-inline-tip">
            <strong>{metricContext.mode === "metric_derived_alert" ? "指标派生告警" : "外部告警"}</strong>
            <span>{metricContext.message}</span>
          </section>
        ) : null}
        <div className="field-grid alert-overview-grid">
          <div className="field-card">
            <span className="field-label">主资源</span>
            <strong>{detail.rootResourceName}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">责任团队</span>
            <strong>{detail.assignedTeamName}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">告警状态</span>
            <strong>{detail.status}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">开单状态</span>
            <strong>{incidentState ?? detail.incidentStatus ?? "未开单"}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">关联 Incident</span>
            <strong>
              {detail.linkedIncidentId ? <Link to={`/incidents/${detail.linkedIncidentId}`}>{detail.linkedIncidentId}</Link> : "未关联"}
            </strong>
          </div>
        </div>
        <div className="inline-actions alert-overview-actions">
          {detail.linkedIncidentId ? (
            <Link className="primary-button" to={`/incidents/${detail.linkedIncidentId}`}>查看 Incident</Link>
          ) : (
            <button className="primary-button" onClick={handleCreateIncident}>创建 Incident</button>
          )}
          <button className="ghost-button" type="button" onClick={() => void handleNotifyTeam()}>
            通知责任团队
          </button>
        </div>
      </section>
      <section className="panel alert-section-card">
        <div className="alert-section-heading">
          <span className="alert-section-index">00</span>
          <div>
            <h2>就地补录与关联</h2>
            <p className="muted">当前研判如果缺工单或资源上下文，就在这里直接补齐，不要离开这条告警再回头找配置入口。</p>
          </div>
        </div>
        <div className="analysis-hub-grid">
          <article className="analysis-hub-card">
            <strong>工单动作</strong>
            <p>{detail.linkedIncidentId ? "当前已有关联 Incident，可直接回看执行状态；如需拆分，也可以继续生成新的工单草稿。" : "当前尚未生成 Incident，可直接新建工单，或先进入列表挂接已有在途工单。"}</p>
            <div className="inline-actions">
              <Link className="ghost-button" to={incidentDraftLink}>{detail.linkedIncidentId ? "再建工单草稿 ↗" : "新建工单 ↗"}</Link>
              <Link className="ghost-button" to={existingIncidentLink}>{detail.linkedIncidentId ? "进入当前工单 ↗" : "关联已有工单 ↗"}</Link>
            </div>
          </article>
          <article className="analysis-hub-card">
            <strong>资源动作</strong>
            <p>{cmdbTargetId ? "当前已识别出优先下钻资源，可直接继续做人工关联；如果识别不稳定，也可以回到资源台账补录实例。" : "当前资源识别仍需人工补齐，可先进入资源实例台账新建实例，再把这条告警挂接到现有资源。"}</p>
            <div className="inline-actions">
              <Link className="ghost-button" to={resourceCreateLink}>新建资源实例 ↗</Link>
              <Link className="ghost-button" to={resourceAssociateLink}>{cmdbTargetId ? "关联现有资源 ↗" : "进入资源台账 ↗"}</Link>
            </div>
          </article>
        </div>
      </section>
      <section className="panel alert-section-card" id="alert-actions">
        <div className="alert-section-heading">
          <span className="alert-section-index">01</span>
          <div>
            <h2>当前判断与下钻顺序</h2>
            <p className="muted">先明确当前主判断和下一步动作，再按“指标到拓扑，再到变更与知识，最后到工单”顺序闭合证据，不在上半页平铺重复入口。</p>
          </div>
        </div>
        <div className="alert-judgment-headline">
          <article className="field-card">
            <span className="field-label">当前主判断</span>
            <strong>{detail.aiSuggestion.rootCauseHint}</strong>
            <span className="field-help">置信度 {detail.aiSuggestion.confidence}</span>
          </article>
          <article className="field-card">
            <span className="field-label">下一步动作</span>
            <strong>{detail.aiSuggestion.recommendedAction}</strong>
            <span className="field-help">优先看指标和拓扑是否共同支持当前判断，再决定是否继续扩大影响范围。</span>
          </article>
          <article className="field-card">
            <span className="field-label">最需要回看</span>
            <strong>{detail.changes[0]?.title ?? detail.relatedMappingChanges[0]?.summary ?? "暂无高优先级变更"}</strong>
            <span className="field-help">优先判断是不是最近变更或规则调整放大了当前告警。</span>
          </article>
        </div>
        <div className="incident-sequence-tags" aria-label="告警研判下钻顺序">
          <div className="incident-sequence-tag incident-sequence-tag-insight incident-sequence-tag-active">
            <span>01</span>
            <strong>指标<em>METRICS</em></strong>
          </div>
          <span className="incident-sequence-tag-arrow" aria-hidden="true">→</span>
          <div className="incident-sequence-tag incident-sequence-tag-cmdb">
            <span>02</span>
            <strong>拓扑<em>CMDB</em></strong>
          </div>
          <span className="incident-sequence-tag-arrow" aria-hidden="true">→</span>
          <div className="incident-sequence-tag incident-sequence-tag-knowledge">
            <span>03</span>
            <strong>变更<em>KNOWLEDGE</em></strong>
          </div>
          <span className="incident-sequence-tag-arrow" aria-hidden="true">→</span>
          <div className="incident-sequence-tag incident-sequence-tag-closure">
            <span>04</span>
            <strong>闭环<em>INCIDENT</em></strong>
          </div>
        </div>
        <div className="inline-actions">
          <a className="ghost-button" href="#alert-metrics-context">先看关键指标</a>
          <a className="ghost-button" href="#alert-topology-context">再看拓扑影响</a>
          <a className="ghost-button" href="#alert-knowledge-context">再看变更与知识</a>
          {detail.linkedIncidentId ? (
            <Link className="ghost-button" to={`/incidents/${detail.linkedIncidentId}`}>最后看 Incident</Link>
          ) : (
            <a className="ghost-button" href="#alert-incident-context">最后看工单动作</a>
          )}
        </div>
      </section>
      <section className="panel alert-section-card" id="alert-metrics-context">
        <div className="alert-section-heading">
          <span className="alert-section-index">02</span>
          <div>
            <h2>关键指标</h2>
            <p className="muted">先看分层证据卡，确认关键指标是否先于告警抬升，再判断这是单点阈值触发还是系统性趋势异常。</p>
          </div>
        </div>
        <div className="detail-section-topline">
          <span className="badge badge-info">先看分层证据</span>
        </div>
        {metricContext ? (
          <section className="panel-inline-tip">
            <strong>业务系统联动</strong>
            <span>{metricContext.prompt}</span>
            <div className="inline-actions">
              <Link className="ghost-button" to={`/integrations/connectors?system=${encodeURIComponent(metricContext.systemId)}&fromAlert=${encodeURIComponent(detail.id)}#metric-business-system`}>进入业务系统指标链 ↗</Link>
            </div>
          </section>
        ) : null}
        {metricEvidenceCards.length > 0 ? (
          <div className="alert-metric-layer-grid">
            {metricEvidenceCards.map((item) => (
              <article className="field-card alert-metric-layer-card" key={`${detail.id}-${item.layer}-${item.signal}`}>
                <span className="field-label">{item.layer}</span>
                <strong>{item.name}</strong>
                <span className="field-help">{item.signal}</span>
                <p>{item.summary}</p>
                <div className="field-help">当前值：{item.value}</div>
                <div className="field-help">动态基线：{item.baseline}</div>
                <div className="field-help">趋势：{item.trend}</div>
                {item.resourceId ? (
                  <div className="inline-actions">
                    <Link className="ghost-button" to={`/cmdb/instances/${item.resourceId}`}>
                      {item.resourceId === cmdbTargetId ? "进入优先资源链 ↗" : "查看资源模型 ↗"}
                    </Link>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        ) : null}
        <div className="metric-summary-grid">
          {detail.metrics.map((item) => (
            <article className="field-card metric-summary-card" key={item.metric}>
              <span className="field-label">{item.metric}</span>
              <strong>{item.value}</strong>
              <span className="field-help">基线 {item.baseline}</span>
              <span className="field-help">趋势 {item.trend}</span>
            </article>
          ))}
        </div>
      </section>
      <section className="panel alert-section-card" id="alert-topology-context">
        <div className="alert-section-heading">
          <span className="alert-section-index">03</span>
          <div>
            <h2>拓扑与影响</h2>
            <p className="muted">再看上下游资源和依赖关系是否已经支持当前影响范围判断，确认异常是否已扩散到数据库或服务侧。</p>
          </div>
        </div>
        <div className="detail-section-topline">
          <span className="badge badge-info">当前影响 {detail.topology.length} 个拓扑节点</span>
          {cmdbTargetId ? <Link className="ghost-button" to={`/cmdb/instances/${cmdbTargetId}`}>进入 CMDB 看影响链 ↗</Link> : null}
        </div>
        <div className="field-grid incident-overview-grid">
          <article className="field-card">
            <span className="field-label">优先下钻资源</span>
            <strong>{cmdbTargetItem?.name ?? detail.rootResourceName}</strong>
            <span className="field-help">{topologyFocusSummary}</span>
          </article>
          <article className="field-card">
            <span className="field-label">进入 CMDB 先看什么</span>
            <strong>{detail.id === "alert-002" ? "先看数据库与上游主机" : "先看主机与下游数据库"}</strong>
            <span className="field-help">{topologyStepSummary}</span>
          </article>
        </div>
        <div className="compact-entity-list compact-entity-list-wide">
          {detail.topology.map((item) => {
            const topologyResourceId = resolveTopologyResourceId(item);
            return (
            <article className="compact-history-card" key={item.id}>
              <div className="compact-history-meta">
                <span className="badge badge-info">{item.type}</span>
                <span>{item.status}</span>
                {item.relationLabel ? <span>{getCmdbRelationLabel(item.relationLabel)}</span> : null}
                {topologyResourceId === cmdbTargetId ? <span className="badge badge-info">优先下钻</span> : null}
              </div>
              <strong>{topologyResourceId ? <Link to={`/cmdb/instances/${topologyResourceId}`}>{item.name}</Link> : item.name}</strong>
              <div className="field-help">
                {item.relationLabel
                  ? `${getCmdbRelationLabel(item.relationLabel)}${topologyResourceId === cmdbTargetId ? "，建议先从这个资源确认影响链。" : "，用于补足上下游关系判断。"}`
                  : topologyResourceId
                    ? "可继续进入 CMDB 查看该资源的上下游影响链。"
                    : "当前节点用于补足服务侧影响判断。"}
              </div>
              {topologyResourceId ? (
                <div className="inline-actions">
                  <Link className="ghost-button" to={`/cmdb/instances/${topologyResourceId}`}>
                    {topologyResourceId === cmdbTargetId ? "进入优先资源链 ↗" : "补看关联资源 ↗"}
                  </Link>
                </div>
              ) : null}
            </article>
          );})}
        </div>
      </section>
      <section className="panel panel-highlight alert-section-card" id="alert-knowledge-context">
        <div className="alert-section-heading">
          <span className="alert-section-index">04</span>
          <div>
            <h2>补充判断依据</h2>
            <p className="muted">指标和拓扑确认后，再回到这里看最近变更、规则变更、知识命中和审计线索，判断当前根因是否受配置变化放大。</p>
          </div>
        </div>
        {knowledgeAlertTargetMap[detail.id] ? (
          <div className="panel-inline-tip">
            <strong>知识命中</strong>
            <span>当前告警已命中知识规则，建议结合预案和历史处置经验一起判断是否需要立即转 Incident。</span>
            <div className="inline-actions">
              <Link className="ghost-button" to={getKnowledgeDocumentLink(knowledgeAlertTargetMap[detail.id])}>查看命中知识</Link>
              <Link className="ghost-button" to={getKnowledgeWorkbenchLink(knowledgeAlertTargetMap[detail.id], "bindings")}>治理命中规则</Link>
            </div>
          </div>
        ) : null}
        <div className="root-cause-grid alert-judgment-grid">
          <article className="analysis-hub-card">
            <span className="field-label">AI Judgment</span>
            <strong>{detail.aiSuggestion.rootCauseHint}</strong>
            <p>推荐动作：{detail.aiSuggestion.recommendedAction}</p>
            <div className="field-help">置信度：{detail.aiSuggestion.confidence}</div>
          </article>
          <article className="analysis-hub-card">
            <span className="field-label">Recent Change</span>
            <strong>{detail.changes[0]?.title ?? "暂无最近变更"}</strong>
            <p>
              {detail.changes[0]
                ? `${detail.changes[0].owner} · ${detail.changes[0].happenedAt} · 风险 ${detail.changes[0].riskLevel}`
                : "当前未发现直接关联的高风险变更。"}
            </p>
            <div className="field-help">用于判断故障是否与近期上线、任务切换或配置调整直接相关。</div>
          </article>
          <article className="analysis-hub-card">
            <span className="field-label">Rule Change</span>
            <strong>{detail.relatedMappingChanges[0]?.summary ?? "暂无规则变更影响"}</strong>
            <p>
              {detail.relatedMappingChanges[0]
                ? `规则 ${detail.relatedMappingChanges[0].ruleId} · 历史 ${detail.relatedMappingChanges[0].historyId}`
                : "当前未发现影响本次解释结果的近期规则改动。"}
            </p>
            <div className="field-help">用于回答“这次命中的资源、团队或分类，是否因近期规则调整而变化”。</div>
          </article>
          <article className="analysis-hub-card">
            <span className="field-label">Audit Clue</span>
            <strong>{detail.auditClues[0]?.action ?? "暂无审计线索"}</strong>
            <p>
              {detail.auditClues[0]
                ? `${detail.auditClues[0].happenedAt} · ${detail.auditClues[0].detail}`
                : "当前未发现直接相关的权限、流程或配置审计动作。"}
            </p>
            <div className="field-help">用于补充判断当前异常是否与最近的权限访问、流程操作或配置回写有关。</div>
          </article>
        </div>
        <section className="root-cause-evidence-panel">
          <h3>证据链与补充线索</h3>
          <ul className="plain-list">
            {detail.evidence.map((item, index) => (
              <li key={`${item.source}-${index}`}>
                {item.source} · {item.summary}
              </li>
            ))}
          </ul>
        </section>
      </section>
      <section className="panel alert-section-card">
        <div className="alert-section-heading">
          <span className="alert-section-index">05</span>
          <div>
            <h2>处置编排</h2>
            <p className="muted">当判断已经基本成立后，再把 AI 建议、责任团队和 ITIL 工单入口收敛成值班动作清单。</p>
          </div>
        </div>
        <section className="panel-inline-tip">
          <strong>值班顺序</strong>
          <span>先确认抑制与归并，再通知责任团队，最后决定是否升级为 Incident 并持续回写结论。</span>
        </section>
        <div className="runbook-list runbook-list-horizontal">
          {detail.recommendedRunbook.map((item, index) => (
            <article key={item.id} className="runbook-card runbook-card-horizontal">
              <div className="runbook-stage-index">{String(index + 1).padStart(2, "0")}</div>
              <div className="runbook-card-header">
                <strong>{item.title}</strong>
                <span className={`badge ${runbookStatusTone[item.status] ?? "badge-muted"}`}>{runbookStatusLabel[item.status]}</span>
              </div>
              <p className="muted">{item.description}</p>
              <div className="field-help">责任建议：{item.ownerHint}</div>
              <div className="inline-actions">
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => void handleAdvanceRunbook(item)}
                  disabled={item.status === "ready"}
                >
                  {getRunbookActionLabel(item.status)}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="panel alert-section-card" id="alert-incident-context">
        <div className="alert-section-heading">
          <span className="alert-section-index">06</span>
          <div>
            <h2>工单回写</h2>
            <p className="muted">展示来自 Incident 的最新处置结论，帮助值班人员快速判断当前告警是否已完成根因确认和临时缓解。</p>
          </div>
        </div>
        <article className={`alert-closure-stage-card ${closureStageToneClass}`}>
          <div className="alert-closure-stage-main">
            <span className="field-label">闭环同步结果</span>
            <strong>{closureStageLabel}</strong>
            <p>{incidentClosureHint}</p>
          </div>
          <div className="alert-closure-stage-side">
            <div className="alert-closure-stage-metric">
              <span>Incident</span>
              <strong>{incidentState ?? detail.incidentStatus ?? "未开单"}</strong>
            </div>
            <div className="alert-closure-stage-metric">
              <span>Alert</span>
              <strong>{syncedAlertStatusPreview}</strong>
            </div>
            {detail.linkedIncidentId ? (
              <Link className="ghost-button" to={`/incidents/${detail.linkedIncidentId}`}>进入工单闭环 ↗</Link>
            ) : (
              <button className="ghost-button" type="button" onClick={handleCreateIncident}>立即创建 Incident ↗</button>
            )}
          </div>
        </article>
        <div className="field-grid">
          <article className="field-card">
            <span className="field-label">当前状态</span>
            <strong>{incidentState ?? detail.incidentStatus ?? "未开单"}</strong>
            <span className="field-help">{detail.linkedIncidentId ?? "当前告警尚未生成 Incident"}</span>
          </article>
          <article className="field-card">
            <span className="field-label">告警同步状态</span>
            <strong>
              <span className={`badge ${alertStatusTone[syncedAlertStatusPreview] ?? "badge-muted"}`}>{syncedAlertStatusPreview}</span>
            </strong>
            <span className="field-help">
              {detail.linkedIncidentId
                ? `当前已由 ${detail.incidentStatus ?? "处理中"} 的 Incident 反向推动告警状态同步。`
                : "尚未进入 Incident 闭环，当前保持告警自身状态。"}
            </span>
          </article>
          <article className="field-card">
            <span className="field-label">最新结论</span>
            <strong>{detail.latestIncidentConclusion?.summary ?? "暂无回写结论"}</strong>
            <span className="field-help">
              {detail.latestIncidentConclusion
                ? `${detail.latestIncidentConclusion.incidentId} · ${detail.latestIncidentConclusion.updatedAt}`
                : "等待 Incident 回写"}
            </span>
          </article>
          <article className="field-card">
            <span className="field-label">下一步动作</span>
            <strong>{detail.linkedIncidentId ? "回看工单执行与恢复验证" : "决定是否升级为 Incident"}</strong>
            <span className="field-help">确保告警状态、责任团队和工单结论保持一致回写，并让告警状态与 Incident 阶段同步。</span>
          </article>
        </div>
      </section>
      <section className="panel alert-section-card" id="alert-activity-stream">
        <div className="detail-section-topline">
          <div className="alert-section-heading alert-section-heading-inline">
            <span className="alert-section-index">07</span>
            <div>
              <h2>事件活动流</h2>
              <p className="muted">把时间线和关联日志合并到一处，避免值班时上下反复来回翻页。</p>
            </div>
          </div>
          <span className="badge badge-info">收尾阶段查看</span>
        </div>
        <section className="root-cause-evidence-panel activity-stream-panel">
          <h3>时间排序记录</h3>
          <ul className="plain-list activity-stream-list">
            {timelineItems.map((item) => (
              <li key={item.id} className="activity-stream-item">
                <div className="activity-stream-head">
                  <span>{item.happenedAt}</span>
                  <strong>{item.title}</strong>
                  <span className="badge badge-info">{item.type}</span>
                </div>
                <div className="field-help">{item.detail}</div>
              </li>
            ))}
          </ul>
        </section>
        <section className="root-cause-evidence-panel">
          <h3>关联日志</h3>
          <ul className="plain-list">
            {detail.logs.map((item) => (
              <li key={item.id}>
                [{item.level}] {item.timestamp} · {item.message}
              </li>
            ))}
          </ul>
        </section>
      </section>
      </section>
    </div>
  );
};

const IncidentsPage = ({
  userKey,
  activeTenantScope,
}: {
  userKey: AppUserKey | null;
  activeTenantScope: TenantMockScope;
}) => {
  const [items, setItems] = useState<IncidentSummary[]>([]);
  const [alerts, setAlerts] = useState<AlertSummary[]>([]);
  const [incidentVisibleColumns, setIncidentVisibleColumns] = useState<string[]>([
    "index",
    "id",
    "title",
    "priority",
    "status",
    "sourceStatus",
    "group",
    "assignee",
    "sourceAlert",
    "changes",
    "audit",
  ]);

  useEffect(() => {
    if (!userKey) {
      return;
    }
    void fetchIncidents(userKey, activeTenantScope.id).then(setItems);
    void fetchAlerts(userKey, activeTenantScope.id).then(setAlerts);
  }, [activeTenantScope.id, userKey]);

  const allowedAlertIds = getAllowedAlertIdSet(alerts, activeTenantScope);
  const visibleItems = filterIncidentsByTenantScope(items, allowedAlertIds);
  const inProgressCount = visibleItems.filter((item) => item.status === "处理中").length;
  const verifyCount = visibleItems.filter((item) => item.status === "待验证").length;
  const withConclusionCount = visibleItems.filter((item) => item.resolutionSummary).length;
  const attentionCount = visibleItems.filter(
    (item) => item.priority === "P1" || item.priority === "P2" || (item.relatedChangeCount ?? 0) > 0 || (item.auditClueCount ?? 0) > 0,
  ).length;
  const incidentColumnOptions = [
    { key: "index", label: "序号" },
    { key: "id", label: "ID" },
    { key: "title", label: "标题" },
    { key: "priority", label: "优先级" },
    { key: "status", label: "状态" },
    { key: "sourceStatus", label: "来源告警状态" },
    { key: "group", label: "处理组" },
    { key: "assignee", label: "处理人" },
    { key: "sourceAlert", label: "来源告警" },
    { key: "changes", label: "规则变更" },
    { key: "audit", label: "审计线索" },
  ];
  const {
    page: incidentTablePage,
    setPage: setIncidentTablePage,
    pageSize: incidentTablePageSize,
    setPageSize: setIncidentTablePageSize,
    totalPages: incidentTotalPages,
    pagedItems: pagedIncidentItems,
    pageStart: incidentPageStart,
    pageEnd: incidentPageEnd,
  } = useTablePagination({
    items: visibleItems,
    resetDeps: [visibleItems],
  });

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Incident 列表</h2>
          <p className="muted">Incident 执行与回写中心，适合在完成判断后继续推进、记录和闭环。</p>
        </div>
        <div className="inline-actions">
          <Link className="ghost-button" to="/incidents/create">新建工单</Link>
          <Link className="ghost-button" to="/incidents/rules">建单规则</Link>
          <Link className="ghost-button" to="/incidents/sync">ITSM 对接</Link>
        </div>
      </div>
      <section className="panel-inline-tip">
        <strong>当前租户视角</strong>
        <span>{activeTenantScope.label}，当前 Incident 通过来源告警链路按前端 mock 规则裁剪。</span>
      </section>
      <div className="info-card-grid info-card-grid-4">
        <article className="help-support-card">
          <strong>处理中 Incident</strong>
          <p>{inProgressCount} 个工单正在推进，建议优先看执行动作是否落地、责任人是否明确。</p>
        </article>
        <article className="help-support-card">
          <strong>待验证工单</strong>
          <p>{verifyCount} 个工单已进入验证阶段，需要结合告警恢复和业务反馈决定是否关闭。</p>
        </article>
        <article className="help-support-card">
          <strong>已回写结论</strong>
          <p>{withConclusionCount} 个工单已经补充处置结论，可继续同步到来源告警和知识库。</p>
        </article>
        <article className="help-support-card">
          <strong>重点关注</strong>
          <p>{attentionCount} 个工单同时关联规则变更、审计线索或高优先级，建议优先进入详情页。</p>
        </article>
      </div>
      <TableToolbar
        className="incident-table-toolbar"
        columnSettings={(
          <ColumnSettingsPopover
            options={incidentColumnOptions}
            visibleKeys={incidentVisibleColumns}
            defaultKeys={["index", "id", "title", "priority", "status", "sourceStatus", "group", "assignee", "sourceAlert", "changes", "audit"]}
            onToggle={(key, checked) => {
              setIncidentVisibleColumns((prev) => (checked ? [...prev, key] : prev.filter((entry) => entry !== key)));
            }}
            onSelectAll={() => setIncidentVisibleColumns(incidentColumnOptions.map((item) => item.key))}
            onReset={() => setIncidentVisibleColumns(["index", "id", "title", "priority", "status", "sourceStatus", "group", "assignee", "sourceAlert", "changes", "audit"])}
          />
        )}
        pageSizeValue={incidentTablePageSize}
        onPageSizeChange={setIncidentTablePageSize}
        summary={`当前显示 ${incidentPageStart}-${incidentPageEnd} / ${visibleItems.length} 条，第 ${incidentTablePage} / ${incidentTotalPages} 页`}
      />
      <TableShell className="alert-list-table-shell">
        <table className="data-table alert-list-table table-min-1120">
          <thead>
            <tr>
              {incidentVisibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
              {incidentVisibleColumns.includes("id") ? <th>ID</th> : null}
              {incidentVisibleColumns.includes("title") ? <th>标题</th> : null}
              {incidentVisibleColumns.includes("priority") ? <th>优先级</th> : null}
              {incidentVisibleColumns.includes("status") ? <th>状态</th> : null}
              {incidentVisibleColumns.includes("sourceStatus") ? <th>来源告警状态</th> : null}
              {incidentVisibleColumns.includes("group") ? <th>处理组</th> : null}
              {incidentVisibleColumns.includes("assignee") ? <th>处理人</th> : null}
              {incidentVisibleColumns.includes("sourceAlert") ? <th>来源告警</th> : null}
              {incidentVisibleColumns.includes("changes") ? <th>规则变更</th> : null}
              {incidentVisibleColumns.includes("audit") ? <th>审计线索</th> : null}
            </tr>
          </thead>
          <tbody>
            {pagedIncidentItems.map((item, index) => (
              <tr key={item.id}>
                {incidentVisibleColumns.includes("index") ? <td className="table-index-cell">{incidentPageStart + index}</td> : null}
                {incidentVisibleColumns.includes("id") ? <td><Link to={`/incidents/${item.id}`}>{item.id}</Link></td> : null}
                {incidentVisibleColumns.includes("title") ? <td>{item.title}</td> : null}
                {incidentVisibleColumns.includes("priority") ? <td>{item.priority}</td> : null}
                {incidentVisibleColumns.includes("status") ? <td>{item.status}</td> : null}
                {incidentVisibleColumns.includes("sourceStatus") ? <td>{item.sourceAlertStatus ?? "待同步"}</td> : null}
                {incidentVisibleColumns.includes("group") ? <td>{item.assignmentGroup}</td> : null}
                {incidentVisibleColumns.includes("assignee") ? <td>{item.assignee}</td> : null}
                {incidentVisibleColumns.includes("sourceAlert") ? <td>{item.sourceAlertId}</td> : null}
                {incidentVisibleColumns.includes("changes") ? <td>{item.relatedChangeCount ?? 0}</td> : null}
                {incidentVisibleColumns.includes("audit") ? <td>{item.auditClueCount ?? 0}</td> : null}
              </tr>
            ))}
            {visibleItems.length === 0 ? (
              <tr>
                <td className="knowledge-empty-cell" colSpan={incidentVisibleColumns.length}>当前租户视角下没有可展示的 Incident。</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </TableShell>
      <TablePagination
        summary={`显示 ${incidentPageStart}-${incidentPageEnd} / ${visibleItems.length}`}
        onPrevious={() => setIncidentTablePage((prev) => Math.max(1, prev - 1))}
        onNext={() => setIncidentTablePage((prev) => Math.min(incidentTotalPages, prev + 1))}
        previousDisabled={incidentTablePage === 1}
        nextDisabled={incidentTablePage === incidentTotalPages}
      />
    </section>
  );
};

const IncidentCreatePage = () => {
  const location = useLocation();
  const [statusMessage, setStatusMessage] = useState("");
  const searchParams = new URLSearchParams(location.search);
  const sourceAlertId = searchParams.get("fromAlert") || "";
  const sourceEventId = searchParams.get("fromEvent") || "";
  const defaultSourceValue = sourceAlertId || sourceEventId || "manual";
  const defaultSourceLabel = sourceAlertId
    ? `告警 ${sourceAlertId}`
    : sourceEventId
      ? `标准事件 ${sourceEventId}`
      : "手动创建";
  const defaultTitle =
    (sourceAlertId ? alertIdToTitleMap[sourceAlertId] : "") ||
    (sourceEventId ? eventIdToTitleMap[sourceEventId] : "") ||
    "MES 交易库连接数逼近上限";
  const defaultResourceId =
    (sourceAlertId ? alertToCmdbFallbackMap[sourceAlertId] : "") ||
    (sourceEventId ? eventToCmdbMap[sourceEventId] : "") ||
    "cmdb-db-001";
  const defaultPriority = sourceAlertId === "alert-001" ? "P1" : "P2";
  const defaultAssignmentGroup =
    defaultResourceId === "cmdb-host-001"
      ? "MES 平台组"
      : defaultResourceId === "cmdb-host-002"
        ? "质量平台组"
        : "数据库平台组";
  const sourceSummary = sourceAlertId
    ? `当前从告警 ${sourceAlertId} 进入，建议直接沿用告警的主资源、责任组和知识命中结果建单。`
    : sourceEventId
      ? `当前从标准事件 ${sourceEventId} 进入，建议沿用事件标准化后的主资源和规则结果生成 Incident。`
      : "当前为手动建单模式，需自行补齐主资源、责任组和来源对象。";
  const sourceOptions = [
    { value: defaultSourceValue, label: defaultSourceLabel },
    { value: "alert-002", label: "告警 alert-002" },
    { value: "alert-003", label: "告警 alert-003" },
    { value: "evt-2002", label: "标准事件 evt-2002" },
    { value: "evt-2010", label: "标准事件 evt-2010" },
    { value: "manual", label: "手动创建" },
  ].filter((item, index, array) => array.findIndex((candidate) => candidate.value === item.value) === index);

  return (
    <div className="page-grid page-grid-wide">
      <section className="panel panel-highlight">
        <div className="panel-header">
          <div>
            <h2>新建工单</h2>
            <p className="muted">支持手动建单，也支持后续从告警、事件和资源详情一键转 Incident。</p>
          </div>
          <div className="inline-actions">
            {statusMessage ? <span className="badge badge-success">{statusMessage}</span> : null}
            <button className="primary-button" type="button" onClick={() => setStatusMessage("已创建草稿 incident-draft-001")}>保存草稿</button>
          </div>
        </div>
        <section className="panel-inline-tip">
          <strong>当前带入</strong>
          <span>{sourceSummary}</span>
        </section>
        <div className="info-card-grid info-card-grid-3">
          {incidentCreationWays.map((item) => (
            <article className="help-support-card" key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="panel settings-primary-panel">
        <div className="panel-header">
          <div>
            <h2>Incident 草稿</h2>
            <p className="muted">先确定来源对象、主资源和责任组，再决定优先级与 SLA。</p>
          </div>
        </div>
        <div className="editor-grid">
          <label className="field">
            <span>工单标题</span>
            <input defaultValue={defaultTitle} />
          </label>
          <label className="field">
            <span>工单类型</span>
            <select defaultValue="incident">
              <option value="incident">Incident</option>
              <option value="problem">Problem</option>
              <option value="task">Task</option>
            </select>
          </label>
          <label className="field">
            <span>优先级</span>
            <select defaultValue={defaultPriority}>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
              <option value="P3">P3</option>
            </select>
          </label>
          <label className="field">
            <span>来源对象</span>
            <select defaultValue={defaultSourceValue}>
              {sourceOptions.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>主资源</span>
            <select defaultValue={defaultResourceId}>
              <option value="cmdb-db-001">MES 交易库主实例</option>
              <option value="cmdb-host-001">MES 网关应用主机</option>
              <option value="cmdb-host-002">QMS 追溯应用主机</option>
              <option value="cmdb-db-002">QMS 追溯库主实例</option>
            </select>
          </label>
          <label className="field">
            <span>责任组</span>
            <select defaultValue={defaultAssignmentGroup}>
              <option value="数据库平台组">数据库平台组</option>
              <option value="MES 平台组">MES 平台组</option>
              <option value="质量平台组">质量平台组</option>
            </select>
          </label>
          <label className="field field-span-full">
            <span>处置说明</span>
            <input defaultValue={`已根据${defaultSourceLabel}自动带入主资源、责任组和知识预案，值班人员补充现场动作后再派单。`} />
          </label>
        </div>
      </section>
    </div>
  );
};

const IncidentRulePage = () => (
  <div className="page-grid page-grid-wide">
    <section className="panel panel-highlight">
      <div className="panel-header">
        <div>
          <h2>建单规则</h2>
          <p className="muted">把告警、事件和工单对象打通，支持自动建议建单、自动建单和关联已有工单。</p>
        </div>
        <div className="inline-actions">
          <button className="primary-button" type="button">新增规则</button>
        </div>
      </div>
      <div className="info-card-grid info-card-grid-3">
        {incidentRuleCards.map((item) => (
          <article className="help-support-card" key={item.title}>
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </article>
        ))}
      </div>
    </section>
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>规则样例</h2>
          <p className="muted">先从高优告警建单，再逐步放开自动建单范围。</p>
        </div>
      </div>
      <div className="info-card-grid info-card-grid-3">
        <article className="field-card">
          <span className="field-label">rule-incident-001</span>
          <strong>critical 告警自动建议建单</strong>
          <span className="field-help">条件：critical 且 5 分钟未恢复</span>
        </article>
        <article className="field-card">
          <span className="field-label">rule-incident-002</span>
          <strong>数据库连接数异常自动建单</strong>
          <span className="field-help">条件：database + 连接使用率持续高位 + 已匹配责任组</span>
        </article>
        <article className="field-card">
          <span className="field-label">rule-incident-003</span>
          <strong>重复告警关联已有工单</strong>
          <span className="field-help">条件：同主资源 + 同规则 + 24 小时内已有在途工单</span>
        </article>
      </div>
    </section>
  </div>
);

const IncidentSyncPage = () => (
  <div className="page-grid page-grid-wide">
    <section className="panel panel-highlight">
      <div className="panel-header">
        <div>
          <h2>ITSM 对接</h2>
          <p className="muted">支持对接第三方 ITSM，但统一排障工作面仍保留在本平台。</p>
        </div>
        <div className="inline-actions">
          <button className="primary-button" type="button">新增 ITSM 连接</button>
        </div>
      </div>
      <div className="info-card-grid info-card-grid-3">
        {itsmSyncCards.map((item) => (
          <article className="help-support-card" key={item.title}>
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </article>
        ))}
      </div>
    </section>
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>同步策略</h2>
          <p className="muted">先保留平台 Incident 对象，再决定哪些字段和状态回写外部系统。</p>
        </div>
      </div>
      <div className="field-grid">
        <article className="field-card">
          <span className="field-label">外部系统</span>
          <strong>ServiceNow / Jira / 自研 ITSM</strong>
          <span className="field-help">后续统一接连接器配置与字段映射。</span>
        </article>
        <article className="field-card">
          <span className="field-label">编号策略</span>
          <strong>平台编号 + 外部编号双保留</strong>
          <span className="field-help">方便排障、审计和跨系统检索。</span>
        </article>
        <article className="field-card">
          <span className="field-label">状态回写</span>
          <strong>处理中 / 待验证 / 已解决</strong>
          <span className="field-help">后续可按工单类型和系统单独配置映射。</span>
        </article>
      </div>
    </section>
  </div>
);

const IncidentDetailPage = ({
  userKey,
  activeTenantScope,
}: {
  userKey: AppUserKey | null;
  activeTenantScope: TenantMockScope;
}) => {
  const { id = "" } = useParams();
  const [detail, setDetail] = useState<IncidentDetail | null>(null);
  const [sourceAlertDetail, setSourceAlertDetail] = useState<AlertDetail | null>(null);
  const [nextStatus, setNextStatus] = useState("处理中");
  const [noteDraft, setNoteDraft] = useState("已核对近期配置变更，准备继续验证业务影响。");
  const [conclusionDraft, setConclusionDraft] = useState("已定位根因并完成临时处置，待继续观察告警恢复情况。");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    if (!id || !userKey) {
      return;
    }
    void fetchIncidentDetail(id, userKey, activeTenantScope.id).then((data) => {
      setDetail(data);
      setNextStatus(data.status);
    });
  }, [activeTenantScope.id, id, userKey]);

  useEffect(() => {
    if (!detail?.sourceAlertId || !userKey) {
      return;
    }
    void fetchAlertDetail(detail.sourceAlertId, userKey, activeTenantScope.id).then(setSourceAlertDetail);
  }, [activeTenantScope.id, detail?.sourceAlertId, userKey]);

  if (!detail) {
    return <section className="panel"><h2>加载中</h2></section>;
  }

  if (
    sourceAlertDetail &&
    !isResourceVisibleInTenantScope(
      { orgName: sourceAlertDetail.orgName, resourceDomain: sourceAlertDetail.resourceDomain },
      activeTenantScope,
    )
  ) {
    return <PlaceholderPage title="当前视角无权查看该 Incident" description={`该工单来源告警不在 ${activeTenantScope.label} 的前端 mock 可见范围内。`} />;
  }

  const cmdbTargetId = resolveIncidentCmdbTarget(detail);
  const runbookSteps = sourceAlertDetail?.recommendedRunbook ?? [];
  const runbookReadyCount = runbookSteps.filter((item) => item.status === "ready").length;
  const incompleteRunbookSteps = runbookSteps.filter((item) => item.status !== "ready");
  const hasConclusion = Boolean((conclusionDraft || detail.resolutionSummary || "").trim());
  const canMoveToVerification = runbookSteps.length > 0 ? incompleteRunbookSteps.length === 0 : false;
  const canMoveToResolved = canMoveToVerification && hasConclusion;
  const syncedAlertStatusPreview = mapIncidentStatusToAlertStatus(nextStatus);
  const verificationBlockReason =
    incompleteRunbookSteps.length > 0
      ? `来源告警仍有 ${incompleteRunbookSteps.length} 个 runbook 步骤未完成：${incompleteRunbookSteps.map((item) => item.title).join(" / ")}。`
      : "当前仍未回读到来源告警 runbook，暂不建议推进到待验证。";
  const resolvedBlockReason = !canMoveToVerification
    ? verificationBlockReason
    : !hasConclusion
      ? "请先补充处置结论回写，再推进到已解决。"
      : "";
  const statusGuardHint = nextStatus === "待验证"
    ? canMoveToVerification
      ? "来源告警 runbook 已完成，可进入待验证。"
      : verificationBlockReason
    : nextStatus === "已解决"
      ? canMoveToResolved
        ? "runbook 与结论已齐备，可进入已解决。"
        : resolvedBlockReason
      : "处理中阶段建议继续补充备注、验证拓扑与知识预案执行情况。";
  let activeStep: "alert" | "cmdb" | "knowledge" | "closure";
  switch (detail.status) {
    case "新建":
      activeStep = "alert";
      break;
    case "处理中":
      activeStep = detail.recommendedAction ? "knowledge" : "cmdb";
      break;
    case "待验证":
      activeStep = "closure";
      break;
    default:
      activeStep = "closure";
      break;
  }

  const saveIncident = async (patch: IncidentUpdateDraft) => {
    if (patch.status === "待验证" && detail.status !== "待验证" && !canMoveToVerification) {
      setStatusMessage(verificationBlockReason);
      return;
    }
    if (patch.status === "已解决" && detail.status !== "已解决" && !canMoveToResolved) {
      setStatusMessage(resolvedBlockReason);
      return;
    }
    const updated = await updateIncidentRequest(detail.id, patch, userKey ?? undefined, activeTenantScope.id);
    setDetail(updated);
    if (patch.status) {
      setNextStatus(updated.status);
      setStatusMessage(`工单已更新，来源告警同步为 ${updated.sourceAlertStatus ?? mapIncidentStatusToAlertStatus(updated.status)}。`);
    } else {
      setStatusMessage("工单已更新");
    }
    if (patch.note) {
      setNoteDraft("");
    }
    if (patch.conclusion) {
      setConclusionDraft(updated.resolutionSummary ?? "");
    }
  };

  return (
    <div className="page-grid page-grid-wide incident-detail-layout">
      <section className="panel panel-highlight incident-detail-full-span incident-hero-panel">
        <div className="panel-header">
          <div>
            <h2>{detail.title}</h2>
            <p className="muted">{detail.description}</p>
          </div>
          <div className="inline-actions">
            <span className="badge badge-info">{detail.priority}</span>
            <span className={`badge ${incidentStatusTone[detail.status] ?? "badge-info"}`}>{detail.status}</span>
            {statusMessage ? <span className="badge badge-success">{statusMessage}</span> : null}
          </div>
        </div>
        <PagePurposeStrip>
          Incident 详情页用于推进状态、记录执行动作、补充处置结论，并把结果继续回看至来源告警、CMDB 资源与知识条目。
        </PagePurposeStrip>
        <div className="field-grid incident-overview-grid">
          <div className="field-card">
            <span className="field-label">来源告警</span>
            <strong><Link to={`/alerts/${detail.sourceAlertId}`}>{detail.sourceAlertId}</Link></strong>
          </div>
          <div className="field-card">
            <span className="field-label">主资源</span>
            <strong>{detail.rootResourceName}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">处理组 / 处理人</span>
            <strong>{detail.assignmentGroup} / {detail.assignee}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">当前状态</span>
            <strong>{detail.status}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">来源告警状态</span>
            <strong>{detail.sourceAlertStatus ?? "待同步"}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">反向同步结果</span>
            <strong>{syncedAlertStatusPreview}</strong>
            <span className="field-help">若当前工单推进到 {nextStatus}，来源告警会同步为 {syncedAlertStatusPreview}。</span>
          </div>
          <div className="field-card">
            <span className="field-label">runbook 完成度</span>
            <strong>{runbookSteps.length > 0 ? `${runbookReadyCount}/${runbookSteps.length}` : "待回读"}</strong>
            <span className="field-help">
              {runbookSteps.length > 0
                ? incompleteRunbookSteps.length === 0
                  ? "来源告警关键步骤已全部完成。"
                  : `未完成：${incompleteRunbookSteps.map((item) => item.title).join(" / ")}`
                : "正在等待来源告警 runbook 数据。"}
            </span>
          </div>
        </div>
        <section className="panel incident-detail-full-span incident-sequence-flow-panel">
          <div className="incident-sequence-tags" aria-label="Incident 处理顺序">
            <div className={`incident-sequence-tag incident-sequence-tag-alert${activeStep === "alert" ? " incident-sequence-tag-active" : ""}`}>
              <span>01</span>
              <strong>
                告警
                <em>ALERT</em>
              </strong>
            </div>
            <span className="incident-sequence-tag-arrow" aria-hidden="true">→</span>
            <div className={`incident-sequence-tag incident-sequence-tag-cmdb${activeStep === "cmdb" ? " incident-sequence-tag-active" : ""}`}>
              <span>02</span>
              <strong>
                拓扑
                <em>CMDB</em>
              </strong>
            </div>
            <span className="incident-sequence-tag-arrow" aria-hidden="true">→</span>
            <div className={`incident-sequence-tag incident-sequence-tag-knowledge${activeStep === "knowledge" ? " incident-sequence-tag-active" : ""}`}>
              <span>03</span>
              <strong>
                预案
                <em>KNOWLEDGE</em>
              </strong>
            </div>
            <span className="incident-sequence-tag-arrow" aria-hidden="true">→</span>
            <div className={`incident-sequence-tag incident-sequence-tag-closure${activeStep === "closure" ? " incident-sequence-tag-active" : ""}`}>
              <span>04</span>
              <strong>
                回写
                <em>CLOSURE</em>
              </strong>
            </div>
          </div>

          <div className="incident-sequence-detail-list">
            <article className={`incident-sequence-detail incident-sequence-detail-alert${activeStep === "alert" ? " incident-sequence-detail-active" : ""}`}>
              <div className="incident-sequence-row">
                <div className="incident-sequence-copy">
                  <div className="incident-sequence-head">
                    <span className="alert-section-index incident-sequence-index">01</span>
                    <div>
                      <strong>
                        先确认来源告警
                        <span className="incident-inline-type incident-inline-type-alert">ALERT</span>
                      </strong>
                    </div>
                  </div>
                  <p>先确认源告警是否仍在持续、是否已完成根因判断，再决定当前 Incident 是继续推进还是准备关闭。</p>
                </div>
                <div className="inline-actions incident-card-actions">
                  <Link className={`ghost-button incident-link-button${activeStep === "alert" ? " incident-link-button-active" : ""}`} to={`/alerts/${detail.sourceAlertId}`}>进入来源告警判断</Link>
                </div>
              </div>
            </article>

            <article className={`incident-sequence-detail incident-sequence-detail-cmdb${activeStep === "cmdb" ? " incident-sequence-detail-active" : ""}`}>
              <div className="incident-sequence-row">
                <div className="incident-sequence-copy">
                  <div className="incident-sequence-head">
                    <span className="alert-section-index incident-sequence-index">02</span>
                    <div>
                      <strong>
                        再核对资源拓扑
                        <span className="incident-inline-type incident-inline-type-cmdb">CMDB</span>
                      </strong>
                    </div>
                  </div>
                  <p>工单处理不要脱离资源上下文，建议同时查看主资源、上下游关系和责任归属。</p>
                </div>
                <div className="inline-actions incident-card-actions">
                  {cmdbTargetId ? <Link className={`ghost-button incident-link-button${activeStep === "cmdb" ? " incident-link-button-active" : ""}`} to={`/cmdb/instances/${cmdbTargetId}`}>进入资源影响链</Link> : null}
                </div>
              </div>
            </article>

            <article className={`incident-sequence-detail incident-sequence-detail-knowledge${activeStep === "knowledge" ? " incident-sequence-detail-active" : ""}`}>
              <div className="incident-sequence-row">
                <div className="incident-sequence-copy">
                  <div className="incident-sequence-head">
                    <span className="alert-section-index incident-sequence-index">03</span>
                    <div>
                      <strong>
                        对照知识预案执行
                        <span className="incident-inline-type incident-inline-type-knowledge">KNOWLEDGE</span>
                      </strong>
                    </div>
                  </div>
                  <p>对照知识预案执行处置动作，完成后再把根因和临时措施回写成可复用经验。</p>
                </div>
                <div className="inline-actions incident-card-actions">
                  <Link
                    className={`ghost-button incident-link-button${activeStep === "knowledge" ? " incident-link-button-active" : ""}`}
                    to={knowledgeAlertTargetMap[detail.sourceAlertId] ? getKnowledgeDocumentLink(knowledgeAlertTargetMap[detail.sourceAlertId]) : "/knowledge/library"}
                  >
                    进入知识预案
                  </Link>
                  {knowledgeAlertTargetMap[detail.sourceAlertId] ? (
                    <Link
                      className="ghost-button incident-link-button"
                      to={getKnowledgeWorkbenchLink(knowledgeAlertTargetMap[detail.sourceAlertId], "bindings")}
                    >
                      治理命中规则
                    </Link>
                  ) : null}
                </div>
              </div>
            </article>

            <article className={`incident-sequence-detail incident-sequence-detail-closure${activeStep === "closure" ? " incident-sequence-detail-active" : ""}`}>
              <div className="incident-sequence-row">
                <div className="incident-sequence-copy">
                  <div className="incident-sequence-head">
                    <span className="alert-section-index incident-sequence-index">04</span>
                    <div>
                      <strong>
                        最后完成结论回写
                        <span className="incident-inline-type incident-inline-type-closure">CLOSURE</span>
                      </strong>
                    </div>
                  </div>
                  <p>关闭前确认结论已经明确、状态已同步、后续改进项可追踪，不把 Incident 停在“已处理未沉淀”。</p>
                </div>
                <div className="inline-actions incident-card-actions">
                  <a className={`ghost-button incident-link-button${activeStep === "closure" ? " incident-link-button-active" : ""}`} href="#incident-conclusion-context">进入回写结论区</a>
                </div>
              </div>
            </article>
          </div>
        </section>
        <div className="editor-grid incident-editor-grid">
          <label className="field">
            <span>更新工单状态</span>
            <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>
              <option value="新建">新建</option>
              <option value="处理中">处理中</option>
              <option value="待验证" disabled={detail.status !== "待验证" && !canMoveToVerification}>待验证</option>
              <option value="已解决" disabled={detail.status !== "已解决" && !canMoveToResolved}>已解决</option>
            </select>
            <span className="field-help">{statusGuardHint}</span>
            <span className="field-help">同步预览：来源告警将回写为 {syncedAlertStatusPreview}。</span>
          </label>
          <label className="field field-span-full">
            <span>追加处理备注</span>
            <input value={noteDraft} onChange={(event) => setNoteDraft(event.target.value)} />
          </label>
          <label className="field field-span-full">
            <span>处置结论回写</span>
            <input value={conclusionDraft} onChange={(event) => setConclusionDraft(event.target.value)} />
          </label>
          <div className="inline-actions incident-editor-actions field-span-full">
            <button className="primary-button" onClick={() => void saveIncident({ status: nextStatus })}>1. 更新状态</button>
            <button className="ghost-button" onClick={() => void saveIncident({ note: noteDraft })}>2. 追加备注</button>
            <button className="ghost-button" onClick={() => void saveIncident({ conclusion: conclusionDraft })}>3. 回写结论</button>
          </div>
        </div>
      </section>
      <section className="panel incident-detail-full-span incident-detail-compact-panel">
        <h2>处置建议</h2>
        <div className="info-card-grid info-card-grid-3 incident-detail-summary-grid">
          <article className="help-support-card">
            <strong>根因候选</strong>
            <p>{detail.rootCauseHint ?? "待补充"}</p>
          </article>
          <article className="help-support-card">
            <strong>推荐动作</strong>
            <p>{detail.recommendedAction ?? "待补充"}</p>
          </article>
          <article className="help-support-card" id="incident-conclusion-context">
            <strong>当前结论</strong>
            <p>{detail.resolutionSummary ?? "待补充"}</p>
          </article>
        </div>
      </section>
      <section className="panel incident-detail-full-span incident-detail-compact-panel">
        <h2>规则与审计</h2>
        <div className="incident-detail-compact-grid">
          <section className="root-cause-evidence-panel activity-stream-panel incident-audit-section">
            <h3>相关规则变更</h3>
            <ul className="plain-list activity-stream-list">
              {detail.relatedMappingChanges.map((item) => (
                <li key={item.historyId} className="activity-stream-item">
                  <div className="activity-stream-head">
                    <span>{item.changedAt}</span>
                    <strong>{item.summary}</strong>
                    <span className="badge badge-info">规则变更</span>
                  </div>
                  <div className="field-help">
                    规则 {item.ruleId} · 历史 {item.historyId}
                    {item.auditLogId ? ` · 审计 ${item.auditLogId}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="root-cause-evidence-panel activity-stream-panel incident-audit-section">
            <h3>审计线索</h3>
            <ul className="plain-list activity-stream-list">
              {detail.auditClues.map((item) => (
                <li key={item.auditLogId} className="activity-stream-item">
                  <div className="activity-stream-head">
                    <span>{item.happenedAt}</span>
                    <strong>{item.action}</strong>
                    <span className="badge badge-info">审计线索</span>
                  </div>
                  <div className="field-help">审计日志 {item.auditLogId} · {item.detail}</div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </section>
      <section className="panel incident-detail-full-span incident-detail-compact-panel">
        <h2>处置记录</h2>
        <div className="incident-note-grid">
          {detail.operatorNotes.map((item, index) => (
            <article key={`${detail.id}-note-${index}`} className="analysis-hub-card incident-note-card">
              <div className="incident-note-head">
                <span className="alert-section-index incident-note-index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <strong>处置记录</strong>
                  <div className="field-help">当前执行动作与值班备注</div>
                </div>
                <span className="badge badge-info">备注</span>
              </div>
              <p>{item}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

const AnalyticsOverviewPage = () => {
  const analyticsDomainItems = [...analyticsDomainRows];
  const [analyticsDomainTablePageSize, setAnalyticsDomainTablePageSize] = useState(10);
  const [analyticsDomainTablePage, setAnalyticsDomainTablePage] = useState(1);
  const [analyticsDomainVisibleColumns, setAnalyticsDomainVisibleColumns] = useState<string[]>([
    "index",
    "domain",
    "alerts",
    "incidents",
    "recovered",
    "owner",
  ]);
  const analyticsDomainColumnOptions = [
    { key: "index", label: "序号" },
    { key: "domain", label: "责任域" },
    { key: "alerts", label: "今日告警" },
    { key: "incidents", label: "在途 Incident" },
    { key: "recovered", label: "恢复情况" },
    { key: "owner", label: "责任团队" },
  ];
  const analyticsDomainTotalPages = Math.max(1, Math.ceil(analyticsDomainItems.length / analyticsDomainTablePageSize));
  const pagedAnalyticsDomainRows = analyticsDomainItems.slice(
    (analyticsDomainTablePage - 1) * analyticsDomainTablePageSize,
    analyticsDomainTablePage * analyticsDomainTablePageSize,
  );
  const analyticsDomainPageStart = analyticsDomainItems.length === 0 ? 0 : (analyticsDomainTablePage - 1) * analyticsDomainTablePageSize + 1;
  const analyticsDomainPageEnd = analyticsDomainItems.length === 0 ? 0 : Math.min(analyticsDomainTablePage * analyticsDomainTablePageSize, analyticsDomainItems.length);

  useEffect(() => {
    setAnalyticsDomainTablePage(1);
  }, [analyticsDomainTablePageSize]);

  useEffect(() => {
    if (analyticsDomainTablePage > analyticsDomainTotalPages) {
      setAnalyticsDomainTablePage(analyticsDomainTotalPages);
    }
  }, [analyticsDomainTablePage, analyticsDomainTotalPages]);

  return (
  <div className="page-grid analytics-layout">
    <section className="panel panel-highlight analytics-hero-panel">
      <div className="panel-header">
        <div>
          <h2>晨会总览</h2>
          <p className="muted">晨会、交接和复盘入口，把主链路结果集中看，不再逐页翻模块。</p>
        </div>
      </div>
      <div className="info-card-grid info-card-grid-4">
        {analyticsHeadlineCards.map((item) => (
          <article className="field-card metric-headline-card" key={item.label}>
            <span className="field-label">{item.label}</span>
            <strong>{item.value}</strong>
            <span className="field-help">{item.detail}</span>
          </article>
        ))}
      </div>
    </section>

    <section className="panel analytics-trend-panel">
      <div className="panel-header">
        <div>
          <h2>闭环效率</h2>
          <p className="muted">先看今日值班的效率变化，再决定是补规则、补知识还是补执行流程。</p>
        </div>
      </div>
      <div className="info-card-grid info-card-grid-4">
        {analyticsTrendItems.map((item) => (
          <article className="help-support-card" key={item.label}>
            <strong>{item.label}</strong>
            <p>{item.value}</p>
            <div className="field-help">{item.trend}</div>
            <div className="field-help">{item.detail}</div>
          </article>
        ))}
      </div>
    </section>

    <section className="panel analytics-focus-panel">
      <div className="panel-header">
        <div>
          <h2>今日重点问题</h2>
          <p className="muted">建议晨会先从这里进入，再分别下钻告警、CMDB 拓扑、Incident 和知识库。</p>
        </div>
      </div>
      <div className="analytics-focus-grid">
        {analyticsAttentionItems.map((item) => (
          <article className="analysis-hub-card" key={item.title}>
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
            <div className="inline-actions">
              {item.actions.map((action) => (
                <Link className="ghost-button" key={action.to} to={action.to}>{action.label}</Link>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>

    <section className="panel analytics-domain-panel">
      <div className="panel-header">
        <div>
          <h2>责任域分布</h2>
          <p className="muted">按资源域和责任组看今日风险、处置量和恢复情况，适合总部快速判断该找谁继续推进。</p>
        </div>
      </div>
      <TableToolbar
        columnSettings={(
          <ColumnSettingsPopover
            options={analyticsDomainColumnOptions}
            visibleKeys={analyticsDomainVisibleColumns}
            defaultKeys={["index", "domain", "alerts", "incidents", "recovered", "owner"]}
            onToggle={(key, checked) =>
              setAnalyticsDomainVisibleColumns((prev) => (checked ? [...prev, key] : prev.filter((entry) => entry !== key)))
            }
            onSelectAll={() => setAnalyticsDomainVisibleColumns(analyticsDomainColumnOptions.map((item) => item.key))}
            onReset={() => setAnalyticsDomainVisibleColumns(["index", "domain", "alerts", "incidents", "recovered", "owner"])}
          />
        )}
        pageSizeValue={analyticsDomainTablePageSize}
        onPageSizeChange={setAnalyticsDomainTablePageSize}
        summary={`当前显示 ${analyticsDomainPageStart}-${analyticsDomainPageEnd} / ${analyticsDomainItems.length} 条，第 ${analyticsDomainTablePage} / ${analyticsDomainTotalPages} 页`}
      />
      <TableShell className="alert-list-table-shell">
        <table className="data-table alert-list-table table-min-1120">
          <thead>
            <tr>
              {analyticsDomainVisibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
              {analyticsDomainVisibleColumns.includes("domain") ? <th className="table-content-head">责任域</th> : null}
              {analyticsDomainVisibleColumns.includes("alerts") ? <th className="table-compact-head">今日告警</th> : null}
              {analyticsDomainVisibleColumns.includes("incidents") ? <th className="table-compact-head">在途 Incident</th> : null}
              {analyticsDomainVisibleColumns.includes("recovered") ? <th className="table-compact-head">恢复情况</th> : null}
              {analyticsDomainVisibleColumns.includes("owner") ? <th>责任团队</th> : null}
            </tr>
          </thead>
          <tbody>
            {pagedAnalyticsDomainRows.map((item, index) => (
              <tr key={item.domain}>
                {analyticsDomainVisibleColumns.includes("index") ? <td className="table-index-cell">{analyticsDomainPageStart + index}</td> : null}
                {analyticsDomainVisibleColumns.includes("domain") ? <td className="table-content-cell">{item.domain}</td> : null}
                {analyticsDomainVisibleColumns.includes("alerts") ? <td className="table-compact-cell">{item.alerts}</td> : null}
                {analyticsDomainVisibleColumns.includes("incidents") ? <td className="table-compact-cell">{item.incidents}</td> : null}
                {analyticsDomainVisibleColumns.includes("recovered") ? <td className="table-compact-cell">{item.recovered}</td> : null}
                {analyticsDomainVisibleColumns.includes("owner") ? <td>{item.owner}</td> : null}
              </tr>
            ))}
            {analyticsDomainItems.length === 0 ? (
              <tr>
                <td className="knowledge-empty-cell" colSpan={analyticsDomainVisibleColumns.length}>当前没有可展示的责任域数据。</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </TableShell>
      <TablePagination
        summary={`显示 ${analyticsDomainPageStart}-${analyticsDomainPageEnd} / ${analyticsDomainItems.length}`}
        onPrevious={() => setAnalyticsDomainTablePage((prev) => Math.max(1, prev - 1))}
        onNext={() => setAnalyticsDomainTablePage((prev) => Math.min(analyticsDomainTotalPages, prev + 1))}
        previousDisabled={analyticsDomainTablePage === 1}
        nextDisabled={analyticsDomainTablePage === analyticsDomainTotalPages}
      />
    </section>

    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>复盘建议</h2>
          <p className="muted">把晨会顺序和当天治理收获固化下来，避免复盘只停留在口头同步。</p>
        </div>
      </div>
      <div className="page-grid page-grid-wide">
        {analyticsReviewSections.map((section) => (
          <section className="panel settings-note-panel" key={section.title}>
            <h2>{section.title}</h2>
            <ul className="plain-list">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  </div>
);
};

const industryScenarioCapabilityCards = [
  {
    title: "产线健康总览",
    detail: "围绕设备状态、工位节拍、关键工艺链路和业务告警形成统一场景入口。",
  },
  {
    title: "异常定位与闭环",
    detail: "把指标异常、设备告警、CMDB 拓扑、Incident 和知识预案串成一条可审计链路。",
  },
  {
    title: "预测与预案",
    detail: "为后续预测性维护、OCR 识别、视觉质检联动和工位瓶颈识别预留承载位置。",
  },
] as const;

const industryScenarioLayers = {
  sources: ["PLC / SCADA", "工业网关", "MES / WMS", "传感器", "OCR / 视觉相机"],
  analysis: ["智能指标洞察", "智能告警研判", "CMDB 拓扑分析", "知识库", "工单处置中心"],
  outputs: ["产线健康总览", "瓶颈工位识别", "异常闭环跟踪", "预测性维护建议", "晨会复盘视图"],
} as const;

const industryScenarioUseCases = [
  {
    title: "值班看什么",
    items: [
      "先看关键工位节拍、设备状态和高优告警是否同时异常。",
      "再看 CMDB 拓扑里是否存在上下游扩散，以及是否已经形成 Incident。",
      "最后结合知识预案和工单结论，判断是否需要升级或转 Problem。",
    ],
  },
  {
    title: "这页承接什么",
    items: [
      "用于给管理者和客户解释 AutoOps-IOT 在车厂产线场景下如何落地，而不是只展示模块名。",
      "当前以产线健康为第一场景，后续可扩展视觉质检、能耗与环境监控、仓储物流联动等行业页。",
      "图中所有模块都与现有平台页面对应，便于从行业场景页直接跳到实际能力页面。",
    ],
  },
] as const;

const IndustryScenarioPage = () => (
  <div className="page-grid analytics-layout">
    <section className="panel panel-highlight industry-hero-panel">
      <div className="panel-header">
        <div>
          <h2>场景总览</h2>
          <p className="muted">先以产线健康为例，说明平台能力如何映射到真实 IOT 运维场景。</p>
        </div>
      </div>
      <div className="info-card-grid info-card-grid-3">
        {industryScenarioCapabilityCards.map((item) => (
          <article className="help-support-card" key={item.title}>
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </article>
        ))}
      </div>
    </section>

    <section className="panel industry-architecture-panel">
      <div className="panel-header">
        <div>
          <h2>产线健康场景架构图</h2>
          <p className="muted">这张图使用平台内的真实模块名称重绘，表达 IOT 数据源如何进入平台、如何被分析、以及如何形成管理输出。</p>
        </div>
      </div>
      <div className="industry-architecture-board">
        <div className="industry-grid-dot industry-grid-dot-a" />
        <div className="industry-grid-dot industry-grid-dot-b" />
        <div className="industry-grid-dot industry-grid-dot-c" />

        <section className="industry-layer industry-layer-sources">
          <div className="industry-layer-heading">
            <span className="eyebrow">Source Layer</span>
            <h3>现场数据源</h3>
          </div>
          <div className="industry-chip-grid">
            {industryScenarioLayers.sources.map((item) => (
              <article className="industry-chip-card" key={item}>{item}</article>
            ))}
          </div>
        </section>

        <div className="industry-flow-arrow">进入标准事件与指标模型</div>

        <section className="industry-layer industry-layer-analysis">
          <div className="industry-layer-heading">
            <span className="eyebrow">Core Layer</span>
            <h3>AutoOps-IOT 平台分析层</h3>
          </div>
          <div className="industry-module-grid">
            {industryScenarioLayers.analysis.map((item) => (
              <article className="industry-module-card" key={item}>
                <strong>{item}</strong>
                <span>{item === "智能指标洞察" ? "看信号" : item === "智能告警研判" ? "看判断" : item === "CMDB 拓扑分析" ? "看影响面" : item === "知识库" ? "看预案" : "看执行闭环"}</span>
              </article>
            ))}
          </div>
        </section>

        <div className="industry-flow-arrow">输出到值班、管理与持续治理</div>

        <section className="industry-layer industry-layer-outputs">
          <div className="industry-layer-heading">
            <span className="eyebrow">Outcome Layer</span>
            <h3>场景输出</h3>
          </div>
          <div className="industry-chip-grid industry-chip-grid-wide">
            {industryScenarioLayers.outputs.map((item) => (
              <article className="industry-chip-card industry-chip-card-accent" key={item}>{item}</article>
            ))}
          </div>
        </section>
      </div>
    </section>

    <section className="panel analytics-focus-panel">
      <div className="panel-header">
        <div>
          <h2>建议入口</h2>
          <p className="muted">这不是孤立场景页，建议从这里直接进入平台里已经完成的模块能力。</p>
        </div>
      </div>
      <div className="analytics-focus-grid">
        <article className="analysis-hub-card">
          <strong>先看告警与资源影响</strong>
          <p>从典型高风险数据库链路进入，适合演示产线异常如何进入告警、拓扑和工单主链路。</p>
          <div className="inline-actions">
            <Link className="ghost-button" to="/alerts/alert-002">进入告警判断</Link>
            <Link className="ghost-button" to="/cmdb/instances/cmdb-db-001">进入资源影响链</Link>
          </div>
        </article>
        <article className="analysis-hub-card">
          <strong>再看预案与闭环</strong>
          <p>从知识库和 Incident 详情继续解释如何把处置结论沉淀为知识，并在运营分析里复盘。</p>
          <div className="inline-actions">
            <Link className="ghost-button" to={getKnowledgeDocumentLink("kb-hit-002")}>进入知识预案</Link>
            <Link className="ghost-button" to="/incidents/inc-3001">进入工单闭环</Link>
            <Link className="ghost-button" to="/analytics/overview">进入晨会复盘</Link>
          </div>
        </article>
      </div>
    </section>

    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>场景说明</h2>
          <p className="muted">当前先把产线健康做深，后续再扩展更多 IOT 行业能力页。</p>
        </div>
      </div>
      <div className="page-grid page-grid-wide">
        {industryScenarioUseCases.map((section) => (
          <section className="panel settings-note-panel" key={section.title}>
            <h2>{section.title}</h2>
            <ul className="plain-list">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  </div>
);

const SettingsProfilePage = ({
  userKey,
  activeTenantScope,
  session,
  theme,
  onSavePreferences,
}: {
  userKey: "hq_admin" | "plant_operator";
  activeTenantScope: TenantMockScope;
  session: UserSession;
  theme: ThemePreference;
  onSavePreferences: (preferences: UserPreferences) => Promise<void>;
}) => {
  const [preferencesView, setPreferencesView] = useState<UserPreferencesView | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    void fetchPreferences(userKey, activeTenantScope.id).then(setPreferencesView);
  }, [activeTenantScope.id, userKey]);

  if (!preferencesView) {
    return <section className="panel"><h2>加载中</h2></section>;
  }

  const preferences = preferencesView.preferences;
  const recommendedLandingPage = preferencesView.recommendedLandingPage;
  const availableLandingPages = preferencesView.availableLandingPages;

  const save = async () => {
    await onSavePreferences({
      ...preferences,
      themePreference: theme,
    });
    setStatusMessage("偏好已保存");
  };

  return (
    <SettingsShell
      title="个人偏好"
      description="管理当前账号的主题、默认落地页和表格展示偏好。"
    >
      <div className="settings-page-grid">
        <section className="panel settings-primary-panel">
          <div className="panel-header">
            <div>
              <h2>偏好选项</h2>
              <p className="muted">当前先固化主题、默认落地页和表格紧凑模式，后续再接值班偏好与通知方式。</p>
            </div>
            {statusMessage ? <span className="badge badge-success">{statusMessage}</span> : null}
          </div>
          {!preferencesView.preferredLandingPageAllowed ? (
            <div className="status-banner status-banner-warning">
              当前自定义落地页已超出权限范围，系统会先回退到推荐入口
              {getLandingPageLabel(availableLandingPages, preferencesView.resolvedLandingPage)}
              。
            </div>
          ) : null}
          <div className="field-grid alert-closure-grid">
            <div className="field-card">
              <span className="field-label">当前主题</span>
              <strong>{theme}</strong>
              <span className="field-help">左下角切换后可在此保存为个人默认值。</span>
            </div>
            <label className="field-card">
              <span className="field-label">默认落地页</span>
              <select
                value={preferences.defaultLandingPage}
                onChange={(event) =>
                  setPreferencesView((current) =>
                    current
                      ? {
                        ...current,
                        preferences: {
                          ...current.preferences,
                          defaultLandingPage: event.target.value,
                        },
                      }
                      : current,
                  )
                }
              >
                {availableLandingPages.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}{item.value === recommendedLandingPage ? "（系统推荐）" : ""}
                  </option>
                ))}
              </select>
              <span className="field-help">
                当前角色推荐入口：{getLandingPageLabel(availableLandingPages, recommendedLandingPage)}。当前实际落地页：
                {getLandingPageLabel(availableLandingPages, preferencesView.resolvedLandingPage)}。
              </span>
              <span className="field-help">{preferencesView.recommendedLandingPageReason}</span>
            </label>
            <label className="field-card checkbox-card">
              <span className="field-label">表格模式</span>
              <strong>{preferences.useCompactTables ? "紧凑" : "标准"}</strong>
              <input
                type="checkbox"
                checked={preferences.useCompactTables}
                onChange={(event) =>
                  setPreferencesView((current) =>
                    current
                      ? {
                        ...current,
                        preferences: {
                          ...current.preferences,
                          useCompactTables: event.target.checked,
                        },
                      }
                      : current,
                  )
                }
              />
              <span className="field-help">为后续大表格页预留的用户级展示偏好。</span>
            </label>
          </div>
          <div className="inline-actions">
            <button className="primary-button" onClick={() => void save()}>保存偏好</button>
          </div>
        </section>
        <section className="panel settings-note-panel">
          <h2>查看说明</h2>
          <div className="settings-readable-grid">
            <article className="help-support-card">
              <strong>主题模式</strong>
              <p>深浅色切换已经全局生效，保存后会作为当前账号的默认进入模式。</p>
            </article>
            <article className="help-support-card">
              <strong>默认落地页</strong>
              <p>当前已支持“个人偏好优先，角色推荐兜底，权限范围校验”的入口策略，例如总部先看工作台，值班工程师先看智能告警研判。</p>
            </article>
            <article className="help-support-card">
              <strong>表格偏好</strong>
              <p>当前是壳能力，后续会扩展到 CMDB、事件和工单大表格的列密度控制。</p>
            </article>
          </div>
        </section>
      </div>
    </SettingsShell>
  );
};

const SettingsIdentityPage = ({
  session,
  activeTenantScope,
}: {
  session: UserSession;
  activeTenantScope: TenantMockScope;
}) => (
  <SettingsShell
    title="当前身份"
    description="明确当前账号在 AutoOps 平台里的组织范围、角色与资源域，是判断页面可见性和数据隔离的基础。"
  >
    <div className="page-grid page-grid-wide">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>账号与角色</h2>
            <p className="muted">用于解释为什么总部账号能看全量，而子厂账号只看本组织范围。</p>
          </div>
        </div>
        <div className="field-grid">
          <div className="field-card">
            <span className="field-label">账号</span>
            <strong>{session.user.username}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">姓名</span>
            <strong>{session.user.displayName}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">主组织</span>
            <strong>{session.orgScopes[0]?.orgName}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">角色</span>
            <strong>{session.roles.join(" / ")}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">当前租户视角</span>
            <strong>{activeTenantScope.label}</strong>
          </div>
          <div className="field-card">
            <span className="field-label">资源域</span>
            <strong>{session.resourceDomainScopes.join(" / ")}</strong>
          </div>
        </div>
      </section>
      <section className="panel settings-note-panel">
        <h2>组织范围</h2>
        <ul className="plain-list">
          {session.orgScopes.map((scope) => (
            <li key={scope.orgId}>
              {scope.orgName} · {scope.mode}
            </li>
          ))}
        </ul>
        <section className="panel-inline-tip">
          <strong>前端 mock 裁剪</strong>
          <span>{activeTenantScope.description}</span>
        </section>
      </section>
    </div>
  </SettingsShell>
);

const SettingsSecurityPage = ({ session }: { session: UserSession }) => (
  <SettingsShell
    title="修改密码"
    description="当前先提供账号安全壳页面，后续可平滑接入企业 SSO、本地密码校验与二次验证策略。"
  >
    <div className="settings-page-grid">
      <section className="panel settings-primary-panel">
        <div className="panel-header">
          <div>
            <h2>账号安全</h2>
            <p className="muted">当前为前端 mock 演示，重点先保留入口、表单形态和安全说明。</p>
          </div>
          <span className="badge badge-warning">演示壳</span>
        </div>
        <div className="field-grid">
          <label className="field-card">
            <span className="field-label">当前账号</span>
            <strong>{session.user.username}</strong>
            <span className="field-help">当前登录人为 {session.user.displayName}</span>
          </label>
          <label className="field-card">
            <span className="field-label">原密码</span>
            <input type="password" placeholder="输入当前密码" />
          </label>
          <label className="field-card">
            <span className="field-label">新密码</span>
            <input type="password" placeholder="输入新密码" />
          </label>
          <label className="field-card">
            <span className="field-label">确认新密码</span>
            <input type="password" placeholder="再次输入新密码" />
          </label>
        </div>
        <div className="inline-actions">
          <button className="primary-button" type="button">提交修改</button>
        </div>
      </section>
      <section className="panel settings-note-panel">
        <h2>安全建议</h2>
        <div className="settings-readable-grid">
          <article className="help-support-card">
            <strong>企业账号场景</strong>
            <p>若后续接入企业 SSO，这一页可自动切换为“去身份系统修改密码”的跳转说明。</p>
          </article>
          <article className="help-support-card">
            <strong>本地账号场景</strong>
            <p>可接最小密码复杂度、过期提醒、操作审计和异常尝试锁定策略。</p>
          </article>
          <article className="help-support-card">
            <strong>审计留痕</strong>
            <p>密码修改行为应写入审计日志，但不记录原始敏感信息。</p>
          </article>
        </div>
      </section>
    </div>
  </SettingsShell>
);

const SettingsAuditPage = ({
  userKey,
  activeTenantScope,
}: {
  userKey: AppUserKey;
  activeTenantScope: TenantMockScope;
}) => {
  const [auditItems, setAuditItems] = useState<AuditLogEntry[]>([]);
  const [auditVisibleColumns, setAuditVisibleColumns] = useState<string[]>([
    "index",
    "time",
    "action",
    "actor",
    "target",
    "result",
  ]);

  useEffect(() => {
    void fetchAuditLogs(userKey, activeTenantScope.id).then(setAuditItems);
  }, [activeTenantScope.id, userKey]);

  const auditColumnOptions = [
    { key: "index", label: "序号" },
    { key: "time", label: "时间" },
    { key: "action", label: "动作" },
    { key: "actor", label: "执行人" },
    { key: "target", label: "目标" },
    { key: "result", label: "结果" },
  ];
  const {
    page: auditTablePage,
    setPage: setAuditTablePage,
    pageSize: auditTablePageSize,
    setPageSize: setAuditTablePageSize,
    totalPages: auditTotalPages,
    pagedItems: pagedAuditItems,
    pageStart: auditPageStart,
    pageEnd: auditPageEnd,
  } = useTablePagination({
    items: auditItems,
  });

  return (
    <SettingsShell
      title="审计日志壳"
      description="当前先把关键操作视图单独拆出来，为后续接策略命中、字段脱敏和工单回溯留入口。"
    >
      <section className="panel">
        <TableToolbar
          columnSettings={(
            <ColumnSettingsPopover
              options={auditColumnOptions}
              visibleKeys={auditVisibleColumns}
              defaultKeys={["index", "time", "action", "actor", "target", "result"]}
              onToggle={(key, checked) =>
                setAuditVisibleColumns((prev) => (checked ? [...prev, key] : prev.filter((entry) => entry !== key)))
              }
              onSelectAll={() => setAuditVisibleColumns(auditColumnOptions.map((item) => item.key))}
              onReset={() => setAuditVisibleColumns(["index", "time", "action", "actor", "target", "result"])}
            />
          )}
          pageSizeValue={auditTablePageSize}
          onPageSizeChange={setAuditTablePageSize}
          summary={`当前显示 ${auditPageStart}-${auditPageEnd} / ${auditItems.length} 条，第 ${auditTablePage} / ${auditTotalPages} 页`}
        />
        <TableShell className="alert-list-table-shell">
          <table className="data-table alert-list-table table-min-1120">
            <thead>
              <tr>
                {auditVisibleColumns.includes("index") ? <th className="table-index-head">序号</th> : null}
                {auditVisibleColumns.includes("time") ? <th>时间</th> : null}
                {auditVisibleColumns.includes("action") ? <th className="table-content-head">动作</th> : null}
                {auditVisibleColumns.includes("actor") ? <th className="table-compact-head">执行人</th> : null}
                {auditVisibleColumns.includes("target") ? <th>目标</th> : null}
                {auditVisibleColumns.includes("result") ? <th className="table-compact-head">结果</th> : null}
              </tr>
            </thead>
            <tbody>
              {pagedAuditItems.map((item, index) => (
                <tr key={item.id}>
                  {auditVisibleColumns.includes("index") ? <td className="table-index-cell">{auditPageStart + index}</td> : null}
                  {auditVisibleColumns.includes("time") ? <td>{item.happenedAt}</td> : null}
                  {auditVisibleColumns.includes("action") ? <td className="table-content-cell">{item.action}</td> : null}
                  {auditVisibleColumns.includes("actor") ? <td className="table-compact-cell">{item.actorDisplayName}</td> : null}
                  {auditVisibleColumns.includes("target") ? <td>{item.targetName}</td> : null}
                  {auditVisibleColumns.includes("result") ? (
                    <td className="table-compact-cell">
                      <span className={`badge ${item.result === "success" ? "badge-success" : item.result === "denied" ? "badge-warning" : "badge-danger"}`}>{item.result}</span>
                    </td>
                  ) : null}
                </tr>
              ))}
              {auditItems.length === 0 ? (
                <tr>
                  <td className="knowledge-empty-cell" colSpan={auditVisibleColumns.length}>当前没有可展示的审计日志。</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </TableShell>
        <TablePagination
          summary={`显示 ${auditPageStart}-${auditPageEnd} / ${auditItems.length}`}
          onPrevious={() => setAuditTablePage((prev) => Math.max(1, prev - 1))}
          onNext={() => setAuditTablePage((prev) => Math.min(auditTotalPages, prev + 1))}
          previousDisabled={auditTablePage === 1}
          nextDisabled={auditTablePage === auditTotalPages}
        />
      </section>
    </SettingsShell>
  );
};

const SettingsPolicyPage = () => (
  <SettingsShell
    title="权限说明"
    description="权限不是单一菜单控制，而是组织范围、资源域、字段级和团队归属四层共同决定。"
  >
    <div className="settings-page-grid">
      <section className="panel settings-primary-panel">
        <h2>权限模型</h2>
        <div className="settings-readable-grid">
          <article className="help-support-card">
            <strong>组织范围</strong>
            <p>总厂可查看全集团或指定下级组织，子厂账号默认只看本组织数据和工单。</p>
          </article>
          <article className="help-support-card">
            <strong>资源域</strong>
            <p>网络、数据库、MES、OT 设备等资源域可以单独授权，避免“全角色看全资源”。</p>
          </article>
          <article className="help-support-card">
            <strong>字段级权限</strong>
            <p>供应商名称、维保到期、支持联系人等字段可见性支持 visible、masked、hidden 三态。</p>
          </article>
        </div>
      </section>
      <section className="panel settings-note-panel">
        <h2>团队与字段开放</h2>
        <ul className="plain-list">
          <li>供应商名称：默认只对资源负责人、团队负责人和总部治理角色开放。</li>
          <li>维保到期时间：对子厂值班可展示剩余时长，对审批角色开放完整日期。</li>
          <li>联系人信息：默认脱敏显示，避免在跨团队场景直接暴露手机号。</li>
        </ul>
      </section>
    </div>
  </SettingsShell>
);

const SettingsTenantPage = ({
  userKey,
  activeTenantScope,
  onChangeScope,
}: {
  userKey: AppUserKey;
  activeTenantScope: TenantMockScope;
  onChangeScope: (scopeId: TenantScopeId) => void;
}) => (
  <SettingsShell
    title="多租户前端 Mock"
    description="AutoOps 从一开始就按总厂、子厂和共享平台服务建模，保证‘总部看全量、子厂看隔离’可以同时成立。"
  >
    <div className="settings-page-grid">
      <section className="panel settings-primary-panel">
        <h2>租户视图</h2>
        <div className="settings-readable-grid">
          {getTenantScopeOptions(userKey).map((scope) => (
            <article className="help-support-card" key={scope.id}>
              <strong>{scope.label}</strong>
              <p>{scope.description}</p>
              <div className="field-help">范围：{getTenantScopeSummary(scope)}</div>
              <div className="inline-actions">
                <button
                  className={scope.id === activeTenantScope.id ? "primary-button" : "ghost-button"}
                  type="button"
                  onClick={() => onChangeScope(scope.id)}
                >
                  {scope.id === activeTenantScope.id ? "当前生效" : "切换到该视角"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="panel settings-note-panel">
        <h2>当前生效规则</h2>
        <div className="field-grid">
          <article className="field-card">
            <span className="field-label">当前视角</span>
            <strong>{activeTenantScope.label}</strong>
            <span className="field-help">{activeTenantScope.description}</span>
          </article>
          <article className="field-card">
            <span className="field-label">数据边界</span>
            <strong>{getTenantScopeSummary(activeTenantScope)}</strong>
            <span className="field-help">当前 mock 会优先裁剪告警、Incident、CMDB 和工作台口径。</span>
          </article>
          <article className="field-card">
            <span className="field-label">适配角色</span>
            <strong>{activeTenantScope.recommendedRole}</strong>
            <span className="field-help">后续可继续接真实租户、组织树和字段级权限中心。</span>
          </article>
        </div>
        <h2>展示原则</h2>
        <ol className="plain-list ordered-list">
          <li>导航先按菜单权限裁剪，只暴露当前角色可进入的模块。</li>
          <li>列表与详情再按租户 mock 视角收敛组织范围，并补充共享平台依赖。</li>
          <li>敏感字段最后按字段级策略显示为可见、脱敏或隐藏。</li>
        </ol>
      </section>
    </div>
  </SettingsShell>
);

const SettingsPluginsPage = ({
  branding,
  onApplyLogo,
}: {
  branding: BrandingState;
  onApplyLogo: (logoId: string) => void;
}) => {
  const activeLogo = getBrandLogoAsset(branding.activeLogoId);

  return (
    <SettingsShell
      title="图标/Logo 插件库"
      description="集中管理平台品牌资源，当前以本地 mock 资源库承接 Logo 选择与统一引用。"
    >
      <div className="page-grid page-grid-wide">
        {brandLogoAssets.map((asset) => (
          <section className="panel settings-primary-panel" key={asset.id}>
            <div className="panel-header">
              <div>
                <h2>{asset.name}</h2>
                <p className="muted">{asset.description}</p>
              </div>
              <span className={`badge ${asset.id === activeLogo.id ? "badge-success" : "badge-muted"}`}>
                {asset.id === activeLogo.id ? "当前使用" : asset.type === "logo" ? "Logo" : "Icon"}
              </span>
            </div>
            <div className="branding-preview-card">
              <div className="brand-mark brand-mark-large" style={{ background: asset.background }}>{asset.text}</div>
              <div>
                <strong>{asset.usageKey}</strong>
                <p className="muted">{asset.tags.join(" / ")}</p>
              </div>
            </div>
            <div className="inline-actions">
              <button className="primary-button" onClick={() => onApplyLogo(asset.id)}>
                设为当前 Logo
              </button>
            </div>
          </section>
        ))}
      </div>
    </SettingsShell>
  );
};

const SettingsBrandingPage = ({
  branding,
  onSaveBranding,
}: {
  branding: BrandingState;
  onSaveBranding: (branding: BrandingState) => void;
}) => {
  const navigate = useNavigate();
  const [draftName, setDraftName] = useState(branding.appName);
  const [draftPlatformTitle, setDraftPlatformTitle] = useState(branding.platformTitle);
  const activeLogo = getBrandLogoAsset(branding.activeLogoId);

  useEffect(() => {
    setDraftName(branding.appName);
    setDraftPlatformTitle(branding.platformTitle);
  }, [branding.appName, branding.platformTitle]);

  return (
    <SettingsShell
      title="平台品牌与 Logo 设置"
      description="统一维护登录页、左侧导航和顶部栏中的品牌展示位，当前支持品牌标识文案、平台主名称与 Logo。"
    >
      <div className="settings-page-grid">
        <section className="panel settings-primary-panel">
          <div className="panel-header">
            <div>
              <h2>当前品牌预览</h2>
              <p className="muted">品牌设置当前以本地 mock 方式保存，后续可平滑接到服务端配置接口和多租户品牌策略。</p>
            </div>
            <div className="inline-actions">
              <button className="ghost-button" onClick={() => navigate("/settings/plugins")}>去图标/Logo 插件库</button>
              <button className="ghost-button" onClick={() => onSaveBranding(defaultBrandingState)}>恢复默认品牌</button>
            </div>
          </div>
          <div className="branding-preview-panel">
            <div className="branding-preview-card">
              <div className="brand-mark brand-mark-large" style={{ background: activeLogo.background }}>{activeLogo.text}</div>
              <div>
                <strong>{draftName}</strong>
                <p className="muted">{draftPlatformTitle} · {activeLogo.name} · {activeLogo.usageKey}</p>
              </div>
            </div>
            <label className="field">
              <span>顶部品牌标识文案</span>
              <input
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                placeholder="例如：AIOps-IOT / 集团运维中台 / AutoOps Platform"
              />
            </label>
            <p className="field-help">该文案对应登录页和左侧导航中平台主名称上方的品牌标识行，用于区分集团品牌、租户品牌或内部代号。</p>
            <label className="field">
              <span>平台主名称</span>
              <input
                value={draftPlatformTitle}
                onChange={(event) => setDraftPlatformTitle(event.target.value)}
                placeholder="例如：智能运维平台 / 集团 AIOps 平台 / AutoOps Command"
              />
            </label>
            <p className="field-help">该名称会显示在登录页、左侧导航与浏览器标题中，建议保持为平台级产品名称，而不是租户代号。</p>
          </div>
          <div className="inline-actions">
            <button
              className="primary-button"
              onClick={() =>
                onSaveBranding({
                  ...branding,
                  appName: draftName.trim() || defaultBrandingState.appName,
                  platformTitle: draftPlatformTitle.trim() || defaultBrandingState.platformTitle,
                })
              }
            >
              保存品牌设置
            </button>
          </div>
        </section>
        <section className="panel settings-note-panel">
          <h2>应用范围</h2>
          <div className="settings-readable-grid">
            <article className="help-support-card">
              <strong>登录页</strong>
              <p>顶部品牌标识文案、平台主名称与当前 Logo 会同步显示在登录页品牌位，便于区分品牌层和产品层。</p>
            </article>
            <article className="help-support-card">
              <strong>主导航</strong>
              <p>左侧导航顶部会显示当前品牌标识、平台主名称与 Logo，用于统一后台主壳识别。</p>
            </article>
            <article className="help-support-card">
              <strong>后续扩展</strong>
              <p>当前浏览器标题会带上品牌标识和平台主名称，下一步可继续接通知模板、导出报表页眉和租户级品牌切换入口。</p>
            </article>
          </div>
        </section>
      </div>
    </SettingsShell>
  );
};

const AppShell = ({
  session,
  userKey,
  activeTenantScope,
  onChangeTenantScope,
  theme,
  setTheme,
  branding,
  onSaveBranding,
  onApplyLogo,
  preferences,
  onSavePreferences,
  onLogout,
}: {
  session: UserSession;
  userKey: AppUserKey;
  activeTenantScope: TenantMockScope;
  onChangeTenantScope: (scopeId: TenantScopeId) => void;
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  branding: BrandingState;
  onSaveBranding: (branding: BrandingState) => void;
  onApplyLogo: (logoId: string) => void;
  preferences: UserPreferencesView | null;
  onSavePreferences: (preferences: UserPreferences) => Promise<void>;
  onLogout: () => void;
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const allowedNav = useMemo(
    () =>
      allNavItems.filter((item) =>
        item.permission === "knowledge.view" ? true : hasPermission(session.menuPermissions, item.permission),
      ),
    [session.menuPermissions],
  );
  const brandLogo = getBrandLogoAsset(branding.activeLogoId);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [scopeMenuOpen, setScopeMenuOpen] = useState(false);
  const scopeOptions = getTenantScopeOptions(userKey);
  const pageMeta = resolvePageMeta(location.pathname);
  const landingPage = preferences?.resolvedLandingPage ?? resolveLandingPage({
    preferredPath: undefined,
    session,
  });
  const cycleTheme = () => {
    const sequence: ThemePreference[] = ["light", "dark", "system"];
    const currentIndex = sequence.indexOf(theme);
    const nextTheme = sequence[(currentIndex + 1) % sequence.length] ?? "dark";
    setTheme(nextTheme);
  };

  useEffect(() => {
    setAccountMenuOpen(false);
    setScopeMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className={`app-shell${navCollapsed ? " app-shell-collapsed" : ""}`}>
      <aside className={`side-nav${navCollapsed ? " side-nav-collapsed" : ""}`}>
        <div className="side-nav-main">
          <div className="brand-hero brand-hero-sidebar">
            <div className="brand-mark" style={{ background: brandLogo.background }}>{brandLogo.text}</div>
            <div className="brand-copy">
              <p className="eyebrow">{branding.appName}</p>
              <h1>{branding.platformTitle}</h1>
            </div>
          </div>
          <nav>
            {allowedNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item${isActive ? " nav-item-active" : ""}`}
                title={navCollapsed ? item.label : undefined}
              >
                {item.icon}
                <span className="nav-item-copy">
                  <strong>{item.label}</strong>
                </span>
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="side-nav-tools">
          <Link className="nav-utility-button nav-utility-button-wide" to="/help/support" title="帮助与支持" aria-label="帮助与支持">
            <UtilityIcon>
              <circle cx="10" cy="10" r="6.5" />
              <path d="M8.8 8.1a1.8 1.8 0 1 1 2.4 1.7c-.9.3-1.2.8-1.2 1.5" />
              <path d="M10 13.8h.01" />
            </UtilityIcon>
            <span>帮助与支持</span>
          </Link>
          <button
            className="nav-utility-button nav-utility-button-wide"
            type="button"
            onClick={cycleTheme}
            title={`主题模式：${theme}`}
            aria-label={`切换主题模式，当前为${theme}`}
          >
            <UtilityIcon>
              {theme === "light" ? (
                <>
                  <circle cx="10" cy="10" r="3.2" />
                  <path d="M10 2.8v2" />
                  <path d="M10 15.2v2" />
                  <path d="M2.8 10h2" />
                  <path d="M15.2 10h2" />
                  <path d="m4.8 4.8 1.4 1.4" />
                  <path d="m13.8 13.8 1.4 1.4" />
                  <path d="m15.2 4.8-1.4 1.4" />
                  <path d="m6.2 13.8-1.4 1.4" />
                </>
              ) : theme === "dark" ? (
                <path d="M13.8 3.6a5.9 5.9 0 1 0 2.6 10.9A6.6 6.6 0 0 1 13.8 3.6Z" />
              ) : (
                <>
                  <rect x="3.5" y="4" width="13" height="9" rx="2" />
                  <path d="M7.5 16h5" />
                  <path d="M10 13v3" />
                </>
              )}
            </UtilityIcon>
            <span>{theme === "light" ? "浅色模式" : theme === "dark" ? "深色模式" : "跟随系统"}</span>
          </button>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-main">
            <button
              className="ghost-button topbar-collapse-button"
              onClick={() => setNavCollapsed((current) => !current)}
              aria-label={navCollapsed ? "展开左侧菜单" : "收起左侧菜单"}
              title={navCollapsed ? "展开左侧菜单" : "收起左侧菜单"}
            >
              <UtilityIcon>
                <path d="M4 6h12" />
                <path d="M4 10h12" />
                <path d="M4 14h12" />
              </UtilityIcon>
            </button>
            <div className="topbar-page-copy">
              <strong>{pageMeta.title}</strong>
              <p className="muted">{pageMeta.summary}</p>
            </div>
          </div>
          <div className="topbar-actions">
            <div className="scope-menu-shell">
              <button
                className="ghost-button scope-menu-trigger"
                type="button"
                onClick={() => {
                  if (scopeOptions.length > 1) {
                    setScopeMenuOpen((current) => !current);
                  }
                }}
                aria-haspopup={scopeOptions.length > 1 ? "menu" : undefined}
                aria-expanded={scopeOptions.length > 1 ? scopeMenuOpen : undefined}
                title={`观察视角：${activeTenantScope.label}`}
              >
                <span className="scope-menu-copy">
                  <span>观察视角</span>
                  <strong>{activeTenantScope.label}</strong>
                </span>
                {scopeOptions.length > 1 ? (
                  <UtilityIcon>
                    <path d="m6 8 4 4 4-4" />
                  </UtilityIcon>
                ) : null}
              </button>
              {scopeMenuOpen && scopeOptions.length > 1 ? (
                <div className="scope-menu-dropdown" role="menu">
                  {scopeOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`scope-menu-item${option.id === activeTenantScope.id ? " scope-menu-item-active" : ""}`}
                      onClick={() => {
                        onChangeTenantScope(option.id);
                        setScopeMenuOpen(false);
                      }}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="account-menu-shell">
              <button
                className="ghost-button account-menu-trigger"
                type="button"
                onClick={() => setAccountMenuOpen((current) => !current)}
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
              >
                <span className="account-menu-copy">
                  <strong>{session.user.displayName}</strong>
                  <span>{userKey}</span>
                </span>
                <UtilityIcon>
                  <path d="m6 8 4 4 4-4" />
                </UtilityIcon>
              </button>
              {accountMenuOpen ? (
                <div className="account-menu-dropdown" role="menu">
                  <button type="button" className="account-menu-item" onClick={() => navigate("/settings/identity")}>个人资料</button>
                  <button type="button" className="account-menu-item" onClick={() => navigate("/settings/security")}>修改密码</button>
                  <button type="button" className="account-menu-item account-menu-item-danger" onClick={onLogout}>退出登录</button>
                </div>
              ) : null}
            </div>
          </div>
        </header>
        <Routes>
          <Route path="/" element={<Navigate to={landingPage} replace />} />
          <Route path="/dashboard" element={<DashboardPage activeTenantScope={activeTenantScope} />} />
          <Route path="/events/raw" element={<RawEventsPage userKey={userKey} activeTenantScopeId={activeTenantScope.id} />} />
          <Route path="/events/mapping" element={<MappingRulesPage userKey={userKey} activeTenantScopeId={activeTenantScope.id} />} />
          <Route
            path="/events/mapping/:id"
            element={(
              <MappingRuleDetailPage
                userKey={userKey}
                activeTenantScopeId={activeTenantScope.id}
                activeTenantScopeLabel={activeTenantScope.label}
              />
            )}
          />
          <Route path="/events/debug" element={<MappingDebugPage userKey={userKey} activeTenantScopeId={activeTenantScope.id} />} />
          <Route path="/events" element={<EventsPage userKey={userKey} activeTenantScopeId={activeTenantScope.id} />} />
          <Route path="/events/:id" element={<EventDetailPage userKey={userKey} activeTenantScopeId={activeTenantScope.id} />} />
          <Route path="/knowledge/library" element={<KnowledgeLibraryPage />} />
          <Route path="/knowledge/library/:id" element={<KnowledgeDocumentDetailPage />} />
          <Route path="/knowledge/categories" element={<KnowledgeCategoryManagementPage />} />
          <Route path="/alerts" element={<AlertsPage userKey={userKey} activeTenantScope={activeTenantScope} />} />
          <Route path="/alerts/:id" element={<AlertDetailPage userKey={userKey} activeTenantScope={activeTenantScope} />} />
          <Route path="/cmdb/models" element={<CmdbModelStudioPage />} />
          <Route path="/cmdb/models/:id" element={<CmdbModelDetailPage />} />
          <Route path="/cmdb/relations" element={<CmdbRelationWorkbenchPage />} />
          <Route path="/cmdb/sync" element={<CmdbSyncPage />} />
          <Route path="/cmdb/instances" element={<CmdbListPage userKey={userKey} activeTenantScope={activeTenantScope} />} />
          <Route path="/cmdb/instances/:id" element={<CmdbDetailPage userKey={userKey} activeTenantScope={activeTenantScope} />} />
          <Route path="/incidents/create" element={<IncidentCreatePage />} />
          <Route path="/incidents/rules" element={<IncidentRulePage />} />
          <Route path="/incidents/sync" element={<IncidentSyncPage />} />
          <Route path="/incidents" element={<IncidentsPage userKey={userKey} activeTenantScope={activeTenantScope} />} />
          <Route path="/incidents/:id" element={<IncidentDetailPage userKey={userKey} activeTenantScope={activeTenantScope} />} />
          <Route path="/teams" element={<Navigate to="/settings/teams" replace />} />
          <Route path="/integrations/connectors" element={<ConnectorsPage userKey={userKey} activeTenantScope={activeTenantScope} />} />
          <Route path="/integrations/mapping" element={<Navigate to="/events/mapping" replace />} />
          <Route path="/integrations/mapping/debug" element={<Navigate to="/events/debug" replace />} />
          <Route path="/analytics/overview" element={<AnalyticsOverviewPage />} />
          <Route path="/industry/line-health" element={<IndustryScenarioPage />} />
          <Route path="/help/support" element={<HelpSupportPage session={session} />} />
          <Route
            path="/settings/profile"
            element={
              <SettingsProfilePage
                userKey={userKey}
                activeTenantScope={activeTenantScope}
                session={session}
                theme={theme}
                onSavePreferences={onSavePreferences}
              />
            }
          />
          <Route path="/settings/security" element={<SettingsSecurityPage session={session} />} />
          <Route path="/settings/identity" element={<SettingsIdentityPage session={session} activeTenantScope={activeTenantScope} />} />
          <Route path="/settings/audit" element={<SettingsAuditPage userKey={userKey} activeTenantScope={activeTenantScope} />} />
          <Route path="/settings/teams" element={<SettingsTeamPage session={session} />} />
          <Route path="/settings/policy" element={<SettingsPolicyPage />} />
          <Route
            path="/settings/branding"
            element={<SettingsBrandingPage branding={branding} onSaveBranding={onSaveBranding} />}
          />
          <Route
            path="/settings/plugins"
            element={<SettingsPluginsPage branding={branding} onApplyLogo={onApplyLogo} />}
          />
          <Route
            path="/settings/tenant"
            element={<SettingsTenantPage userKey={userKey} activeTenantScope={activeTenantScope} onChangeScope={onChangeTenantScope} />}
          />
          <Route path="/403" element={<PlaceholderPage title="403 无权限" description="当前角色无权访问此页面。" />} />
          <Route path="*" element={<PlaceholderPage title="404 页面不存在" description="请从左侧导航进入已开放页面。" />} />
        </Routes>
      </main>
    </div>
  );
};

const AppInner = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [userKey, setUserKey] = useState<AppUserKey | null>(null);
  const [session, setSession] = useState<UserSession | null>(null);
  const [preferences, setPreferences] = useState<UserPreferencesView | null>(null);
  const [activeTenantScopeId, setActiveTenantScopeId] = useState<TenantScopeId>("plant_a");
  const [authHydrated, setAuthHydrated] = useState(false);
  const [branding, setBranding] = useState<BrandingState>(() => {
    const saved = window.localStorage.getItem(BRANDING_KEY);
    if (!saved) {
      return defaultBrandingState;
    }
    try {
      return { ...defaultBrandingState, ...(JSON.parse(saved) as Partial<BrandingState>) };
    } catch {
      return defaultBrandingState;
    }
  });
  const [theme, setThemeState] = useState<ThemePreference>(() => {
    const saved = window.localStorage.getItem(THEME_KEY);
    return (saved as ThemePreference | null) ?? "dark";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem(BRANDING_KEY, JSON.stringify(branding));
  }, [branding]);

  useEffect(() => {
    document.title = `${branding.appName} · ${branding.platformTitle}`;
  }, [branding]);

  useEffect(() => {
    if (!userKey) {
      return;
    }

    const savedScopeId = window.localStorage.getItem(getTenantScopeStorageKey(userKey));
    const resolvedScope = resolveTenantScope(userKey, savedScopeId);
    setActiveTenantScopeId((current) => (current === resolvedScope.id ? current : resolvedScope.id));
  }, [userKey]);

  useEffect(() => {
    if (!userKey) {
      return;
    }

    const resolvedScope = resolveTenantScope(userKey, activeTenantScopeId);
    window.localStorage.setItem(getTenantScopeStorageKey(userKey), resolvedScope.id);
  }, [activeTenantScopeId, userKey]);

  useEffect(() => {
    if (!userKey || !session) {
      return;
    }

    void fetchPreferences(userKey, activeTenantScopeId).then(setPreferences);
  }, [activeTenantScopeId, session, userKey]);

  useEffect(() => {
    const savedToken = window.localStorage.getItem(AUTH_TOKEN_KEY);
    const savedUserKey = window.localStorage.getItem(AUTH_USER_KEY);
    if (!savedToken || !savedUserKey) {
      setAuthHydrated(true);
      return;
    }

    void fetchSession(savedUserKey, savedToken)
      .then(async (savedSession) => {
        const savedScopeId = window.localStorage.getItem(getTenantScopeStorageKey(savedUserKey as AppUserKey));
        const resolvedScope = resolveTenantScope(savedUserKey as AppUserKey, savedScopeId);
        const savedPreferences = await fetchPreferences(savedUserKey, resolvedScope.id);
        setUserKey(savedUserKey as AppUserKey);
        setActiveTenantScopeId(resolvedScope.id);
        setSession(savedSession);
        setPreferences(savedPreferences);
        setThemeState(savedPreferences.preferences.themePreference);
        setAuthHydrated(true);
      })
      .catch(() => {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
        window.localStorage.removeItem(AUTH_USER_KEY);
        setAuthHydrated(true);
      });
  }, []);

  const login = async (username: string, password: string) => {
    const { token, session: nextSession } = await loginRequest(username, password);
    const nextUserKey: AppUserKey = username === "hq_admin" ? "hq_admin" : "plant_operator";
    const nextScope = resolveTenantScope(nextUserKey, window.localStorage.getItem(getTenantScopeStorageKey(nextUserKey)));
    const nextPreferences = await fetchPreferences(nextUserKey, nextScope.id);
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    window.localStorage.setItem(AUTH_USER_KEY, nextUserKey);
    setUserKey(nextUserKey);
    setActiveTenantScopeId(nextScope.id);
    setSession(nextSession);
    setPreferences(nextPreferences);
    setThemeState(nextPreferences.preferences.themePreference);
    setAuthHydrated(true);
    navigate(nextPreferences.resolvedLandingPage);
  };

  const savePreferences = async (nextPreferences: UserPreferences) => {
    if (!userKey) {
      return;
    }
    const savedPreferences = await updatePreferences(userKey, nextPreferences, activeTenantScopeId);
    setPreferences(savedPreferences);
    setThemeState(savedPreferences.preferences.themePreference);
  };

  const logout = () => {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
    setPreferences(null);
    setUserKey(null);
    setSession(null);
    setAuthHydrated(true);
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (authHydrated && !session && location.pathname !== "/login") {
      navigate("/login", { replace: true });
    }
  }, [authHydrated, location.pathname, navigate, session]);

  useEffect(() => {
    if (authHydrated && session && preferences && location.pathname === "/login") {
      navigate(preferences.resolvedLandingPage, { replace: true });
    }
  }, [authHydrated, location.pathname, navigate, preferences, session]);

  if (!authHydrated) {
    return <section className="panel"><h2>恢复会话中</h2></section>;
  }

  if (!session || !userKey) {
    return <LoginPage onLogin={login} branding={branding} />;
  }

  const activeTenantScope = resolveTenantScope(userKey, activeTenantScopeId);

  return (
    <AppShell
      session={session}
      userKey={userKey}
      activeTenantScope={activeTenantScope}
      onChangeTenantScope={setActiveTenantScopeId}
      theme={theme}
      setTheme={setThemeState}
      branding={branding}
      onSaveBranding={setBranding}
      onApplyLogo={(logoId) => setBranding((current) => ({ ...current, activeLogoId: logoId }))}
      preferences={preferences}
      onSavePreferences={savePreferences}
      onLogout={logout}
    />
  );
};

export const App = () => (
  <BrowserRouter>
    <AppInner />
  </BrowserRouter>
);
