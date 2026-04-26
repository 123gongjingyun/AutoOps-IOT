import type {
  CmdbInstanceDetail,
  CmdbInstanceDraft,
  CmdbInstanceSummary,
  CmdbModelDetail,
  CmdbModelDraft,
  CmdbModelFieldDraft,
  CmdbModelField,
  CmdbModelRelationDraft,
  CmdbModelRelation,
  CmdbModelSummary,
  FieldVisibilityState,
} from "@autoops-iot/shared";

import { mockOrgs } from "./core/orgs.js";
import { getTeamByName } from "./core/teams.js";
import { cmdbInstanceRelations as instanceRelations } from "./core/cmdb-instance-relations.js";
import { cmdbInstanceRecords as records } from "./core/cmdb-instances.js";
import { cmdbModelFields as modelFields } from "./core/cmdb-model-fields.js";
import { cmdbModelRelations as modelRelations } from "./core/cmdb-model-relations.js";
import { cmdbModelSummaries as modelSummaries } from "./core/cmdb-models.js";
import type { InstanceRecord } from "./core/types.js";
import {
  assertInstanceCanBeDeleted,
  assertModelCanBeDeleted,
  assertModelFieldCanBeDeleted,
  assertModelRelationCanBeDeleted,
  refreshModelFieldCounts,
  refreshModelInstanceCounts,
  refreshModelRelationCounts,
} from "./domain/cmdb.js";
import {
  applyFieldVisibilityToInstance,
  buildCmdbModelDetail,
  buildCmdbSummary,
} from "./view/cmdb/builders.js";

let nextCmdbInstanceIndex = 100;
let nextCmdbRelationIndex = 100;
let nextCmdbModelRelationIndex = 100;
let nextCmdbModelFieldIndex = 100;
let nextCmdbModelIndex = 100;

const applyFieldVisibility = (
  record: InstanceRecord,
  states: FieldVisibilityState[],
): CmdbInstanceDetail =>
  applyFieldVisibilityToInstance(
    record,
    states,
    instanceRelations,
    (instanceId) => records.find((item) => item.id === instanceId),
  );

export const getCmdbModelSummaries = (): CmdbModelSummary[] => modelSummaries;

export const getCmdbModelDetail = (id: string): CmdbModelDetail | null => {
  const model = modelSummaries.find((item) => item.id === id);
  if (!model) {
    return null;
  }

  return buildCmdbModelDetail(model, modelFields, modelRelations);
};

export const getCmdbSummaries = (
  states: FieldVisibilityState[],
  primaryOrgName?: string,
): CmdbInstanceSummary[] =>
  records
    .filter((record) => !primaryOrgName || record.orgName === primaryOrgName || primaryOrgName === "汽车集团总部")
    .map((record) => buildCmdbSummary(record, states));

export const getCmdbDetail = (
  id: string,
  states: FieldVisibilityState[],
): CmdbInstanceDetail | null => {
  const record = records.find((item) => item.id === id);
  if (!record) {
    return null;
  }

  return applyFieldVisibility(record, states);
};

export const createCmdbModel = (draft: CmdbModelDraft): CmdbModelDetail => {
  const nextId = `cmdb-model-custom-${nextCmdbModelIndex++}`;
  const summary: CmdbModelSummary = {
    id: nextId,
    code: draft.code,
    name: draft.name,
    resourceDomain: draft.resourceDomain,
    description: draft.description,
    instanceCount: 0,
    fieldCount: 0,
    relationCount: 0,
    status: "draft",
  };

  modelSummaries.unshift(summary);

  return {
    ...summary,
    fields: [],
    outboundRelations: [],
    inboundRelations: [],
  };
};

export const deleteCmdbModel = (modelId: string): CmdbModelSummary[] | null => {
  const modelIndex = modelSummaries.findIndex((item) => item.id === modelId);
  if (modelIndex < 0) {
    return null;
  }

  assertModelCanBeDeleted(modelSummaries[modelIndex], records, modelFields, modelRelations);

  modelSummaries.splice(modelIndex, 1);
  return modelSummaries;
};

