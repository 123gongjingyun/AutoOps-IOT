import { getBusinessChainById } from "../core/business-chains.js";

export interface MockEventRecord {
  id: string;
  rawEventId: string;
  title: string;
  severity: string;
  category: string;
  resourceDomain: "service" | "database" | "mes" | "network" | "ot_device" | "shared_platform";
  primaryResourceId?: string;
  primaryResourceName?: string;
  eventSourceType?: "external_event" | "metric_derived_event" | "compound_event";
  sourceLabel?: string;
  businessSystemId?: string;
  businessSystemName?: string;
}

const mesOrderChain = getBusinessChainById("chain-mes-order-001");
const qmsTraceChain = getBusinessChainById("chain-qms-trace-001");

export const eventRecords: MockEventRecord[] = [
  {
    id: "evt-2000",
    rawEventId: "raw-evt-1003",
    title: "焊装产线 OPC 网关心跳抖动",
    severity: "medium",
    category: "network",
    resourceDomain: "ot_device",
    primaryResourceName: "焊装 OPC 边缘网关",
    eventSourceType: "external_event",
    sourceLabel: "事件接入治理",
    businessSystemName: "焊装产线设备链路",
  },
  {
    id: "evt-2001",
    rawEventId: "raw-evt-1001",
    title: "MES 网关应用响应时间异常升高",
    severity: "critical",
    category: "application",
    resourceDomain: "service",
    primaryResourceId: mesOrderChain?.applicationHostId ?? "cmdb-host-001",
    eventSourceType: "metric_derived_event",
    sourceLabel: "智能指标洞察",
    businessSystemId: mesOrderChain?.businessSystemId ?? "cmdb-biz-001",
  },
  {
    id: "evt-2002",
    rawEventId: "raw-evt-1002",
    title: "MES 交易库连接数逼近上限",
    severity: "high",
    category: "database",
    resourceDomain: "database",
    primaryResourceId: mesOrderChain?.databaseId ?? "cmdb-db-001",
    eventSourceType: "metric_derived_event",
    sourceLabel: "智能指标洞察",
    businessSystemId: mesOrderChain?.businessSystemId ?? "cmdb-biz-001",
  },
  {
    id: "evt-2003",
    rawEventId: "raw-evt-1002",
    title: "MES 订单履约链路复合异常事件",
    severity: "critical",
    category: "service",
    resourceDomain: "service",
    primaryResourceId: mesOrderChain?.businessSystemId ?? "cmdb-biz-001",
    eventSourceType: "compound_event",
    sourceLabel: "事件接入治理",
    businessSystemId: mesOrderChain?.businessSystemId ?? "cmdb-biz-001",
  },
  {
    id: "evt-2010",
    rawEventId: "raw-evt-1010",
    title: "QMS 追溯应用批次查询延迟升高",
    severity: "high",
    category: "application",
    resourceDomain: "service",
    primaryResourceId: qmsTraceChain?.applicationHostId ?? "cmdb-host-002",
    eventSourceType: "metric_derived_event",
    sourceLabel: "智能指标洞察",
    businessSystemId: qmsTraceChain?.businessSystemId ?? "cmdb-biz-002",
  },
];
