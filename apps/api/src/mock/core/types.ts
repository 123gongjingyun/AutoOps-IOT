import type {
  CmdbInstanceDetail,
  FieldVisibilityState,
  ResourceDomain,
} from "@autoops-iot/shared";

export interface MockOrg {
  id: string;
  code: string;
  name: string;
  type: "hq" | "plant" | "department";
  parentId?: string;
}

export interface MockTeam {
  id: string;
  code: string;
  name: string;
  orgId: string;
  domain:
    | "mes_platform"
    | "database_platform"
    | "network_ops"
    | "iot_ingest"
    | "observability"
    | "itsm";
  supportWindow: string;
}

export interface MockUser {
  id: string;
  username: string;
  displayName: string;
  orgId: string;
  teamId?: string;
  roleKey: "hq_admin" | "plant_operator";
}

export interface MockPathGroup {
  key: string;
  title: string;
  path: string;
  detail: string;
  priority: number;
}

export type InstanceRecord = Omit<CmdbInstanceDetail, "fields" | "relations"> & {
  orgId: string;
  ownerTeamId: string;
  rawFields: Array<{
    key: string;
    label: string;
    value: string;
    visibilityKey?: string;
  }>;
};

export type InstanceRelationRecord = {
  id: string;
  fromInstanceId: string;
  relationType: string;
  targetId: string;
  status?: "active" | "stale";
  evidenceSource?: "manual_binding" | "synced_from_cmdb" | "derived_from_topology";
};

export type FieldVisibilityMap = Map<string, FieldVisibilityState>;
export type MockResourceDomain = ResourceDomain;