export const updateCmdbModel = (
  modelId: string,
  draft: CmdbModelDraft,
): CmdbModelDetail | null => {
  const model = modelSummaries.find((item) => item.id === modelId);
  if (!model) {
    return null;
  }

  model.code = draft.code;
  model.name = draft.name;
  model.resourceDomain = draft.resourceDomain;
  model.description = draft.description;

  modelRelations.forEach((relation) => {
    if (relation.fromModelId === modelId) {
      relation.fromModelName = draft.name;
    }
    if (relation.toModelId === modelId) {
      relation.toModelName = draft.name;
    }
  });

  const linkedRecords = records.filter((item) => item.modelId === modelId);
  linkedRecords.forEach((record) => {
    record.modelName = draft.name;
    record.resourceDomain = draft.resourceDomain;
  });

  return getCmdbModelDetail(modelId);
};

export const createCmdbInstance = (draft: CmdbInstanceDraft): CmdbInstanceDetail => {
  const model = modelSummaries.find((item) => item.id === draft.modelId);
  const modelName = model?.name ?? "未命名模型";
  const modelFieldDefs = modelFields.filter((field) => field.modelId === draft.modelId);
  const nextId = `cmdb-custom-${nextCmdbInstanceIndex++}`;
  const resourceType = model?.code ?? "custom";
  const orgId = mockOrgs.find((item) => item.name === draft.orgName)?.id ?? "org-hq";
  const ownerTeamId = getTeamByName(draft.ownerTeamName)?.id ?? "team-mes-platform";

  const rawFields = modelFieldDefs.map((field) => ({
    key: field.fieldKey,
    label: field.fieldName,
    value: draft.fieldValues[field.fieldKey] ?? "",
  }));

  const record: InstanceRecord = {
    id: nextId,
    modelId: draft.modelId,
    modelName,
    resourceType,
    name: draft.name,
    code: draft.code,
    orgId,
    orgName: draft.orgName,
    resourceDomain: draft.resourceDomain,
    status: draft.status,
    ownerTeamId,
    ownerTeamName: draft.ownerTeamName,
    fieldVisibility: [],
    rawFields,
  };

  records.unshift(record);

  refreshModelInstanceCounts(modelSummaries, records);

  return applyFieldVisibility(record, []);
};

export const updateCmdbInstance = (
  instanceId: string,
  draft: Omit<CmdbInstanceDraft, "modelId" | "resourceDomain">,
): CmdbInstanceDetail | null => {
  const record = records.find((item) => item.id === instanceId);
  if (!record) {
    return null;
  }

  record.name = draft.name;
  record.code = draft.code;
  record.orgName = draft.orgName;
  record.status = draft.status;
  record.ownerTeamName = draft.ownerTeamName;
  record.rawFields = record.rawFields.map((field) => ({
    ...field,
    value: Object.prototype.hasOwnProperty.call(draft.fieldValues, field.key)
      ? draft.fieldValues[field.key] ?? field.value
      : field.value,
  }));

  return applyFieldVisibility(record, []);
};

export const deleteCmdbInstance = (instanceId: string): CmdbInstanceSummary[] | null => {
  const recordIndex = records.findIndex((item) => item.id === instanceId);
  if (recordIndex < 0) {
    return null;
  }

  const record = records[recordIndex];
  assertInstanceCanBeDeleted(record, instanceRelations);

  records.splice(recordIndex, 1);
  refreshModelInstanceCounts(modelSummaries, records);

  return getCmdbSummaries([], "汽车集团总部");
};

