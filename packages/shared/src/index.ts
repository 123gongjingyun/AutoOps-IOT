export type ThemePreference = "light" | "dark" | "system";

export type ResourceDomain =
  | "it_infra"
  | "network"
  | "service"
  | "database"
  | "mes"
  | "ot_device"
  | "quality"
  | "vehicle"
  | "shared_platform";

export type ScopeMode =
  | "all"
  | "org_and_descendants"
  | "own_org_only"
  | "assigned_only"
  | "resource_domain_only"
  | "custom_policy";

export type FieldVisibility = "visible" | "masked" | "hidden";

export interface MenuPermission {
  key: string;
  allowed: boolean;
}

export interface OrgScope {
  orgId: string;
  orgName: string;
  mode: ScopeMode;
}

export interface UserSession {
  user: {
    id: string;
    username: string;
    displayName: string;
    primaryOrgId: string;
  };
  roles: string[];
  orgScopes: OrgScope[];
  resourceDomainScopes: ResourceDomain[];
  menuPermissions: MenuPermission[];
  themePreference: ThemePreference;
}

export interface FieldVisibilityState {
  fieldKey: string;
  visibility: FieldVisibility;
  maskedValue?: string;
  reason?: string;
}

export interface CmdbInstanceSummary {
  id: string;
  modelId?: string;
  modelName?: string;
  resourceType: string;
  name: string;
  code: string;
  orgName: string;
  resourceDomain: ResourceDomain;
  status: string;
  ownerTeamName: string;
  fieldVisibility: FieldVisibilityState[];
}

export interface CmdbInstanceDetail extends CmdbInstanceSummary {
  fields: Array<{
    key: string;
    label: string;
    value: string;
    visibility: FieldVisibility;
    maskedValue?: string;
    reason?: string;
  }>;
  relations: Array<{
    id: string;
    relationType: string;
    targetId: string;
    targetName: string;
    targetType: string;
  }>;
}

export interface CmdbOwnerSummary {
  ownerTeam: string;
  ownerRole: string;
  escalationPath: string;
  supportWindow: string;
}

export interface CmdbRelatedAlert {
  id: string;
  title: string;
  severity: string;
  status: string;
}

export interface CmdbRelatedIncident {
  id: string;
  title: string;
  status: string;
  assignee: string;
}

export interface CmdbRecentChange {
  title: string;
  happenedAt: string;
  owner: string;
  riskLevel: "low" | "medium" | "high";
}

export interface CmdbResourceContext {
  ownerSummary: CmdbOwnerSummary;
  relatedAlerts: CmdbRelatedAlert[];
  relatedIncidents: CmdbRelatedIncident[];
  recentChanges: CmdbRecentChange[];
  fieldAccessNotes: string[];
  latestChange: CmdbRecentChange | null;
  topologyRisk: "none" | "warning" | "critical";
  topologyHint: string;
}

export interface CmdbInstanceDraft {
  modelId: string;
  name: string;
  code: string;
  orgName: string;
  resourceDomain: ResourceDomain;
  status: string;
  ownerTeamName: string;
  fieldValues: Record<string, string>;
}

export interface CmdbInstanceRelationDraft {
  relationKey: string;
  targetInstanceId: string;
}

export interface CmdbModelDraft {
  code: string;
  name: string;
  resourceDomain: ResourceDomain;
  description: string;
}

export interface CmdbModelRelationDraft {
  relationKey: string;
  relationName: string;
  toModelId: string;
  cardinality: "one_to_one" | "one_to_many" | "many_to_many";
  pathGroup: string;
  description: string;
}

export interface CmdbModelFieldDraft {
  fieldKey: string;
  fieldName: string;
  dataType: CmdbFieldDataType;
  required: boolean;
  uniqueKey: boolean;
  isArray: boolean;
  visibility: FieldVisibility;
  description: string;
  enumOptions?: string[];
}

export type CmdbFieldDataType =
  | "string"
  | "text"
  | "number"
  | "boolean"
  | "date"
  | "datetime"
  | "enum"
  | "json";

export interface CmdbModelField {
  id: string;
  modelId: string;
  fieldKey: string;
  fieldName: string;
  dataType: CmdbFieldDataType;
  required: boolean;
  uniqueKey: boolean;
  isArray: boolean;
  enumOptions?: string[];
  visibility: FieldVisibility;
  description: string;
}

