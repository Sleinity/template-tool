// Loaded only by the isolated browser verification server.
import {
  appendSetupSources,
  readSource,
} from "../../apps/studio/src/setup/setupSources";
import { studioRecords } from "../../apps/studio/src/workspace/studioRecords";
import { uploadExactManagedFontForRequirement } from "@sleinity/template-browser/fonts";

export async function seed(candidateOnly = false) {
  const sources = [];
  try {
    for (const key of candidateOnly
      ? ["legacy", "candidate"]
      : ["legacy", "hiring", "portrait"]) {
      const zip = await (await fetch("/inputs/" + key)).blob();
      const source = await readSource(new File([zip], key + ".zip"), key);
      sources.push(source);
      if (key === "portrait" || key === "hiring") continue;
      const pkg = source.packageValue;
      if (pkg.schemaVersion !== "2.2")
        throw Error("Expected a canonical package");
      for (const req of pkg.fontRequirements ?? []) {
        const upload = await uploadExactManagedFontForRequirement(
          pkg,
          req.id,
          await (await fetch("/inputs/font")).arrayBuffer(),
          { fileName: "RethinkSans-SemiBold.ttf" }
        );
        pkg.fontRequirements = upload.packageValue.fontRequirements;
        for (const [id, asset] of Object.entries(upload.packageValue.assets))
          if (asset.type === "font") pkg.assets[id] = asset;
      }
      const field = pkg.editableFields.find((f) => f.type === "color");
      if (field?.type === "color")
        field.configuration.choices = {
          mode: "suggested",
          options: [
            { id: "original", value: field.defaultValue },
            { id: "coral", value: "#e26565" },
          ],
        };
    }
    const routes: Record<string, string> = {};
    const templates = candidateOnly
      ? ([
          [
            "candidate",
            "Car candidate — Landscape launch announcement for international partner programmes and regional campaign variations",
            sources.slice(1),
          ],
          ["family", "Car editions", sources],
        ] as const)
      : ([
          ["portrait", "Cover", sources.slice(2)],
          ["hiring", "Now Hiring", sources.slice(1, 2)],
          ["single", "Carrousel", sources.slice(0, 1)],
        ] as const);
    for (const [key, name, selected] of templates) {
      const session = appendSetupSources(null, [], selected, name);
      try {
        const record = await studioRecords.saveTemplate(session, { name });
        routes[key] =
          "/templates/" +
          encodeURIComponent(
            (key === "family" ? "family:" : "single:") + record.id
          );
      } finally {
        session.dispose();
      }
    }
    return routes;
  } finally {
    sources.forEach((s) => s.dispose?.());
  }
}


export async function seedPortraitOutput(fonts: {id:string; family:string; weight:number; filename:string; sha256:string}[]) {
  const zip = await (await fetch("/inputs/hiring")).blob();
  const source = await readSource(new File([zip], "Now Hiring.zip"), "portrait-workflow");
  try {
    let pkg = source.packageValue;
    if (pkg.schemaVersion !== "2.2") throw new Error("Expected a V2 template");
    for (const requirement of pkg.fontRequirements ?? []) {
      const face = fonts.find(font => font.family === requirement.family && font.weight === requirement.weight);
      if (!face) throw new Error("Missing required face for " + requirement.family);
      const upload = await uploadExactManagedFontForRequirement(pkg, requirement.id,
        await (await fetch("/inputs/" + face.id)).arrayBuffer(), { fileName:face.filename });
      if (upload.packageValue.fontRequirements?.find(item => item.id === requirement.id)?.resolution?.binaryHash !== face.sha256)
        throw new Error("Wrong font identity for " + requirement.family);
      pkg = { ...pkg, assets:upload.packageValue.assets, fontRequirements:upload.packageValue.fontRequirements };
    }
    const session = appendSetupSources(null, [], [{...source,packageValue:pkg}], "Now Hiring");
    try {
      const record = await studioRecords.saveTemplate(session,{name:"Now Hiring"});
      return "/templates/" + encodeURIComponent("single:"+record.id) + "/output";
    } finally { session.dispose(); }
  } finally { source.dispose?.(); }
}