export const createCmdbInstanceRelation = (
  instanceId: string,
  relationKey: string,
  targetInstanceId: string,
): CmdbInstanceDetail | null => {
  const sourceRecord = records.find((item) => item.id === instanceId);
  const targetRecord = records.find((item) => item.id === targetInstanceId);
  if (!sourceRecord || !targetRecord) {
    return null;
  }

  const allowed = modelRelations.find(
    (relation) =>
      relation.relationKey === relationKey &&
      relation.fromModelId === sourceRecord.modelId &&
      relation.toModelId === targetRecord.modelId,
  );
  if (!allowed) {
    return null;
  }

  const existing = instanceRelations.find(
    (relation) =>
      relation.fromInstanceId === instanceId &&
      relation.relationType === relationKey &&
      relation.targetId === targetInstanceId,
  );
  if (!existing) {
    instanceRelations.unshift({
      id: `cmdb-rel-dyn-${nextCmdbRelationIndex++}`,
      fromInstanceId: instanceId,
      relationType: relationKey,
      targetId: targetInstanceId,
    });
  }

  return applyFieldVisibility(sourceRecord, []);
};

export const deleteCmdbInstanceRelation = (
  instanceId: string,
  relationId: string,
): CmdbInstanceDetail | null => {
  const sourceRecord = records.find((item) => item.id === instanceId);
  if (!sourceRecord) {
    return null;
  }

  const relationIndex = instanceRelations.findIndex(
    (relation) => relation.id === relationId && relation.fromInstanceId === instanceId,
  );
  if (relationIndex < 0) {
    return null;
  }

  instanceRelations.splice(relationIndex, 1);
  return applyFieldVisibility(sourceRecord, []);
};

export const updateCmdbInstanceRelation = (
  instanceId: string,
  relationId: string,
  relationKey: string,
  targetInstanceId: string,
): CmdbInstanceDetail | null => {
  const sourceRecord = records.find((item) => item.id === instanceId);
  const targetRecord = records.find((item) => item.id === targetInstanceId);
  const relation = instanceRelations.find((item) => item.id === relationId && item.fromInstanceId === instanceId);
  if (!sourceRecord || !targetRecord || !relation) {
    return null;
  }

  const allowed = modelRelations.find(
    (item) =>
      item.relationKey === relationKey &&
      item.fromModelId === sourceRecord.modelId &&
      item.toModelId === targetRecord.modelId,
  );
  if (!allowed) {
    return null;
  }

  relation.relationType = relationKey;
  relation.targetId = targetInstanceId;
  return applyFieldVisibility(sourceRecord, []);
};

export const createCmdbModelRelation = (
  modelId: string,
  draft: CmdbModelRelationDraft,
): CmdbModelDetail | null => {
  const sourceModel = modelSummaries.find((item) => item.id === modelId);
  const targetModel = modelSummaries.find((item) => item.id === draft.toModelId);
  if (!sourceModel || !targetModel) {
    return null;
  }

  const existing = modelRelations.find(
    (relation) =>
      relation.fromModelId === modelId &&
      relation.toModelId === draft.toModelId &&
      relation.relationKey === draft.relationKey,
  );
  if (!existing) {
    const nextSortOrder =
      Math.max(
        0,
        ...modelRelations
          .filter((relation) => relation.fromModelId === modelId && relation.pathGroup === draft.pathGroup)
          .map((relation) => relation.sortOrder),
      ) + 10;

    modelRelations.unshift({
      id: `cmdb-model-rel-dyn-${nextCmdbModelRelationIndex++}`,
      relationKey: draft.relationKey,
      relationName: draft.relationName,
      fromModelId: sourceModel.id,
      fromModelName: sourceModel.name,
      toModelId: targetModel.id,
      toModelName: targetModel.name,
      direction: "outbound",
      cardinality: draft.cardinality,
      pathGroup: draft.pathGroup,
      sortOrder: nextSortOrder,
      description: draft.description,
      active: true,
    });
  }

  refreshModelRelationCounts(modelSummaries, modelRelations);

  return getCmdbModelDetail(modelId);
};