export interface CmdbModelRelation {
  id: string;
  relationKey: string;
  relationName: string;
  fromModelId: string;
  fromModelName: string;
  toModelId: string;
  toModelName: string;
  direction: "outbound" | "inbound" | "bidirectional";
  cardinality: "one_to_one" | "one_to_many" | "many_to_many";
  pathGroup: string;
  sortOrder: number;
  description: string;
  active: boolean;
}

export interface CmdbModelSummary {
  id: string;
  code: string;
  name: string;
  resourceDomain: ResourceDomain;
  description: string;
  instanceCount: number;
  fieldCount: number;
  relationCount: number;
  status: "draft" | "active";
}

export interface CmdbModelDetail extends CmdbModelSummary {
  fields: CmdbModelField[];
  outboundRelations: CmdbModelRelation[];
  inboundRelations: CmdbModelRelation[];
}

export interface MappingRuleSummary {
  id: string;
  profileName: string;
  ruleType: string;
  priority: number;
  matchExpr: string;
  transformExpr: string;
  enabled: boolean;
}

export interface MappingRuleDraft {
  profileName: string;
  ruleType: string;
  priority: number;
  matchExpr: string;
  transformExpr: string;
  enabled: boolean;
}

export interface ConnectorSummary {
  id: string;
  name: string;
  connectorType: string;
  sourceSystem: string;
  ownerTeamName: string;
  orgName: string;
  inboundMode: string;
  lastHeartbeatAt: string;
  enabled: boolean;
  mappingProfileName: string;
}

export interface ConnectorDraft {
  name: string;
  connectorType: string;
  sourceSystem: string;
  ownerTeamName: string;
  orgName: string;
  inboundMode: string;
  mappingProfileName: string;
  enabled: boolean;
}

export interface MappingDebugTrace {
  traceId: string;
  sampleId?: string;
  sampleLabel?: string;
  connectorName: string;
  rawEventId: string;
  matchedRules: string[];
  replaySteps?: Array<{
    stage: string;
    summary: string;
    status: "success" | "warning" | "info";
  }>;
  relatedChanges?: Array<{
    ruleId: string;
    historyId: string;
    changedAt: string;
    summary: string;
    auditLogId?: string;
  }>;
  canonicalEvent: {
    eventId: string;
    title: string;
    severity: string;
    category: string;
    resourceDomain: ResourceDomain;
  };
  resourceMatch: {
    method: string;
    confidence: number;
    resourceId: string;
    resourceName: string;
  };
  routingResult: {
    supportGroup: string;
    assigneeHint: string;
  };
  derivedMetricReplay?: {
    businessSystemName: string;
    eventSourceType: "metric_derived_event" | "external_event";
    sourceSummary: string;
    generatedAlertId?: string;
    generatedAlertTitle?: string;
    steps: Array<{
      stage: string;
      summary: string;
      status: "success" | "warning" | "info";
    }>;
    metricSignals: Array<{
      layer: string;
      metric: string;
      value: string;
      baseline: string;
      trend: string;
    }>;
  };
  compoundReplay?: {
    businessSystemName: string;
    eventSourceType: "compound_event";
    sourceSummary: string;
    generatedEventId: string;
    generatedEventTitle: string;
    upstreamSignals: Array<{
      source: string;
      summary: string;
      status: "success" | "warning" | "info";
    }>;
    correlationSteps: Array<{
      stage: string;
      summary: string;
      status: "success" | "warning" | "info";
    }>;
    downstreamLinks: Array<{
      label: string;
      targetType: "cmdb" | "alert" | "incident" | "knowledge";
      targetId: string;
    }>;
  };
}

export interface MappingDebugSample {
  id: string;
  label: string;
  connectorName: string;
  sourceSystem: string;
  rawEventId: string;
  scenario: string;
}

export interface MappingRuleHistoryEntry {
  id: string;
  ruleId: string;
  changedAt: string;
  actorDisplayName: string;
  action: "created" | "updated" | "enabled" | "disabled" | "debugged";
  summary: string;
}

export interface AlertSummary {
  id: string;
  title: string;
  severity: string;
  status: string;
  sourceType?: "metric_derived_alert" | "external_alert";
  rootResourceId: string;
  rootResourceName: string;
  orgName: string;
  resourceDomain: ResourceDomain;
  assignedTeamName: string;
  openedAt: string;
  incidentStatus?: string;
  linkedIncidentId?: string;
}

