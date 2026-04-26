import type { MockOrg } from "./types.js";

export const mockOrgs: MockOrg[] = [
  {
    id: "org-hq",
    code: "HQ",
    name: "汽车集团总部",
    type: "hq",
  },
  {
    id: "org-plant-a",
    code: "PLANT_A",
    name: "一厂",
    type: "plant",
    parentId: "org-hq",
  },
  {
    id: "org-plant-b",
    code: "PLANT_B",
    name: "二厂",
    type: "plant",
    parentId: "org-hq",
  },
  {
    id: "org-plant-c",
    code: "PLANT_C",
    name: "三厂",
    type: "plant",
    parentId: "org-hq",
  },
];

export const getOrgById = (orgId: string) =>
  mockOrgs.find((org) => org.id === orgId) ?? null;
