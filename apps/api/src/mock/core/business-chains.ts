import { getCmdbInstanceRecordById } from "./cmdb-instances.js";
import { getTeamById } from "./teams.js";

export interface MockBusinessChainTopologyNode {
  id: string;
  resourceId?: string;
  name: string;
  type:
    | "business_system"
    | "service"
    | "host"
    | "database"
    | "middleware"
    | "job";
  relationLabel?: string;
  ownerTeamId: string;
  lane: "main" | "support";
}

export interface MockBusinessChain {
  id: string;
  code: string;
  name: string;
  orgId: string;
  businessSystemId: string;
  serviceId: string;
  serviceDisplayName: string;
  applicationHostId: string;
  middlewareId: string;
  middlewareDisplayName: string;
  databaseId: string;
  batchJobId: string;
  batchJobDisplayName: string;
  primaryTeamId: string;
  databaseTeamId: string;
  plantAppTeamId: string;
  primaryOncallDisplayName: string;
  databaseOncallDisplayName: string;
}

export const mockBusinessChains: MockBusinessChain[] = [
  {
    id: "chain-mes-order-001",
    code: "MES_ORDER_FULFILLMENT",
    name: "MES 订单履约系统",
    orgId: "org-plant-a",
    businessSystemId: "cmdb-biz-001",
    serviceId: "chain-node-mes-service-001",
    serviceDisplayName: "一厂 MES 应用服务",
    applicationHostId: "cmdb-host-001",
    middlewareId: "chain-node-mes-middleware-001",
    middlewareDisplayName: "MES Redis 会话缓存",
    databaseId: "cmdb-db-001",
    batchJobId: "chain-node-mes-job-001",
    batchJobDisplayName: "报工批量导入任务",
    primaryTeamId: "team-mes-platform",
    databaseTeamId: "team-db-platform",
    plantAppTeamId: "team-plant-app-support",
    primaryOncallDisplayName: "刘工",
    databaseOncallDisplayName: "赵工",
  },
  {
    id: "chain-qms-trace-001",
    code: "QMS_TRACEABILITY",
    name: "QMS 质量追溯系统",
    orgId: "org-plant-b",
    businessSystemId: "cmdb-biz-002",
    serviceId: "chain-node-qms-service-001",
    serviceDisplayName: "二厂 QMS 追溯服务",
    applicationHostId: "cmdb-host-002",
    middlewareId: "chain-node-qms-middleware-001",
    middlewareDisplayName: "追溯查询缓存节点",
    databaseId: "cmdb-db-002",
    batchJobId: "chain-node-qms-job-001",
    batchJobDisplayName: "批次复判查询任务",
    primaryTeamId: "team-quality-platform",
    databaseTeamId: "team-db-platform",
    plantAppTeamId: "team-plant-b-quality-support",
    primaryOncallDisplayName: "钱工",
    databaseOncallDisplayName: "赵工",
  },
  {
    id: "chain-energy-gateway-001",
    code: "ENERGY_GATEWAY_MONITORING",
    name: "能源网关监控系统",
    orgId: "org-plant-c",
    businessSystemId: "cmdb-biz-003",
    serviceId: "chain-node-energy-service-001",
    serviceDisplayName: "三厂能源采集服务",
    applicationHostId: "cmdb-host-003",
    middlewareId: "chain-node-energy-middleware-001",
    middlewareDisplayName: "IoT 消息缓冲节点",
    databaseId: "cmdb-db-003",
    batchJobId: "chain-node-energy-job-001",
    batchJobDisplayName: "能耗数据补采任务",
    primaryTeamId: "team-network-ops",
    databaseTeamId: "team-db-platform",
    plantAppTeamId: "team-plant-c-iot-support",
    primaryOncallDisplayName: "冯工",
    databaseOncallDisplayName: "赵工",
  },
];

export const getBusinessChainById = (chainId: string) =>
  mockBusinessChains.find((chain) => chain.id === chainId) ?? null;

export const getBusinessChainByBusinessSystemId = (businessSystemId: string) =>
  mockBusinessChains.find((chain) => chain.businessSystemId === businessSystemId) ?? null;