export interface AlertDetail extends AlertSummary {
  description: string;
  latestIncidentConclusion?: {
    incidentId: string;
    summary: string;
    updatedAt: string;
  };
  recommendedRunbook: AlertRunbookStep[];
  topology: Array<{
    id: string;
    resourceId?: string;
    name: string;
    type: string;
    status: string;
    relationLabel?: string;
  }>;
  metrics: Array<{
    metric: string;
    value: string;
    baseline: string;
    trend: string;
  }>;
  logs: Array<{
    id: string;
    level: string;
    timestamp: string;
    message: string;
  }>;
  changes: Array<{
    id: string;
    title: string;
    owner: string;
    happenedAt: string;
    riskLevel: string;
  }>;
  evidence: Array<{
    source: string;
    summary: string;
  }>;
  relatedMappingChanges: Array<{
    ruleId: string;
    historyId: string;
    changedAt: string;
    summary: string;
    auditLogId?: string;
  }>;
  auditClues: Array<{
    auditLogId: string;
    action: string;
    happenedAt: string;
    detail: string;
  }>;
  aiSuggestion: {
    rootCauseHint: string;
    recommendedAction: string;
    confidence: string;
  };
}

export interface AlertRunbookStep {
  id: string;
  title: string;
  ownerHint: string;
  status: "pending" | "in_progress" | "ready";
  description: string;
}

export interface AlertRunbookUpdateDraft {
  status: AlertRunbookStep["status"];
}

export interface RawEventSummary {
  id: string;
  connectorName: string;
  sourceSystem: string;
  title: string;
  severity: string;
  receivedAt: string;
  parseStatus: string;
}

export interface EventSummary {
  id: string;
  rawEventId: string;
  title: string;
  severity: string;
  category: string;
  resourceDomain: ResourceDomain;
  primaryResourceName: string;
  eventSourceType?: "external_event" | "metric_derived_event" | "compound_event";
  sourceLabel?: string;
  businessSystemName?: string;
}

export interface EventDetail extends EventSummary {
  fingerprint: string;
  matchedRules: string[];
  resourceMatch: {
    method: string;
    confidence: number;
  };
  evidence: Array<{
    source: string;
    summary: string;
  }>;
  governanceContext?: {
    stageLabel: string;
    sourceSummary: string;
    nextAction: string;
  };
  derivedFromMetric?: {
    businessSystemName: string;
    generatedAlertId?: string;
    generatedAlertTitle?: string;
    metricSignals: Array<{
      layer: string;
      metric: string;
      value: string;
      baseline: string;
      trend: string;
    }>;
  };
}

export interface IncidentSummary {
  id: string;
  sourceAlertId: string;
  sourceAlertStatus?: string;
  title: string;
  priority: string;
  status: string;
  assignmentGroup: string;
  assignee: string;
  openedAt: string;
  resolutionSummary?: string;
  rootCauseHint?: string;
  recommendedAction?: string;
  relatedChangeCount?: number;
  auditClueCount?: number;
}

export interface IncidentDetail extends IncidentSummary {
  description: string;
  rootResourceName: string;
  relatedMappingChanges: Array<{
    ruleId: string;
    historyId: string;
    changedAt: string;
    summary: string;
    auditLogId?: string;
  }>;
  auditClues: Array<{
    auditLogId: string;
    action: string;
    happenedAt: string;
    detail: string;
  }>;
  operatorNotes: string[];
}

export interface IncidentUpdateDraft {
  status?: string;
  note?: string;
  conclusion?: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actorDisplayName: string;
  actorUsername: string;
  actorOrgName: string;
  targetType: string;
  targetName: string;
  targetId?: string;
  relatedResourceId?: string;
  result: "success" | "denied" | "failed";
  happenedAt: string;
  detail: string;
}

export interface UserPreferences {
  themePreference: ThemePreference;
  defaultLandingPage: string;
  useCompactTables: boolean;
}

export interface LandingPageOption {
  value: string;
  label: string;
  permission: string;
}

export interface UserPreferencesView {
  preferences: UserPreferences;
  availableLandingPages: LandingPageOption[];
  recommendedLandingPage: string;
  recommendedLandingPageReason: string;
  resolvedLandingPage: string;
  preferredLandingPageAllowed: boolean;
  resolutionSource: "preferred" | "recommended" | "first_allowed";
}
