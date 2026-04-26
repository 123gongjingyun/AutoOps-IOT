import { getBusinessChainById } from "../core/business-chains.js";

export interface MockAlertRecord {
  id: string;
  title: string;
  severity: "critical" | "high" | "medium" | "warning" | "info";
  status: "open" | "acknowledged" | "closed" | "monitoring" | "resolved";
  sourceType: "metric_derived_alert" | "external_alert";
  rootResourceId: string;
  orgId: string;
  assignmentTeamId: string;
  resourceDomain: "service" | "database" | "mes" | "network" | "ot_device" | "shared_platform";
  openedAt: string;
  incidentStatus?: string;
  linkedIncidentId?: string;
}

const mesOrderChain = getBusinessChainById("chain-mes-order-001");
const qmsTraceChain = getBusinessChainById("chain-qms-trace-001");
const energyGatewayChain = getBusinessChainById("chain-energy-gateway-001");

export const alertRecords: MockAlertRecord[] = [
  {
    id: "alert-001",
    title: "MES 网关应用响应时间异常升高",
    severity: "critical",
    status: "open",
    sourceType: "metric_derived_alert",
    rootResourceId: mesOrderChain?.applicationHostId ?? "cmdb-host-001",
    orgId: "org-hq",
    assignmentTeamId: mesOrderChain?.primaryTeamId ?? "team-mes-platform",
    resourceDomain: "service",
    openedAt: "2026-04-14 16:12",
    incidentStatus: "未开单",
  },
  {
    id: "alert-002",
    title: "MES 交易库连接数逼近上限",
    severity: "high",
    status: "acknowledged",
    sourceType: "metric_derived_alert",
    rootResourceId: mesOrderChain?.databaseId ?? "cmdb-db-001",
    orgId: mesOrderChain?.orgId ?? "org-plant-a",
    assignmentTeamId: mesOrderChain?.databaseTeamId ?? "team-db-platform",
    resourceDomain: "database",
    openedAt: "2026-04-14 16:25",
    incidentStatus: "处理中",
    linkedIncidentId: "inc-3001",
  },
  {
    id: "alert-003",
    title: "QMS 追溯应用批次查询延迟升高",
    severity: "high",
    status: "open",
    sourceType: "metric_derived_alert",
    rootResourceId: qmsTraceChain?.applicationHostId ?? "cmdb-host-002",
    orgId: qmsTraceChain?.orgId ?? "org-plant-b",
    assignmentTeamId: qmsTraceChain?.primaryTeamId ?? "team-quality-platform",
    resourceDomain: "service",
    openedAt: "2026-04-14 16:41",
    incidentStatus: "未开单",
  },
  {
    id: "alert-004",
    title: "三厂能源采集主机到消息缓冲链路抖动",
    severity: "high",
    status: "acknowledged",
    sourceType: "external_alert",
    rootResourceId: energyGatewayChain?.applicationHostId ?? "cmdb-host-003",
    orgId: energyGatewayChain?.orgId ?? "org-plant-c",
    assignmentTeamId: energyGatewayChain?.plantAppTeamId ?? "team-plant-c-iot-support",
    resourceDomain: "network",
    openedAt: "2026-04-14 17:03",
    incidentStatus: "待验证",
    linkedIncidentId: "inc-3002",
  },
  {
    id: "alert-005",
    title: "IoT 消息缓冲节点消费延迟持续升高",
    severity: "critical",
    status: "acknowledged",
    sourceType: "metric_derived_alert",
    rootResourceId: energyGatewayChain?.middlewareId ?? "chain-node-energy-middleware-001",
    orgId: "org-hq",
    assignmentTeamId: "team-network-ops",
    resourceDomain: "shared_platform",
    openedAt: "2026-04-14 17:18",
    incidentStatus: "处理中",
    linkedIncidentId: "inc-3003",
  },
];