export const updateCmdbModelRelation = (
  modelId: string,
  relationId: string,
  draft: CmdbModelRelationDraft,
): CmdbModelDetail | null => {
  const sourceModel = modelSummaries.find((item) => item.id === modelId);
  const targetModel = modelSummaries.find((item) => item.id === draft.toModelId);
  const relation = modelRelations.find((item) => item.id === relationId && item.fromModelId === modelId);
  if (!sourceModel || !targetModel || !relation) {
    return null;
  }

  relation.relationKey = draft.relationKey;
  relation.relationName = draft.relationName;
  relation.toModelId = targetModel.id;
  relation.toModelName = targetModel.name;
  relation.cardinality = draft.cardinality;
  relation.pathGroup = draft.pathGroup;
  relation.description = draft.description;

  return getCmdbModelDetail(modelId);
};

export const createCmdbModelField = (
  modelId: string,
  draft: CmdbModelFieldDraft,
): CmdbModelDetail | null => {
  const model = modelSummaries.find((item) => item.id === modelId);
  if (!model) {
    return null;
  }

  const existing = modelFields.find(
    (field) => field.modelId === modelId && (field.fieldKey === draft.fieldKey || field.fieldName === draft.fieldName),
  );
  if (!existing) {
    modelFields.unshift({
      id: `cmdb-field-dyn-${nextCmdbModelFieldIndex++}`,
      modelId,
      fieldKey: draft.fieldKey,
      fieldName: draft.fieldName,
      dataType: draft.dataType,
      required: draft.required,
      uniqueKey: draft.uniqueKey,
      isArray: draft.isArray,
      enumOptions: draft.enumOptions?.filter(Boolean),
      visibility: draft.visibility,
      description: draft.description,
    });
  }

  refreshModelFieldCounts(modelSummaries, modelFields);

  return getCmdbModelDetail(modelId);
};

export const updateCmdbModelField = (
  modelId: string,
  fieldId: string,
  draft: CmdbModelFieldDraft,
): CmdbModelDetail | null => {
  const field = modelFields.find((item) => item.id === fieldId && item.modelId === modelId);
  if (!field) {
    return null;
  }

  field.fieldKey = draft.fieldKey;
  field.fieldName = draft.fieldName;
  field.dataType = draft.dataType;
  field.required = draft.required;
  field.uniqueKey = draft.uniqueKey;
  field.isArray = draft.isArray;
  field.visibility = draft.visibility;
  field.description = draft.description;
  field.enumOptions = draft.enumOptions?.filter(Boolean);

  return getCmdbModelDetail(modelId);
};

export const deleteCmdbModelField = (
  modelId: string,
  fieldId: string,
): CmdbModelDetail | null => {
  const model = modelSummaries.find((item) => item.id === modelId);
  if (!model) {
    return null;
  }

  const fieldIndex = modelFields.findIndex((field) => field.id === fieldId && field.modelId === modelId);
  if (fieldIndex < 0) {
    return null;
  }

  const targetField = modelFields[fieldIndex];
  assertModelFieldCanBeDeleted(modelId, targetField, records);

  modelFields.splice(fieldIndex, 1);

  refreshModelFieldCounts(modelSummaries, modelFields);

  return getCmdbModelDetail(modelId);
};

export const deleteCmdbModelRelation = (
  modelId: string,
  relationId: string,
): CmdbModelDetail | null => {
  const model = modelSummaries.find((item) => item.id === modelId);
  if (!model) {
    return null;
  }

  const relationIndex = modelRelations.findIndex(
    (relation) => relation.id === relationId && (relation.fromModelId === modelId || relation.toModelId === modelId),
  );
  if (relationIndex < 0) {
    return null;
  }

  const targetRelation = modelRelations[relationIndex];
  assertModelRelationCanBeDeleted(targetRelation, instanceRelations, records);

  modelRelations.splice(relationIndex, 1);

  refreshModelRelationCounts(modelSummaries, modelRelations);

  return getCmdbModelDetail(modelId);
};

export const getCmdbNameById = (id: string) =>
  records.find((record) => record.id === id)?.name ?? id;
