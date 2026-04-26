import type {
  CmdbModelField,
  CmdbModelRelation,
  CmdbModelSummary,
} from "@autoops-iot/shared";

import type {
  InstanceRecord,
  InstanceRelationRecord,
} from "../core/types.js";

export const createCmdbConstraintError = (message: string) => {
  const error = new Error(message);
  error.name = "CmdbConstraintError";
  return error;
};

export const refreshModelInstanceCounts = (
  models: CmdbModelSummary[],
  records: InstanceRecord[],
) => {
  models.forEach((model) => {
    model.instanceCount = records.filter((record) => record.modelId === model.id).length;
  });
};

export const refreshModelFieldCounts = (
  models: CmdbModelSummary[],
  fields: CmdbModelField[],
) => {
  models.forEach((model) => {
    model.fieldCount = fields.filter((field) => field.modelId === model.id).length;
  });
};

export const refreshModelRelationCounts = (
  models: CmdbModelSummary[],
  relations: CmdbModelRelation[],
) => {
  models.forEach((model) => {
    model.relationCount = relations.filter(
      (relation) =>
        relation.fromModelId === model.id || relation.toModelId === model.id,
    ).length;
  });
};

export const assertModelCanBeDeleted = (
  model: CmdbModelSummary,
  records: InstanceRecord[],
  fields: CmdbModelField[],
  relations: CmdbModelRelation[],
) => {
  const linkedInstance = records.find((item) => item.modelId === model.id);
  if (linkedInstance) {
    throw createCmdbConstraintError(
      `模型 ${model.name} 下仍有实例 ${linkedInstance.name}，不能直接删除。`,
    );
  }
  if (fields.some((field) => field.modelId === model.id)) {
    throw createCmdbConstraintError(
      `模型 ${model.name} 下仍有字段定义，不能直接删除。`,
    );
  }
  if (
    relations.some(
      (relation) =>
        relation.fromModelId === model.id || relation.toModelId === model.id,
    )
  ) {
    throw createCmdbConstraintError(
      `模型 ${model.name} 仍有关联关系，不能直接删除。`,
    );
  }
};

export const assertInstanceCanBeDeleted = (
  record: InstanceRecord,
  relationRecords: InstanceRelationRecord[],
) => {
  const linkedRelation = relationRecords.find(
    (relation) =>
      relation.fromInstanceId === record.id || relation.targetId === record.id,
  );
  if (linkedRelation) {
    throw createCmdbConstraintError(
      `实例 ${record.name} 仍存在关系绑定，不能直接删除。`,
    );
  }
};

export const assertModelFieldCanBeDeleted = (
  modelId: string,
  field: CmdbModelField,
  records: InstanceRecord[],
) => {
  const linkedInstance = records.find(
    (record) =>
      record.modelId === modelId &&
      record.rawFields.some(
        (item) => item.key === field.fieldKey && item.value.trim().length > 0,
      ),
  );
  if (linkedInstance) {
    throw createCmdbConstraintError(
      `字段 ${field.fieldName} 仍被实例 ${linkedInstance.name} 使用，不能直接删除。`,
    );
  }
};

export const assertModelRelationCanBeDeleted = (
  relation: CmdbModelRelation,
  relationRecords: InstanceRelationRecord[],
  records: InstanceRecord[],
) => {
  const linkedInstanceRelation = relationRecords.find((instanceRelation) => {
    if (instanceRelation.relationType !== relation.relationKey) {
      return false;
    }
    const sourceRecord = records.find(
      (record) => record.id === instanceRelation.fromInstanceId,
    );
    const targetRecord = records.find(
      (record) => record.id === instanceRelation.targetId,
    );
    return (
      sourceRecord?.modelId === relation.fromModelId &&
      targetRecord?.modelId === relation.toModelId
    );
  });

  if (linkedInstanceRelation) {
    throw createCmdbConstraintError(
      `关系 ${relation.relationName} 仍被实例拓扑使用，不能直接删除。`,
    );
  }
};
