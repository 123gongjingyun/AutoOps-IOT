import type { MockTeam } from "./types.js";

export const mockTeams: MockTeam[] = [
  {
    id: "team-mes-platform",
    code: "MES_PLATFORM",
    name: "MES 平台组",
    orgId: "org-hq",
    domain: "mes_platform",
    supportWindow: "7x24",
  },
  {
    id: "team-db-platform",
    code: "DB_PLATFORM",
    name: "数据库平台组",
    orgId: "org-hq",
    domain: "database_platform",
    supportWindow: "7x24",
  },
  {
    id: "team-quality-platform",
    code: "QUALITY_PLATFORM",
    name: "质量平台组",
    orgId: "org-hq",
    domain: "mes_platform",
    supportWindow: "7x24",
  },
  {
    id: "team-plant-app-support",
    code: "PLANT_APP_SUPPORT",
    name: "一厂应用保障组",
    orgId: "org-plant-a",
    domain: "mes_platform",
    supportWindow: "白班 + 夜班值守",
  },
  {
    id: "team-plant-b-quality-support",
    code: "PLANT_B_QUALITY_SUPPORT",
    name: "二厂质量保障组",
    orgId: "org-plant-b",
    domain: "mes_platform",
    supportWindow: "白班 + 夜班值守",
  },
  {
    id: "team-plant-c-iot-support",
    code: "PLANT_C_IOT_SUPPORT",
    name: "三厂设备保障组",
    orgId: "org-plant-c",
    domain: "iot_ingest",
    supportWindow: "白班 + 夜班值守",
  },
  {
    id: "team-network-ops",
    code: "NETWORK_OPS",
    name: "网络基础设施组",
    orgId: "org-hq",
    domain: "network_ops",
    supportWindow: "7x24",
  },
];

export const getTeamById = (teamId: string) =>
  mockTeams.find((team) => team.id === teamId) ?? null;

export const getTeamByName = (teamName: string) =>
  mockTeams.find((team) => team.name === teamName) ?? null;
