import type { EditableFieldBinding, TemplatePackageV1, TemplatePackageV2 } from "@sleinity/template-core";

/** The caller owns this working package. Sessions freeze both views on publication. */
export function projectOwnedRendererPackage(packageValue: TemplatePackageV2): TemplatePackageV1 {
  const editableFields: EditableFieldBinding[] = packageValue.editableFields.map((field) => ({
    id: field.id,
    type: field.type,
    nodeId: field.binding.nodeId,
    property: field.binding.kind === "image-content"
      ? "image.assetId"
      : field.binding.kind === "solid-fill-color"
        ? `appearance.fills.${field.binding.sourceIndex}.color`
        : field.binding.kind === "structural-visibility"
          ? "visible"
          : "text.characters",
    ...(field.label !== undefined ? { label: field.label } : {}),
    defaultValue: field.type === "image" ? field.defaultValue.assetId : field.defaultValue,
  }));
  const { editableFieldOrder: _order, ...rest } = packageValue;
  return {
    ...rest,
    schemaVersion: "1.0",
    editableFields,
  };
}
