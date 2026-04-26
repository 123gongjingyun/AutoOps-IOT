import type { MockUser } from "./types.js";

export const mockUsers: MockUser[] = [
  {
    id: "user-hq-admin",
    username: "hq_admin",
    displayName: "总部运维经理",
    orgId: "org-hq",
    teamId: "team-mes-platform",
    roleKey: "hq_admin",
  },
  {
    id: "user-plant-operator",
    username: "plant_operator",
    displayName: "一厂值班工程师",
    orgId: "org-plant-a",
    teamId: "team-plant-app-support",
    roleKey: "plant_operator",
  },
];

export const getUserByUsername = (username: string) =>
  mockUsers.find((user) => user.username === username) ?? null;
