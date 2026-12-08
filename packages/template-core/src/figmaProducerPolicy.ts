/** Internal, exact producer contracts. No ranges, public bypass or capability inference. */
export type FigmaProducerVersion = "0.6.1" | "0.6.2-rc.1" | "0.6.2-rc.2" | "0.6.2";
interface FigmaProducerPolicy {
    readonly version: FigmaProducerVersion;
    readonly sourceSchemaVersion: "1.0";
    readonly requiresCaptureEnvelopes: boolean;
    readonly nativeSolidOpacity: true;
    readonly opaqueSourceCompositing: true;
    readonly localGeometry: boolean;
}

const legacy: FigmaProducerPolicy = Object.freeze({ version: "0.6.1", sourceSchemaVersion: "1.0", requiresCaptureEnvelopes: false, nativeSolidOpacity: true, opaqueSourceCompositing: true, localGeometry: false });
// An unpublished candidate contract; source certification is recorded separately (ADR 0099).
const candidate: FigmaProducerPolicy = Object.freeze({ ...legacy, version: "0.6.2-rc.1", requiresCaptureEnvelopes: true });
const geometryCandidate: FigmaProducerPolicy = Object.freeze({ ...candidate, version: "0.6.2-rc.2", localGeometry: true });
const successor: FigmaProducerPolicy = Object.freeze({ ...geometryCandidate, version: "0.6.2" });
const policies = [legacy, candidate, geometryCandidate, successor];
export const acceptedFigmaProducerVersions = Object.freeze(policies.map(policy => policy.version));

export function getFigmaProducerPolicy(source: unknown): FigmaProducerPolicy | null {
    if (!source || typeof source !== "object" || Array.isArray(source))
        return null;
    const value = source as Record<string, unknown>;
    if (value.type !== "figma")
        return null;
    return policies.find(policy => policy.version === value.pluginVersion) ?? null;
}
