import type {
  FieldVisibilityState,
  MenuPermission,
  UserSession,
} from "@autoops-iot/shared";

import type { MockUser } from "../../core/types.js";
import type { UserKey } from "../../sessions.js";

const allMenuKeys = [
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
];

export const toMenuPermissions = (keys: string[]): MenuPermission[] =>
  allMenuKeys.map((key) => ({
    key,
    allowed: keys.includes(key),
  }));

export const buildMockSession = (
  userKey: UserKey,
  user: MockUser | undefined,
  org: { id: string; name: string },
  config: {
    roles: string[];
    themePreference: "light" | "dark";
    scopeMode: "org_and_descendants" | "own_org_only";
    resourceDomainScopes: UserSession["resourceDomainScopes"];
    menuKeys: string[];
  },
): UserSession => ({
  user: {
    id: user?.id ?? `user-${userKey}`,
    username: user?.username ?? userKey,
    displayName: user?.displayName ?? userKey,
    primaryOrgId: org.id,
  },
  roles: config.roles,
  orgScopes: [
    {
      orgId: org.id,
      orgName: org.name,
      mode: config.scopeMode,
    },
  ],
  resourceDomainScopes: config.resourceDomainScopes,
  menuPermissions: toMenuPermissions(config.menuKeys),
  themePreference: config.themePreference,
});

export const buildFieldVisibilityStates = (
  userKey: UserKey,
): FieldVisibilityState[] => {
  if (userKey === "hq_admin") {
    return [
      { fieldKey: "vendorName", visibility: "visible" },
      { fieldKey: "maintenanceExpireAt", visibility: "visible" },
      { fieldKey: "supportContact", visibility: "masked", maskedValue: "王** / 138****2233", reason: "联系人默认脱敏展示" },
    ];
  }

  return [
    { fieldKey: "vendorName", visibility: "hidden", reason: "当前角色无权查看供应商字段" },
    { fieldKey: "maintenanceExpireAt", visibility: "masked", maskedValue: "剩余 26 天", reason: "当前角色仅可查看维保剩余时长" },
    { fieldKey: "supportContact", visibility: "hidden", reason: "当前角色无权查看联系人字段" },
  ];
};
