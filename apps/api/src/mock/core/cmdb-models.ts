import type { CmdbModelSummary } from "@autoops-iot/shared";

import { cmdbInstanceRecords } from "./cmdb-instances.js";
import { cmdbModelFields } from "./cmdb-model-fields.js";
import { cmdbModelRelations } from "./cmdb-model-relations.js";

export const cmdbModelSummaries: CmdbModelSummary[] = [
  {
    id: "cmdb-model-biz-system",
    code: "business_system",
    name: "业务系统模型",
    resourceDomain: "mes",
    description: "承接业务系统对象，作为应用、主机和数据库链路的上游业务入口。",
    instanceCount: cmdbInstanceRecords.filter((record) => record.modelId === "cmdb-model-biz-system").length,
    fieldCount: cmdbModelFields.filter((field) => field.modelId === "cmdb-model-biz-system").length,
    relationCount: cmdbModelRelations.filter(
      (relation) =>
        relation.fromModelId === "cmdb-model-biz-system" ||
        relation.toModelId === "cmdb-model-biz-system",
    ).length,
    status: "active",
  },
  {
    id: "cmdb-model-service",
    code: "service",
    name: "应用服务模型",
    resourceDomain: "service",
    description: "承接业务系统中的应用服务或接口层对象，连接业务入口与运行主机。",
    instanceCount: cmdbInstanceRecords.filter((record) => record.modelId === "cmdb-model-service").length,
    fieldCount: cmdbModelFields.filter((field) => field.modelId === "cmdb-model-service").length,
    relationCount: cmdbModelRelations.filter(
      (relation) =>
        relation.fromModelId === "cmdb-model-service" ||
        relation.toModelId === "cmdb-model-service",
    ).length,
    status: "active",
  },
  {
    id: "cmdb-model-host",
    code: "host",
    name: "主机模型",
    resourceDomain: "service",
    description: "承接主机与宿主层实例，作为应用服务和数据库之间的运行承载层。",
    instanceCount: cmdbInstanceRecords.filter((record) => record.modelId === "cmdb-model-host").length,
    fieldCount: cmdbModelFields.filter((field) => field.modelId === "cmdb-model-host").length,
    relationCount: cmdbModelRelations.filter(
      (relation) => relation.fromModelId === "cmdb-model-host" || relation.toModelId === "cmdb-model-host",
    ).length,
    status: "active",
  },
  {
    id: "cmdb-model-middleware",
    code: "middleware",
    name: "中间件模型",
    resourceDomain: "shared_platform",
    description: "承接缓存、消息或代理类中间件节点，表达应用链路中的共享依赖层。",
    instanceCount: cmdbInstanceRecords.filter((record) => record.modelId === "cmdb-model-middleware").length,
    fieldCount: cmdbModelFields.filter((field) => field.modelId === "cmdb-model-middleware").length,
    relationCount: cmdbModelRelations.filter(
      (relation) =>
        relation.fromModelId === "cmdb-model-middleware" ||
        relation.toModelId === "cmdb-model-middleware",
    ).length,
    status: "active",
  },
  {
    id: "cmdb-model-db",
    code: "database",
    name: "数据库模型",
    resourceDomain: "database",
    description: "承接数据库实例对象，适合连接数、锁等待和慢 SQL 类异常的根因承载。",
    instanceCount: cmdbInstanceRecords.filter((record) => record.modelId === "cmdb-model-db").length,
    fieldCount: cmdbModelFields.filter((field) => field.modelId === "cmdb-model-db").length,
    relationCount: cmdbModelRelations.filter(
      (relation) => relation.fromModelId === "cmdb-model-db" || relation.toModelId === "cmdb-model-db",
    ).length,
    status: "active",
  },
  {
    id: "cmdb-model-job",
    code: "job",
    name: "作业任务模型",
    resourceDomain: "service",
    description: "承接批处理、归档、同步等作业节点，用于表达主链旁路和支撑任务。",
    instanceCount: cmdbInstanceRecords.filter((record) => record.modelId === "cmdb-model-job").length,
    fieldCount: cmdbModelFields.filter((field) => field.modelId === "cmdb-model-job").length,
    relationCount: cmdbModelRelations.filter(
      (relation) => relation.fromModelId === "cmdb-model-job" || relation.toModelId === "cmdb-model-job",
    ).length,
    status: "active",
  },
];

export const getCmdbModelSummaryById = (modelId: string) =>
  cmdbModelSummaries.find((model) => model.id === modelId) ?? null;
