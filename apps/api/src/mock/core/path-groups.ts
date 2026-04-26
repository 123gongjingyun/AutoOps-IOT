import type { MockPathGroup } from "./types.js";

export const mockPathGroups: MockPathGroup[] = [
  {
    key: "service_stack",
    title: "业务主链路径",
    path: "业务系统 -> 主机/服务 -> 数据库",
    detail: "适合承接应用故障、数据库瓶颈和责任归属判断，是当前排障最核心的默认路径。",
    priority: 10,
  },
  {
    key: "network_path",
    title: "网络接入路径",
    path: "应用主机 -> 网络设备 -> 边缘/接入节点",
    detail: "适合补看网络接入、边缘抖动和跨域访问链路，不默认抢占业务主链首位。",
    priority: 20,
  },
  {
    key: "data_flow",
    title: "数据流路径",
    path: "应用服务 -> 缓存/消息 -> 数据库",
    detail: "适合排查缓存、消息队列和数据库之间的数据流依赖。",
    priority: 30,
  },
];

export const getPathGroupByKey = (key: string) =>
  mockPathGroups.find((group) => group.key === key) ?? null;
