import type { ResourceDomain } from "@autoops-iot/shared";

import type { UserKey } from "../../sessions.js";

export const credentialMatrix = {
  hq_admin: {
    username: "hq_admin",
    password: "Admin@123",
  },
  plant_operator: {
    username: "plant_operator",
    password: "Operator@123",
  },
} satisfies Record<UserKey, { username: string; password: string }>;

export const menuMatrix = {
  hq_admin: [
    "dashboard.view",
    "event_center.view",
    "alerts.view",
    "cmdb.view",
    "incidents.view",
    "teams.view",
    "integrations.view",
    "knowledge.view",
    "analytics.view",
    "industry.view",
    "settings.view",
  ],
  plant_operator: [
    "dashboard.view",
    "alerts.view",
    "cmdb.view",
    "incidents.view",
    "teams.view",
    "knowledge.view",
    "settings.view",
  ],
} satisfies Record<UserKey, string[]>;

export const domainMatrix = {
  hq_admin: [
    "it_infra",
    "network",
    "service",
    "database",
    "mes",
    "ot_device",
    "shared_platform",
  ],
  plant_operator: ["ot_device", "mes", "service"],
} satisfies Record<UserKey, ResourceDomain[]>;

export const sessionPreferenceMatrix = {
  hq_admin: {
    roles: ["hq_ops_manager"],
    themePreference: "dark" as const,
    scopeMode: "org_and_descendants" as const,
  },
  plant_operator: {
    roles: ["oncall_engineer"],
    themePreference: "light" as const,
    scopeMode: "own_org_only" as const,
  },
} satisfies Record<
  UserKey,
  {
    roles: string[];
    themePreference: "light" | "dark";
    scopeMode: "org_and_descendants" | "own_org_only";
  }
>;