export const getBusinessChainByResourceId = (resourceId: string) =>
  mockBusinessChains.find(
    (chain) =>
      chain.businessSystemId === resourceId ||
      chain.serviceId === resourceId ||
      chain.applicationHostId === resourceId ||
      chain.middlewareId === resourceId ||
      chain.databaseId === resourceId ||
      chain.batchJobId === resourceId,
  ) ?? null;

export const getBusinessChainResourceIds = (resourceId: string) => {
  const chain = getBusinessChainByResourceId(resourceId);
  if (!chain) {
    return [resourceId];
  }

  return [
    chain.businessSystemId,
    chain.serviceId,
    chain.applicationHostId,
    chain.middlewareId,
    chain.databaseId,
    chain.batchJobId,
  ];
};

export const getBusinessChainNameByResourceId = (resourceId: string) =>
  getBusinessChainByResourceId(resourceId)?.name;

export const getBusinessChainResourceNames = (chainId: string) => {
  const chain = getBusinessChainById(chainId);
  if (!chain) {
    return null;
  }

  return {
    businessSystemName:
      getCmdbInstanceRecordById(chain.businessSystemId)?.name ?? chain.name,
    serviceName:
      getCmdbInstanceRecordById(chain.serviceId)?.name ?? chain.serviceDisplayName,
    applicationHostName:
      getCmdbInstanceRecordById(chain.applicationHostId)?.name ??
      chain.applicationHostId,
    middlewareName:
      getCmdbInstanceRecordById(chain.middlewareId)?.name ??
      chain.middlewareDisplayName,
    databaseName:
      getCmdbInstanceRecordById(chain.databaseId)?.name ?? chain.databaseId,
    batchJobName:
      getCmdbInstanceRecordById(chain.batchJobId)?.name ??
      chain.batchJobDisplayName,
    serviceDisplayName: chain.serviceDisplayName,
  };
};

export const getBusinessChainTeamLabels = (chainId: string) => {
  const chain = getBusinessChainById(chainId);
  if (!chain) {
    return null;
  }

  return {
    primaryTeamName:
      getTeamById(chain.primaryTeamId)?.name ?? chain.primaryTeamId,
    databaseTeamName:
      getTeamById(chain.databaseTeamId)?.name ?? chain.databaseTeamId,
    plantAppTeamName:
      getTeamById(chain.plantAppTeamId)?.name ?? chain.plantAppTeamId,
    primaryOncallDisplayName: chain.primaryOncallDisplayName,
    databaseOncallDisplayName: chain.databaseOncallDisplayName,
  };
};

export const getBusinessChainTopologyNodes = (
  chainId: string,
): MockBusinessChainTopologyNode[] => {
  const chain = getBusinessChainById(chainId);
  const resourceNames = getBusinessChainResourceNames(chainId);
  if (!chain || !resourceNames) {
    return [];
  }

  return [
    {
      id: chain.businessSystemId,
      resourceId: chain.businessSystemId,
      name: resourceNames.businessSystemName,
      type: "business_system",
      ownerTeamId: chain.plantAppTeamId,
      lane: "main",
    },
    {
      id: chain.serviceId,
      resourceId: chain.serviceId,
      name: resourceNames.serviceName,
      type: "service",
      relationLabel: "contains_service",
      ownerTeamId: chain.primaryTeamId,
      lane: "main",
    },
    {
      id: chain.applicationHostId,
      resourceId: chain.applicationHostId,
      name: resourceNames.applicationHostName,
      type: "host",
      relationLabel: "served_by",
      ownerTeamId: chain.primaryTeamId,
      lane: "main",
    },
    {
      id: chain.middlewareId,
      resourceId: chain.middlewareId,
      name: resourceNames.middlewareName,
      type: "middleware",
      relationLabel: "depends_on",
      ownerTeamId: chain.primaryTeamId,
      lane: "main",
    },
    {
      id: chain.databaseId,
      resourceId: chain.databaseId,
      name: resourceNames.databaseName,
      type: "database",
      relationLabel: "depends_on",
      ownerTeamId: chain.databaseTeamId,
      lane: "main",
    },
    {
      id: chain.batchJobId,
      resourceId: chain.batchJobId,
      name: resourceNames.batchJobName,
      type: "job",
      relationLabel: "writes_to",
      ownerTeamId: chain.plantAppTeamId,
      lane: "support",
    },
  ];
};
