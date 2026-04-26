import type {
  CmdbInstanceDetail,
  CmdbInstanceSummary,
  CmdbModelDetail,
  CmdbModelField,
  CmdbModelRelation,
  CmdbModelSummary,
  FieldVisibilityState,
} from "@autoops-iot/shared";

import type { InstanceRecord, InstanceRelationRecord } from "../../core/types.js";

export const applyFieldVisibilityToInstance = (
  record: InstanceRecord,
  states: FieldVisibilityState[],
  relationRecords: InstanceRelationRecord[],
  findInstanceById: (instanceId: string) => InstanceRecord | undefined,
): CmdbInstanceDetail => {
  const visibilityByKey = new Map(states.map((item) => [item.fieldKey, item]));
  const fields = record.rawFields.map((field) => {
    const state = field.visibilityKey ? visibilityByKey.get(field.visibilityKey) : undefined;
    return {
      key: field.key,
      label: field.label,
      value:
        !state || state.visibility === "visible"
          ? field.value
          : state.visibility === "masked"
            ? state.maskedValue ?? field.value
            : "无权限查看",
      visibility: state?.visibility ?? "visible",
      maskedValue: state?.maskedValue,
      reason: state?.reason,
    };
  });

  const relations = relationRecords
    .filter((relation) => relation.fromInstanceId === record.id)
    .map((relation) => {
      const targetRecord = findInstanceById(relation.targetId);
      return {
        id: relation.id,
        relationType: relation.relationType,
        targetId: relation.targetId,
        targetName: targetRecord?.name ?? relation.targetId,
        targetType: targetRecord?.resourceType ?? "unknown",
      };
    });

  return {
    ...record,
    fieldVisibility: states,
    fields,
    relations,
  };
};

export const buildCmdbModelDetail = (
  model: CmdbModelSummary,
  fields: CmdbModelField[],
  relations: CmdbModelRelation[],
): CmdbModelDetail => ({
  ...model,
  fields: fields
    .filter((field) => field.modelId === model.id)
    .sort(
      (left, right) =>
        Number(right.required) - Number(left.required) ||
        left.fieldKey.localeCompare(right.fieldKey),
    ),
  outboundRelations: relations
    .filter((relation) => relation.fromModelId === model.id)
    .sort((left, right) => left.sortOrder - right.sortOrder),
  inboundRelations: relations
    .filter((relation) => relation.toModelId === model.id)
    .sort((left, right) => left.sortOrder - right.sortOrder),
});

export const buildCmdbSummary = (
  record: InstanceRecord,
  states: FieldVisibilityState[],
): CmdbInstanceSummary => ({
  id: record.id,
  modelId: record.modelId,
  modelName: record.modelName,
  resourceType: record.resourceType,
  name: record.name,
  code: record.code,
  orgName: record.orgName,
  resourceDomain: record.resourceDomain,
  status: record.status,
  ownerTeamName: record.ownerTeamName,
  fieldVisibility: states,
});
