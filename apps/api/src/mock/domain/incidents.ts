import { getBusinessChainById } from "../core/business-chains.js";

export interface MockIncidentRecord {
  id: string;
  sourceAlertId: string;
  sourceAlertStatus?: string;
  title: string;
  priority: "P1" | "P2" | "P3";
  status: string;
  assignmentTeamId: string;
  assignee: string;
  openedAt: string;
  resolutionSummary?: string;
  rootCauseHint?: string;
  recommendedAction?: string;
  relatedChangeCount?: number;
  auditClueCount?: number;
  primaryResourceId: string;
  orgId: string;
}

const mesOrderChain = getBusinessChainById("chain-mes-order-001");
const qmsTraceChain = getBusinessChainById("chain-qms-trace-001");
const energyGatewayChain = getBusinessChainById("chain-energy-gateway-001");

export const incidentRecords: MockIncidentRecord[] = [
  {
    id: "inc-3001",
    sourceAlertId: "alert-002",
    sourceAlertStatus: "acknowledged",
    title: "MES 交易库连接数逼近上限",
    priority: "P2",
    status: "处理中",
    assignmentTeamId: mesOrderChain?.databaseTeamId ?? "team-db-platform",
    assignee: mesOrderChain?.databaseOncallDisplayName ?? "赵工",
    openedAt: "2026-04-14 16:28",
    resolutionSummary: "已定位为报工导入任务导致的连接堆积，当前通过限流和长事务清理缓解。",
    rootCauseHint: "高概率与报工接口导入任务导致的会话堆积有关。",
    recommendedAction: "检查批量导入作业并优先终止长事务。",
    relatedChangeCount: 1,
    auditClueCount: 1,
    primaryResourceId: mesOrderChain?.databaseId ?? "cmdb-db-001",
    orgId: mesOrderChain?.orgId ?? "org-plant-a",
  },
  {
    id: "inc-3002",
    sourceAlertId: "alert-004",
    sourceAlertStatus: "monitoring",
    title: "三厂能源采集主机到消息缓冲链路抖动",
    priority: "P2",
    status: "待验证",
    assignmentTeamId: energyGatewayChain?.plantAppTeamId ?? "team-plant-c-iot-support",
    assignee: energyGatewayChain?.primaryOncallDisplayName ?? "冯工",
    openedAt: "2026-04-14 17:08",
    resolutionSummary: "已切换采集链路到备用网关并恢复消息消费，正在继续观察夜班补采窗口。",
    rootCauseHint: "高概率为边缘网关上游交换链路抖动引发的瞬时消息积压。",
    recommendedAction: "继续观察消息消费延迟与时序库写入速率，确认是否需要保留备用链路。",
    relatedChangeCount: 1,
    auditClueCount: 0,
    primaryResourceId: energyGatewayChain?.applicationHostId ?? "cmdb-host-003",
    orgId: energyGatewayChain?.orgId ?? "org-plant-c",
  },
  {
    id: "inc-3003",
    sourceAlertId: "alert-005",
    sourceAlertStatus: "acknowledged",
    title: "IoT 消息缓冲节点消费延迟持续升高",
    priority: "P1",
    status: "处理中",
    assignmentTeamId: "team-network-ops",
    assignee: "吴工",
    openedAt: "2026-04-14 17:22",
    resolutionSummary: "已扩容消费者并暂停低优先级补采流量，当前高峰消费延迟开始回落。",
    rootCauseHint: "共享平台消息缓冲节点在三厂夜间补采和二厂追溯查询高峰叠加下出现积压。",
    recommendedAction: "继续核对消费者堆积、分区负载和下游时序库写入速率。",
    relatedChangeCount: 2,
    auditClueCount: 1,
    primaryResourceId: energyGatewayChain?.middlewareId ?? "chain-node-energy-middleware-001",
    orgId: "org-hq",
  },
];
