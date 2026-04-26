import type {
  FieldVisibilityState,
  UserSession,
} from "@autoops-iot/shared";

import { getOrgById } from "./core/orgs.js";
import { mockUsers } from "./core/users.js";
import { buildFieldVisibilityStates, buildMockSession } from "./view/sessions/builders.js";
import {
  credentialMatrix,
  domainMatrix,
  menuMatrix,
  sessionPreferenceMatrix,
} from "./view/sessions/static-data.js";

export type UserKey = "hq_admin" | "plant_operator";

export const getMockSession = (userKey: UserKey): UserSession => {
  const user = mockUsers.find((item) => item.username === userKey);
  const fallbackOrgId = userKey === "hq_admin" ? "org-hq" : "org-plant-a";
  const primaryOrg = getOrgById(user?.orgId ?? fallbackOrgId);

  return buildMockSession(
    userKey,
    user,
    {
      id: primaryOrg?.id ?? fallbackOrgId,
      name: primaryOrg?.name ?? (userKey === "hq_admin" ? "汽车集团总部" : "一厂"),
    },
    {
      ...sessionPreferenceMatrix[userKey],
      resourceDomainScopes: domainMatrix[userKey],
      menuKeys: menuMatrix[userKey],
    },
  );
};

export const getFieldVisibilityForRole = (
  userKey: UserKey,
): FieldVisibilityState[] => buildFieldVisibilityStates(userKey);

export const resolveUserKey = (username?: string): UserKey =>
  username === "hq_admin" ? "hq_admin" : "plant_operator";

export const validateMockCredential = (
  username?: string,
  password?: string,
): UserKey | null => {
  const matched = Object.entries(credentialMatrix).find(
    ([, credential]) =>
      credential.username === username && credential.password === password,
  );

  return (matched?.[0] as UserKey | undefined) ?? null;
};
