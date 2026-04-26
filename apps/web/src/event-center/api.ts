import type {
  ConnectorDraft,
  ConnectorSummary,
  EventDetail,
  EventSummary,
  MappingDebugSample,
  MappingDebugTrace,
  MappingRuleDraft,
  MappingRuleHistoryEntry,
  MappingRuleSummary,
  RawEventSummary,
} from "@autoops-iot/shared";

import {
  fallbackCompoundReplayMap,
  fallbackCompoundRule,
  fallbackCompoundRuleHistory,
  fallbackMappingDebugSamples,
  fallbackMappingDebugTraceMap,
  fallbackMappingDerivedReplayMap,
  fallbackMetricDerivedEventDetails,
  fallbackMetricDerivedEvents,
  fallbackRouteRule,
  fallbackRouteRuleHistory,
  isMappingRuleVisibleInTenantScope,
  isMappingSampleVisibleInTenantScope,
  type TenantScopeId,
} from "./mock-data";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3101";

const buildApiHeaders = ({
  userKey,
  tenantScopeId,
  contentType,
}: {
  userKey?: string;
  tenantScopeId?: string;
  contentType?: boolean;
}) => ({
  ...(contentType ? { "Content-Type": "application/json" } : {}),
  ...(userKey ? { "x-user-key": userKey } : {}),
  ...(tenantScopeId ? { "x-tenant-scope": tenantScopeId } : {}),
});

export const fetchMappingRules = async (
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<MappingRuleSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/mapping/rules`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  const items = payload.data as MappingRuleSummary[];
  const fallbackItems = [fallbackRouteRule, fallbackCompoundRule].filter(
    (fallback) =>
      isMappingRuleVisibleInTenantScope(fallback.id, tenantScopeId) &&
      !items.some((item) => item.id === fallback.id),
  );
  return [...items, ...fallbackItems];
};

export const fetchEvents = async (
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<EventSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/events`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return mergeFallbackEvents(payload.data as EventSummary[]);
};

export const fetchEventDetail = async (
  id: string,
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<EventDetail> => {
  const response = await fetch(`${API_BASE_URL}/events/${id}`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  const detail = payload.data as EventDetail;
  return fallbackMetricDerivedEventDetails[id] ?? detail;
};

export const fetchRawEvents = async (
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<RawEventSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/raw-events`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as RawEventSummary[];
};

export const fetchConnectors = async (
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<ConnectorSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/connectors`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  return payload.data as ConnectorSummary[];
};

export const createConnectorRequest = async (
  draft: ConnectorDraft,
): Promise<ConnectorSummary> => {
  const response = await fetch(`${API_BASE_URL}/connectors`, {
    method: "POST",
    headers: buildApiHeaders({ contentType: true }),
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  return payload.data as ConnectorSummary;
};

export const updateConnectorRequest = async (
  id: string,
  patch: Partial<ConnectorDraft>,
): Promise<ConnectorSummary> => {
  const response = await fetch(`${API_BASE_URL}/connectors/${id}`, {
    method: "PATCH",
    headers: buildApiHeaders({ contentType: true }),
    body: JSON.stringify(patch),
  });
  const payload = await response.json();
  return payload.data as ConnectorSummary;
};

export const fetchMappingRuleHistory = async (
  ruleId?: string,
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<MappingRuleHistoryEntry[]> => {
  const query = ruleId ? `?ruleId=${encodeURIComponent(ruleId)}` : "";
  const response = await fetch(`${API_BASE_URL}/mapping/rules/history${query}`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  const items = payload.data as MappingRuleHistoryEntry[];
  const fallbackItems = [fallbackRouteRuleHistory, fallbackCompoundRuleHistory].filter((fallback) =>
    (!ruleId || fallback.ruleId === ruleId) &&
    isMappingRuleVisibleInTenantScope(fallback.ruleId, tenantScopeId) &&
    !items.some((item) => item.id === fallback.id),
  );
  return [...fallbackItems, ...items];
};

export const createMappingRuleRequest = async (draft: MappingRuleDraft): Promise<MappingRuleSummary> => {
  const response = await fetch(`${API_BASE_URL}/mapping/rules`, {
    method: "POST",
    headers: buildApiHeaders({ contentType: true }),
    body: JSON.stringify(draft),
  });
  const payload = await response.json();
  return payload.data as MappingRuleSummary;
};

export const updateMappingRuleRequest = async (
  id: string,
  patch: Partial<MappingRuleDraft>,
): Promise<MappingRuleSummary> => {
  const response = await fetch(`${API_BASE_URL}/mapping/rules/${id}`, {
    method: "PATCH",
    headers: buildApiHeaders({ contentType: true }),
    body: JSON.stringify(patch),
  });
  const payload = await response.json();
  return payload.data as MappingRuleSummary;
};

export const fetchMappingDebugSamples = async (
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<MappingDebugSample[]> => {
  const response = await fetch(`${API_BASE_URL}/mapping/debug/samples`, {
    headers: buildApiHeaders({ userKey, tenantScopeId }),
  });
  const payload = await response.json();
  const items = payload.data as MappingDebugSample[];
  return [
    ...items,
    ...fallbackMappingDebugSamples.filter(
      (fallback) =>
        isMappingSampleVisibleInTenantScope(fallback.id, tenantScopeId) &&
        !items.some((item) => item.id === fallback.id),
    ),
  ];
};

export const runMappingDebug = async (
  sampleId?: string,
  userKey?: string,
  tenantScopeId?: TenantScopeId,
): Promise<MappingDebugTrace> => {
  const response = await fetch(`${API_BASE_URL}/mapping/debug/run`, {
    method: "POST",
    headers: buildApiHeaders({ userKey, tenantScopeId, contentType: true }),
    body: JSON.stringify({ sampleId }),
  });
  const payload = await response.json();
  const trace = payload.data as MappingDebugTrace;
  const fallbackTrace = fallbackMappingDebugTraceMap[sampleId ?? trace.sampleId ?? ""];
  return {
    ...trace,
    ...fallbackTrace,
    derivedMetricReplay:
      trace.derivedMetricReplay ?? fallbackMappingDerivedReplayMap[sampleId ?? trace.sampleId ?? "sample-001"],
    compoundReplay:
      trace.compoundReplay ?? fallbackCompoundReplayMap[sampleId ?? trace.sampleId ?? ""],
  };
};

export const mergeFallbackEvents = (data: EventSummary[]) => {
  const merged = data.map((item) => fallbackMetricDerivedEvents.find((fallback) => fallback.id === item.id) ?? item);
  const missingFallbackItems = fallbackMetricDerivedEvents.filter(
    (fallback) => !merged.some((item) => item.id === fallback.id),
  );
  return [...merged, ...missingFallbackItems];
};
