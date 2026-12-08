// Working source initialized from the supplied generated exporter 0.6.1.
// Original modules are unavailable; see ../baseline and ../README.md.

// ══════ exporters/types.ts ══════

// Shared type definitions for the Template Package format.

/**
 * Single source of truth for the exporter version.
 * Used in: source.pluginVersion, ZIP filename suffix, plugin UI label.
 */
const PLUGIN_VERSION = '0.6.2-rc.2'

// One job authority supplies this checkpoint throughout asynchronous extraction.
type AssertExportJobCurrent = () => void

async function awaitCurrentExport<T>(assertCurrent: AssertExportJobCurrent, work: () => Promise<T>): Promise<T> {
  assertCurrent()
  try { return await work() }
  finally { assertCurrent() } // Also reject expired work when the API rejects.
}

interface Diagnostic {
  severity: 'info' | 'warning' | 'error'
  code: string
  nodeId: string
  nodeName: string
  parentId?: string | null
  parentName?: string | null
  parentLayoutMode?: string | null
  affectedAxis?: 'horizontal' | 'vertical' | null
  rawFigmaValue?: unknown
  normalizedValue?: unknown
  message: string
  details?: Record<string, unknown>
  assetId?: string
}

interface NormalizedColor {
  r: number
  g: number
  b: number
  a: number
}

interface NormalizedGradientStop {
  color: NormalizedColor
  position: number
}

interface NormalizedFill {
  type: string
  color?: NormalizedColor
  opacity: number
  visible: boolean
  blendMode: string
  gradientStops?: NormalizedGradientStop[]
  gradientTransform?: [[number, number, number], [number, number, number]]
}

interface NormalizedEffect {
  type: string
  visible: boolean
  radius?: number
  color?: NormalizedColor
  offset?: { x: number; y: number }
  spread?: number
  blendMode?: string
}

interface NodeBounds {
  absolute: { x: number; y: number; width: number; height: number } | null
  relative: { x: number; y: number; width: number; height: number } | null
}

interface LayoutData {
  mode: 'HORIZONTAL' | 'VERTICAL' | 'NONE'
  wrap: boolean
  gap: number
  padding: { top: number; right: number; bottom: number; left: number }
  primaryAlignment: string
  counterAlignment: string
  clipContent: boolean
}

interface SizingAxis {
  mode: 'FIXED' | 'HUG' | 'FILL'
  value: number | null
  min: number | null
  max: number | null
}

interface SizingData {
  horizontal: SizingAxis
  vertical: SizingAxis
}

interface AppearanceData {
  visible: boolean
  opacity: number
  blendMode: string
  fills: NormalizedFill[]
  strokes: NormalizedFill[]
  strokeWeight: number | null
  strokeAlign: string | null
  effects: NormalizedEffect[]
  cornerRadius: number | null
  cornerRadii: {
    topLeft: number
    topRight: number
    bottomRight: number
    bottomLeft: number
  } | null
  clipContent: boolean
}

// Canonical font-style range — matches downstream FontStyleRange contract exactly.
// Contains only face-identity fields; no fontSize, lineHeight, etc.
interface FontStyleRange {
  start: number
  end: number
  family: string
  style: string
  cssStyle: string
  weight: number
  postScriptName: string | null
}

// Rich Figma styled-text segment — source provenance retained under extensions.figma.
// Contains the full set of captured typography properties from getStyledTextSegments().
interface FigmaTextStyleSegment {
  start: number
  end: number
  fontFamily: string
  fontStyle: string
  fontWeight: number
  fontSize: number
  lineHeight: { value: number; unit: string } | { unit: 'AUTO' }
  letterSpacing: { value: number; unit: string }
  textDecoration: string
  textCase: string
}

interface FontRequirement {
  id: string
  family: string
  style: string
  cssStyle: string
  weight: number
  postScriptName: string | null
  usedBy: string[]
  characters: string
  editable: boolean
  mixedStyle: boolean
  source: 'figma' | 'figma-inferred'
  availableInFigma: boolean
}

interface TextData {
  characters: string
  fontFamily: string | null
  fontStyle: string | null
  fontWeight: number | null
  fontSize: number | null
  lineHeight: { value: number; unit: string } | { unit: 'AUTO' } | null
  letterSpacing: { value: number; unit: string } | null
  textAlignHorizontal: string
  textAlignVertical: string
  textAutoResize: string
  paragraphSpacing: number
  textDecoration: string | null
  textCase: string | null
  leadingTrim: 'CAP_HEIGHT' | 'NONE' | null
  styleRanges?: FontStyleRange[]
}

type FieldType =
  | 'text'
  | 'textarea'
  | 'image'
  | 'color'
  | 'number'
  | 'date'
  | 'boolean'

interface EditableField {
  id: string
  type: FieldType
  nodeId: string
  property: string
  label: string
  defaultValue: string | number | boolean | null
  // Image field asset resolution (set during buildPackage backfill)
  assetRef?: string    // canonical asset ID — resolves directly against assets dict
  typedRef?: string    // full typed reference (e.g. "asset:image:xxxx") — secondary / ZIP patched
  refType?: string     // reference type hint ("asset")
  constraints?: {
    aspectRatio?: number
    scaleMode?: string
  }
}

// ── Asset types ───────────────────────────────────────────────────────────────

interface BaseAsset {
  id: string
  nodeId: string
}

interface ImageAsset extends BaseAsset {
  type: 'image'
  source: 'embedded'
  deferred: false
  mimeType: string
  hash: string
  dataUrl: string
  width?: number
  height?: number
  renderedWidth: number | null
  renderedHeight: number | null
  byteSize: number
  scaleMode: string | null
  imageTransform: unknown | null
  aliases?: string[]
}

interface VectorAsset extends BaseAsset {
  type: 'svg'
  source: 'embedded'
  deferred: false
  mimeType: string
  svgString: string
  viewBox: string | null
  width: number | null
  height: number | null
  renderedWidth: number | null
  renderedHeight: number | null
  byteSize: number
  aliases?: string[]
}

interface DeferredAsset extends BaseAsset {
  type: 'image' | 'svg'
  source: 'deferred'
  deferred: true
}

type Asset = ImageAsset | VectorAsset | DeferredAsset

// ── Node image / vector refs ──────────────────────────────────────────────────

// Stored on nodes that have an IMAGE fill.
// hash and scaleMode are captured during traversal for later extraction.
interface ImagePlaceholder {
  assetId: string | null
  deferred: boolean
  hash: string | null
  scaleMode: string | null
  imageTransform: unknown | null
}

// Stored on VECTOR and BOOLEAN_OPERATION nodes for SVG extraction.
interface VectorPlaceholder {
  assetId: string | null
  deferred: boolean
}

// ── Mask data ────────────────────────────────────────────────────────────────

interface MaskData {
  isMask: boolean
  maskType: string
}

interface DerivedMaskRelationship {
  maskSourceId: string
  affectedSiblingIds: string[]
  parentId: string
  scopeTerminationReason: 'end_of_siblings'
}

// ── Template node ─────────────────────────────────────────────────────────────

interface TemplateNode {
  id: string
  name: string
  type: string
  parentId: string | null
  children: string[]
  bounds: NodeBounds
  // ROOT  = the selected root frame / component / instance
  // FLOW  = auto-layout child in normal document order
  // ABSOLUTE = free-positioned or overlay child
  positioning: 'ROOT' | 'FLOW' | 'ABSOLUTE'
  layout: LayoutData
  sizing: SizingData
  appearance: AppearanceData
  text?: TextData
  image?: ImagePlaceholder
  vector?: VectorPlaceholder
  mask?: MaskData
  extensions: { figma: Record<string, unknown> }
}

interface RenderHints {
  preferredMode: string
  layoutBehavior: string
  boundsBehavior: string
  absolutePositioning: string
  clipBehavior: string
  assetBehavior: string
  textBehavior: string
}

interface ColorToken {
  value: string
  rgba: { r: number; g: number; b: number; a: number }
  usedBy: string[]
}

interface TemplatePackage {
  schemaVersion: string
  packageId: string
  name: string
  source: {
    type: string
    rootNodeId: string
    exportedAt: string
    pluginVersion: string
    packageContract: string
  }
  canvas: {
    width: number
    height: number
    background: NormalizedColor | null
    coordinateSpace: string
  }
  rootNodeId: string
  nodes: Record<string, TemplateNode>
  editableFields: EditableField[]
  assets: Record<string, Asset>
  renderHints: RenderHints
  tokens: { colors: Record<string, ColorToken> }
  motion: {
    raw: Record<string, unknown>
    format: string
    linking: {
      matchedNodeIds: string[]
      missingNodeIds: string[]
      extraPackageNodeIds: string[]
      status: string
    }
  }
  fontRequirements: FontRequirement[]
  maskRelationships: DerivedMaskRelationship[]
  diagnostics: Diagnostic[]
}

// ══════ utils/colors.ts ══════


function normalizeRgba(color: RGB, opacity?: number): NormalizedColor {
  return {
    r: r3(color.r),
    g: r3(color.g),
    b: r3(color.b),
    a: opacity !== undefined ? r3(opacity) : 1,
  }
}

function normalizeRgbaFull(color: RGBA): NormalizedColor {
  return { r: r3(color.r), g: r3(color.g), b: r3(color.b), a: r3(color.a) }
}

/**
 * Preserve full Figma source precision for gradient stop colors.
 * Unlike normalizeRgbaFull, this does NOT apply r3 rounding —
 * canonical output matches raw provenance exactly.
 */
function preserveRgbaFull(color: RGBA): NormalizedColor {
  return { r: color.r, g: color.g, b: color.b, a: color.a }
}

function r3(v: number): number {
  return Math.round(v * 1000) / 1000
}

// ══════ utils/packageIds.ts ══════

function makePackageId(nodeId: string): string {
  const safe = nodeId.replace(/[^a-zA-Z0-9]/g, '_')
  return `pkg_${safe}_${Date.now()}`
}


// ══════ assets/extractImageAsset.ts ══════

// Image fill extraction: bytes → base64 data URL.

function detectMimeType(bytes: Uint8Array): string {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return 'image/png'
  if (bytes[0] === 0xff && bytes[1] === 0xd8)
    return 'image/jpeg'
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46)
    return 'image/gif'
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  )
    return 'image/webp'
  return 'application/octet-stream'
}

// Process in 4 kB chunks to avoid call-stack limits on large images.
function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 4096
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const end = Math.min(i + chunkSize, bytes.length)
    for (let j = i; j < end; j++) {
      binary += String.fromCharCode(bytes[j])
    }
  }
  return btoa(binary)
}

function bytesToDataUrl(bytes: Uint8Array, mimeType: string): string {
  return `data:${mimeType};base64,${uint8ToBase64(bytes)}`
}

interface ImageExtractResult {
  bytes: Uint8Array
  mimeType: string
}

// Fetch raw bytes for a Figma image hash. Returns null if unavailable.
async function extractImageBytes(
  hash: string,
  assertCurrent: AssertExportJobCurrent,
): Promise<ImageExtractResult | null> {
  assertCurrent()
  try {
    const img = figma.getImageByHash(hash)
    if (!img) return null
    const bytes = await awaitCurrentExport(assertCurrent, () => img.getBytesAsync())
    assertCurrent()
    if (!bytes || bytes.length === 0) return null
    const detached = new Uint8Array(bytes)
    return { bytes: detached, mimeType: detectMimeType(detached) }
  } catch (error) {
    if (error instanceof ExportJobError) throw error
    return null
  }
}

// Fetch intrinsic pixel dimensions for a Figma image hash.
async function getImagePixelSize(
  hash: string,
  assertCurrent: AssertExportJobCurrent,
): Promise<{ width: number; height: number } | null> {
  assertCurrent()
  try {
    const img = figma.getImageByHash(hash)
    if (!img) return null
    const result = await awaitCurrentExport(assertCurrent, () => img.getSizeAsync())
    const {width, height} = result
    return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0 ? {width, height} : null
  } catch (error) {
    if (error instanceof ExportJobError) throw error
    return null
  }
}

// ══════ assets/extractSvgAsset.ts ══════

// SVG export from vector / boolean-operation nodes.

// Parse the viewBox attribute from an SVG string.
function extractViewBox(svgString: string): string | null {
  const m = /\bviewBox="([^"]+)"/.exec(svgString)
  return m ? m[1] : null
}

// Producer-only resource identities and extraction/usage evidence (E2c v2).
type ResourceKind = 'image' | 'svg'
interface ResourceIdentity {
  kind: ResourceKind
  digest: string
  byteSize: number
  sourceIdentities: Array<{ nodeId: string; sourceHash?: string; usageId?: string }>
  compatibilityUsageId?: string
}
interface ImageUsage {
  usageId: string
  nodeId: string
  family: 'fills' | 'strokes'
  sourceIndex: number
  sourceHash?: string
  paintCapturePath: string
  boundsPath: string
  status: 'ready' | 'unavailable'
  resourceId?: string
  reason?: string
}
interface ResourceCoverage {
  status: 'complete' | 'partial'
  issues: Array<{path: string; reason: string}>
}
interface ResourceRequest {
  usageId?: string
  nodeId: string
  kind: ResourceKind
  projectionPath: string
  sourceHash?: string
  status: 'ready' | 'unavailable'
  resourceId?: string
  reason?: string
  metadataWarnings?: string[]
  intrinsicDimensions?: {width: number; height: number}
}
interface ResourceCapture {
  schemaVersion: 'figma-resource-capture-v2'
  imageUsages: ImageUsage[]
  coverage: ResourceCoverage
  resources: Record<string, ResourceIdentity>
  requests: ResourceRequest[]
}

// SHA-256 over bytes. No host, network, crypto or browser runtime dependency.
function resourceDigest(bytes: Uint8Array): string {
  const k = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]
  const h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n))
  const length = Math.ceil((bytes.length + 9) / 64) * 64
  const w = new Uint32Array(64)
  const bitLength = bytes.length * 8
  for (let offset = 0; offset < length; offset += 64) {
    for (let i = 0; i < 16; i++) {
      let value = 0
      for (let j = 0; j < 4; j++) {
        const pos = offset + i * 4 + j
        const next = pos < bytes.length ? bytes[pos] : pos === bytes.length ? 128 :
          pos >= length - 8 ? (pos < length - 4 ? Math.floor(bitLength / 0x100000000) >>> ((length - 5 - pos) * 8) : bitLength >>> ((length - 1 - pos) * 8)) & 255 : 0
        value = (value << 8) | next
      }
      w[i] = value
    }
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2]
      w[i] = w[i - 16] + (rotr(7,a) ^ rotr(18,a) ^ (a >>> 3)) + w[i - 7] + (rotr(17,b) ^ rotr(19,b) ^ (b >>> 10))
    }
    let [a,b,c,d,e,f,g,t] = h
    for (let i = 0; i < 64; i++) {
      const p = (t + (rotr(6,e) ^ rotr(11,e) ^ rotr(25,e)) + ((e & f) ^ (~e & g)) + k[i] + w[i]) | 0
      const q = ((rotr(2,a) ^ rotr(13,a) ^ rotr(22,a)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      t=g;g=f;f=e;e=(d+p)|0;d=c;c=b;b=a;a=(p+q)|0
    }
    const v = [a,b,c,d,e,f,g,t]
    for (let i = 0; i < 8; i++) h[i] = (h[i] + v[i]) >>> 0
  }
  return h.map(v => v.toString(16).padStart(8,'0')).join('')
}
function resourceBytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if(a.length!==b.length)return false
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false
  return true
}
// Preserve every UTF-8 byte, including BOM. Reject malformed encodings and surrogates.
function resourceUtf8Decode(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.length;) {
    const a = bytes[i++]
    let code = a, count = 0, min = 0
    if (a >= 0xc2 && a <= 0xdf) { code=a&31;count=1;min=128 }
    else if (a >= 0xe0 && a <= 0xef) { code=a&15;count=2;min=2048 }
    else if (a >= 0xf0 && a <= 0xf4) { code=a&7;count=3;min=65536 }
    else if (a > 127) throw new Error('Invalid UTF-8')
    for (let j=0;j<count;j++) {
      const b=bytes[i++]
      if (b === undefined || (b&192)!==128) throw new Error('Invalid UTF-8')
      code=(code<<6)|(b&63)
    }
    if (code<min || code>0x10ffff || code>=0xd800 && code<=0xdfff) throw new Error('Invalid UTF-8')
    out += String.fromCodePoint(code)
  }
  return out
}
function resourceUtf8Encode(value: string): Uint8Array {
  const out: number[] = []
  for (let i=0;i<value.length;i++) {
    let c=value.charCodeAt(i)
    if (c>=0xd800 && c<=0xdbff) {
      const next=value.charCodeAt(++i)
      if (!(next>=0xdc00 && next<=0xdfff)) throw new Error('Invalid UTF-16')
      c=0x10000+((c-0xd800)<<10)+next-0xdc00
    } else if(c>=0xdc00 && c<=0xdfff) throw new Error('Invalid UTF-16')
    if(c<128)out.push(c)
    else if(c<2048)out.push(192|(c>>6),128|(c&63))
    else if(c<65536)out.push(224|(c>>12),128|((c>>6)&63),128|(c&63))
    else out.push(240|(c>>18),128|((c>>12)&63),128|((c>>6)&63),128|(c&63))
  }
  return new Uint8Array(out)
}
function resourceBase64Decode(value: string): Uint8Array {
  if (!value || value.length % 4) throw new Error('Invalid base64')
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const out=new Uint8Array(value.length/4*3-(value.endsWith('==')?2:value.endsWith('=')?1:0))
  let pos=0
  for(let i=0;i<value.length;i+=4) {
    const a=alphabet.indexOf(value[i]),b=alphabet.indexOf(value[i+1]),c=value[i+2]==='='?0:alphabet.indexOf(value[i+2]),d=value[i+3]==='='?0:alphabet.indexOf(value[i+3])
    if(a<0 || b<0 || c<0 || d<0 || value[i+2]==='=' && (value[i+3]!=='=' || (b&15)) || value[i+3]==='=' && (c&3) || (value[i+2]==='=' || value[i+3]==='=') && i!==value.length-4)throw new Error('Invalid base64 padding')
    out[pos++]=(a<<2)|(b>>4);if(pos<out.length)out[pos++]=(b<<4)|(c>>2);if(pos<out.length)out[pos++]=(c<<6)|d
  }
  return out
}
function resourcePayload(asset: Asset): Uint8Array {
  if(asset.deferred) throw new Error('Deferred resource')
  if(asset.type==='svg')return resourceUtf8Encode(asset.svgString)
  const parts=dataUrlToBase64Parts(asset.dataUrl)
  if(!parts || parts.mimeType!==asset.mimeType)throw new Error('Invalid data URL')
  return resourceBase64Decode(parts.b64)
}
function resourceProjectionPath(nodeId: string, kind: ResourceKind): string {
  return `/nodes/${appearancePointer(nodeId)}/${kind==='image'?'image':'vector'}`
}
// Derive only from detached E2a evidence. Source order is preserved independently
// of the legacy-first extraction order and the content-addressed resource table.
function discoverImageUsages(nodes: Record<string, TemplateNode>): {imageUsages: ImageUsage[]; coverage: ResourceCoverage} {
  const imageUsages: ImageUsage[] = [], issues: Array<{path: string; reason: string}> = []
  for(const node of Object.values(nodes)) {
    const capture=node.extensions.figma.appearanceCapture as AppearanceCapture
    for(const family of ['fills','strokes'] as const) {
      const record=capture[family],path=`${appearanceBase(node.id)}/${family}`
      if(record.status==='mixed' || record.status==='partial') {
        issues.push({path,reason:record.status})
        for(const entry of record.entries ?? [])for(const issue of [...entry.omissions,...entry.notes])
          issues.push({path:`${path}/entries/${entry.sourceIndex}/value${issue.path}`,reason:issue.reason})
      }
      for(const entry of record.entries ?? [])if(entry.value.type==='IMAGE') {
        const paintCapturePath=`${path}/entries/${entry.sourceIndex}`
        const hash=entry.value.imageHash
        imageUsages.push({usageId:paintCapturePath,nodeId:node.id,family,sourceIndex:entry.sourceIndex,
          ...(typeof hash==='string' && hash.length?{sourceHash:hash}:{}),paintCapturePath,
          boundsPath:`/nodes/${appearancePointer(node.id)}/bounds/relative`,status:'unavailable',reason:'not-extracted'})
      }
    }
  }
  return {imageUsages,coverage:{status:issues.length?'partial':'complete',issues}}
}
function imageUsageProjection(node: TemplateNode, usage: ImageUsage): string {
  return usage.family==='fills' && usage.sourceIndex===(node.extensions.figma.appearanceCapture as AppearanceCapture).fills.entries?.find(e=>e.value.type==='IMAGE')?.sourceIndex
    ? resourceProjectionPath(node.id,'image') : `${usage.paintCapturePath}/value`
}
const LARGE_ASSET_BYTES = 1_000_000
class AssetRegistry {
  private readonly bySourceHash = new Map<string, Asset | null>()
  private readonly dimensionsBySourceHash = new Map<string, {width: number; height: number} | null>()
  private readonly assets: Record<string, Asset> = {}
  private readonly payloads = new Map<string, Uint8Array>()
  readonly capture: ResourceCapture = {schemaVersion:'figma-resource-capture-v2',resources:{},requests:[],imageUsages:[],coverage:{status:'complete',issues:[]}}
  constructor(private readonly diag: Diagnostic[], private readonly assertCurrent: AssertExportJobCurrent) {}
  unavailable(node: TemplateNode, kind: ResourceKind, reason: string, sourceHash?: string, usage?: ImageUsage): null {
    this.assertCurrent()
    const projectionPath=usage?imageUsageProjection(node,usage):resourceProjectionPath(node.id,kind)
    if(usage){usage.status='unavailable';usage.reason=reason;delete usage.resourceId}
    this.capture.requests.push({nodeId:node.id,kind,projectionPath,...(usage?{usageId:usage.usageId}:{}),...(sourceHash?{sourceHash}:{}),status:'unavailable',reason})
    this.diag.push({severity:'error',code:kind==='image'?'IMAGE_ASSET_EXTRACTION_FAILED':'SVG_ASSET_EXTRACTION_FAILED',nodeId:node.id,nodeName:node.name,
      message:`Could not extract required ${kind} resource. Correct the source and retry.`,details:{kind,reason,projectionPath,...(usage?{usageId:usage.usageId,family:usage.family,sourceIndex:usage.sourceIndex,paintCapturePath:usage.paintCapturePath,boundsPath:usage.boundsPath}:{}),...(sourceHash?{sourceHash}:{})}})
    return null
  }
  private ready(node: TemplateNode, asset: Asset, sourceHash?: string, metadataWarnings?: string[], usage?: ImageUsage): Asset {
    this.assertCurrent()
    const identity=this.capture.resources[asset.id]
    if(usage){usage.status='ready';usage.resourceId=asset.id;delete usage.reason}
    const source={nodeId:node.id,...(sourceHash?{sourceHash}:{}),...(usage?{usageId:usage.usageId}:{})}
    if(!identity.sourceIdentities.some(s=>s.nodeId===source.nodeId && s.sourceHash===source.sourceHash && s.usageId===source.usageId))identity.sourceIdentities.push(source)
    if(sourceHash && !asset.deferred) {
      // Full host hashes are source aliases; never emit truncated aliases.
      for(const alias of [sourceHash,`asset://${sourceHash}`]) if(!asset.aliases!.includes(alias))asset.aliases!.push(alias)
    }
    const dimensions=sourceHash?this.dimensionsBySourceHash.get(sourceHash):undefined
    this.capture.requests.push({nodeId:node.id,kind:identity.kind,projectionPath:usage?imageUsageProjection(node,usage):resourceProjectionPath(node.id,identity.kind),...(usage?{usageId:usage.usageId}:{}),...(sourceHash?{sourceHash}:{}),status:'ready',resourceId:asset.id,...(metadataWarnings?.length?{metadataWarnings}:{}),...(dimensions?{intrinsicDimensions:{width:dimensions.width,height:dimensions.height}}:{})})
    return asset
  }
  private register(node: TemplateNode, kind: ResourceKind, bytes: Uint8Array, create: (id: string)=>Asset, sourceHash?: string, metadataWarnings?: string[], usage?: ImageUsage): Asset {
    this.assertCurrent()
    const digest=resourceDigest(bytes),id=`asset:${kind}:${digest}`
    const existing=this.payloads.get(id)
    if(existing && !resourceBytesEqual(existing,bytes))throw new ExportJobError('RESOURCE_IDENTITY_CONFLICT','Different resource bytes have the same digest. No export was published.',[
      {severity:'error',code:'RESOURCE_IDENTITY_CONFLICT',nodeId:node.id,nodeName:node.name,assetId:id,message:'Resource identity conflict.',details:{kind,digest,projectionPath:usage?imageUsageProjection(node,usage):resourceProjectionPath(node.id,kind),...(usage?{usageId:usage.usageId,family:usage.family,sourceIndex:usage.sourceIndex,paintCapturePath:usage.paintCapturePath}:{})}}])
    if(!existing) {
      this.assets[id]=create(id);this.payloads.set(id,bytes)
      this.capture.resources[id]={kind,digest,byteSize:bytes.length,sourceIdentities:[],...(usage?{compatibilityUsageId:usage.usageId}:{})}
      this.diag.push({severity:'info',code:kind==='image'?'IMAGE_ASSET_EMBEDDED':'SVG_ASSET_EMBEDDED',nodeId:node.id,nodeName:node.name,assetId:id,message:`Embedded ${kind} ${id} (${bytes.length} bytes).`})
      if(bytes.length>LARGE_ASSET_BYTES)this.diag.push({severity:'warning',code:'LARGE_EMBEDDED_ASSET',nodeId:node.id,nodeName:node.name,assetId:id,message:'Embedded asset is larger than the recommended threshold.',details:{byteSize:bytes.length,threshold:LARGE_ASSET_BYTES}})
    } else this.diag.push({severity:'info',code:'ASSET_DEDUPED',nodeId:node.id,nodeName:node.name,message:`${kind} reuses existing asset ${id}.`})
    return this.ready(node,this.assets[id],sourceHash,metadataWarnings,usage)
  }
  async extractImage(node: TemplateNode, usage: ImageUsage): Promise<Asset | null> {
    this.assertCurrent()
    const entry=(node.extensions.figma.appearanceCapture as AppearanceCapture)[usage.family].entries![usage.sourceIndex]
    const placeholder=entry.value,sourceHash=usage.sourceHash
    if(!sourceHash)return this.unavailable(node,'image','missing-source-hash',undefined,usage)
    if(this.bySourceHash.has(sourceHash)) {
      const cached=this.bySourceHash.get(sourceHash)
      if(!cached)return this.unavailable(node,'image','image-bytes-unavailable',sourceHash,usage)
      this.diag.push({severity:'info',code:'ASSET_DEDUPED',nodeId:node.id,nodeName:node.name,message:`Image reuses existing asset ${cached.id}.`})
      const warnings=!this.dimensionsBySourceHash.get(sourceHash)?['intrinsic-dimensions-unavailable']:undefined
      return this.ready(node,cached,sourceHash,warnings,usage)
    }
    const result=await extractImageBytes(sourceHash,this.assertCurrent)
    this.assertCurrent()
    if(!result){this.bySourceHash.set(sourceHash,null);return this.unavailable(node,'image','image-bytes-unavailable',sourceHash,usage)}
    const {bytes,mimeType}=result
    const px=await getImagePixelSize(sourceHash,this.assertCurrent)
    this.assertCurrent()
    const size=px && Number.isFinite(px.width) && Number.isFinite(px.height) && px.width>0 && px.height>0 ? px : null
    this.dimensionsBySourceHash.set(sourceHash,size?{width:size.width,height:size.height}:null)
    if(!size)this.diag.push({severity:'warning',code:'RESOURCE_DIMENSIONS_UNAVAILABLE',nodeId:node.id,nodeName:node.name,message:'Resource bytes were captured; intrinsic image dimensions are unknown.',details:{sourceHash,projectionPath:imageUsageProjection(node,usage),usageId:usage.usageId,family:usage.family,sourceIndex:usage.sourceIndex,paintCapturePath:usage.paintCapturePath}})
    const bounds=node.bounds.absolute
    const asset=this.register(node,'image',bytes,id=>({id,type:'image',source:'embedded',deferred:false,nodeId:node.id,mimeType,hash:sourceHash,dataUrl:bytesToDataUrl(bytes,mimeType),
      ...(size?{width:size.width,height:size.height}:{}),renderedWidth:bounds?Math.round(bounds.width):null,renderedHeight:bounds?Math.round(bounds.height):null,byteSize:bytes.length,
      scaleMode:typeof placeholder.scaleMode==='string'?placeholder.scaleMode:null,imageTransform:placeholder.imageTransform??null,aliases:[id,`asset://${id}`]}),sourceHash,size?undefined:['intrinsic-dimensions-unavailable'],usage)
    this.bySourceHash.set(sourceHash,asset)
    return asset
  }
  async extractSvg(figmaNode: SceneNode, node: TemplateNode): Promise<Asset | null> {
    this.assertCurrent()
    let bytes: Uint8Array
    try {
      if(!('exportAsync' in figmaNode))return this.unavailable(node,'svg','svg-export-not-exposed')
      const raw=await awaitCurrentExport(this.assertCurrent,()=>figmaNode.exportAsync({format:'SVG'}))
      this.assertCurrent()
      if(!raw || !raw.length)return this.unavailable(node,'svg','svg-bytes-empty')
      bytes=new Uint8Array(raw)
    } catch(error) {
      if(error instanceof ExportJobError)throw error
      return this.unavailable(node,'svg','svg-export-failed')
    }
    let svgString: string
    try {svgString=resourceUtf8Decode(bytes)}catch(_error){return this.unavailable(node,'svg','svg-invalid-utf8')}
    const bounds=node.bounds.absolute,renderedWidth=bounds?Math.round(bounds.width):null,renderedHeight=bounds?Math.round(bounds.height):null
    const viewBox=extractViewBox(svgString)
    let width: number|null=null,height: number|null=null
    if(viewBox){const parts=viewBox.trim().split(/[\s,]+/);if(parts.length>=4){const w=parseFloat(parts[2]),h=parseFloat(parts[3]);if(isFinite(w)&&isFinite(h)&&w>0&&h>0){width=Math.round(w);height=Math.round(h)}}}
    if(width===null)width=renderedWidth;if(height===null)height=renderedHeight
    return this.register(node,'svg',bytes,id=>({id,type:'svg',source:'embedded',deferred:false,nodeId:node.id,mimeType:'image/svg+xml',svgString,viewBox,width,height,renderedWidth,renderedHeight,byteSize:bytes.length,aliases:[id,`asset://${id}`]}))
  }
  getAll(): Record<string,Asset>{this.assertCurrent();return this.assets}
}
async function extractAllAssets(nodes: Record<string,TemplateNode>,diagnostics: Diagnostic[],assertCurrent: AssertExportJobCurrent,rootNodeId: string): Promise<Record<string,Asset>> {
  const reg=new AssetRegistry(diagnostics,assertCurrent)
  Object.assign(reg.capture,discoverImageUsages(nodes))
  const extracted=new Set<string>()
  for(const node of Object.values(nodes)) {
    assertCurrent()
    if(node.image?.deferred){
      const usage=reg.capture.imageUsages.find(u=>u.nodeId===node.id && u.family==='fills')
      if(!usage)throw new ExportJobError('INVALID_RESOURCE_CAPTURE','Legacy image has no captured paint.')
      extracted.add(usage.usageId)
      const asset=await reg.extractImage(node,usage);assertCurrent();if(asset){node.image.assetId=asset.id;node.image.deferred=false}
    }
    if(node.vector?.deferred){
      let source: BaseNode | null
      try {source=await awaitCurrentExport(assertCurrent,()=>figma.getNodeByIdAsync(node.id))}
      catch(error){if(error instanceof ExportJobError)throw error;reg.unavailable(node,'svg','svg-lookup-failed');continue}
      assertCurrent()
      const asset=source?await reg.extractSvg(source as SceneNode,node):reg.unavailable(node,'svg','svg-node-unavailable')
      assertCurrent();if(asset){node.vector.assetId=asset.id;node.vector.deferred=false}
    }
  }
  // Append additional paints only after every existing image/SVG request, so
  // primary compatibility metadata and readable ZIP member names stay stable.
  for(const usage of reg.capture.imageUsages)if(!extracted.has(usage.usageId)){
    assertCurrent();await reg.extractImage(nodes[usage.nodeId],usage);assertCurrent()
  }
  nodes[rootNodeId].extensions.figma.resourceCapture=reg.capture
  if(reg.capture.requests.some(r=>r.status==='unavailable')) {
    validateResourceCapture({rootNodeId,nodes,assets:reg.getAll(),editableFields:[]} as unknown as TemplatePackage,true)
    throw new ExportJobError('RESOURCE_CAPTURE_FAILED','Required image or SVG resources could not be captured. Correct the source and retry.',[
    ...diagnostics.filter(d=>d.severity==='error'),{severity:'error',code:'RESOURCE_CAPTURE_FAILED',nodeId:rootNodeId,nodeName:nodes[rootNodeId].name,message:'Required resource capture failed; no artifact was published.',details:{resourceCapture:reg.capture}}])
  }
  return reg.getAll()
}

function validateResourceCapture(pkg: TemplatePackage, allowUnavailable = false): void {
  const invalid=():never=>{throw new ExportJobError('INVALID_RESOURCE_CAPTURE','Resource evidence or references are invalid. Retry the export.')}
  try {
    const value=pkg.nodes[pkg.rootNodeId]?.extensions.figma.resourceCapture
    if(!appearanceJsonSafe(value) || !appearanceJsonSafe(pkg.assets))return invalid()
    const capture=value as ResourceCapture
    if(!capture || capture.schemaVersion!=='figma-resource-capture-v2' || !capture.resources || typeof capture.resources!=='object' || Array.isArray(capture.resources) || !Array.isArray(capture.requests) || !Array.isArray(capture.imageUsages))return invalid()
    const discovered=discoverImageUsages(pkg.nodes)
    if(JSON.stringify(capture.coverage)!==JSON.stringify(discovered.coverage) || capture.imageUsages.length!==discovered.imageUsages.length)return invalid()
    for(let i=0;i<discovered.imageUsages.length;i++) {
      const expected=discovered.imageUsages[i],actual=capture.imageUsages[i]
      const {status,reason,resourceId,...link}=actual
      const {status:_status,reason:_reason,...expectedLink}=expected
      if(JSON.stringify(link)!==JSON.stringify(expectedLink))return invalid()
      if(status==='ready') {if(reason!==undefined || !resourceId || pkg.assets[resourceId]?.type!=='image')return invalid()}
      else if(status!=='unavailable' || !allowUnavailable || resourceId!==undefined || !['missing-source-hash','image-bytes-unavailable'].includes(reason!))return invalid()
    }
    type Ref = {nodeId:string;kind:ResourceKind;assetId:string|null;hash?:string|null;deferred:boolean;usageId?:string;projectionPath:string}
    const refs: Ref[] = [],used=new Set<string>()
    const imageRef=(u:ImageUsage):Ref=>({nodeId:u.nodeId,kind:'image',assetId:u.resourceId??null,hash:u.sourceHash,deferred:u.status!=='ready',usageId:u.usageId,projectionPath:imageUsageProjection(pkg.nodes[u.nodeId],u)})
    for(const node of Object.values(pkg.nodes)) {
      if(node.image) {
        const usage=capture.imageUsages.find(u=>u.nodeId===node.id && u.family==='fills')
        if(!usage || (node.image.hash||null)!==(usage.sourceHash??null) || node.image.assetId!==(usage.resourceId??null) || node.image.deferred!==(usage.status!=='ready'))return invalid()
        used.add(usage.usageId);refs.push(imageRef(usage))
      } else if(capture.imageUsages.some(u=>u.nodeId===node.id && u.family==='fills'))return invalid()
      if(node.vector) {if(node.vector.deferred && !allowUnavailable)return invalid();refs.push({nodeId:node.id,kind:'svg',assetId:node.vector.assetId,deferred:node.vector.deferred,projectionPath:resourceProjectionPath(node.id,'svg')})}
    }
    for(const usage of capture.imageUsages)if(!used.has(usage.usageId))refs.push(imageRef(usage))
    if(capture.requests.length!==refs.length || Object.keys(capture.resources).length!==Object.keys(pkg.assets).length)return invalid()
    const aliases=new Map<string,string>()
    for(const [id,asset] of Object.entries(pkg.assets)) {
      const identity=capture.resources[id]
      if(!identity || !['image','svg'].includes(identity.kind) || asset.id!==id || asset.deferred || asset.source!=='embedded' || identity.kind!==asset.type || !/^[0-9a-f]{64}$/.test(identity.digest) || id!==`asset:${identity.kind}:${identity.digest}` || !Array.isArray(identity.sourceIdentities) || !identity.sourceIdentities.length)return invalid()
      if(asset.type==='image' && ((asset.width===undefined)!==(asset.height===undefined) || asset.width!==undefined && (!Number.isFinite(asset.width) || !Number.isFinite(asset.height) || asset.width<=0 || (asset.height as number)<=0)))return invalid()
      const bytes=resourcePayload(asset)
      if(!bytes.length || bytes.length!==identity.byteSize || bytes.length!==asset.byteSize || resourceDigest(bytes)!==identity.digest || !Array.isArray(asset.aliases))return invalid()
      const expected=refs.filter(r=>r.assetId===id).map(r=>({nodeId:r.nodeId,...(r.hash?{sourceHash:r.hash}:{}),...(r.usageId?{usageId:r.usageId}:{})}))
      if(JSON.stringify(identity.sourceIdentities)!==JSON.stringify(expected))return invalid()
      if(identity.compatibilityUsageId!==expected[0]?.usageId)return invalid()
      if(asset.nodeId!==expected[0]?.nodeId || asset.type==='image' && asset.hash!==expected[0]?.sourceHash)return invalid()
      if(asset.type==='image') {
        const primary=capture.requests.find(r=>r.usageId===identity.compatibilityUsageId)
        if(asset.width!==primary?.intrinsicDimensions?.width || asset.height!==primary?.intrinsicDimensions?.height)return invalid()
        const first=capture.imageUsages.find(u=>u.usageId===identity.compatibilityUsageId)
        if(!first)return invalid()
        const node=pkg.nodes[first.nodeId],paint=(node.extensions.figma.appearanceCapture as AppearanceCapture)[first.family].entries![first.sourceIndex].value,bounds=node.bounds.absolute
        if(asset.scaleMode!==paint.scaleMode || JSON.stringify(asset.imageTransform)!==JSON.stringify(paint.imageTransform??null) || asset.renderedWidth!==(bounds?Math.round(bounds.width):null) || asset.renderedHeight!==(bounds?Math.round(bounds.height):null))return invalid()
      }
      const expectedAliases=[id,`asset://${id}`,...Array.from(new Set(expected.flatMap(s=>s.sourceHash?[s.sourceHash,`asset://${s.sourceHash}`]:[])))]
      if(JSON.stringify(asset.aliases)!==JSON.stringify(expectedAliases))return invalid()
      for(const alias of [id,...asset.aliases]) {
        if(aliases.has(alias) && aliases.get(alias)!==id)return invalid()
        aliases.set(alias,id)
      }
    }
    for(let i=0;i<refs.length;i++) {
      const ref=refs[i],request=capture.requests[i]
      if(!request || request.nodeId!==ref.nodeId || request.kind!==ref.kind || request.projectionPath!==ref.projectionPath || request.usageId!==ref.usageId || request.sourceHash!==(ref.hash||undefined))return invalid()
      if(ref.usageId){
        const usage=capture.imageUsages.find(u=>u.usageId===ref.usageId)!
        if(request.status!==usage.status || request.resourceId!==usage.resourceId || request.reason!==usage.reason)return invalid()
      }
      if(request.status==='unavailable'){
        const reasons=request.kind==='image'?['missing-source-hash','image-bytes-unavailable']:['svg-node-unavailable','svg-lookup-failed','svg-export-not-exposed','svg-bytes-empty','svg-export-failed','svg-invalid-utf8']
        if(!allowUnavailable || !ref.deferred || ref.assetId!==null || request.resourceId!==undefined || request.metadataWarnings!==undefined || request.intrinsicDimensions!==undefined || !reasons.includes(request.reason!) || request.kind==='image' && (request.reason==='missing-source-hash')!==!ref.hash)return invalid()
        continue
      }
      if(ref.deferred || !ref.assetId || pkg.assets[ref.assetId]?.type!==ref.kind || request.status!=='ready' || request.reason!==undefined || request.resourceId!==ref.assetId || request.projectionPath!==ref.projectionPath || request.usageId!==ref.usageId || request.sourceHash!==(ref.hash||undefined))return invalid()
      if(request.metadataWarnings!==undefined && (request.kind!=='image' || !Array.isArray(request.metadataWarnings) || request.metadataWarnings.length!==1 || request.metadataWarnings[0]!=='intrinsic-dimensions-unavailable'))return invalid()
      if(request.kind==='image'){
        const size=request.intrinsicDimensions
        if(request.metadataWarnings===undefined){
          if(!size || typeof size.width!=='number' || typeof size.height!=='number' || size.width<=0 || size.height<=0)return invalid()
        }else if(size!==undefined)return invalid()
      }else if(request.intrinsicDimensions!==undefined)return invalid()
    }
    for(const field of pkg.editableFields)if(field.type==='image') {
      const node=pkg.nodes[field.nodeId],ref=node?.image?.assetId
      if(!ref || field.defaultValue!==ref || field.assetRef!==ref || !pkg.assets[ref] || field.typedRef!==undefined && field.typedRef!==ref)return invalid()
    }
  }catch(error){if(error instanceof ExportJobError)throw error;return invalid()}
}

// E3a: source observations only. No matrix composition or new geometry authority.
const GEOMETRY_PROPERTIES = ['width','height','x','y','rotation','relativeTransform','absoluteTransform','absoluteBoundingBox','absoluteRenderBounds','minWidth','maxWidth','minHeight','maxHeight'] as const
type GeometryKey = typeof GEOMETRY_PROPERTIES[number]
interface GeometryProperty { sourcePath: string; coordinateSpace: string; status: 'captured' | 'not-exposed' | 'unavailable'; value?: AppearanceJson; reason?: string }
interface GeometryIdentity { nodeId: string; nodeType: string; parentId: string | null; parentType: string | null; parentStatus: 'captured' | 'not-exposed' }
interface GeometryReference {
  status: 'resolved' | 'unresolved'
  parent: {nodeId:string;nodeType:string} | null
  scope: 'exported' | 'external' | 'unknown'
  ancestors: GeometryIdentity[]
  reason?: string
  capturePath?: string
  externalContext?: {absoluteTransform: GeometryProperty}
}
interface GeometryConversion { sourcePaths: string[]; targetPath: string; operation: string; value: AppearanceJson; difference: boolean }
interface GeometryCapture {
  schemaVersion: 'figma-geometry-capture-v1'
  source: {nodeId:string;nodeType:string;parent:GeometryProperty}
  properties: Record<GeometryKey,GeometryProperty>
  transformReference: GeometryReference
  legacyProjection: GeometryConversion[]
}
const GEOMETRY_CONTAINERS = new Set(['PAGE','FRAME','COMPONENT','INSTANCE'])
function geometryBase(id:string):string{return `/nodes/${appearancePointer(id)}/extensions/figma/geometryCapture`}
function geometrySource(id:string,key:string):string{return `/figma/nodes/${appearancePointer(id)}/${key}`}
function geometrySpace(key:string):string {
  if(['x','y','rotation','relativeTransform'].includes(key))return 'containing-parent'
  if(['absoluteTransform','absoluteBoundingBox','absoluteRenderBounds'].includes(key))return 'page'
  if(key==='parent')return 'source-hierarchy'
  return 'node-local'
}
function geometryShape(key:string,v:unknown):boolean {
  const finite=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)
  if(key==='parent')return v===null || appearanceValueRecord(v)&&Object.keys(v).length===2&&typeof v.nodeId==='string'&&v.nodeId.length>0&&typeof v.nodeType==='string'&&v.nodeType.length>0
  if(key==='relativeTransform'||key==='absoluteTransform')return Array.isArray(v)&&v.length===2&&v.every(r=>Array.isArray(r)&&r.length===3&&r.every(finite))
  if(key==='absoluteBoundingBox'||key==='absoluteRenderBounds')return v===null || appearanceValueRecord(v)&&Object.keys(v).sort().join(',')==='height,width,x,y'&&['x','y','width','height'].every(k=>finite(v[k]))&&(v.width as number)>=0&&(v.height as number)>=0
  if(key.startsWith('min')||key.startsWith('max'))return v===null||finite(v)&&(v as number)>0
  return finite(v)&&(!['width','height'].includes(key)||(v as number)>=0)
}
function geometryFailure(node:BaseNode,key:string,reason:string):never {
  const property:GeometryProperty={sourcePath:geometrySource(node.id,key),coordinateSpace:geometrySpace(key),status:'unavailable',reason}
  throw new ExportJobError('SOURCE_CAPTURE_FAILED',`Could not capture geometry ${key} for this layer. Correct the source and retry.`,[
    {severity:'error',code:'SOURCE_GEOMETRY_CAPTURE_UNAVAILABLE',nodeId:node.id,nodeName:node.name,message:`Could not capture geometry ${key}.`,details:{family:'geometry',property:key,captureStatus:'unavailable',capturePath:`${geometryBase(node.id)}/${key==='parent'?'source':'properties'}/${key}`,propertyCapture:property}}])
}
class GeometryCaptureReader {
  private readonly values=new Map<string,Map<string,GeometryProperty>>()
  private readonly identities=new Map<string,{identity:GeometryIdentity;parent:BaseNode|null|undefined;property:GeometryProperty}>()
  private readonly references=new Map<string,{parent:BaseNode|null;ancestors:GeometryIdentity[];reason?:string}>()
  private readonly resolving=new Set<string>()
  private readonly captured=new Set<string>()
  property(node:BaseNode,key:GeometryKey):GeometryProperty {
    let values=this.values.get(node.id);if(!values){values=new Map();this.values.set(node.id,values)}
    const cached=values.get(key);if(cached)return cached
    const property:GeometryProperty={sourcePath:geometrySource(node.id,key),coordinateSpace:geometrySpace(key),status:'not-exposed'}
    try {
      if(key in node){
        const raw=(node as unknown as Record<string,unknown>)[key],omissions:AppearanceCaptureIssue[]=[]
        const value=copyAppearanceValue(raw,'',omissions)
        if(value===APPEARANCE_OMIT||omissions.length||!geometryShape(key,value))return geometryFailure(node,key,'unsafe-or-invalid-value')
        property.status='captured';property.value=value
      }
    }catch(error){if(error instanceof ExportJobError)throw error;return geometryFailure(node,key,'getter-failed')}
    values.set(key,property);return property
  }
  identity(node:BaseNode):{identity:GeometryIdentity;parent:BaseNode|null|undefined;property:GeometryProperty} {
    const cached=this.identities.get(node.id);if(cached)return cached
    let parent:BaseNode|null|undefined
    const property:GeometryProperty={sourcePath:geometrySource(node.id,'parent'),coordinateSpace:'source-hierarchy',status:'not-exposed'}
    try {
      if('parent'in node){parent=node.parent;if(parent===undefined)return geometryFailure(node,'parent','invalid-parent-identity');property.status='captured';property.value=parent?{nodeId:parent.id,nodeType:parent.type}:null}
      if(property.status==='captured'&&!geometryShape('parent',property.value))return geometryFailure(node,'parent','invalid-parent-identity')
    }catch(error){if(error instanceof ExportJobError)throw error;return geometryFailure(node,'parent','getter-failed')}
    const result={identity:{nodeId:node.id,nodeType:node.type,parentId:parent?.id??null,parentType:parent?.type??null,parentStatus:property.status as 'captured'|'not-exposed'},parent,property}
    this.identities.set(node.id,result);return result
  }
  reference(node:BaseNode):{parent:BaseNode|null;ancestors:GeometryIdentity[];reason?:string} {
    const cached=this.references.get(node.id);if(cached)return cached
    if(this.resolving.has(node.id))return geometryFailure(node,'parent','cyclic-ancestor-chain')
    this.resolving.add(node.id)
    const direct=this.identity(node).parent
    let result:{parent:BaseNode|null;ancestors:GeometryIdentity[];reason?:string}
    if(!direct)result={parent:null,ancestors:[],reason:direct===undefined?'parent-not-exposed':'no-containing-parent'}
    else if(direct.type==='GROUP'||direct.type==='BOOLEAN_OPERATION'){
      const next=this.reference(direct);result={...next,ancestors:[this.identity(direct).identity,...next.ancestors]}
    }else result={parent:direct,ancestors:[this.identity(direct).identity],...(GEOMETRY_CONTAINERS.has(direct.type)?{}:{reason:'unverified-container-type'})}
    this.resolving.delete(node.id);this.references.set(node.id,result);return result
  }
  capture(node:SceneNode):GeometryCapture {
    const source=this.identity(node),properties={} as Record<GeometryKey,GeometryProperty>
    for(const key of GEOMETRY_PROPERTIES)properties[key]=this.property(node,key)
    const ref=this.reference(node),parent=ref.parent,scope=parent?(this.captured.has(parent.id)?'exported':'external'):'unknown'
    const transformReference:GeometryReference={status:ref.reason?'unresolved':'resolved',parent:parent?{nodeId:parent.id,nodeType:parent.type}:null,scope,ancestors:ref.ancestors,
      ...(ref.reason?{reason:ref.reason}:{}),...(parent?(scope==='exported'?{capturePath:`${geometryBase(parent.id)}/properties/absoluteTransform`}:{externalContext:{absoluteTransform:this.property(parent,'absoluteTransform')}}):{})}
    this.captured.add(node.id)
    return {schemaVersion:'figma-geometry-capture-v1',source:{nodeId:node.id,nodeType:node.type,parent:source.property},properties,transformReference,legacyProjection:[]}
  }
}
function geometryValue(c:GeometryCapture,key:GeometryKey):AppearanceJson|undefined {const p=c.properties[key];return p.status==='captured'?p.value:undefined}
function geometryBox(c:GeometryCapture):Rect|null{return geometryValue(c,'absoluteBoundingBox') as unknown as Rect|null??null}
function geometryDimension(c:GeometryCapture,dim:'width'|'height'):number {const box=geometryBox(c);return box?box[dim]:(geometryValue(c,dim) as number|undefined)??0}
function geometryConversions(node:TemplateNode,nodes:Record<string,TemplateNode>,rootId:string):GeometryConversion[] {
  const c=node.extensions.figma.geometryCapture as GeometryCapture,base=geometryBase(node.id),target=`/nodes/${appearancePointer(node.id)}`,out:GeometryConversion[]=[]
  const path=(key:GeometryKey)=>`${base}/properties/${key}`
  const add=(sourcePaths:string[],targetPath:string,operation:string,value:unknown,difference=false)=>out.push({sourcePaths,targetPath,operation,value:value as AppearanceJson,difference})
  const box=geometryBox(c)
  add([path('absoluteBoundingBox')],`${target}/bounds/absolute`,'page-bounding-box-or-null',box)
  let parent=node.parentId?nodes[node.parentId]:undefined,parentBox:Rect|null=null,parentPath:string|null=null
  const visited=new Set<string>()
  while(parent){if(visited.has(parent.id))throw new Error('Cyclic exported hierarchy');visited.add(parent.id);parentBox=geometryBox(parent.extensions.figma.geometryCapture as GeometryCapture);if(parentBox){parentPath=`${geometryBase(parent.id)}/properties/absoluteBoundingBox`;break}parent=parent.parentId?nodes[parent.parentId]:undefined}
  const relative=box?(parentBox?{x:box.x-parentBox.x,y:box.y-parentBox.y,width:box.width,height:box.height}:{x:0,y:0,width:box.width,height:box.height}):null
  add([path('absoluteBoundingBox'),...(parentPath?[parentPath]:[])],`${target}/bounds/relative`,parentBox?'parent-page-box-origin-subtraction':'legacy-zero-origin-or-null',relative)
  for(const [dim,axis] of [['width','horizontal'],['height','vertical']] as const){
    const local=geometryValue(c,dim),source=box?box[dim]:local??0,value=node.sizing[axis].mode==='FIXED'?Math.round(source as number):null
    add([path('absoluteBoundingBox'),path(dim)],`${target}/sizing/${axis}/value`,value===null?'legacy-non-fixed-null':'legacy-page-box-first-round',value,value!==null&&(source!==value||local!==undefined&&local!==source))
    for(const limit of ['min','max'] as const){const key=`${limit}${dim==='width'?'Width':'Height'}` as GeometryKey,raw=geometryValue(c,key),value=raw==null?null:Math.round(raw as number)
      add([path(key)],`${target}/sizing/${axis}/${limit}`,'legacy-limit-round-or-null',value,raw!=null&&raw!==value)
    }
    if(node.id===rootId)add([path('absoluteBoundingBox'),path(dim)],`/canvas/${dim}`,'legacy-page-box-first-round',Math.round(source as number),source!==Math.round(source as number)||local!==undefined&&local!==source)
  }
  for(const key of ['rotation','relativeTransform','minWidth','maxWidth','minHeight','maxHeight'] as const)if(c.properties[key].status==='captured')add([path(key)],`${target}/extensions/figma/${key}`,'raw-copy',c.properties[key].value)
  return out
}
function finishGeometryCapture(nodes:Record<string,TemplateNode>,rootId:string,diagnostics:Diagnostic[]):void {
  for(const node of Object.values(nodes)){
    const c=node.extensions.figma.geometryCapture as GeometryCapture
    c.legacyProjection=geometryConversions(node,nodes,rootId)
    if(c.transformReference.status==='unresolved')diagnostics.push({severity:'warning',code:'SOURCE_GEOMETRY_CONTEXT_UNRESOLVED',nodeId:node.id,nodeName:node.name,message:'Geometry values are retained; their containing-parent context is unresolved.',details:{family:'geometry',capturePath:`${geometryBase(node.id)}/transformReference`,reason:c.transformReference.reason}})
    const differences=c.legacyProjection.filter(r=>r.difference)
    if(differences.length)diagnostics.push({severity:'info',code:'SOURCE_GEOMETRY_PROJECTION_DIFFERENCE',nodeId:node.id,nodeName:node.name,message:'Legacy geometry uses rounded or page-box values; exact source geometry is retained.',details:{family:'geometry',capturePath:geometryBase(node.id),conversions:differences}})
  }
}
function validateGeometryCaptures(nodes:Record<string,TemplateNode>,rootId:string,canvas?:{width:number;height:number}):void {
  const invalid=():never=>{throw new ExportJobError('INVALID_SOURCE_CAPTURE','Geometry capture evidence or legacy conversions are invalid. Retry the export.')}
  const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
  const validProperty=(p:GeometryProperty,id:string,key:string):boolean=>{
    if(!p||p.sourcePath!==geometrySource(id,key)||p.coordinateSpace!==geometrySpace(key)||p.reason!==undefined)return false
    if(p.status==='not-exposed')return !('value'in p)&&Object.keys(p).length===3
    return p.status==='captured'&&geometryShape(key,p.value)&&Object.keys(p).length===4
  }
  try {
    for(const [id,node] of Object.entries(nodes)){
      const c=node.extensions.figma.geometryCapture as GeometryCapture
      if(!appearanceJsonSafe(c)||c.schemaVersion!=='figma-geometry-capture-v1'||!same(Object.keys(c).sort(),['legacyProjection','properties','schemaVersion','source','transformReference'])||c.source.nodeId!==id||c.source.nodeType!==node.type||!same(Object.keys(c.source).sort(),['nodeId','nodeType','parent'])||!validProperty(c.source.parent,id,'parent')||!same(Object.keys(c.properties).sort(),[...GEOMETRY_PROPERTIES].sort()))return invalid()
      for(const key of GEOMETRY_PROPERTIES)if(!validProperty(c.properties[key],id,key))return invalid()
      const ref=c.transformReference
      if(!ref||!Array.isArray(ref.ancestors)||!ref.ancestors.length&&c.source.parent.value!==null&&c.source.parent.status==='captured')return invalid()
      let parent=c.source.parent.value as {nodeId:string;nodeType:string}|null|undefined
      const seen=new Set([id])
      for(let i=0;i<ref.ancestors.length;i++){
        const a=ref.ancestors[i]
        if(!parent||a.nodeId!==parent.nodeId||a.nodeType!==parent.nodeType||seen.has(a.nodeId)||!same(Object.keys(a).sort(),['nodeId','nodeType','parentId','parentStatus','parentType'])||!['captured','not-exposed'].includes(a.parentStatus)||a.parentStatus==='not-exposed'&&a.parentId!==null||(a.parentId===null)!==(a.parentType===null)||a.parentId!==null&&(typeof a.parentId!=='string'||typeof a.parentType!=='string'))return invalid()
        seen.add(a.nodeId)
        const exported=nodes[a.nodeId]?.extensions.figma.geometryCapture as GeometryCapture|undefined
        if(exported){const p=exported.source.parent.value as {nodeId:string;nodeType:string}|null|undefined;if(exported.source.parent.status!==a.parentStatus||exported.source.nodeType!==a.nodeType||(p?.nodeId??null)!==a.parentId||(p?.nodeType??null)!==a.parentType)return invalid()}
        if(i<ref.ancestors.length-1&&!['GROUP','BOOLEAN_OPERATION'].includes(a.nodeType))return invalid()
        parent=a.parentId?{nodeId:a.parentId,nodeType:a.parentType!}:null
      }
      const last=ref.ancestors[ref.ancestors.length-1],candidate=last&&!['GROUP','BOOLEAN_OPERATION'].includes(last.nodeType)?{nodeId:last.nodeId,nodeType:last.nodeType}:null
      if(last&&['GROUP','BOOLEAN_OPERATION'].includes(last.nodeType)&&last.parentId!==null)return invalid()
      const reason=candidate?(GEOMETRY_CONTAINERS.has(candidate.nodeType)?undefined:'unverified-container-type'):((last?last.parentStatus:c.source.parent.status)==='not-exposed'?'parent-not-exposed':'no-containing-parent')
      const scope=candidate?(nodes[candidate.nodeId]?'exported':'external'):'unknown'
      const expected:GeometryReference={status:reason?'unresolved':'resolved',parent:candidate,scope,ancestors:ref.ancestors,...(reason?{reason}:{}),...(candidate?(scope==='exported'?{capturePath:`${geometryBase(candidate.nodeId)}/properties/absoluteTransform`}:{externalContext:ref.externalContext}):{})}
      if(candidate&&scope==='external'&&(!ref.externalContext||!same(Object.keys(ref.externalContext),['absoluteTransform'])||!validProperty(ref.externalContext.absoluteTransform,candidate.nodeId,'absoluteTransform')))return invalid()
      if(!same(ref,expected)||!same(c.legacyProjection,geometryConversions(node,nodes,rootId)))return invalid()
      for(const record of c.legacyProjection){if(record.targetPath.startsWith('/canvas/')){if(canvas&&!same(canvas[record.targetPath.slice(8) as 'width'|'height'],record.value))return invalid();continue}
        const parts=record.targetPath.slice(`/nodes/${appearancePointer(id)}/`.length).split('/')
        const actual=parts.reduce<unknown>((v,k)=>v&&typeof v==='object'?(v as Record<string,unknown>)[k]:undefined,node)
        if(!same(actual,record.value))return invalid()
      }
      if(node.parentId){const exportedParent=nodes[node.parentId];if(!exportedParent||!same(c.source.parent.value,{nodeId:exportedParent.id,nodeType:exportedParent.type}))return invalid()}
    }
  }catch(error){if(error instanceof ExportJobError)throw error;return invalid()}
}

// E3b: observational layout evidence. Publication policy is separate from capture.
const LAYOUT_PROPERTIES = ['layoutMode','layoutWrap','primaryAxisSizingMode','counterAxisSizingMode','primaryAxisAlignItems','counterAxisAlignItems','paddingTop','paddingRight','paddingBottom','paddingLeft','itemSpacing','counterAxisSpacing','counterAxisAlignContent','itemReverseZIndex','strokesIncludedInLayout','clipsContent','layoutPositioning','layoutSizingHorizontal','layoutSizingVertical','layoutGrow','layoutAlign','constraints','gridRowCount','gridColumnCount','gridRowGap','gridColumnGap','gridRowSizes','gridColumnSizes','gridAutoTracks','gridItemsPositioning','gridRowAnchorIndex','gridColumnAnchorIndex','gridRowSpan','gridColumnSpan','gridChildHorizontalAlign','gridChildVerticalAlign'] as const
type LayoutKey = typeof LAYOUT_PROPERTIES[number]
interface LayoutProperty {sourcePath:string;status:'captured'|'not-exposed'|'not-applicable'|'unavailable';value?:AppearanceJson;reason?:string}
interface LayoutParent {nodeId:string|null;nodeType:string|null;scope:'exported'|'external'|'none'|'unknown';capturePath?:string;layoutMode?:LayoutProperty}
interface LayoutLimit {reason:string;sourcePaths:string[];projectionPaths:string[]}
interface LayoutCapture {
  schemaVersion:'figma-layout-capture-v1'
  source:{nodeId:string;nodeType:string;geometryCapturePath:string}
  parentContext:LayoutParent
  properties:Record<LayoutKey,LayoutProperty>
  projectionLimits:LayoutLimit[]
}
function layoutBase(id:string):string{return `/nodes/${appearancePointer(id)}/extensions/figma/layoutCapture`}
function layoutValue(c:LayoutCapture|null,key:LayoutKey):AppearanceJson|undefined {const p=c?.properties[key];return p?.status==='captured'?p.value:undefined}
function layoutApplicability(key:LayoutKey,mode:unknown,wrap:unknown,parentMode:unknown):string|undefined {
  if(['gridRowCount','gridColumnCount','gridRowGap','gridColumnGap','gridRowSizes','gridColumnSizes','gridAutoTracks','gridItemsPositioning'].includes(key)&&mode!=='GRID')return 'requires-grid-container'
  if(['gridRowAnchorIndex','gridColumnAnchorIndex','gridRowSpan','gridColumnSpan','gridChildHorizontalAlign','gridChildVerticalAlign'].includes(key)&&parentMode!=='GRID')return 'requires-direct-grid-parent'
  if(['itemReverseZIndex','strokesIncludedInLayout','counterAxisAlignContent'].includes(key)&&mode!=='HORIZONTAL'&&mode!=='VERTICAL')return 'requires-linear-layout'
  if(key==='counterAxisAlignContent'&&wrap!=='WRAP')return 'requires-wrapped-linear-layout'
  return undefined
}
function layoutShape(key:LayoutKey,value:unknown):boolean {
  const enums:Partial<Record<LayoutKey,readonly string[]>>={layoutWrap:['NO_WRAP','WRAP'],primaryAxisSizingMode:['FIXED','AUTO'],counterAxisSizingMode:['FIXED','AUTO'],primaryAxisAlignItems:['MIN','MAX','CENTER','SPACE_BETWEEN','SPACE_EVENLY','SPACE_AROUND'],counterAxisAlignItems:['MIN','MAX','CENTER','BASELINE'],counterAxisAlignContent:['AUTO','SPACE_BETWEEN'],layoutPositioning:['AUTO','ABSOLUTE'],layoutSizingHorizontal:['FIXED','HUG','FILL'],layoutSizingVertical:['FIXED','HUG','FILL'],layoutAlign:['MIN','CENTER','MAX','STRETCH','INHERIT'],gridAutoTracks:['NONE','ROWS'],gridItemsPositioning:['MANUAL','ROW_AUTO_FLOW'],gridChildHorizontalAlign:['MIN','CENTER','MAX','AUTO'],gridChildVerticalAlign:['MIN','CENTER','MAX','AUTO']}
  if(key==='layoutMode')return typeof value==='string'&&value.length>0
  if(key==='counterAxisSpacing'&&value===null)return true
  if(enums[key])return typeof value==='string'&&enums[key]!.includes(value)
  if(['itemReverseZIndex','strokesIncludedInLayout','clipsContent'].includes(key))return typeof value==='boolean'
  if(key==='constraints')return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===2&&['horizontal','vertical'].every(k=>['MIN','MAX','CENTER','STRETCH','SCALE','LEFT_RIGHT','TOP_BOTTOM'].includes((value as Record<string,string>)[k]))
  if(key==='gridRowSizes'||key==='gridColumnSizes')return Array.isArray(value)&&value.every(track=>!!track&&typeof track==='object'&&!Array.isArray(track)&&Object.keys(track).every(k=>k==='type'||k==='value')&&['FIXED','FLEX','HUG'].includes(track.type)&&(!('value'in track)||typeof track.value==='number'&&Number.isFinite(track.value))&&(track.type!=='FIXED'||typeof track.value==='number'))
  if(typeof value!=='number'||!Number.isFinite(value))return false
  if(['gridRowCount','gridColumnCount','gridRowSpan','gridColumnSpan'].includes(key))return Number.isSafeInteger(value)&&value>0
  if(['gridRowAnchorIndex','gridColumnAnchorIndex'].includes(key))return Number.isSafeInteger(value)&&value>=0
  return true // Signed spacing is retained; never clamp captured source values.
}
function layoutFailure(node:BaseNode,key:LayoutKey,reason:string):never {
  const property:LayoutProperty={sourcePath:geometrySource(node.id,key),status:'unavailable',reason}
  throw new ExportJobError('SOURCE_CAPTURE_FAILED',`Could not capture layout ${key} for this layer. Correct the source and retry.`,[{severity:'error',code:'SOURCE_LAYOUT_CAPTURE_UNAVAILABLE',nodeId:node.id,nodeName:node.name,message:`Could not capture layout ${key}.`,details:{family:'layout',property:key,captureStatus:'unavailable',capturePath:`${layoutBase(node.id)}/properties/${key}`,propertyCapture:property}}])
}
class LayoutCaptureReader {
  private readonly values=new Map<string,Map<LayoutKey,LayoutProperty>>()
  private readonly captures=new Map<string,LayoutCapture>()
  constructor(private readonly geometry:GeometryCaptureReader){}
  property(node:BaseNode,key:LayoutKey,reason?:string):LayoutProperty {
    let values=this.values.get(node.id);if(!values){values=new Map();this.values.set(node.id,values)}
    const cached=values.get(key);if(cached)return cached
    const property:LayoutProperty={sourcePath:geometrySource(node.id,key),status:reason?'not-applicable':'not-exposed',...(reason?{reason}:{})}
    try {if(!reason&&key in node){const issues:AppearanceCaptureIssue[]=[],value=copyAppearanceValue((node as unknown as Record<string,unknown>)[key],'',issues);if(value===APPEARANCE_OMIT||issues.length||!layoutShape(key,value))return layoutFailure(node,key,'unsafe-or-invalid-value');property.status='captured';property.value=value}}
    catch(error){if(error instanceof ExportJobError)throw error;return layoutFailure(node,key,'getter-failed')}
    values.set(key,property);return property
  }
  capture(node:SceneNode):LayoutCapture {
    const cached=this.captures.get(node.id);if(cached)return cached
    const identity=this.geometry.identity(node),parent=identity.parent
    const parentProperty=parent?this.property(parent,'layoutMode'):undefined
    const parentContext:LayoutParent=parent?{nodeId:parent.id,nodeType:parent.type,scope:this.captures.has(parent.id)?'exported':'external',...(this.captures.has(parent.id)?{capturePath:`${layoutBase(parent.id)}/properties/layoutMode`}:{layoutMode:parentProperty})}:{nodeId:null,nodeType:null,scope:identity.property.status==='captured'?'none':'unknown'}
    const mode=this.property(node,'layoutMode'),wrap=this.property(node,'layoutWrap'),properties={} as Record<LayoutKey,LayoutProperty>
    for(const key of LAYOUT_PROPERTIES)properties[key]=this.property(node,key,layoutApplicability(key,mode.value,wrap.value,parentProperty?.value))
    for(const axis of ['Row','Column']){const count=properties[`grid${axis}Count` as LayoutKey].value,sizes=properties[`grid${axis}Sizes` as LayoutKey].value;if(typeof count==='number'&&Array.isArray(sizes)&&sizes.length!==count)return layoutFailure(node,`grid${axis}Sizes` as LayoutKey,'track-count-mismatch')}
    const capture:LayoutCapture={schemaVersion:'figma-layout-capture-v1',source:{nodeId:node.id,nodeType:node.type,geometryCapturePath:geometryBase(node.id)},parentContext,properties,projectionLimits:[]}
    this.captures.set(node.id,capture);return capture
  }
}
function layoutLimits(node:TemplateNode):LayoutLimit[] {
  const c=node.extensions.figma.layoutCapture as LayoutCapture,base=layoutBase(node.id),target=`/nodes/${appearancePointer(node.id)}`,limits:LayoutLimit[]=[]
  const add=(reason:string,keys:LayoutKey[],paths:string[])=>limits.push({reason,sourcePaths:keys.map(k=>`${base}/properties/${k}`),projectionPaths:paths})
  const mode=layoutValue(c,'layoutMode'),linear=mode==='HORIZONTAL'||mode==='VERTICAL'
  if(mode==='GRID')add('grid-container-not-projected',['layoutMode',...LAYOUT_PROPERTIES.filter(k=>k.startsWith('grid')&&!k.startsWith('gridChild')&&!['gridRowAnchorIndex','gridColumnAnchorIndex','gridRowSpan','gridColumnSpan'].includes(k))],[`${target}/layout`,...node.children.map(id=>`/nodes/${appearancePointer(id)}/positioning`)])
  else if(typeof mode==='string'&&!['NONE','HORIZONTAL','VERTICAL'].includes(mode))add('unrecognized-layout-mode',['layoutMode'],[`${target}/layout`])
  if(linear&&layoutValue(c,'layoutWrap')==='WRAP'){
    if(c.properties.counterAxisAlignContent.status==='captured')add('wrap-content-alignment-not-projected',['counterAxisAlignContent'],[`${target}/layout`])
    if(typeof layoutValue(c,'counterAxisSpacing')==='number'&&layoutValue(c,'counterAxisSpacing')!==0)add('counter-axis-spacing-not-projected',['counterAxisSpacing'],[`${target}/layout`])
  }
  if(linear&&layoutValue(c,'itemReverseZIndex')===true)add('reverse-stacking-not-projected',['itemReverseZIndex'],[`${target}/children`])
  if(linear&&layoutValue(c,'strokesIncludedInLayout')===true)add('stroke-layout-inclusion-not-projected',['strokesIncludedInLayout'],[`${target}/layout`,`${target}/sizing`])
  if(c.properties.gridRowAnchorIndex.status==='captured')add('grid-cell-not-projected',['gridRowAnchorIndex','gridColumnAnchorIndex','gridRowSpan','gridColumnSpan','gridChildHorizontalAlign','gridChildVerticalAlign'],[`${target}/positioning`,`${target}/sizing`])
  return limits
}
function finishLayoutCaptures(nodes:Record<string,TemplateNode>,diagnostics:Diagnostic[]):void {
  for(const node of Object.values(nodes)){
    const c=node.extensions.figma.layoutCapture as LayoutCapture;c.projectionLimits=layoutLimits(node)
    if(c.projectionLimits.length&&layoutValue(c,'layoutMode')!=='GRID'&&!c.projectionLimits.some(l=>l.reason==='unrecognized-layout-mode'||l.reason==='grid-cell-not-projected'))diagnostics.push({severity:'warning',code:'SOURCE_LAYOUT_PROJECTION_LIMITATION',nodeId:node.id,nodeName:node.name,message:'Advanced layout metadata is retained; the current producer projection does not express all source layout intent.',details:{family:'layout',capturePath:layoutBase(node.id),limitations:c.projectionLimits}})
  }
}
function validateLayoutCaptures(nodes:Record<string,TemplateNode>,rootId:string):void {
  const invalid=():never=>{throw new ExportJobError('INVALID_SOURCE_CAPTURE','Layout capture evidence is invalid. Retry the export.')}
  const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
  const valid=(p:LayoutProperty,id:string,key:LayoutKey,reason?:string):boolean=>{
    if(!p||p.sourcePath!==geometrySource(id,key))return false
    if(reason)return same(p,{sourcePath:geometrySource(id,key),status:'not-applicable',reason})
    return p.status==='captured'?same(Object.keys(p),['sourcePath','status','value'])&&layoutShape(key,p.value):same(p,{sourcePath:geometrySource(id,key),status:'not-exposed'})
  }
  try {for(const node of Object.values(nodes)){
    const c=node.extensions.figma.layoutCapture as LayoutCapture,g=node.extensions.figma.geometryCapture as GeometryCapture
    if(!appearanceJsonSafe(c)||!same(Object.keys(c),['schemaVersion','source','parentContext','properties','projectionLimits'])||c.schemaVersion!=='figma-layout-capture-v1'||!same(c.source,{nodeId:node.id,nodeType:node.type,geometryCapturePath:geometryBase(node.id)})||!same(Object.keys(c.properties),LAYOUT_PROPERTIES))return invalid()
    const direct=g.source.parent,identity=direct.status==='captured'?direct.value as {nodeId:string;nodeType:string}|null:null,parent=c.parentContext
    if(identity){
      const exported=nodes[identity.nodeId]
      if(parent.nodeId!==identity.nodeId||parent.nodeType!==identity.nodeType)return invalid()
      if(exported){if(!same(parent,{nodeId:identity.nodeId,nodeType:identity.nodeType,scope:'exported',capturePath:`${layoutBase(identity.nodeId)}/properties/layoutMode`}))return invalid()}
      else if(!same(Object.keys(parent),['nodeId','nodeType','scope','layoutMode'])||parent.scope!=='external'||!valid(parent.layoutMode!,identity.nodeId,'layoutMode'))return invalid()
    }else if(!same(parent,{nodeId:null,nodeType:null,scope:direct.status==='captured'?'none':'unknown'}))return invalid()
    const parentMode=parent.scope==='exported'?layoutValue(nodes[parent.nodeId!].extensions.figma.layoutCapture as LayoutCapture,'layoutMode'):parent.layoutMode?.value
    for(const key of LAYOUT_PROPERTIES)if(!valid(c.properties[key],node.id,key,layoutApplicability(key,layoutValue(c,'layoutMode'),layoutValue(c,'layoutWrap'),parentMode)))return invalid()
    for(const axis of ['Row','Column']){const count=layoutValue(c,`grid${axis}Count` as LayoutKey),sizes=layoutValue(c,`grid${axis}Sizes` as LayoutKey);if(typeof count==='number'&&Array.isArray(sizes)&&sizes.length!==count)return invalid()}
    if(!same(c.projectionLimits,layoutLimits(node))||!same(node.layout,readLayout(c))||!same(node.sizing,readSizing(g,c,node.parentId?nodes[node.parentId].extensions.figma.layoutCapture as LayoutCapture:null)))return invalid()
    const expectedPosition=node.id===rootId?'ROOT':node.parentId&&layoutValue(nodes[node.parentId].extensions.figma.layoutCapture as LayoutCapture,'layoutMode')!==undefined&&layoutValue(nodes[node.parentId].extensions.figma.layoutCapture as LayoutCapture,'layoutMode')!=='NONE'?(layoutValue(c,'layoutPositioning')==='ABSOLUTE'?'ABSOLUTE':'FLOW'):'ABSOLUTE'
    if(node.positioning!==expectedPosition)return invalid()
    const rawKeys:LayoutKey[]=['layoutMode','primaryAxisSizingMode','counterAxisSizingMode','layoutPositioning','constraints','layoutSizingHorizontal','layoutSizingVertical','layoutGrow','layoutAlign','itemSpacing','counterAxisSpacing','clipsContent']
    for(const key of rawKeys)if(!same(node.extensions.figma[key],layoutValue(c,key)))return invalid()
  }}catch(error){if(error instanceof ExportJobError)throw error;return invalid()}
}
function assertExportLayoutSupported(nodes:Record<string,TemplateNode>):void {
  const diagnostics:Diagnostic[]=[]
  for(const node of Object.values(nodes)){
    const capture=node.extensions.figma.layoutCapture as LayoutCapture,mode=layoutValue(capture,'layoutMode')
    if(mode==='GRID'||typeof mode==='string'&&!['NONE','HORIZONTAL','VERTICAL'].includes(mode))diagnostics.push({severity:'error',code:'SOURCE_LAYOUT_UNSUPPORTED',nodeId:node.id,nodeName:node.name,message:mode==='GRID'?'GRID layout export is blocked until a coordinated layout contract is supported.':'This source layout mode is not recognized; export is blocked.',details:{family:'layout',sourcePath:geometrySource(node.id,'layoutMode'),capturePath:layoutBase(node.id),layoutCapture:capture,limitations:capture.projectionLimits}})
  }
  if(diagnostics.length)throw new ExportJobError('UNSUPPORTED_SOURCE_LAYOUT','GRID or unrecognized layout cannot be exported. Change the source layout and retry.',diagnostics)
}

// ══════ figma/readBounds.ts ══════


function readBounds(capture: GeometryCapture, parentAbsBox: Rect | null): NodeBounds {
  const raw = geometryBox(capture)
  if (!raw) return { absolute: null, relative: null }

  const absolute = { x: raw.x, y: raw.y, width: raw.width, height: raw.height }

  const relative = parentAbsBox
    ? {
        x: raw.x - parentAbsBox.x,
        y: raw.y - parentAbsBox.y,
        width: raw.width,
        height: raw.height,
      }
    : { x: 0, y: 0, width: raw.width, height: raw.height }

  return { absolute, relative }
}

// ══════ figma/readLayout.ts ══════


type FrameLike = FrameNode | ComponentNode | InstanceNode

function empty(clipContent: boolean): LayoutData {
  return {
    mode: 'NONE',
    wrap: false,
    gap: 0,
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
    primaryAlignment: 'MIN',
    counterAlignment: 'MIN',
    clipContent,
  }
}

function readLayout(capture: LayoutCapture): LayoutData {
  const mode = layoutValue(capture,'layoutMode')
  if (mode===undefined) return empty(false)
  const clip = layoutValue(capture,'clipsContent') as boolean ?? false

  if (mode === 'NONE' || mode === 'GRID') return empty(clip)

  return {
    mode: mode as 'HORIZONTAL' | 'VERTICAL',
    wrap: layoutValue(capture,'layoutWrap') === 'WRAP',
    gap: layoutValue(capture,'itemSpacing') as number ?? 0,
    padding: {
      top: layoutValue(capture,'paddingTop') as number ?? 0,
      right: layoutValue(capture,'paddingRight') as number ?? 0,
      bottom: layoutValue(capture,'paddingBottom') as number ?? 0,
      left: layoutValue(capture,'paddingLeft') as number ?? 0,
    },
    primaryAlignment: layoutValue(capture,'primaryAxisAlignItems') as LayoutData['primaryAlignment'] ?? 'MIN',
    counterAlignment: layoutValue(capture,'counterAxisAlignItems') as LayoutData['counterAlignment'] ?? 'MIN',
    clipContent: clip,
  }
}

// ══════ figma/readSizing.ts ══════


type SizingMode = 'FIXED' | 'HUG' | 'FILL'

// Nodes with LayoutMixin always expose layoutSizingHorizontal/Vertical.
// Outside of auto-layout contexts the value is FIXED but the API still returns it.
type WithSizing = SceneNode & {
  layoutSizingHorizontal: SizingMode
  layoutSizingVertical: SizingMode
  minWidth: number | null
  maxWidth: number | null
  minHeight: number | null
  maxHeight: number | null
}

function readSizing(capture:GeometryCapture,layout:LayoutCapture,parent:LayoutCapture|null):SizingData {
  const w = geometryDimension(capture, 'width')
  const h = geometryDimension(capture, 'height')
  const active = (c:LayoutCapture|null) => layoutValue(c,'layoutMode')!==undefined && layoutValue(c,'layoutMode')!=='NONE'
  const participates=active(parent)||active(layout)
  const hRaw:SizingMode=participates?(layoutValue(layout,'layoutSizingHorizontal') as SizingMode??'FIXED'):'FIXED'
  const vRaw:SizingMode=participates?(layoutValue(layout,'layoutSizingVertical') as SizingMode??'FIXED'):'FIXED'

  const minW = (geometryValue(capture, 'minWidth') as number | null | undefined) ?? null
  const maxW = (geometryValue(capture, 'maxWidth') as number | null | undefined) ?? null
  const minH = (geometryValue(capture, 'minHeight') as number | null | undefined) ?? null
  const maxH = (geometryValue(capture, 'maxHeight') as number | null | undefined) ?? null

  const horizontal: SizingAxis = {
    mode: hRaw,
    value: hRaw === 'FIXED' ? Math.round(w) : null,
    min: minW !== null ? Math.round(minW) : null,
    max: maxW !== null ? Math.round(maxW) : null,
  }
  const vertical: SizingAxis = {
    mode: vRaw,
    value: vRaw === 'FIXED' ? Math.round(h) : null,
    min: minH !== null ? Math.round(minH) : null,
    max: maxH !== null ? Math.round(maxH) : null,
  }

  return { horizontal, vertical }
}

// ══════ figma/readAppearance.ts ══════


// ── E2a: observational appearance source, never renderer authority ────────────
type AppearanceJson = null | boolean | number | string | AppearanceJson[] | { [key: string]: AppearanceJson }
type AppearanceJsonRecord = { [key: string]: AppearanceJson }
type AppearanceFamily = 'fills' | 'strokes' | 'effects'
type AppearanceCaptureStatus = 'captured' | 'partial' | 'mixed' | 'not-exposed' | 'unavailable'
interface AppearanceCaptureIssue { path: string; reason: string }
interface AppearanceProjectionChange {
  sourcePath: string
  projectionPath: string
  kind: 'default' | 'derived' | 'approximation' | 'omission'
  reason: string
}
interface AppearanceCaptureEntry {
  sourceIndex: number
  status: 'captured' | 'partial'
  value: AppearanceJsonRecord
  omissions: AppearanceCaptureIssue[]
  notes: AppearanceCaptureIssue[]
  projection: { path: string; disposition: 'projected' | 'partial' | 'unsupported' | 'unavailable'; changes: AppearanceProjectionChange[] }
}
interface AppearanceFamilyCapture {
  sourceProperty: AppearanceFamily
  sourcePath: string
  status: AppearanceCaptureStatus
  entries?: AppearanceCaptureEntry[]
  reason?: string
}
interface AppearanceCapture {
  schemaVersion: 'figma-appearance-capture-v1'
  fills: AppearanceFamilyCapture
  strokes: AppearanceFamilyCapture
  effects: AppearanceFamilyCapture
}
interface AppearanceVariant { fields: readonly string[]; required: readonly string[] }
function appearanceVariant<T>(fields: readonly (keyof T & string)[], required: readonly (keyof T & string)[]): AppearanceVariant {
  return { fields, required }
}
const gradientAppearanceVariant = appearanceVariant<GradientPaint>(
  ['type', 'gradientTransform', 'gradientStops', 'visible', 'opacity', 'blendMode'], ['type', 'gradientTransform', 'gradientStops'])
const PAINT_CAPTURE_VARIANTS: Record<Paint['type'], AppearanceVariant> = {
  SOLID: appearanceVariant<SolidPaint>(['type', 'color', 'visible', 'opacity', 'blendMode', 'boundVariables'], ['type', 'color']),
  GRADIENT_LINEAR: gradientAppearanceVariant, GRADIENT_RADIAL: gradientAppearanceVariant,
  GRADIENT_ANGULAR: gradientAppearanceVariant, GRADIENT_DIAMOND: gradientAppearanceVariant,
  IMAGE: appearanceVariant<ImagePaint>(['type', 'scaleMode', 'imageHash', 'imageTransform', 'scalingFactor', 'rotation', 'filters', 'visible', 'opacity', 'blendMode'], ['type', 'scaleMode', 'imageHash']),
  VIDEO: appearanceVariant<VideoPaint>(['type', 'scaleMode', 'videoHash', 'videoTransform', 'scalingFactor', 'rotation', 'filters', 'visible', 'opacity', 'blendMode'], ['type', 'scaleMode', 'videoHash']),
  PATTERN: appearanceVariant<PatternPaint>(['type', 'sourceNodeId', 'tileType', 'scalingFactor', 'spacing', 'horizontalAlignment', 'visible', 'opacity', 'blendMode'], ['type', 'sourceNodeId', 'tileType', 'scalingFactor', 'spacing', 'horizontalAlignment']),
  SHADER: appearanceVariant<ShaderPaint>(['type', 'id', 'properties', 'propertyMetadata', 'visible', 'opacity', 'blendMode'], ['type', 'id']),
}
const EFFECT_CAPTURE_VARIANTS: Record<Effect['type'], AppearanceVariant> = {
  DROP_SHADOW: appearanceVariant<DropShadowEffect>(['type', 'color', 'offset', 'radius', 'spread', 'visible', 'blendMode', 'showShadowBehindNode', 'boundVariables'], ['type', 'color', 'offset', 'radius', 'visible', 'blendMode']),
  INNER_SHADOW: appearanceVariant<InnerShadowEffect>(['type', 'color', 'offset', 'radius', 'spread', 'visible', 'blendMode', 'boundVariables'], ['type', 'color', 'offset', 'radius', 'visible', 'blendMode']),
  LAYER_BLUR: appearanceVariant<BlurEffectProgressive>(['type', 'radius', 'visible', 'boundVariables', 'blurType', 'startRadius', 'startOffset', 'endOffset'], ['type', 'radius', 'visible', 'blurType']),
  BACKGROUND_BLUR: appearanceVariant<BlurEffectProgressive>(['type', 'radius', 'visible', 'boundVariables', 'blurType', 'startRadius', 'startOffset', 'endOffset'], ['type', 'radius', 'visible', 'blurType']),
  NOISE: appearanceVariant<NoiseEffectDuotone & { opacity?: number }>(['type', 'color', 'visible', 'blendMode', 'noiseSize', 'noiseSizeVector', 'density', 'boundVariables', 'noiseType', 'secondaryColor', 'opacity'], ['type', 'color', 'visible', 'blendMode', 'noiseSize', 'density', 'noiseType']),
  TEXTURE: appearanceVariant<TextureEffect>(['type', 'visible', 'noiseSize', 'noiseSizeVector', 'radius', 'clipToShape', 'boundVariables'], ['type', 'visible', 'noiseSize', 'radius', 'clipToShape']),
  GLASS: appearanceVariant<GlassEffect>(['type', 'visible', 'lightIntensity', 'lightAngle', 'refraction', 'depth', 'dispersion', 'radius', 'boundVariables'], ['type', 'visible', 'lightIntensity', 'lightAngle', 'refraction', 'depth', 'dispersion', 'radius']),
  SHADER: appearanceVariant<ShaderEffect>(['type', 'visible', 'id', 'properties', 'propertyMetadata'], ['type', 'visible', 'id']),
}
const APPEARANCE_OMIT = Symbol('appearance-value-unavailable')
function appearancePointer(value: string): string { return value.replace(/~/g, '~0').replace(/\//g, '~1') }
function appearanceBase(nodeId: string): string { return `/nodes/${appearancePointer(nodeId)}/extensions/figma/appearanceCapture` }
function appearanceSourcePath(nodeId: string, family: AppearanceFamily): string { return `/figma/nodes/${appearancePointer(nodeId)}/${family}` }
function appearanceValueRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  if (proto === null) return true
  if (Object.getPrototypeOf(proto) !== null) return false
  const constructor = Object.getOwnPropertyDescriptor(proto, 'constructor')?.value
  return typeof constructor === 'function' && Object.getOwnPropertyDescriptor(constructor, 'name')?.value === 'Object'
}
function copyAppearanceValue(value: unknown, path: string, omissions: AppearanceCaptureIssue[], ancestors = new Set<object>(), depth = 0): AppearanceJson | typeof APPEARANCE_OMIT {
  const omit = (reason: string): typeof APPEARANCE_OMIT => { omissions.push({ path, reason }); return APPEARANCE_OMIT }
  if (depth > 32) return omit('depth-limit')
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
  if (typeof value === 'number') return Number.isFinite(value) ? value : omit(Number.isNaN(value) ? 'nan' : value > 0 ? 'positive-infinity' : 'negative-infinity')
  if (typeof value !== 'object') return omit(value === figma.mixed ? 'mixed-value' : `unsupported-${typeof value}`)
  if (ancestors.has(value)) return omit('cycle')
  try {
    if (!Array.isArray(value) && !appearanceValueRecord(value)) return omit('non-data-object')
    const descriptors = Object.getOwnPropertyDescriptors(value) as Record<string, PropertyDescriptor>
    if (!Array.isArray(value) && typeof descriptors.id?.value === 'string' && typeof descriptors.type?.value === 'string' &&
      ['children', 'parent', 'exportAsync', 'getPluginData', 'remove'].some(key => key in descriptors)) return omit('live-node-reference')
    ancestors.add(value)
    if (Array.isArray(value)) {
      const result: AppearanceJson[] = []; let incomplete = false
      const length = descriptors.length.value as number
      for (let i = 0; i < length; i++) {
        const descriptor = descriptors[String(i)]
        const itemPath = `${path}/${i}`
        if (!descriptor || !('value' in descriptor)) {
          omissions.push({ path: itemPath, reason: descriptor ? 'accessor' : 'array-hole' }); incomplete = true; continue
        }
        const item = copyAppearanceValue(descriptor.value, itemPath, omissions, ancestors, depth + 1)
        if (item === APPEARANCE_OMIT) incomplete = true
        else result.push(item)
      }
      if (Reflect.ownKeys(descriptors).some(key => typeof key === 'symbol' || (key !== 'length' && !/^(0|[1-9]\d*)$/.test(key)))) {
        omissions.push({ path, reason: 'array-extra-properties' }); incomplete = true
      }
      return incomplete ? omit('array-element-unavailable') : result
    }
    const result: AppearanceJsonRecord = Object.create(null)
    for (const key of Reflect.ownKeys(descriptors)) {
      if (typeof key === 'symbol') { omissions.push({ path, reason: 'symbol-key' }); continue }
      const descriptor = descriptors[key]; const childPath = `${path}/${appearancePointer(key)}`
      if (!('value' in descriptor)) { omissions.push({ path: childPath, reason: 'accessor' }); continue }
      const copied = copyAppearanceValue(descriptor.value, childPath, omissions, ancestors, depth + 1)
      if (copied !== APPEARANCE_OMIT) result[key] = copied
    }
    return result
  } catch (_error) { return omit('unreadable-data-record') }
  finally { ancestors.delete(value) }
}
function appearanceCaptureFailure(node: SceneNode, family: AppearanceFamily, reason: string): never {
  const capture: AppearanceFamilyCapture = { sourceProperty: family, sourcePath: appearanceSourcePath(node.id, family), status: 'unavailable', reason }
  const diagnostic: Diagnostic = { severity: 'error', code: 'SOURCE_APPEARANCE_CAPTURE_UNAVAILABLE', nodeId: node.id, nodeName: node.name,
    message: `Could not capture ${family} for this layer. Retry after checking the source.`,
    details: { family, sourcePath: capture.sourcePath, captureStatus: 'unavailable', capturePath: `${appearanceBase(node.id)}/${family}`, producerProjectionPath: `/nodes/${appearancePointer(node.id)}/appearance/${family}`, capture } }
  throw new ExportJobError('SOURCE_CAPTURE_FAILED', diagnostic.message, [diagnostic])
}
function captureAppearanceFamily(node: SceneNode, family: AppearanceFamily, diagnostics: Diagnostic[]): AppearanceFamilyCapture {
  const sourcePath = appearanceSourcePath(node.id, family)
  let exposed: boolean; let raw: unknown
  try { exposed = family in node; if (exposed) raw = (node as unknown as Record<string, unknown>)[family] }
  catch (_error) { return appearanceCaptureFailure(node, family, 'property-read-failed') }
  if (!exposed) return { sourceProperty: family, sourcePath, status: 'not-exposed' }
  if (raw === figma.mixed) {
    diagnostics.push({ severity: 'warning', code: 'SOURCE_APPEARANCE_CAPTURE_MIXED', nodeId: node.id, nodeName: node.name,
      message: `This layer has mixed ${family}; individual range values are not captured by this appearance record.`,
      details: { family, sourcePath, captureStatus: 'mixed', producerProjectionPath: `/nodes/${appearancePointer(node.id)}/appearance/${family}`, capturePath: `${appearanceBase(node.id)}/${family}` } })
    return { sourceProperty: family, sourcePath, status: 'mixed' }
  }
  const entries: AppearanceCaptureEntry[] = []
  try {
    if (!Array.isArray(raw)) return appearanceCaptureFailure(node, family, 'property-is-not-an-array')
    const familyDescriptors = Object.getOwnPropertyDescriptors(raw) as Record<string, PropertyDescriptor>
    const length = familyDescriptors.length.value as number
    if (Reflect.ownKeys(familyDescriptors).some(key => typeof key !== 'string' || (key !== 'length' && !/^(0|[1-9]\d*)$/.test(key)))) {
      return appearanceCaptureFailure(node, family, 'family-array-extra-properties')
    }
    for (let sourceIndex = 0; sourceIndex < length; sourceIndex++) {
      const omissions: AppearanceCaptureIssue[] = []; const notes: AppearanceCaptureIssue[] = []
      const descriptor = familyDescriptors[String(sourceIndex)]
      const copied = descriptor && 'value' in descriptor ? copyAppearanceValue(descriptor.value, '', omissions) : APPEARANCE_OMIT
      if (!descriptor || !('value' in descriptor)) omissions.push({ path: '', reason: descriptor ? 'accessor' : 'array-hole' })
      const value: AppearanceJsonRecord = copied !== APPEARANCE_OMIT && appearanceValueRecord(copied) ? copied as AppearanceJsonRecord : Object.create(null)
      if (copied !== APPEARANCE_OMIT && !appearanceValueRecord(copied)) omissions.push({ path: '', reason: 'entry-is-not-a-record' })
      const variants: Record<string, AppearanceVariant> = family === 'effects' ? EFFECT_CAPTURE_VARIANTS : PAINT_CAPTURE_VARIANTS
      const type = typeof value.type === 'string' ? value.type : ''
      const variant = Object.prototype.hasOwnProperty.call(variants, type) ? variants[type] : undefined
      if (!variant) notes.push({ path: '/type', reason: 'unrecognized-variant' })
      else {
        const required = [...variant.required]
        if (family === 'effects' && value.blurType === 'PROGRESSIVE') required.push('startRadius', 'startOffset', 'endOffset')
        if (family === 'effects' && value.type === 'NOISE' && value.noiseType === 'DUOTONE') required.push('secondaryColor')
        if (family === 'effects' && value.type === 'NOISE' && value.noiseType === 'MULTITONE') required.push('opacity')
        for (const key of required) if (!(key in value)) omissions.push({ path: `/${appearancePointer(key)}`, reason: 'missing-required-field' })
        for (const key of Object.keys(value)) if (!variant.fields.includes(key)) notes.push({ path: `/${appearancePointer(key)}`, reason: 'unrecognized-field-retained' })
      }
      const entry: AppearanceCaptureEntry = { sourceIndex, status: omissions.length || notes.length ? 'partial' : 'captured', value, omissions, notes,
        projection: { path: `/nodes/${appearancePointer(node.id)}/appearance/${family}/${sourceIndex}`, disposition: 'projected', changes: [] } }
      entries.push(entry)
      if (entry.status === 'partial') diagnostics.push({ severity: 'warning', code: 'SOURCE_APPEARANCE_CAPTURE_PARTIAL', nodeId: node.id, nodeName: node.name,
        message: `Some ${family} metadata could not be completely captured or classified. Available data is retained.`,
        details: { family, sourceIndex, sourcePath: `${sourcePath}/${sourceIndex}`, captureStatus: entry.status,
          capturePath: `${appearanceBase(node.id)}/${family}/entries/${sourceIndex}/value`, producerProjectionPath: entry.projection.path, omissions, notes } })
    }
  } catch (error) {
    if (error instanceof ExportJobError) throw error
    return appearanceCaptureFailure(node, family, 'family-enumeration-failed')
  }
  return { sourceProperty: family, sourcePath, status: entries.some(entry => entry.status === 'partial') ? 'partial' : 'captured', entries }
}
function captureAppearance(node: SceneNode, diagnostics: Diagnostic[]): AppearanceCapture {
  return { schemaVersion: 'figma-appearance-capture-v1', fills: captureAppearanceFamily(node, 'fills', diagnostics),
    strokes: captureAppearanceFamily(node, 'strokes', diagnostics), effects: captureAppearanceFamily(node, 'effects', diagnostics) }
}
function appearanceJsonSafe(value: unknown, ancestors = new Set<object>(), depth = 0): boolean {
  if (depth > 64) return false
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (!value || typeof value !== 'object' || ancestors.has(value)) return false
  try {
    if (!Array.isArray(value) && !appearanceValueRecord(value)) return false
    ancestors.add(value)
    const descriptors = Object.getOwnPropertyDescriptors(value) as Record<string, PropertyDescriptor>
    if (Array.isArray(value) && Array.from({ length: value.length }, (_, i) => String(i)).some(key => !descriptors[key])) return false
    return Reflect.ownKeys(descriptors).every(key => typeof key === 'string' && (Array.isArray(value) && key === 'length' ||
      (!Array.isArray(value) || /^(0|[1-9]\d*)$/.test(key)) && 'value' in descriptors[key] && appearanceJsonSafe(descriptors[key].value, ancestors, depth + 1)))
  } catch (_error) { return false }
  finally { ancestors.delete(value) }
}
function validateAppearanceCapture(value: unknown, nodeId: string): asserts value is AppearanceCapture {
  const invalid = () => { throw new ExportJobError('INVALID_SOURCE_CAPTURE', 'Appearance capture evidence is invalid. Retry the export.') }
  const pointer = (path: unknown) => typeof path === 'string' && /^(?:\/(?:[^~]|~[01])*)*$/.test(path)
  const record = (input: unknown): input is Record<string, unknown> => !!input && typeof input === 'object' && !Array.isArray(input)
  const issues = (input: unknown) => Array.isArray(input) && input.every(item => record(item) && pointer(item.path) && typeof item.reason === 'string' && item.reason.length > 0)
  if (!appearanceJsonSafe(value) || !record(value) || value.schemaVersion !== 'figma-appearance-capture-v1') return invalid()
  for (const family of ['fills', 'strokes', 'effects'] as const) {
    const capture = value[family]
    if (!record(capture) || capture.sourceProperty !== family || capture.sourcePath !== appearanceSourcePath(nodeId, family)) return invalid()
    if (capture.status === 'mixed' || capture.status === 'not-exposed') {
      if (capture.entries !== undefined) return invalid()
      continue
    }
    if (capture.status !== 'captured' && capture.status !== 'partial' || !Array.isArray(capture.entries)) return invalid()
    let partial = false
    for (let index = 0; index < capture.entries.length; index++) {
      const entry = capture.entries[index]
      if (!record(entry) || entry.sourceIndex !== index || !record(entry.value) || !appearanceJsonSafe(entry.value, new Set<object>(), 32) || !issues(entry.omissions) || !issues(entry.notes)) return invalid()
      const rawValue = entry.value
      const variants: Record<string, AppearanceVariant> = family === 'effects' ? EFFECT_CAPTURE_VARIANTS : PAINT_CAPTURE_VARIANTS
      const type = typeof rawValue.type === 'string' ? rawValue.type : ''
      const variant = Object.prototype.hasOwnProperty.call(variants, type) ? variants[type] : undefined
      const hasIssue = (list: unknown, path: string, reason: string) => (list as AppearanceCaptureIssue[]).some(issue => issue.path === path && issue.reason === reason)
      if (!variant) {
        if (!hasIssue(entry.notes, '/type', 'unrecognized-variant')) return invalid()
      } else {
        const required = [...variant.required]
        if (family === 'effects' && rawValue.blurType === 'PROGRESSIVE') required.push('startRadius', 'startOffset', 'endOffset')
        if (family === 'effects' && rawValue.type === 'NOISE' && rawValue.noiseType === 'DUOTONE') required.push('secondaryColor')
        if (family === 'effects' && rawValue.type === 'NOISE' && rawValue.noiseType === 'MULTITONE') required.push('opacity')
        for (const key of required) if (!(key in rawValue) && !hasIssue(entry.omissions, `/${appearancePointer(key)}`, 'missing-required-field')) return invalid()
        for (const key of Object.keys(rawValue)) if (!variant.fields.includes(key) && !hasIssue(entry.notes, `/${appearancePointer(key)}`, 'unrecognized-field-retained')) return invalid()
      }
      const expected = (entry.omissions as unknown[]).length || (entry.notes as unknown[]).length ? 'partial' : 'captured'
      if (entry.status !== expected) return invalid()
      partial ||= expected === 'partial'
      const projection = entry.projection
      if (!record(projection) || projection.path !== `/nodes/${appearancePointer(nodeId)}/appearance/${family}/${index}` ||
        !['projected', 'partial', 'unsupported'].includes(String(projection.disposition)) || !Array.isArray(projection.changes) ||
        !projection.changes.every(change => record(change) && pointer(change.sourcePath) && pointer(change.projectionPath) &&
          ['default', 'derived', 'approximation', 'omission'].includes(String(change.kind)) && typeof change.reason === 'string' && change.reason.length > 0)) return invalid()
    }
    if (capture.status !== (partial ? 'partial' : 'captured')) return invalid()
  }
}
function appearanceProjectionFailure(node: SceneNode, family: AppearanceFamily, capture: AppearanceFamilyCapture, reason: string, sourceIndex?: number): never {
  if (sourceIndex !== undefined && capture.entries?.[sourceIndex]) capture.entries[sourceIndex].projection.disposition = 'unavailable'
  const diagnostic: Diagnostic = { severity: 'error', code: 'SOURCE_APPEARANCE_PROJECTION_UNAVAILABLE', nodeId: node.id, nodeName: node.name,
    message: `Could not construct the existing ${family} projection from the captured source. No artifact was prepared.`,
    details: { family, captureStatus: capture.status, sourcePath: capture.sourcePath, reason,
      capturePath: `${appearanceBase(node.id)}/${family}`, producerProjectionPath: `/nodes/${appearancePointer(node.id)}/appearance/${family}`,
      ...(sourceIndex === undefined ? {} : {sourceIndex}), capture } }
  throw new ExportJobError('SOURCE_CAPTURE_FAILED', diagnostic.message, [diagnostic])
}
function checkAppearanceProjectionInput(node: SceneNode, family: AppearanceFamily, entry: AppearanceCaptureEntry, source: AppearanceFamilyCapture): void {
  const value = entry.value
  const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
  const color = (v: unknown, alpha: boolean): boolean => appearanceValueRecord(v) && ['r', 'g', 'b', ...(alpha ? ['a'] : [])].every(key => finite(v[key]))
  const vector = (v: unknown): boolean => appearanceValueRecord(v) && finite(v.x) && finite(v.y)
  let valid = typeof value.type === 'string' && value.type.length > 0
  for (const key of ['visible', ...(family === 'effects' ? [] : ['opacity', 'blendMode'])]) {
    if (key in value) valid &&= key === 'visible' ? typeof value[key] === 'boolean' : key === 'opacity' ? finite(value[key]) : typeof value[key] === 'string'
  }
  const requiredPaths: string[] = ['/type', '/visible', ...(family === 'effects' ? [] : ['/opacity', '/blendMode'])]
  if (family !== 'effects' && value.type === 'SOLID') { valid &&= color(value.color, false); requiredPaths.push('/color') }
  if (family !== 'effects' && value.type === 'GRADIENT_LINEAR') {
    valid &&= Array.isArray(value.gradientStops) && value.gradientStops.every(stop => appearanceValueRecord(stop) && finite(stop.position) && color(stop.color, true))
    requiredPaths.push('/gradientStops', '/gradientTransform')
    valid &&= Array.isArray(value.gradientTransform) && value.gradientTransform.length === 2 && value.gradientTransform.every(row => Array.isArray(row) && row.length === 3 && row.every(finite))
  }
  if (family !== 'effects' && value.type === 'IMAGE') {
    valid &&= (value.imageHash === null || typeof value.imageHash === 'string') && typeof value.scaleMode === 'string'
    requiredPaths.push('/imageHash', '/scaleMode', '/imageTransform')
  }
  if (family === 'effects' && (value.type === 'DROP_SHADOW' || value.type === 'INNER_SHADOW')) {
    valid &&= color(value.color, true) && vector(value.offset) && finite(value.radius) && typeof value.visible === 'boolean' && typeof value.blendMode === 'string'
    if ('spread' in value) valid &&= finite(value.spread)
    requiredPaths.push('/color', '/offset', '/radius', '/spread', '/blendMode')
  }
  if (family === 'effects' && (value.type === 'LAYER_BLUR' || value.type === 'BACKGROUND_BLUR')) {
    valid &&= finite(value.radius) && typeof value.visible === 'boolean'; requiredPaths.push('/radius')
  }
  if (entry.omissions.some(issue => requiredPaths.some(path => issue.path === '' || issue.path === path || issue.path.startsWith(path + '/')))) valid = false
  if (!valid) appearanceProjectionFailure(node, family, source, 'legacy-projection-input-unavailable', entry.sourceIndex)
}
function appearanceProjectionChanges(source: AppearanceJsonRecord, projected: Record<string, unknown>): AppearanceProjectionChange[] {
  const changes: AppearanceProjectionChange[] = []
  function visit(a: unknown, b: unknown, path: string): void {
    if (a === b) return
    if (b === undefined) { changes.push({ sourcePath: path, projectionPath: path, kind: 'omission', reason: 'not-in-legacy-projection' }); return }
    if (a === undefined) { changes.push({ sourcePath: path, projectionPath: path, kind: path === '/color/a' ? 'derived' : 'default', reason: path === '/color/a' ? 'solid-paint-opacity-model' : 'legacy-default' }); return }
    if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) visit((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], `${path}/${appearancePointer(key)}`)
    } else changes.push({ sourcePath: path, projectionPath: path, kind: 'approximation', reason: 'legacy-value-normalization' })
  }
  visit(source, projected, '')
  return changes
}
function projectAppearanceFamily(node: SceneNode, capture: AppearanceCapture, family: AppearanceFamily, diagnostics: Diagnostic[]): Array<NormalizedFill | NormalizedEffect> {
  const source = capture[family]
  if (!source.entries) {
    if (source.status === 'mixed' && family === 'effects') appearanceProjectionFailure(node, family, source, 'mixed-effects-cannot-project')
    return []
  }
  return source.entries.map(entry => {
    checkAppearanceProjectionInput(node, family, entry, source)
    const firstDiagnostic = diagnostics.length
    const result = family === 'effects' ? normalizeEffect(entry.value as unknown as Effect, node.id, node.name, diagnostics)
      : normalizePaint(entry.value as unknown as Paint, node.id, node.name, diagnostics)
    // Optional undefined result fields are intentionally absent in the legacy JSON projection.
    for (const key of Object.keys(result)) if ((result as unknown as Record<string, unknown>)[key] === undefined) delete (result as unknown as Record<string, unknown>)[key]
    if (!appearanceJsonSafe(result)) appearanceProjectionFailure(node, family, source, 'legacy-projection-not-json-safe', entry.sourceIndex)
    const changes = appearanceProjectionChanges(entry.value, result as unknown as Record<string, unknown>)
    const supported = family === 'effects' ? ['DROP_SHADOW', 'INNER_SHADOW', 'LAYER_BLUR', 'BACKGROUND_BLUR'] : ['SOLID', 'IMAGE', 'GRADIENT_LINEAR']
    entry.projection.disposition = !supported.includes(String(entry.value.type)) ? 'unsupported' : changes.some(change => change.kind === 'omission' || change.kind === 'approximation') ? 'partial' : 'projected'
    entry.projection.changes = changes
    for (const diagnostic of diagnostics.slice(firstDiagnostic)) {
      if (diagnostic.code !== 'UNSUPPORTED_PAINT_PRESERVED' && diagnostic.code !== 'UNSUPPORTED_EFFECT_PRESERVED') continue
      const capturePath = `${appearanceBase(node.id)}/${family}/entries/${entry.sourceIndex}/value`
      if (entry.status === 'partial') { diagnostic.code = family === 'effects' ? 'UNSUPPORTED_EFFECT_PARTIALLY_CAPTURED' : 'UNSUPPORTED_PAINT_PARTIALLY_CAPTURED'; diagnostic.severity = 'warning' }
      diagnostic.message = `${entry.value.type} ${family} metadata ${entry.status === 'captured' ? 'preserved' : 'partially captured'} at ${capturePath}. Resource bytes and rendering support are not certified.`
      diagnostic.details = { family, sourceIndex: entry.sourceIndex, captureStatus: entry.status, sourcePath: `${source.sourcePath}/${entry.sourceIndex}`, capturePath,
        producerProjectionPath: entry.projection.path, projectionDisposition: entry.projection.disposition }
    }
    return result
  })
}

type AnyPaint = Paint & {
  opacity?: number
  visible?: boolean
  blendMode?: BlendMode
}

// ── Fills & strokes ──────────────────────────────────────────────────────────

function normalizePaint(
  paint: Paint,
  nodeId: string,
  nodeName: string,
  diagnostics: Diagnostic[],
): NormalizedFill {
  const p = paint as AnyPaint
  const opacity = p.opacity ?? 1
  const visible = p.visible !== false
  const blendMode = p.blendMode ?? 'NORMAL'

  if (p.type === 'SOLID') {
    const solid = paint as SolidPaint
    return {
      type: 'SOLID',
      // Preserve exact Figma source precision for RGB; a=1 per E1A SOLID opacity model.
      color: { r: solid.color.r, g: solid.color.g, b: solid.color.b, a: 1 },
      opacity: solid.opacity ?? 1,
      visible,
      blendMode,
    }
  }

  if (p.type === 'GRADIENT_LINEAR') {
    const gp = paint as GradientPaint
    const stops = gp.gradientStops.map((s) => ({
      color: preserveRgbaFull(s.color),
      position: s.position,
    }))
    return {
      type: p.type,
      opacity,
      visible,
      blendMode,
      gradientStops: stops,
      gradientTransform: gp.gradientTransform,
    }
  }

  if (
    p.type === 'GRADIENT_RADIAL' ||
    p.type === 'GRADIENT_ANGULAR' ||
    p.type === 'GRADIENT_DIAMOND'
  ) {
    diagnostics.push({
      severity: 'info',
      code: 'UNSUPPORTED_PAINT_PRESERVED',
      nodeId,
      nodeName,
      message: `Gradient fill (${p.type}) partially captured; full transform in extensions.figma.`,
    })
    return { type: p.type, opacity, visible, blendMode }
  }

  if (p.type === 'IMAGE') {
    // Asset content is extracted by assetRegistry after traversal.
    return { type: 'IMAGE', opacity, visible, blendMode }
  }

  diagnostics.push({
    severity: 'info',
    code: 'UNSUPPORTED_PAINT_PRESERVED',
    nodeId,
    nodeName,
    message: `Paint type "${p.type}" preserved in extensions.figma.`,
  })
  return { type: p.type, opacity, visible, blendMode }
}

function normalizePaints(
  paints: readonly Paint[],
  nodeId: string,
  nodeName: string,
  diagnostics: Diagnostic[],
): NormalizedFill[] {
  return paints.map((p) => normalizePaint(p, nodeId, nodeName, diagnostics))
}

// ── Effects ──────────────────────────────────────────────────────────────────

function normalizeEffect(
  effect: Effect,
  nodeId: string,
  nodeName: string,
  diagnostics: Diagnostic[],
): NormalizedEffect {
  if (effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW') {
    const shadow = effect as DropShadowEffect | InnerShadowEffect
    const result: NormalizedEffect = {
      type: effect.type,
      visible: shadow.visible,
      radius: shadow.radius,
      color: normalizeRgbaFull(shadow.color),
      offset: { x: shadow.offset.x, y: shadow.offset.y },
      blendMode: shadow.blendMode,
    }
    if ('spread' in shadow) result.spread = (shadow as DropShadowEffect).spread
    return result
  }

  if (effect.type === 'LAYER_BLUR' || effect.type === 'BACKGROUND_BLUR') {
    const blur = effect as BlurEffect
    return { type: effect.type, visible: blur.visible, radius: blur.radius }
  }

  diagnostics.push({
    severity: 'info',
    code: 'UNSUPPORTED_EFFECT_PRESERVED',
    nodeId,
    nodeName,
    message: `Effect type "${effect.type}" preserved in extensions.figma.`,
  })
  return {
    type: effect.type,
    visible: (effect as { visible?: boolean }).visible ?? true,
  }
}

// ── Corner radius ─────────────────────────────────────────────────────────────

type WithCorners = {
  topLeftRadius: number
  topRightRadius: number
  bottomRightRadius: number
  bottomLeftRadius: number
}

// ── Main ─────────────────────────────────────────────────────────────────────

function readAppearance(
  node: SceneNode,
  diagnostics: Diagnostic[],
  capture: AppearanceCapture,
  layout: LayoutCapture,
): AppearanceData {
  const visible = 'visible' in node ? node.visible : true
  const opacity =
    'opacity' in node
      ? (node as unknown as { opacity: number }).opacity
      : 1
  const blendMode =
    'blendMode' in node
      ? String((node as unknown as { blendMode: string }).blendMode)
      : 'PASS_THROUGH'

  // Fills
  const fills = projectAppearanceFamily(node, capture, 'fills', diagnostics) as NormalizedFill[]

  // Strokes
  const strokes = projectAppearanceFamily(node, capture, 'strokes', diagnostics) as NormalizedFill[]

  // Stroke weight
  let strokeWeight: number | null = null
  if ('strokeWeight' in node) {
    const sw = (node as unknown as { strokeWeight: number | typeof figma.mixed }).strokeWeight
    strokeWeight = sw === figma.mixed ? null : (sw as number)
  }

  // Stroke align
  let strokeAlign: string | null = null
  if ('strokeAlign' in node) {
    strokeAlign = String((node as unknown as { strokeAlign: string }).strokeAlign)
  }

  // Effects
  const effects = projectAppearanceFamily(node, capture, 'effects', diagnostics) as NormalizedEffect[]

  // Corner radius
  let cornerRadius: number | null = null
  let cornerRadii: AppearanceData['cornerRadii'] = null
  if ('cornerRadius' in node) {
    const cr = (node as unknown as { cornerRadius: number | typeof figma.mixed }).cornerRadius
    if (cr === figma.mixed) {
      const n = node as unknown as WithCorners
      if ('topLeftRadius' in node) {
        cornerRadii = {
          topLeft: n.topLeftRadius,
          topRight: n.topRightRadius,
          bottomRight: n.bottomRightRadius,
          bottomLeft: n.bottomLeftRadius,
        }
      }
    } else {
      cornerRadius = cr as number
    }
  }

  // Clip content
  const clipContent = layoutValue(layout,'clipsContent') as boolean ?? false

  return {
    visible,
    opacity,
    blendMode,
    fills,
    strokes,
    strokeWeight,
    strokeAlign,
    effects,
    cornerRadius,
    cornerRadii,
    clipContent,
  }
}

// Re-export so traverseNodeTree can import gradient raw data
function getRawFills(capture: AppearanceCapture): readonly Paint[] | null {
  return capture.fills.entries?.map(entry => entry.value as unknown as Paint) ?? null
}

// ══════ figma/readText.ts ══════


// Ordered specific-to-general: compound names must precede their generic
// substrings so includes()-based matching resolves the intended weight.
// e.g. "ExtraBold" must match 800 before "Bold" can match 700.
const WEIGHT_MAP: Array<[string, number]> = [
  ['Thin', 100],
  ['ExtraLight', 200],
  ['Extra Light', 200],
  ['UltraLight', 200],
  ['Ultra Light', 200],
  ['Light', 300],
  ['Regular', 400],
  ['Normal', 400],
  ['Medium', 500],
  ['SemiBold', 600],
  ['Semi Bold', 600],
  ['DemiBold', 600],
  ['Demi Bold', 600],
  ['ExtraBold', 800],
  ['Extra Bold', 800],
  ['UltraBold', 800],
  ['Ultra Bold', 800],
  ['Bold', 700],
  ['Black', 900],
  ['Heavy', 900],
]

function deriveFontWeight(style: string): number | null {
  for (const [key, weight] of WEIGHT_MAP) {
    if (style.includes(key)) return weight
  }
  return null
}

function notMixed<T>(v: T | typeof figma.mixed): v is T {
  return v !== figma.mixed
}

/**
 * Derive CSS font-style from Figma style string.
 * "Italic", "Bold Italic", etc. → "italic"; everything else → "normal"
 */
function deriveCssStyle(style: string): string {
  return /italic/i.test(style) ? 'italic' : 'normal'
}

/**
 * Build a deterministic font requirement ID from family + style.
 */
function fontReqId(family: string, style: string, weight:number): string {
  return `font:${resourceDigest(resourceUtf8Encode(JSON.stringify([family,style,deriveCssStyle(style),weight])))}`
}

// E4a: requested names/numeric intent are separate from installed font binaries.
interface FontSourceProperty {sourcePath:string;status:'captured'|'mixed'|'not-exposed';value?:AppearanceJson}
interface FontWeightDecision {start:number;end:number;family:string;style:string;cssStyle:string;weight:number;origin:'captured-range'|'captured-node'|'style-name-inference'|'default-400';sourcePath:string;projectionPath:string}
interface FontCapture {schemaVersion:'figma-font-capture-v1';sourceNodeId:string;properties:{fontName:FontSourceProperty;fontWeight:FontSourceProperty;hasMissingFont:FontSourceProperty};rangeFontNames:AppearanceJsonRecord[];weightDecisions:FontWeightDecision[]}
interface FontAvailability {status:'captured';method:'figma.listAvailableFontsAsync';scope:'family-style-presence-only';checkedFaces:Array<{family:string;style:string;available:boolean}>}
interface FontRequirementsCapture {schemaVersion:'figma-font-requirements-capture-v1';availability:FontAvailability;requirements:Array<{requirementId:string;usagePaths:string[]}>}
function fontBase(id:string):string{return `/nodes/${appearancePointer(id)}/extensions/figma/fontCapture`}
function validFontWeight(v:unknown):v is number{return typeof v==='number'&&Number.isFinite(v)&&v>=1&&v<=1000}
function validFontName(v:unknown):v is AppearanceJsonRecord{return appearanceValueRecord(v)&&typeof v.family==='string'&&v.family.length>0&&typeof v.style==='string'&&(v.variationSettings===undefined||appearanceValueRecord(v.variationSettings)&&Object.entries(v.variationSettings).every(([tag,value])=>/^[\x20-\x7e]{4}$/.test(tag)&&typeof value==='number'&&Number.isFinite(value)))}
function fontSourceFailure(node:{id:string;name:string},property:string,reason:string):never {
  throw new ExportJobError('SOURCE_CAPTURE_FAILED','Could not capture complete font requirements. Check the text and retry.',[{severity:'error',code:'SOURCE_FONT_CAPTURE_UNAVAILABLE',nodeId:node.id,nodeName:node.name,message:'A required font source value could not be safely captured.',details:{property,sourcePath:geometrySource(node.id,property),capturePath:fontBase(node.id),captureStatus:'unavailable',reason}}])
}
function captureFontSource(node:TextNode):FontCapture {
  const properties={} as FontCapture['properties']
  for(const key of ['fontName','fontWeight','hasMissingFont'] as const){
    const sourcePath=geometrySource(node.id,key)
    try {
      if(!(key in node)){properties[key]={sourcePath,status:'not-exposed'};continue}
      const raw=node[key]
      if(raw===figma.mixed){if(key==='hasMissingFont')return fontSourceFailure(node,key,'malformed-property');properties[key]={sourcePath,status:'mixed'};continue}
      const issues:AppearanceCaptureIssue[]=[],value=copyAppearanceValue(raw,'',issues)
      if(issues.length||value===APPEARANCE_OMIT||key==='fontName'&&!validFontName(value)||key==='fontWeight'&&!validFontWeight(value)||key==='hasMissingFont'&&typeof value!=='boolean')return fontSourceFailure(node,key,'unsafe-or-malformed-property')
      properties[key]={sourcePath,status:'captured',value}
    }catch(error){if(error instanceof ExportJobError)throw error;return fontSourceFailure(node,key,'property-read-failed')}
  }
  return {schemaVersion:'figma-font-capture-v1',sourceNodeId:node.id,properties,rangeFontNames:[],weightDecisions:[]}
}
function fontNodeWeight(c:FontCapture):number|null {
  if(c.properties.fontWeight.status==='captured')return c.properties.fontWeight.value as number
  if(c.properties.fontWeight.status==='mixed'||c.properties.fontName.status!=='captured')return null
  return deriveFontWeight((c.properties.fontName.value as AppearanceJsonRecord).style as string)??400
}
function fontDecisions(node:TemplateNode,c:FontCapture):FontWeightDecision[] {
  const t=node.text!,base=`/nodes/${appearancePointer(node.id)}/text`,source=geometrySource(node.id,'getStyledTextSegments')
  if((t.styleRanges?.length??0)!==c.rangeFontNames.length)return fontSourceFailure(node,'getStyledTextSegments','font-name-evidence-mismatch')
  if(t.styleRanges?.length){let end=0;const decisions=t.styleRanges.map((r,i)=>{
    if(!validFontName(c.rangeFontNames[i])||c.rangeFontNames[i].family!==r.family||c.rangeFontNames[i].style!==r.style||!Number.isInteger(r.start)||!Number.isInteger(r.end)||r.start!==end||r.end<=r.start||r.end>t.characters.length||!validFontName({family:r.family,style:r.style})||!validFontWeight(r.weight)||r.cssStyle!==deriveCssStyle(r.style)||r.postScriptName!==null)return fontSourceFailure(node,'getStyledTextSegments','malformed-face-range')
    end=r.end
    return {start:r.start,end:r.end,family:r.family,style:r.style,cssStyle:r.cssStyle,weight:r.weight,origin:'captured-range' as const,sourcePath:`${source}/${i}/fontWeight`,projectionPath:`${base}/styleRanges/${i}/weight`}
  });if(end!==t.characters.length)return fontSourceFailure(node,'getStyledTextSegments','incomplete-face-ranges');return decisions}
  if(c.properties.fontName.status!=='captured'||t.fontWeight===null)return fontSourceFailure(node,'fontName','unresolved-face-without-ranges')
  const name=c.properties.fontName.value as AppearanceJsonRecord,style=name.style as string
  return [{start:0,end:t.characters.length,family:name.family as string,style,cssStyle:deriveCssStyle(style),weight:t.fontWeight,origin:c.properties.fontWeight.status==='captured'?'captured-node':deriveFontWeight(style)===null?'default-400':'style-name-inference',sourcePath:c.properties[c.properties.fontWeight.status==='captured'?'fontWeight':'fontName'].sourcePath,projectionPath:`${base}/fontWeight`}]
}
function finishFontCapture(node:TemplateNode,c:FontCapture,diagnostics:Diagnostic[]):void {
  c.weightDecisions=fontDecisions(node,c)
  const notes:Array<{reason:string;sourcePath:string;projectionPath:string}>=c.weightDecisions.filter(d=>d.origin==='style-name-inference'||d.origin==='default-400').map(d=>({reason:d.origin,sourcePath:d.sourcePath,projectionPath:d.projectionPath}))
  for(const d of c.weightDecisions){const inferred=deriveFontWeight(d.style)??400;if(d.weight!==inferred)notes.push({reason:'captured-weight-overrides-style-inference',sourcePath:d.sourcePath,projectionPath:d.projectionPath})}
  if(c.properties.fontName.status==='captured'&&Object.keys(c.properties.fontName.value as object).some(k=>!['family','style'].includes(k)))notes.push({reason:'inline-font-name-metadata-has-no-new-authority',sourcePath:c.properties.fontName.sourcePath,projectionPath:`${fontBase(node.id)}/properties/fontName`})
  for(const [i,name] of c.rangeFontNames.entries())if(Object.keys(name).some(k=>!['family','style'].includes(k)))notes.push({reason:'inline-range-font-metadata-has-no-new-authority',sourcePath:`${geometrySource(node.id,'getStyledTextSegments')}/${i}/fontName`,projectionPath:`${fontBase(node.id)}/rangeFontNames/${i}`})
  if(notes.length)diagnostics.push({severity:'warning',code:'SOURCE_FONT_PROJECTION_LIMITATION',nodeId:node.id,nodeName:node.name,message:'Requested font weights and style-label inferences are retained separately; no exact binary identity is established.',details:{capturePath:fontBase(node.id),cssStyleOrigin:'style-label-inference',notes}})
  if(c.properties.hasMissingFont.value===true)diagnostics.push({severity:'warning',code:'SOURCE_TEXT_HAS_MISSING_FONT',nodeId:node.id,nodeName:node.name,message:'Figma reports a missing font on this text node; exported requirements do not include font bytes.',details:{sourcePath:c.properties.hasMissingFont.sourcePath,capturePath:`${fontBase(node.id)}/properties/hasMissingFont`}})
}
function validateFontCaptures(nodes:Record<string,TemplateNode>):void {
  const invalid=():never=>{throw new ExportJobError('INVALID_SOURCE_CAPTURE','Font capture evidence is invalid. Retry the export.')}
  try {for(const node of Object.values(nodes)){
    const c=node.extensions.figma.fontCapture as FontCapture|undefined
    if(node.type!=='TEXT'){if(c!==undefined)return invalid();continue}
    if(!c||!appearanceJsonSafe(c)||c.schemaVersion!=='figma-font-capture-v1'||c.sourceNodeId!==node.id||JSON.stringify(Object.keys(c))!==JSON.stringify(['schemaVersion','sourceNodeId','properties','rangeFontNames','weightDecisions'])||!Array.isArray(c.rangeFontNames)||JSON.stringify(Object.keys(c.properties))!==JSON.stringify(['fontName','fontWeight','hasMissingFont']))return invalid()
    for(const key of ['fontName','fontWeight','hasMissingFont'] as const){const p=c.properties[key];if(p.sourcePath!==geometrySource(node.id,key)||!['captured','mixed','not-exposed'].includes(p.status)||JSON.stringify(Object.keys(p))!==JSON.stringify(p.status==='captured'?['sourcePath','status','value']:['sourcePath','status']))return invalid();if(p.status==='mixed'&&key==='hasMissingFont'||p.status==='captured'&&(key==='fontName'?!validFontName(p.value):key==='fontWeight'?!validFontWeight(p.value):typeof p.value!=='boolean'))return invalid()}
    const name=c.properties.fontName.status==='captured'?c.properties.fontName.value as AppearanceJsonRecord:null
    if(!node.text||node.text.fontFamily!==(name?.family??null)||node.text.fontStyle!==(name?.style??null)||node.text.fontWeight!==fontNodeWeight(c)||JSON.stringify(c.weightDecisions)!==JSON.stringify(fontDecisions(node,c)))return invalid()
    if(c.properties.hasMissingFont.status==='captured'&&node.extensions.figma.hasMissingFont!==c.properties.hasMissingFont.value)return invalid()
  }}catch(_error){return invalid()}
}

// E4b: observational text intent; legacy seven-field query keeps projection authority.
const TEXT_LEGACY_FIELDS=['fontName','fontSize','fontWeight','textDecoration','textCase','lineHeight','letterSpacing'] as const
const TEXT_RUN_FIELDS=['fontSize','fontName','fontWeight','fontStyle','textDecoration','textDecorationStyle','textDecorationOffset','textDecorationThickness','textDecorationColor','textDecorationSkipInk','textCase','lineHeight','letterSpacing','fills','textStyleId','fillStyleId','listOptions','listSpacing','indentation','paragraphIndent','paragraphSpacing','textWrapStyle','hyperlink','openTypeFeatures','boundVariables','textStyleOverrides'] as const satisfies readonly (keyof Omit<StyledTextSegment,'characters'|'start'|'end'>)[]
const TEXT_NODE_FIELDS=['fontSize','lineHeight','letterSpacing','textDecoration','textDecorationStyle','textDecorationOffset','textDecorationThickness','textDecorationColor','textDecorationSkipInk','textCase','textAlignHorizontal','textAlignVertical','textAutoResize','textTruncation','maxLines','paragraphIndent','paragraphSpacing','listSpacing','textWrapStyle','hangingPunctuation','hangingList','leadingTrim','hyperlink','openTypeFeatures','textStyleId','fillStyleId','autoRename'] as const satisfies readonly (keyof TextNode)[]
type TextNodeKey=typeof TEXT_NODE_FIELDS[number]
interface TextPropertyCapture {sourcePath:string;status:'captured'|'partial'|'mixed'|'not-exposed';value?:AppearanceJson;notes?:AppearanceCaptureIssue[]}
interface TextLegacyEntry {start:number;end:number;value:AppearanceJsonRecord}
interface TextRunEntry {sourceIndex:number;start:number;end:number;characters:string;status:'captured'|'partial';value:AppearanceJsonRecord;notes:AppearanceCaptureIssue[]}
interface TextCapture {
 schemaVersion:'figma-text-capture-v1';sourceNodeId:string
 content:{sourcePath:string;valuePath:string;utf16Length:number;indexUnit:'utf-16-code-units'}
 properties:Record<TextNodeKey,TextPropertyCapture>
 references:{fontCapturePath:string;appearanceFillsPath:string;styleRangesPath:string;textStyleSegmentsPath:string}
 legacyQuery:{status:'captured'|'unavailable'|'not-applicable';fields:readonly string[];entries:TextLegacyEntry[]}
 runs:{sourceMethod:'getStyledTextSegments';requestedFields:readonly string[];status:'captured'|'partial'|'not-applicable';reason?:'empty-text';entries:TextRunEntry[]}
 limitations:Array<{reason:string;evidencePaths:string[];projectionPaths:string[]}>
}
function textBase(id:string):string{return `/nodes/${appearancePointer(id)}/extensions/figma/textCapture`}
function textFailure(node:{id:string;name:string},property:string,reason:string,path?:string):never {
 throw new ExportJobError('SOURCE_CAPTURE_FAILED','Could not capture complete text evidence. Check the text and retry.',[{severity:'error',code:'SOURCE_TEXT_CAPTURE_UNAVAILABLE',nodeId:node.id,nodeName:node.name,message:'Required text evidence was unreadable, unsafe or inconsistent.',details:{sourcePath:geometrySource(node.id,property),capturePath:path??textBase(node.id),captureStatus:'unavailable',property,reason}}])
}
function copyTextValue(value:unknown):AppearanceJson {
 const issues:AppearanceCaptureIssue[]=[],v=copyAppearanceValue(value,'',issues)
 if(issues.length||v===APPEARANCE_OMIT)throw Error(issues[0]?.reason??'unsafe-value')
 return v
}
function textValueNotes(key:string,v:AppearanceJson):AppearanceCaptureIssue[] {
 const notes:AppearanceCaptureIssue[]=[],bad=():never=>{throw Error('malformed-'+key)},record=(x:unknown):x is AppearanceJsonRecord=>appearanceValueRecord(x),num=(x:unknown)=>typeof x==='number'&&Number.isFinite(x)
 const unknown=(x:AppearanceJsonRecord,keys:string[],prefix='')=>{for(const k of Object.keys(x))if(!keys.includes(k))notes.push({path:`${prefix}/${appearancePointer(k)}`,reason:'unrecognized-field-retained'})}
 const enumeration=(x:unknown,values:string[],path='')=>{if(typeof x!=='string')bad();if(!values.includes(x as string))notes.push({path,reason:'unrecognized-variant-retained-metadata-only'})}
 const metric=(x:AppearanceJson)=>{if(!record(x))return bad();enumeration(x.unit,['AUTO','PIXELS','PERCENT'],'/unit');if(x.unit!=='AUTO'&&!num(x.value))bad();unknown(x,['unit',...(x.unit==='AUTO'?[]:['value'])])}
 const color=(x:unknown)=>record(x)&&['r','g','b'].every(k=>num(x[k]))&&(x.a===undefined||num(x.a))
 if(['fontSize','fontWeight','listSpacing','indentation','paragraphIndent','paragraphSpacing'].includes(key)){if(!num(v)||key==='fontSize'&&(v as number)<1||key==='fontWeight'&&!validFontWeight(v))bad()}
 else if(key==='fontName'){if(!validFontName(v))bad();unknown(v as AppearanceJsonRecord,['family','style','variationSettings'])}
 else if(['lineHeight','letterSpacing'].includes(key)){metric(v);if(key==='letterSpacing'&&record(v)&&v.unit==='AUTO')bad()}
 else if(['textDecorationOffset','textDecorationThickness'].includes(key)){if(v!==null)metric(v)}
 else if(key==='textDecorationColor'){if(v!==null){if(!record(v)||!('value'in v))return bad();if(v.value!=='AUTO'){if(!record(v.value)||v.value.type!=='SOLID'||!color(v.value.color))bad();notes.push(...backgroundPaintNotes(v.value as AppearanceJsonRecord).map(n=>({...n,path:'/value'+n.path})))}unknown(v,['value'])}}
 else if(['textDecorationSkipInk','maxLines','hyperlink'].includes(key)&&v===null){}
 else if(['textDecorationSkipInk','hangingPunctuation','hangingList','autoRename'].includes(key)){if(typeof v!=='boolean')bad()}
 else if(key==='maxLines'){if(!num(v)||(v as number)<1)bad()}
 else if(['textStyleId','fillStyleId'].includes(key)){if(typeof v!=='string')bad()}
 else if(key==='hyperlink'){if(!record(v)||typeof v.value!=='string')return bad();enumeration(v.type,['URL','NODE'],'/type');unknown(v,['type','value'])}
 else if(key==='openTypeFeatures'){if(!record(v)||Object.entries(v).some(([tag,value])=>tag.length!==4||typeof value!=='boolean'))bad()}
 else if(key==='boundVariables'){if(!record(v))return bad();for(const [field,alias]of Object.entries(v)){if(!record(alias)||typeof alias.id!=='string'||alias.type!=='VARIABLE_ALIAS')bad();unknown(alias as AppearanceJsonRecord,['type','id'],`/${appearancePointer(field)}`);if(!['fontFamily','fontSize','fontStyle','fontWeight','letterSpacing','lineHeight','paragraphSpacing','paragraphIndent'].includes(field))notes.push({path:`/${appearancePointer(field)}`,reason:'unrecognized-field-retained'})}}
 else if(key==='listOptions'){if(!record(v))return bad();enumeration(v.type,['ORDERED','UNORDERED','NONE'],'/type');unknown(v,['type'])}
 else if(key==='textStyleOverrides'){if(!Array.isArray(v))return bad();v.forEach((entry,i)=>{if(!record(entry))return bad();const n=textValueNotes('override',entry);notes.push(...n.map(issue=>({...issue,path:`/${i}${issue.path}`})))})}
 else if(key==='override'){if(!record(v))return bad();enumeration(v.type,['SEMANTIC_ITALIC','SEMANTIC_WEIGHT','HYPERLINK','TEXT_DECORATION'],'/type');unknown(v,['type'])}
 else if(key==='fills'){
  if(!Array.isArray(v))return bad()
  v.forEach((paint,i)=>{
   if(!record(paint))return bad();const base=`/${i}`
   notes.push(...backgroundPaintNotes(paint).map(n=>({...n,path:base+n.path})))
   if(paint.visible!==undefined&&typeof paint.visible!=='boolean'||paint.opacity!==undefined&&!num(paint.opacity))bad()
   if(['GRADIENT_LINEAR','GRADIENT_RADIAL','GRADIENT_ANGULAR','GRADIENT_DIAMOND'].includes(paint.type as string)){
    const matrix=paint.gradientTransform;if(!Array.isArray(matrix)||matrix.length!==2||matrix.some(row=>!Array.isArray(row)||row.length!==3||row.some(n=>!num(n)))||!Array.isArray(paint.gradientStops)||paint.gradientStops.some(s=>!record(s)||!num(s.position)||!color(s.color)))bad()
   }
   if(['IMAGE','VIDEO'].includes(paint.type as string)){if(typeof paint.scaleMode!=='string'||(paint.type==='IMAGE'?paint.imageHash:paint.videoHash)!==null&&typeof(paint.type==='IMAGE'?paint.imageHash:paint.videoHash)!=='string')bad()}
  })
 }else {
  const enums:Record<string,string[]>={fontStyle:['REGULAR','ITALIC'],textDecoration:['NONE','UNDERLINE','STRIKETHROUGH'],textDecorationStyle:['SOLID','WAVY','DOTTED'],textCase:['ORIGINAL','UPPER','LOWER','TITLE','SMALL_CAPS','SMALL_CAPS_FORCED'],textAlignHorizontal:['LEFT','CENTER','RIGHT','JUSTIFIED'],textAlignVertical:['TOP','CENTER','BOTTOM'],textAutoResize:['NONE','HEIGHT','WIDTH_AND_HEIGHT','TRUNCATE'],textTruncation:['DISABLED','ENDING'],textWrapStyle:['AUTO','BALANCE','PRETTY'],leadingTrim:['NONE','CAP_HEIGHT']}
  if(key==='textDecorationStyle'&&v===null)return notes
  if(!enums[key])return bad();enumeration(v,enums[key])
 }
 return notes
}
const TEXT_MIXED_FIELDS=new Set<string>(['fontSize','lineHeight','letterSpacing','textDecoration','textDecorationStyle','textDecorationOffset','textDecorationThickness','textDecorationColor','textDecorationSkipInk','textCase','paragraphIndent','paragraphSpacing','listSpacing','textWrapStyle','leadingTrim','hyperlink','openTypeFeatures','textStyleId','fillStyleId'])
class TextCaptureReader {
 readonly characters!:string
 readonly properties={} as Record<TextNodeKey,TextPropertyCapture>
 constructor(readonly node:TextNode){
  try {const raw=node.characters;if(typeof raw!=='string')throw Error('malformed-content');this.characters=raw}catch(_error){return textFailure(node,'characters','property-read-failed')}
  for(const key of TEXT_NODE_FIELDS){const sourcePath=geometrySource(node.id,key)
   let raw:unknown
   try {if(!(key in node)){this.properties[key]={sourcePath,status:'not-exposed'};continue};raw=node[key]}catch(_error){return textFailure(node,key,'property-read-failed',`${textBase(node.id)}/properties/${key}`)}
   try {if(raw===figma.mixed){if(!TEXT_MIXED_FIELDS.has(key))throw Error('unexpected-mixed');this.properties[key]={sourcePath,status:'mixed'};continue}
    const value=copyTextValue(raw),notes=textValueNotes(key,value);this.properties[key]={sourcePath,status:notes.length?'partial':'captured',value,...(notes.length?{notes}:{})}
   }catch(error){return textFailure(node,key,error instanceof Error?error.message:'property-read-failed',`${textBase(node.id)}/properties/${key}`)}
  }
 }
 get<K extends TextNodeKey>(key:K):TextNode[K]{const p=this.properties[key];return(p.status==='mixed'?figma.mixed:p.value) as TextNode[K]}
}
function textReferences(id:string):TextCapture['references']{const base=`/nodes/${appearancePointer(id)}`;return {fontCapturePath:`${base}/extensions/figma/fontCapture`,appearanceFillsPath:`${appearanceBase(id)}/fills`,styleRangesPath:`${base}/text/styleRanges`,textStyleSegmentsPath:`${base}/extensions/figma/textStyleSegments`}}
function textLimitations(c:TextCapture,node:TemplateNode):TextCapture['limitations'] {
 const base=textBase(c.sourceNodeId),reasons:TextCapture['limitations']=[]
 if(c.runs.entries.length)reasons.push({reason:'rich-properties-retained-without-new-projection-authority',evidencePaths:[`${base}/runs`],projectionPaths:[`/nodes/${appearancePointer(c.sourceNodeId)}/text`,c.references.styleRangesPath]})
 if(c.runs.entries.some(e=>(e.value.fills as AppearanceJson[]).some(p=>appearanceValueRecord(p)&&['IMAGE','VIDEO','PATTERN','SHADER'].includes(p.type as string))))reasons.push({reason:'run-paint-resources-not-extracted',evidencePaths:[`${base}/runs`],projectionPaths:[]})
 if((node.extensions.figma.appearanceCapture as AppearanceCapture).fills.status==='mixed')reasons.push({reason:'mixed-node-fills-retained-in-appearance-and-rich-runs',evidencePaths:[c.references.appearanceFillsPath,`${base}/runs`],projectionPaths:[`/nodes/${appearancePointer(node.id)}/appearance/fills`]})
 if(c.legacyQuery.status==='unavailable')reasons.push({reason:'legacy-query-unavailable-uniform-font-fallback',evidencePaths:[c.references.fontCapturePath,`${base}/runs`],projectionPaths:[c.references.styleRangesPath,'/fontRequirements']})
 const mixed=Object.entries(c.properties).filter(([,p])=>p.status==='mixed');if(mixed.length)reasons.push({reason:'mixed-node-values-retained-separately-from-legacy-coercions',evidencePaths:mixed.map(([key])=>`${base}/properties/${key}`),projectionPaths:[`/nodes/${appearancePointer(c.sourceNodeId)}/text`]})
 const unprojected=TEXT_NODE_FIELDS.filter(key=>!['fontSize','lineHeight','letterSpacing','textDecoration','textCase','textAlignHorizontal','textAlignVertical','textAutoResize','paragraphSpacing','leadingTrim'].includes(key)&&['captured','partial','mixed'].includes(c.properties[key].status));if(unprojected.length)reasons.push({reason:'node-text-properties-retained-without-legacy-projection',evidencePaths:unprojected.map(key=>`${base}/properties/${key}`),projectionPaths:[]})
 return reasons
}
function textLegacyFromProjection(node:TemplateNode):TextLegacyEntry[]{
 const font=node.extensions.figma.fontCapture as FontCapture,rich=node.extensions.figma.textStyleSegments as FigmaTextStyleSegment[]|undefined
 return (rich??[]).map((r,i)=>({start:r.start,end:r.end,value:{fontName:font.rangeFontNames[i],fontSize:r.fontSize,fontWeight:r.fontWeight,textDecoration:r.textDecoration,textCase:r.textCase,lineHeight:r.lineHeight as unknown as AppearanceJson,letterSpacing:r.letterSpacing as unknown as AppearanceJson}}))
}
function textValuesEqual(a:AppearanceJson|undefined,b:AppearanceJson|undefined):boolean {
 if(a===b)return true
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>textValuesEqual(v,b[i]))
 if(!appearanceValueRecord(a)||!appearanceValueRecord(b))return false
 const keys=Object.keys(a).sort(),other=Object.keys(b).sort()
 return keys.length===other.length&&keys.every((k,i)=>k===other[i]&&textValuesEqual(a[k] as AppearanceJson,b[k] as AppearanceJson))
}
function verifyTextQueries(node:TemplateNode,c:TextCapture):void {
 const fail=()=>textFailure(node,'getStyledTextSegments','query-overlap-mismatch',`${textBase(node.id)}/runs`)
 if(c.legacyQuery.status==='captured'){
  const legacy=c.legacyQuery.entries;let i=0
  for(const run of c.runs.entries){let position=run.start;while(position<run.end){while(i<legacy.length&&legacy[i].end<=position)i++;const entry=legacy[i];if(!entry||entry.start>position)return fail();for(const key of TEXT_LEGACY_FIELDS)if(!textValuesEqual(entry.value[key],run.value[key]))return fail();position=Math.min(run.end,entry.end)}}
 }else if(c.legacyQuery.status==='unavailable'){
  const font=node.extensions.figma.fontCapture as FontCapture,d=font.weightDecisions[0],name=font.properties.fontName.value
  if(!d||c.runs.entries.some(run=>!textValuesEqual(run.value.fontName,name)||run.value.fontWeight!==d.weight))return fail()
 }
}
function captureFullText(node:TemplateNode,reader:TextCaptureReader,legacy:CapturedTextSegments|null,diagnostics:Diagnostic[]):TextCapture {
 const id=node.id,base=textBase(id),content={sourcePath:geometrySource(id,'characters'),valuePath:`/nodes/${appearancePointer(id)}/text/characters`,utf16Length:reader.characters.length,indexUnit:'utf-16-code-units' as const}
 const c:TextCapture={schemaVersion:'figma-text-capture-v1',sourceNodeId:id,content,properties:reader.properties,references:textReferences(id),legacyQuery:{status:!reader.characters.length?'not-applicable':legacy?.canonical.length?'captured':'unavailable',fields:TEXT_LEGACY_FIELDS,entries:legacy?.legacy??[]},runs:{sourceMethod:'getStyledTextSegments',requestedFields:TEXT_RUN_FIELDS,status:'not-applicable',reason:'empty-text',entries:[]},limitations:[]}
 if(reader.characters.length){
  let raw:unknown;try{raw=reader.node.getStyledTextSegments([...TEXT_RUN_FIELDS])}catch(_error){return textFailure(node,'getStyledTextSegments','rich-query-failed',`${base}/runs`)}
  try {
   const values=copyTextValue(raw);if(!Array.isArray(values))throw Error('malformed-run-array');let position=0
   const entries:TextRunEntry[]=values.map((segment,sourceIndex)=>{
    if(!appearanceValueRecord(segment))throw Error('malformed-run-record');const {start,end,characters,...value}=segment
    if(!Number.isInteger(start)||!Number.isInteger(end)||(start as number)!==position||(end as number)<=(start as number)||(end as number)>reader.characters.length||typeof characters!=='string'||characters!==reader.characters.slice(start as number,end as number))throw Error('invalid-utf16-coverage-or-content')
    position=end as number;const notes:AppearanceCaptureIssue[]=[]
    for(const key of TEXT_RUN_FIELDS){if(!(key in value)){if(key==='boundVariables')continue;throw Error('missing-required-'+key)}notes.push(...textValueNotes(key,value[key]).map(n=>({...n,path:`/${key}${n.path}`})))}
    for(const key of Object.keys(value))if(!(TEXT_RUN_FIELDS as readonly string[]).includes(key))notes.push({path:`/${appearancePointer(key)}`,reason:'unrecognized-field-retained'})
    return {sourceIndex,start:start as number,end:end as number,characters,status:notes.length?'partial':'captured',value,notes}
   });if(position!==reader.characters.length)throw Error('incomplete-run-coverage')
   c.runs={sourceMethod:'getStyledTextSegments',requestedFields:TEXT_RUN_FIELDS,status:entries.some(e=>e.status==='partial')?'partial':'captured',entries}
  }catch(error){return textFailure(node,'getStyledTextSegments',error instanceof Error?error.message:'unsafe-run-value',`${base}/runs`)}
  verifyTextQueries(node,c)
 }
 c.limitations=textLimitations(c,node)
 if(c.runs.status==='partial'||Object.values(c.properties).some(p=>p.status==='partial'))diagnostics.push({severity:'warning',code:'SOURCE_TEXT_CAPTURE_PARTIAL',nodeId:id,nodeName:node.name,message:'Text metadata is retained with unrecognized fields or variants; no new rendering authority is implied.',details:{capturePath:base,issues:[...Object.entries(c.properties).filter(([,p])=>p.status==='partial').map(([key,p])=>({capturePath:`${base}/properties/${key}`,notes:p.notes})),...c.runs.entries.filter(e=>e.status==='partial').map(e=>({sourceIndex:e.sourceIndex,capturePath:`${base}/runs/entries/${e.sourceIndex}`,notes:e.notes}))]}})
 if(c.limitations.length)diagnostics.push({severity:'warning',code:'SOURCE_TEXT_PROJECTION_LIMITATION',nodeId:id,nodeName:node.name,message:'Rich text evidence is retained separately from existing text projections and resource support.',details:{capturePath:base,limitations:c.limitations}})
 return c
}
function validateTextCaptures(nodes:Record<string,TemplateNode>):void {
 const invalid=():never=>{throw new ExportJobError('INVALID_SOURCE_CAPTURE','Text capture evidence is invalid. Retry the export.')},same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
 try {for(const node of Object.values(nodes)){
  const c=node.extensions.figma.textCapture as TextCapture|undefined
  if(node.type!=='TEXT'){if(c!==undefined)return invalid();continue}
  if(!c||!appearanceJsonSafe(c)||c.schemaVersion!=='figma-text-capture-v1'||c.sourceNodeId!==node.id||!same(Object.keys(c),['schemaVersion','sourceNodeId','content','properties','references','legacyQuery','runs','limitations'])||!same(c.references,textReferences(node.id))||!same(Object.keys(c.properties),TEXT_NODE_FIELDS)||!node.text)return invalid()
  if(!same(c.content,{sourcePath:geometrySource(node.id,'characters'),valuePath:`/nodes/${appearancePointer(node.id)}/text/characters`,utf16Length:node.text.characters.length,indexUnit:'utf-16-code-units'}))return invalid()
  for(const key of TEXT_NODE_FIELDS){const p=c.properties[key],sourcePath=geometrySource(node.id,key)
   if(p.status==='not-exposed'||p.status==='mixed'){if(!same(p,{sourcePath,status:p.status})||p.status==='mixed'&&!TEXT_MIXED_FIELDS.has(key))return invalid()}
   else {if(!('value'in p))return invalid();const notes=textValueNotes(key,p.value!);if(!same(p,{sourcePath,status:notes.length?'partial':'captured',value:p.value,...(notes.length?{notes}:{})}))return invalid()}
  }
  const reader={characters:node.text.characters,get:(key:TextNodeKey)=>c.properties[key].status==='mixed'?figma.mixed:c.properties[key].value} as TextCaptureReader
  const projected=readText({id:node.id,name:node.name} as TextNode,[],node.extensions.figma.fontCapture as FontCapture,reader)
  for(const key of Object.keys(projected) as Array<keyof TextData>)if(!same(projected[key],node.text[key]))return invalid()
  const expectedLegacy=textLegacyFromProjection(node)
  if(!same(c.legacyQuery,{status:!node.text.characters.length?'not-applicable':expectedLegacy.length?'captured':'unavailable',fields:TEXT_LEGACY_FIELDS,entries:c.legacyQuery.entries})||c.legacyQuery.entries.length!==expectedLegacy.length)return invalid()
  for(const [i,entry]of c.legacyQuery.entries.entries()){const projected=expectedLegacy[i];if(entry.start!==projected.start||entry.end!==projected.end||!same(Object.keys(entry),['start','end','value'])||!same(Object.keys(entry.value),TEXT_LEGACY_FIELDS))return invalid();for(const key of TEXT_LEGACY_FIELDS){textValueNotes(key,entry.value[key]);const v=key==='lineHeight'?serializeLineHeight(entry.value[key] as unknown as LineHeight):key==='letterSpacing'?serializeLetterSpacing(entry.value[key] as unknown as LetterSpacing):entry.value[key];if(!same(v,projected.value[key]))return invalid()}}
  if(!node.text.characters.length){if(!same(c.runs,{sourceMethod:'getStyledTextSegments',requestedFields:TEXT_RUN_FIELDS,status:'not-applicable',reason:'empty-text',entries:[]}))return invalid()}
  else {
   let position=0;for(const [i,run]of c.runs.entries.entries()){
    if(!same(Object.keys(run),['sourceIndex','start','end','characters','status','value','notes'])||run.sourceIndex!==i||!Number.isInteger(run.start)||!Number.isInteger(run.end)||run.start!==position||run.end<=run.start||run.end>node.text.characters.length||run.characters!==node.text.characters.slice(run.start,run.end))return invalid();position=run.end
    const notes:AppearanceCaptureIssue[]=[];for(const key of TEXT_RUN_FIELDS){if(!(key in run.value)){if(key==='boundVariables')continue;return invalid()};notes.push(...textValueNotes(key,run.value[key]).map(n=>({...n,path:`/${key}${n.path}`})))}
    for(const key of Object.keys(run.value))if(!(TEXT_RUN_FIELDS as readonly string[]).includes(key))notes.push({path:`/${appearancePointer(key)}`,reason:'unrecognized-field-retained'})
    if(!same(run.notes,notes)||run.status!==(notes.length?'partial':'captured'))return invalid()
   }
   if(position!==node.text.characters.length||!same(c.runs,{sourceMethod:'getStyledTextSegments',requestedFields:TEXT_RUN_FIELDS,status:c.runs.entries.some(e=>e.status==='partial')?'partial':'captured',entries:c.runs.entries}))return invalid()
   verifyTextQueries(node,c)
  }
  if(!same(c.limitations,textLimitations(c,node)))return invalid()
 }}catch(_error){return invalid()}
}

// ── Segment capture result ──────────────────────────────────────────────────

interface CapturedTextSegments {
  /** Canonical FontStyleRange projection for text.styleRanges */
  canonical: FontStyleRange[]
  /** Rich Figma provenance for extensions.figma.textStyleSegments */
  rich: FigmaTextStyleSegment[]
  fontNames: AppearanceJsonRecord[]
  legacy:TextLegacyEntry[]
}

function serializeLineHeight(lh: LineHeight): FigmaTextStyleSegment['lineHeight'] {
  if (lh.unit === 'AUTO') return { unit: 'AUTO' }
  return { value: (lh as { value: number; unit: string }).value, unit: lh.unit }
}

function serializeLetterSpacing(ls: LetterSpacing): FigmaTextStyleSegment['letterSpacing'] {
  return { value: ls.value, unit: ls.unit }
}

/**
 * Capture styled text segments via getStyledTextSegments().
 *
 * Returns two parallel arrays:
 *   - canonical: FontStyleRange[] matching the downstream contract exactly
 *   - rich: FigmaTextStyleSegment[] with full Figma typography evidence
 *
 * Returns null on failure or empty text.
 */
function captureTextSegments(
  node: TextNode,
  diagnostics: Diagnostic[],
  characters:string,
): CapturedTextSegments | null {
  if (characters.length === 0) return null

  try {
    const segments = node.getStyledTextSegments([...TEXT_LEGACY_FIELDS])

    if(!Array.isArray(segments))return fontSourceFailure(node,'getStyledTextSegments','malformed-segment-array')
    const faces=segments.map((seg)=>{
      if(!seg||typeof seg!=='object')return fontSourceFailure(node,'getStyledTextSegments','malformed-face-record')
      const face:Record<string,unknown>={}
      for(const key of ['start','end','fontName','fontWeight']){
        const descriptor=Object.getOwnPropertyDescriptor(seg,key)
        if(!descriptor||!('value'in descriptor))return fontSourceFailure(node,'getStyledTextSegments','unsafe-face-accessor')
        face[key]=descriptor.value
      }
      const issues:AppearanceCaptureIssue[]=[],name=copyAppearanceValue(face.fontName,'',issues)
      if(issues.length||!validFontName(name)||!validFontWeight(face.fontWeight))return fontSourceFailure(node,'getStyledTextSegments','unsafe-or-malformed-face')
      return {start:face.start as number,end:face.end as number,name,weight:face.fontWeight}
    })
    const canonical: FontStyleRange[] = faces.map((face) => ({
      start:face.start,end:face.end,family:face.name.family as string,style:face.name.style as string,
      cssStyle:deriveCssStyle(face.name.style as string),weight:face.weight,postScriptName:null,
    }))

    let legacy:TextLegacyEntry[]
    try {
      const copied=copyTextValue(segments) as AppearanceJsonRecord[]
      legacy=copied.map((seg,i)=>{const value:AppearanceJsonRecord={};for(const key of TEXT_LEGACY_FIELDS){if(!(key in seg))throw Error('missing-legacy-'+key);textValueNotes(key,seg[key]);value[key]=seg[key]};return {start:faces[i].start,end:faces[i].end,value}})
    }catch(error){return textFailure(node,'getStyledTextSegments',error instanceof Error?error.message:'unsafe-legacy-query')}
    const rich: FigmaTextStyleSegment[] = legacy.map((seg,i) => ({
      start: faces[i].start,end:faces[i].end,fontFamily:faces[i].name.family as string,fontStyle:faces[i].name.style as string,fontWeight:faces[i].weight,
      fontSize:seg.value.fontSize as number,lineHeight:serializeLineHeight(seg.value.lineHeight as unknown as LineHeight),letterSpacing:serializeLetterSpacing(seg.value.letterSpacing as unknown as LetterSpacing),textDecoration:seg.value.textDecoration as string,textCase:seg.value.textCase as string,
    }))

    return { canonical, rich, fontNames:faces.map(f=>f.name), legacy }
  } catch (e) {
    if(e instanceof ExportJobError)throw e
    diagnostics.push({
      severity: 'warning',
      code: 'STYLE_RANGE_CAPTURE_FAILED',
      nodeId: node.id,
      nodeName: node.name,
      message:'Legacy text-style projection query failed. Rich text evidence is checked separately.',
      details:{capturePath:`${textBase(node.id)}/legacyQuery`,producerProjectionPath:`/nodes/${appearancePointer(node.id)}/text/styleRanges`},
    })
    return null
  }
}

function readText(node: TextNode, diagnostics: Diagnostic[], font:FontCapture, reader:TextCaptureReader): TextData {
  const n=Object.fromEntries(TEXT_NODE_FIELDS.map(key=>[key,reader.get(key)])) as unknown as Pick<TextNode,TextNodeKey>
  const fontName = font.properties.fontName.status==='captured'?font.properties.fontName.value as unknown as FontName:null
  const fontSize = notMixed(n.fontSize) ? (n.fontSize as number) : null
  const lineHeightRaw = notMixed(n.lineHeight) ? n.lineHeight : null
  const letterSpacingRaw = notMixed(n.letterSpacing) ? n.letterSpacing : null

  let textDecoration: string | null = null
  if (notMixed(n.textDecoration)) textDecoration = n.textDecoration

  let textCase: string | null = null
  if (notMixed(n.textCase)) textCase = String(n.textCase)

  let leadingTrim: 'CAP_HEIGHT' | 'NONE' | null = null
  if (notMixed(n.leadingTrim)) {
    const val = n.leadingTrim
    if (val === 'CAP_HEIGHT' || val === 'NONE') {
      leadingTrim = val
    }
  } else {
    diagnostics.push({
      severity: 'warning',
      code: 'unresolved-text-leading-trim',
      nodeId: node.id,
      nodeName: node.name,
      message: "The text node's Vertical Trim value was mixed or unavailable; leadingTrim was exported as null.",
    })
  }

  const hasMixed =
    font.properties.fontName.status==='mixed' ||
    !notMixed(n.fontSize) ||
    !notMixed(n.lineHeight) ||
    !notMixed(n.letterSpacing)

  if (hasMixed) {
    diagnostics.push({
      severity: 'info',
      code: 'MIXED_TEXT_STYLE_PRESERVED',
      nodeId: node.id,
      nodeName: node.name,
      message:
        'Mixed text styles detected. Text source values are recorded in extensions.figma.textCapture; existing projections remain limited.',
    })
  }

  let lineHeight: TextData['lineHeight'] = null
  if (lineHeightRaw) {
    lineHeight =
      lineHeightRaw.unit === 'AUTO'
        ? { unit: 'AUTO' }
        : { value: (lineHeightRaw as { value: number; unit: string }).value, unit: lineHeightRaw.unit }
  }

  let letterSpacing: TextData['letterSpacing'] = null
  if (letterSpacingRaw) {
    letterSpacing = { value: letterSpacingRaw.value, unit: letterSpacingRaw.unit }
  }

  // Note: styleRanges is NOT populated here.
  // captureTextSegments() is called separately from traverseNodeTree
  // to produce both canonical (text.styleRanges) and rich (ext.textStyleSegments) outputs.

  return {
    characters: reader.characters,
    fontFamily: fontName ? fontName.family : null,
    fontStyle: fontName ? fontName.style : null,
    fontWeight: fontNodeWeight(font),
    fontSize,
    lineHeight,
    letterSpacing,
    textAlignHorizontal: n.textAlignHorizontal,
    textAlignVertical: n.textAlignVertical,
    textAutoResize: n.textAutoResize,
    paragraphSpacing: notMixed(n.paragraphSpacing) ? n.paragraphSpacing : 0,
    textDecoration,
    textCase,
    leadingTrim,
  }
}

// ══════ figma/readFields.ts ══════


const FIELD_RE = /^field:([a-zA-Z]+):(.+)$/
const VALID_TYPES = new Set<string>([
  'text',
  'textarea',
  'image',
  'color',
  'number',
  'date',
  'boolean',
])

interface Marker {
  type: FieldType
  id: string
}

function parseMarker(name: string): Marker | null {
  const m = FIELD_RE.exec(name.trim())
  if (!m) return null
  const type = m[1].toLowerCase()
  const id = m[2].trim()
  if (!VALID_TYPES.has(type) || !id) return null
  return { type: type as FieldType, id }
}

const PROPERTY_MAP: Record<FieldType, string> = {
  text: 'text.characters',
  textarea: 'text.characters',
  number: 'text.characters',
  date: 'text.characters',
  image: 'image.assetId',
  color: 'appearance.fills',
  boolean: 'visible',
}

const TEXT_TYPES = new Set<FieldType>(['text', 'textarea', 'number', 'date'])

function toLabel(id: string): string {
  return id
    .split(/[-_\s]+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
    .join(' ')
}

function buildEditableFields(
  nodes: Record<string, TemplateNode>,
  diagnostics: Diagnostic[],
  decisions?:Map<string,FieldLegacyDecision>,
): EditableField[] {
  const fields: EditableField[] = []
  const seen = new Set<string>()
  const selected=new Map<string,string>();let legacyOrder=0

  for (const node of Object.values(nodes)) {
    if(typeof node.name!=='string')return fieldSourceFailure(node.id)
    const marker = parseMarker(node.name)
    if (!marker) continue
    const order=legacyOrder++;let imageWarning=false

    // Type compatibility check
    if (TEXT_TYPES.has(marker.type) && node.type !== 'TEXT') {
      decisions?.set(node.id,{status:'rejected',reason:'text-layer-required',legacyOrder:order})
      diagnostics.push({
        severity: 'warning',
        code: 'INVALID_FIELD_MARKER',
        nodeId: node.id,
        nodeName: node.name,
        message: `Field type "${marker.type}" requires a TEXT layer but found "${node.type}".`,
      })
      continue
    }

    if (marker.type === 'image') {
      const fills = node.appearance.fills
      const hasImage = fills.some((f) => f.type === 'IMAGE')
      if (!hasImage && node.type !== 'RECTANGLE' && node.type !== 'FRAME') {
        imageWarning=true
        diagnostics.push({
          severity: 'warning',
          code: 'INVALID_FIELD_MARKER',
          nodeId: node.id,
          nodeName: node.name,
          message: `Field type "image" on layer "${node.type}" — expected image fill, RECTANGLE, or FRAME.`,
        })
      }
    }

    if (seen.has(marker.id)) {
      decisions?.set(node.id,{status:'suppressed',reason:'duplicate-source-id',legacyOrder:order,selectedDeclarationId:fieldDeclarationId(selected.get(marker.id)!)})
      diagnostics.push({
        severity: 'warning',
        code: 'DUPLICATE_FIELD_ID',
        nodeId: node.id,
        nodeName: node.name,
        message: `Duplicate field ID "${marker.id}" — only the first occurrence is used.`,
      })
      continue
    }
    seen.add(marker.id)
    selected.set(marker.id,node.id)

    let defaultValue: EditableField['defaultValue'] = null
    if (TEXT_TYPES.has(marker.type) && node.text) {
      defaultValue = node.text.characters
    } else if (marker.type === 'boolean') {
      defaultValue = node.appearance.visible
    }
    // image defaultValue (assetId) is back-filled after asset extraction in buildPackage

    let constraints: EditableField['constraints'] | undefined
    if (marker.type === 'image') {
      const bounds = node.bounds.absolute
      const aspectRatio = bounds && bounds.height > 0
        ? Math.round((bounds.width / bounds.height) * 1000) / 1000
        : null
      const scaleMode = node.image?.scaleMode ?? null
      if (aspectRatio !== null || scaleMode !== null) {
        constraints = {}
        if (aspectRatio !== null) constraints.aspectRatio = aspectRatio
        if (scaleMode !== null) constraints.scaleMode = scaleMode
      }
    }

    decisions?.set(node.id,{status:'emitted',reason:imageWarning?'image-target-warning':'legacy-descriptor-emitted',legacyOrder:order,descriptorIndex:fields.length,descriptorPath:`/editableFields/${fields.length}`})
    fields.push({
      id: marker.id,
      type: marker.type,
      nodeId: node.id,
      property: PROPERTY_MAP[marker.type],
      label: toLabel(marker.id),
      defaultValue,
      ...(constraints !== undefined ? { constraints } : {}),
    })
  }

  return fields
}


// E4c: declaration evidence is observational; active descriptors remain legacy-owned.
interface FieldLegacyDecision {status:'emitted'|'suppressed'|'rejected'|'not-recognized';reason:string;legacyOrder?:number;descriptorIndex?:number;descriptorPath?:string;selectedDeclarationId?:string}
interface FieldDeclaration {declarationId:string;sourceOrder:number;nodeId:string;sourcePath:string;rawName:string;tokens:{type:string|null;id:string|null};parsed:Marker|null;legacy:FieldLegacyDecision;target:AppearanceJsonRecord;default:AppearanceJsonRecord}
interface FieldGroup {sourceId:string;declarationIds:string[];types:FieldType[];emittedDeclarationId:string|null;sourceDefaults:'agree'|'conflict'|'not-evaluated'}
interface FieldCapture {schemaVersion:'figma-field-capture-v1';sourceRootId:string;declarations:FieldDeclaration[];groups:FieldGroup[]}
function fieldDeclarationId(id:string):string{return `/nodes/${appearancePointer(id)}/name`}
function fieldCaptureBase(id:string):string{return `/nodes/${appearancePointer(id)}/extensions/figma/fieldCapture`}
function fieldSourceFailure(id:string,property='name'):never {
 throw new ExportJobError('SOURCE_CAPTURE_FAILED','Could not capture field declarations safely. Check the source and retry.',[{severity:'error',code:'SOURCE_FIELD_CAPTURE_UNAVAILABLE',nodeId:id,nodeName:'',message:'A required field source value is unsafe or unavailable.',details:{sourcePath:property==='name'?geometrySource(id,'name'):null,producerProjectionPath:`/nodes/${appearancePointer(id)}/${property.replace('.', '/')}`,property,captureStatus:'unavailable'}}])
}
function fieldNameTokens(name:string):FieldDeclaration['tokens'] {const body=name.trimStart().slice(6),colon=body.indexOf(':');return colon<0?{type:body||null,id:null}:{type:body.slice(0,colon),id:body.slice(colon+1)}}
function fieldNameReason(name:string):string {const trimmed=name.trim();if(!trimmed.startsWith('field:'))return 'case-sensitive-prefix-not-recognized';const m=FIELD_RE.exec(trimmed);return m&&!VALID_TYPES.has(m[1].toLowerCase())?'unsupported-marker-type':'malformed-marker'}
function fieldTarget(node:TemplateNode,marker:Marker|null,rootId:string):AppearanceJsonRecord {
 const base=`/nodes/${appearancePointer(node.id)}`
 if(!marker)return {kind:'not-applicable',nodePath:base}
 if(TEXT_TYPES.has(marker.type))return {kind:'text-content',nodePath:base,contentPath:node.type==='TEXT'&&node.text?`${base}/text/characters`:null,status:node.type==='TEXT'&&node.text?'recorded':'incompatible-node-type'}
 if(marker.type==='boolean')return {kind:'structural-visibility',nodePath:base,evidencePath:`${base}/appearance/visible`,origin:'producer-projection'}
 const fills=(node.extensions.figma.appearanceCapture as AppearanceCapture).fills
 if(marker.type==='color')return {kind:'fill-paint-candidates',nodePath:base,captureStatus:fills.status,candidates:(fills.entries??[]).filter(e=>e.value.type==='SOLID').map(e=>({sourceIndex:e.sourceIndex,rawPaintPath:`${appearanceBase(node.id)}/fills/entries/${e.sourceIndex}/value`,producerPaintPath:`${base}/appearance/fills/${e.sourceIndex}`})),maskPath:node.mask?`${base}/mask`:null,parentId:node.parentId,maskRelationshipsPath:'/maskRelationships',resolution:'consumer-owned-not-evaluated'}
 const candidates:AppearanceJsonRecord[]=[]
 for(const family of ['fills','strokes'] as const)for(const entry of (node.extensions.figma.appearanceCapture as AppearanceCapture)[family].entries??[])if(entry.value.type==='IMAGE'){
  const path=`${appearanceBase(node.id)}/${family}/entries/${entry.sourceIndex}`;candidates.push({family,sourceIndex:entry.sourceIndex,usageId:path,paintCapturePath:path})
 }
 const first=(fills.entries??[]).find(e=>e.value.type==='IMAGE')
 return {kind:'image-slot-candidates',nodePath:base,imageProjectionPath:node.image?`${base}/image`:null,status:node.image?'existing-image-projection':node.type==='RECTANGLE'||node.type==='FRAME'?'empty-slot':'incompatible-or-missing-image',legacyFirstImageCapturePath:first?`${appearanceBase(node.id)}/fills/entries/${first.sourceIndex}`:null,candidates,resourceCapturePath:`/nodes/${appearancePointer(rootId)}/extensions/figma/resourceCapture`,resourceBytes:'existing-projections-only'}
}
function fieldDefault(node:TemplateNode,marker:Marker|null,legacy:FieldLegacyDecision):AppearanceJsonRecord {
 const base=`/nodes/${appearancePointer(node.id)}`,path=legacy.descriptorIndex===undefined?null:`/editableFields/${legacy.descriptorIndex}/defaultValue`
 if(!marker)return {kind:'not-applicable',evidencePath:null,serializedDefaultPath:null,typedNormalization:null}
 if(TEXT_TYPES.has(marker.type))return {kind:'source-text-display',evidencePath:node.text?`${base}/text/characters`:null,serializedDefaultPath:path,typedNormalization:marker.type==='number'||marker.type==='date'?'consumer-owned-not-evaluated':null}
 if(marker.type==='boolean')return {kind:'producer-visibility',evidencePath:`${base}/appearance/visible`,serializedDefaultPath:path,typedNormalization:null}
 if(marker.type==='color')return {kind:'consumer-color-default',evidencePath:`${appearanceBase(node.id)}/fills`,serializedDefaultPath:path,typedNormalization:'consumer-owned-not-evaluated'}
 return {kind:'image-resource-backfill',evidencePath:node.image?`${base}/image`:null,serializedDefaultPath:path,typedNormalization:'existing-resource-backfill'}
}
function deriveFieldCapture(nodes:Record<string,TemplateNode>,rootId:string,decisions:Map<string,FieldLegacyDecision>):FieldCapture {
 const declarations:FieldDeclaration[]=[],groups=new Map<string,FieldGroup>(),defaultKeys=new Map<string,string>(),unknownDefaults=new Set<string>(),seen=new Set<string>()
 function visit(id:string):void {
  if(seen.has(id)||!nodes[id])throw new ExportJobError('INVALID_SOURCE_CAPTURE','Field declaration hierarchy is invalid. Retry the export.')
  seen.add(id);const node=nodes[id];if(typeof node.name!=='string')return fieldSourceFailure(id)
  if(/^field:/i.test(node.name.trim())){
   const parsed=parseMarker(node.name),legacy=decisions.get(id)??{status:'not-recognized' as const,reason:fieldNameReason(node.name)},declarationId=fieldDeclarationId(id),target=fieldTarget(node,parsed,rootId)
   declarations.push({declarationId,sourceOrder:declarations.length,nodeId:id,sourcePath:geometrySource(id,'name'),rawName:node.name,tokens:fieldNameTokens(node.name),parsed,legacy,target,default:fieldDefault(node,parsed,legacy)})
   if(parsed){let group=groups.get(parsed.id);if(!group){group={sourceId:parsed.id,declarationIds:[],types:[],emittedDeclarationId:null,sourceDefaults:'not-evaluated'};groups.set(parsed.id,group)}
    group.declarationIds.push(declarationId);if(!group.types.includes(parsed.type))group.types.push(parsed.type);if(legacy.status==='emitted')group.emittedDeclarationId=declarationId
    const value=parsed.type==='boolean'?node.appearance.visible:TEXT_TYPES.has(parsed.type)&&node.text?node.text.characters:undefined
    if(parsed.type==='boolean'&&typeof value!=='boolean')return fieldSourceFailure(id,'appearance.visible')
    if(value===undefined)unknownDefaults.add(parsed.id)
    if(value!==undefined){const key=JSON.stringify([parsed.type,value]);if(!defaultKeys.has(parsed.id)){defaultKeys.set(parsed.id,key);group.sourceDefaults='agree'}else if(defaultKeys.get(parsed.id)!==key)group.sourceDefaults='conflict'}
   }
  }
  for(const child of node.children)visit(child)
 }
 visit(rootId)
 return {schemaVersion:'figma-field-capture-v1',sourceRootId:rootId,declarations,groups:[...groups.values()].map(g=>unknownDefaults.has(g.sourceId)||g.types.length!==1?{...g,sourceDefaults:'not-evaluated' as const}:g)}
}
function fieldCaptureDiagnostics(c:FieldCapture,nodes:Record<string,TemplateNode>):Diagnostic[] {
 const diagnostics:Diagnostic[]=[],base=fieldCaptureBase(c.sourceRootId)
 for(const [i,d]of c.declarations.entries()){
  const reasons:string[]=[]
  if(d.legacy.status!=='emitted'||d.legacy.reason==='image-target-warning')reasons.push(d.legacy.reason)
  if(d.target.kind==='fill-paint-candidates'){
   const candidates=d.target.candidates as AppearanceJson[]
   if(d.target.captureStatus!=='captured'||candidates.length!==1)reasons.push('generic-color-target-needs-consumer-resolution')
   if(nodes[d.nodeId].mask?.isMask)reasons.push('color-mask-context-retained-consumer-classification-required')
  }
  if(d.target.kind==='image-slot-candidates'&&d.target.status!=='existing-image-projection')reasons.push('image-target-unresolved-existing-publication-policy-retained')
  if(reasons.length)diagnostics.push({severity:'warning',code:'SOURCE_FIELD_PROJECTION_LIMITATION',nodeId:d.nodeId,nodeName:d.rawName,message:'Field declaration intent is retained separately from the unchanged legacy descriptor projection.',details:{declarationId:d.declarationId,capturePath:`${base}/declarations/${i}`,sourcePath:d.sourcePath,reasons,legacy:d.legacy,target:d.target}})
 }
 for(const [i,g]of c.groups.entries())if(g.declarationIds.length>1)diagnostics.push({severity:g.sourceDefaults==='conflict'||g.types.length>1?'warning':'info',code:'SOURCE_FIELD_DECLARATION_LIMITATION',nodeId:c.sourceRootId,nodeName:nodes[c.sourceRootId].name,message:'Repeated field declarations are retained; SDK marker rediscovery and canonical validation remain consumer-owned.',details:{capturePath:`${base}/groups/${i}`,group:g}})
 return diagnostics
}
function validateFieldCapture(nodes:Record<string,TemplateNode>,rootId:string,fields:EditableField[],phase:'source'|'package'='source'):void {
 const invalid=():never=>{throw new ExportJobError('INVALID_SOURCE_CAPTURE','Field capture evidence is invalid. Retry the export.')}
 try {
  const c=nodes[rootId].extensions.figma.fieldCapture as FieldCapture
  if(!appearanceJsonSafe(c)||!appearanceJsonSafe(fields)||Object.values(nodes).some(n=>n.id!==rootId&&n.extensions.figma.fieldCapture!==undefined))return invalid()
  const decisions=new Map<string,FieldLegacyDecision>(),expected=buildEditableFields(nodes,[],decisions),ledger=deriveFieldCapture(nodes,rootId,decisions)
  if(JSON.stringify(c)!==JSON.stringify(ledger)||fields.length!==expected.length)return invalid()
  for(const [i,field]of expected.entries()){
   if(phase==='package'&&field.type==='image'){
    const ref=nodes[field.nodeId].image?.assetId;if(ref){field.defaultValue=ref;field.assetRef=ref}
   }
   if(JSON.stringify(fields[i])!==JSON.stringify(field))return invalid()
  }
 }catch(_error){return invalid()}
}
function withFieldFailureEvidence(job:ExportJob,error:ExportJobError):ExportJobError {
 if(!job.capture||['SOURCE_CHANGED','CANCELLED','EXPORT_TIMEOUT','STALE_OPERATION'].includes(error.code))return error
 try {
  validateFieldCapture(job.capture.nodes,job.rootNodeId,job.capture.editableFields)
  const c=job.capture.nodes[job.rootNodeId].extensions.figma.fieldCapture as FieldCapture
  if(!c.declarations.length)return error
  return new ExportJobError(error.code,error.message,[...error.diagnostics,{severity:'info',code:'SOURCE_FIELD_DECLARATION_EVIDENCE',nodeId:job.rootNodeId,nodeName:job.capture.name,message:'Validated field declaration evidence is retained for this failed export; no resource bytes are included.',details:{capturePath:fieldCaptureBase(job.rootNodeId),fieldCapture:c}}])
 }catch(_error){return error}
}

// ══════ figma/readMask.ts ══════


function readMask(node: SceneNode): MaskData | undefined {
  if (!('isMask' in node)) return undefined
  const n = node as unknown as { isMask: boolean; maskType: string }
  return {
    isMask: n.isMask,
    maskType: n.maskType ?? 'ALPHA',
  }
}

// ══════ figma/traverseNodeTree.ts ══════


// Node types we capture meaningfully
const KNOWN_TYPES = new Set([
  'FRAME',
  'COMPONENT',
  'INSTANCE',
  'GROUP',
  'RECTANGLE',
  'ELLIPSE',
  'POLYGON',
  'STAR',
  'LINE',
  'TEXT',
  'VECTOR',
  'BOOLEAN_OPERATION',
])

interface TraversalResult {
  nodes: Record<string, TemplateNode>
  diagnostics: Diagnostic[]
  rootFills: readonly Paint[] | null
}

function traverseNodeTree(root: SceneNode): TraversalResult {
  const geometryReader = new GeometryCaptureReader()
  const layoutReader = new LayoutCaptureReader(geometryReader)
  const nodes: Record<string, TemplateNode> = {}
  const diagnostics: Diagnostic[] = []
  let rootFills: readonly Paint[] | null = null

  function visit(
    node: SceneNode,
    parentId: string | null,
    parentAbsBox: Rect | null,
    parentNode: SceneNode | null,
  ): void {
    // Warn about unknown node types but still capture basic info
    if (!KNOWN_TYPES.has(node.type)) {
      diagnostics.push({
        severity: 'info',
        code: 'UNSUPPORTED_NODE_TYPE',
        nodeId: node.id,
        nodeName: node.name,
        message: `Node type "${node.type}" is not fully supported. Basic metadata captured.`,
      })
    }

    // Bounds
    const geometryCapture = geometryReader.capture(node)
    const layoutCapture = layoutReader.capture(node)
    const parentLayoutCapture = parentNode ? layoutReader.capture(parentNode) : null
    const bounds = readBounds(geometryCapture, parentAbsBox)
    if (!bounds.absolute && node.type !== 'LINE') {
      diagnostics.push({
        severity: 'warning',
        code: 'MISSING_BOUNDS',
        nodeId: node.id,
        nodeName: node.name,
        message: 'Could not determine absolute bounds for this node.',
      })
    }

    // Positioning
    // ROOT = the selected root node (parentId is null)
    // FLOW = child inside an auto-layout parent, normal document order
    // ABSOLUTE = free-positioned, overlay, or non-auto-layout child
    let positioning: 'ROOT' | 'FLOW' | 'ABSOLUTE'
    if (parentId === null) {
      positioning = 'ROOT'
    } else if (parentLayoutCapture && layoutValue(parentLayoutCapture,'layoutMode')!==undefined && layoutValue(parentLayoutCapture,'layoutMode')!=='NONE') {
      positioning = layoutValue(layoutCapture,'layoutPositioning') === 'ABSOLUTE' ? 'ABSOLUTE' : 'FLOW'
    } else {
      positioning = 'ABSOLUTE'
    }

    // Child IDs in document order
    const childIds: string[] =
      'children' in node
        ? (node as unknown as ChildrenMixin).children.map((c) => c.id)
        : []

    // extensions.figma — raw Figma properties for debug/Phase 3
    const ext: Record<string, unknown> = { nodeType: node.type, geometryCapture, layoutCapture }
    const rawLayoutKeys:LayoutKey[]=['layoutMode','primaryAxisSizingMode','counterAxisSizingMode','layoutPositioning','constraints','layoutSizingHorizontal','layoutSizingVertical','layoutGrow','layoutAlign','itemSpacing','counterAxisSpacing','clipsContent']
    for(const key of rawLayoutKeys){const value=layoutValue(layoutCapture,key);if(value!==undefined)ext[key]=value}
    for(const key of ['rotation','relativeTransform','minWidth','maxWidth','minHeight','maxHeight'] as const)if(geometryCapture.properties[key].status==='captured')ext[key]=geometryCapture.properties[key].value
    const rn={layoutSizingHorizontal:layoutValue(layoutCapture,'layoutSizingHorizontal') as SizingMode|undefined,layoutSizingVertical:layoutValue(layoutCapture,'layoutSizingVertical') as SizingMode|undefined,layoutGrow:layoutValue(layoutCapture,'layoutGrow') as number|undefined,layoutAlign:layoutValue(layoutCapture,'layoutAlign') as string|undefined}

    // Raw fills for gradient preservation
    const appearanceCapture = captureAppearance(node, diagnostics)
    ext.appearanceCapture = appearanceCapture
    const rawFills = getRawFills(appearanceCapture)
    if (node === root) rootFills = rawFills
    if (rawFills) {
      const hasGradient = rawFills.some(
        (p) =>
          p.type === 'GRADIENT_LINEAR' ||
          p.type === 'GRADIENT_RADIAL' ||
          p.type === 'GRADIENT_ANGULAR' ||
          p.type === 'GRADIENT_DIAMOND',
      )
      if (hasGradient) ext.rawFills = rawFills
    }

    // Build the TemplateNode
    const tNode: TemplateNode = {
      id: node.id,
      name: node.name,
      type: node.type,
      parentId,
      children: childIds,
      bounds,
      positioning,
      layout: readLayout(layoutCapture),
      sizing: readSizing(geometryCapture, layoutCapture, parentLayoutCapture),
      appearance: readAppearance(node, diagnostics, appearanceCapture, layoutCapture),
      extensions: { figma: ext },
    }


    // Mask data
    const maskData = readMask(node)
    if (maskData) {
      tNode.mask = maskData
    }

    // Text payload
    if (node.type === 'TEXT') {
      const fontCapture=captureFontSource(node as TextNode)
      const textReader=new TextCaptureReader(node as TextNode)
      ext.fontCapture=fontCapture
      tNode.text = readText(node as TextNode, diagnostics, fontCapture,textReader)
      if(tNode.text)ext.leadingTrim=tNode.text.leadingTrim
      const captured=textReader.characters.length?captureTextSegments(node as TextNode,diagnostics,textReader.characters):null
      if(textReader.characters.length){
        if(captured&&captured.canonical.length){
          tNode.text.styleRanges=captured.canonical;ext.textStyleSegments=captured.rich;ext.textStyleRangesCaptured=true;fontCapture.rangeFontNames=captured.fontNames
        }else ext.textStyleRangesCaptured=false
      }
      if(fontCapture.properties.hasMissingFont.status==='captured')ext.hasMissingFont=fontCapture.properties.hasMissingFont.value
      finishFontCapture(tNode,fontCapture,diagnostics)
      ext.textCapture=captureFullText(tNode,textReader,captured,diagnostics)
    }

    // Image placeholder — capture hash + scale info for later extraction.
    const fills = rawFills ?? []
    const imageFill = fills.find((p) => p.type === 'IMAGE') as ImagePaint | undefined
    if (imageFill) {
      tNode.image = {
        assetId: null,
        deferred: true,
        hash: imageFill.imageHash ?? null,
        scaleMode: imageFill.scaleMode ?? null,
        imageTransform: ('imageTransform' in imageFill
          ? (imageFill as unknown as { imageTransform: unknown }).imageTransform
          : undefined) ?? null,
      }
    }

    // Vector placeholder — SVG extraction happens in assetRegistry.
    if (node.type === 'VECTOR' || node.type === 'BOOLEAN_OPERATION') {
      tNode.vector = { assetId: null, deferred: true }
    }

    nodes[node.id] = tNode

    // Layout conflict diagnostics with parent/debug context
    if (positioning !== 'ROOT' && parentNode !== null && parentId !== null) {
      const parentLayoutMode = layoutValue(parentLayoutCapture,'layoutMode') as string|undefined ?? null
      const ctx = {
        parentId,
        parentName: parentNode.name,
        parentLayoutMode,
      }

      const rawH = rn.layoutSizingHorizontal ?? null
      const rawV = rn.layoutSizingVertical ?? null
      const nGrow = rn.layoutGrow ?? 0
      const nAlign = rn.layoutAlign ?? null
      const nodeConstraints = layoutValue(layoutCapture,'constraints') as {horizontal:string;vertical:string}|undefined ?? null

      // HUG_FRAME_AS_FIXED — node reports HUG but normalized to FIXED (not in AL context)
      if (rawH === 'HUG' && tNode.sizing.horizontal.mode === 'FIXED') {
        diagnostics.push({
          ...ctx, severity: 'info', code: 'HUG_FRAME_AS_FIXED',
          nodeId: node.id, nodeName: node.name,
          affectedAxis: 'horizontal', rawFigmaValue: 'HUG', normalizedValue: 'FIXED',
          message: 'Node reports HUG horizontal sizing outside auto-layout context; normalized to FIXED.',
        })
      }
      if (rawV === 'HUG' && tNode.sizing.vertical.mode === 'FIXED') {
        diagnostics.push({
          ...ctx, severity: 'info', code: 'HUG_FRAME_AS_FIXED',
          nodeId: node.id, nodeName: node.name,
          affectedAxis: 'vertical', rawFigmaValue: 'HUG', normalizedValue: 'FIXED',
          message: 'Node reports HUG vertical sizing outside auto-layout context; normalized to FIXED.',
        })
      }

      // SIZING_GROW_CONFLICT — layoutGrow > 0 but no FILL axis
      if (
        nGrow > 0 &&
        tNode.sizing.horizontal.mode !== 'FILL' &&
        tNode.sizing.vertical.mode !== 'FILL'
      ) {
        diagnostics.push({
          ...ctx, severity: 'warning', code: 'SIZING_GROW_CONFLICT',
          nodeId: node.id, nodeName: node.name,
          rawFigmaValue: nGrow,
          normalizedValue: `h:${tNode.sizing.horizontal.mode} v:${tNode.sizing.vertical.mode}`,
          message: `layoutGrow=${nGrow} but normalized sizing has no FILL axis.`,
        })
      }

      // SIZING_ALIGN_CONFLICT — STRETCH implies FILL on the counter axis
      if (nAlign === 'STRETCH') {
        if (parentLayoutMode === 'HORIZONTAL' && tNode.sizing.vertical.mode !== 'FILL') {
          diagnostics.push({
            ...ctx, severity: 'warning', code: 'SIZING_ALIGN_CONFLICT',
            nodeId: node.id, nodeName: node.name,
            affectedAxis: 'vertical', rawFigmaValue: 'STRETCH',
            normalizedValue: tNode.sizing.vertical.mode,
            message: 'layoutAlign=STRETCH in HORIZONTAL parent but vertical sizing is not FILL.',
          })
        }
        if (parentLayoutMode === 'VERTICAL' && tNode.sizing.horizontal.mode !== 'FILL') {
          diagnostics.push({
            ...ctx, severity: 'warning', code: 'SIZING_ALIGN_CONFLICT',
            nodeId: node.id, nodeName: node.name,
            affectedAxis: 'horizontal', rawFigmaValue: 'STRETCH',
            normalizedValue: tNode.sizing.horizontal.mode,
            message: 'layoutAlign=STRETCH in VERTICAL parent but horizontal sizing is not FILL.',
          })
        }
      }

      // CONSTRAINT_SIZING_CONFLICT — absolute node: stretch constraint conflicts with FIXED sizing
      if (positioning === 'ABSOLUTE' && nodeConstraints !== null) {
        if (
          (nodeConstraints.horizontal === 'STRETCH' || nodeConstraints.horizontal === 'LEFT_RIGHT') &&
          tNode.sizing.horizontal.mode === 'FIXED'
        ) {
          diagnostics.push({
            ...ctx, severity: 'info', code: 'CONSTRAINT_SIZING_CONFLICT',
            nodeId: node.id, nodeName: node.name,
            affectedAxis: 'horizontal', rawFigmaValue: nodeConstraints.horizontal,
            normalizedValue: 'FIXED',
            message: `Absolute node constraint "${nodeConstraints.horizontal}" implies horizontal stretch but sizing is FIXED; renderer should use constraint-based layout.`,
          })
        }
        if (
          (nodeConstraints.vertical === 'STRETCH' || nodeConstraints.vertical === 'TOP_BOTTOM') &&
          tNode.sizing.vertical.mode === 'FIXED'
        ) {
          diagnostics.push({
            ...ctx, severity: 'info', code: 'CONSTRAINT_SIZING_CONFLICT',
            nodeId: node.id, nodeName: node.name,
            affectedAxis: 'vertical', rawFigmaValue: nodeConstraints.vertical,
            normalizedValue: 'FIXED',
            message: `Absolute node constraint "${nodeConstraints.vertical}" implies vertical stretch but sizing is FIXED; renderer should use constraint-based layout.`,
          })
        }
      }

      // ABSOLUTE_FILL_NO_OPPOSITE_EDGE — guard for stale data where FILL got onto an absolute node
      if (positioning === 'ABSOLUTE') {
        if (rawH === 'FILL') {
          diagnostics.push({
            ...ctx, severity: 'warning', code: 'ABSOLUTE_FILL_NO_OPPOSITE_EDGE',
            nodeId: node.id, nodeName: node.name,
            affectedAxis: 'horizontal', rawFigmaValue: 'FILL',
            normalizedValue: tNode.sizing.horizontal.mode,
            message: 'Absolute node reports FILL horizontal sizing; Figma normally prevents this — verify node integrity.',
          })
        }
        if (rawV === 'FILL') {
          diagnostics.push({
            ...ctx, severity: 'warning', code: 'ABSOLUTE_FILL_NO_OPPOSITE_EDGE',
            nodeId: node.id, nodeName: node.name,
            affectedAxis: 'vertical', rawFigmaValue: 'FILL',
            normalizedValue: tNode.sizing.vertical.mode,
            message: 'Absolute node reports FILL vertical sizing; Figma normally prevents this — verify node integrity.',
          })
        }
      }

      // RELATIVE_BOUNDS_INCONSISTENT — relative bounds don't match absolute/parent delta
      if (bounds.relative && bounds.absolute && parentAbsBox) {
        const expX = Math.round(bounds.absolute.x - parentAbsBox.x)
        const expY = Math.round(bounds.absolute.y - parentAbsBox.y)
        if (Math.abs(bounds.relative.x - expX) > 1 || Math.abs(bounds.relative.y - expY) > 1) {
          diagnostics.push({
            ...ctx, severity: 'warning', code: 'RELATIVE_BOUNDS_INCONSISTENT',
            nodeId: node.id, nodeName: node.name,
            rawFigmaValue: { absX: bounds.absolute.x, absY: bounds.absolute.y, parentX: parentAbsBox.x, parentY: parentAbsBox.y },
            normalizedValue: { relX: bounds.relative.x, relY: bounds.relative.y },
            message: `Relative bounds (${bounds.relative.x}, ${bounds.relative.y}) inconsistent with absolute/parent delta (${expX}, ${expY}).`,
          })
        }
      }
    }

    // Recurse into children
    if ('children' in node) {
      const currentAbsBox = bounds.absolute ?? parentAbsBox
      for (const child of (node as unknown as ChildrenMixin).children) {
        visit(child, node.id, currentAbsBox, node)
      }
    }
  }

  visit(root, null, null, null)
  finishGeometryCapture(nodes, root.id, diagnostics)
  finishLayoutCaptures(nodes, diagnostics)
  return { nodes, diagnostics, rootFills }
}

// ══════ exporters/packageChecker.ts ══════

// Lightweight post-assembly self-check.
// Pushes diagnostics onto pkg.diagnostics in place — no schema library required.
// Designed to catch structural issues that would fail the app's validator.


// Resolve an asset reference against the assets dictionary.
// Tries: exact id match → alias match → prefix-stripped match.
function resolveAssetRef(ref: string, assets: Record<string, Asset>): boolean {
  if (ref in assets) return true
  for (const asset of Object.values(assets)) {
    const a = asset as { aliases?: string[] }
    if (a.aliases && a.aliases.includes(ref)) return true
  }
  // Normalize common prefix forms and re-check
  const stripped = ref.replace(/^asset:\/\//, '').replace(/^asset:image:/, '').replace(/^asset:svg:/, '')
  if (stripped !== ref) {
    if (stripped in assets) return true
    for (const asset of Object.values(assets)) {
      const a = asset as { aliases?: string[] }
      if (a.aliases && a.aliases.includes(stripped)) return true
    }
  }
  return false
}

function checkPackage(pkg: TemplatePackage): void {
  const diag     = pkg.diagnostics
  const nodes    = pkg.nodes
  const allNodeIds  = new Set(Object.keys(nodes))
  const allAssetIds = new Set(Object.keys(pkg.assets))

  // ── Package-level ─────────────────────────────────────────────────────────

  if (!allNodeIds.has(pkg.rootNodeId)) {
    diag.push({
      severity: 'error',
      code: 'ROOT_NODE_MISSING',
      nodeId: pkg.rootNodeId,
      nodeName: '',
      message: `rootNodeId "${pkg.rootNodeId}" is not present in the nodes dictionary.`,
    })
  }

  const { width, height } = pkg.canvas
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    diag.push({
      severity: 'error',
      code: 'INVALID_CANVAS_DIMENSIONS',
      nodeId: pkg.rootNodeId,
      nodeName: '',
      message: `Canvas dimensions are invalid: ${width} × ${height}.`,
    })
  }

  // Root node should be positioned as ROOT
  const rootNode = nodes[pkg.rootNodeId]
  if (rootNode && rootNode.positioning !== 'ROOT' && rootNode.positioning !== 'FLOW') {
    diag.push({
      severity: 'warning',
      code: 'ROOT_NODE_POSITIONING_UNEXPECTED',
      nodeId: pkg.rootNodeId,
      nodeName: rootNode.name,
      message: `Root node has positioning "${rootNode.positioning}"; expected "ROOT".`,
    })
  }

  // ── Per-node ──────────────────────────────────────────────────────────────

  for (const node of Object.values(nodes)) {

    // Child references must resolve
    for (const childId of node.children) {
      if (!allNodeIds.has(childId)) {
        diag.push({
          severity: 'warning',
          code: 'CHILD_NODE_MISSING',
          nodeId: node.id,
          nodeName: node.name,
          message: `Child "${childId}" referenced by "${node.name}" is not in the nodes dictionary.`,
        })
      }
    }

    // Parent/child bidirectional consistency
    if (node.parentId !== null) {
      const parent = nodes[node.parentId]
      if (parent && !parent.children.includes(node.id)) {
        diag.push({
          severity: 'warning',
          code: 'PARENT_CHILD_MISMATCH',
          nodeId: node.id,
          nodeName: node.name,
          message:
            `Node "${node.name}" has parentId "${node.parentId}" but that parent's children list does not include it.`,
        })
      }
    }

    // Image asset reference must resolve if set
    if (node.image?.assetId) {
      if (!allAssetIds.has(node.image.assetId)) {
        diag.push({
          severity: 'warning',
          code: 'ASSET_REF_MISSING',
          nodeId: node.id,
          nodeName: node.name,
          message: `image.assetId "${node.image.assetId}" is not present in the assets dictionary.`,
        })
      } else {
        // Embedded image assets must have a dataUrl
        const asset = pkg.assets[node.image.assetId]
        if (asset && asset.source === 'embedded' && !asset.deferred) {
          const img = asset as { dataUrl?: string }
          if (!img.dataUrl) {
            diag.push({
              severity: 'warning',
              code: 'EMBEDDED_ASSET_MISSING_DATA',
              nodeId: node.id,
              nodeName: node.name,
              message: `Embedded image asset "${node.image.assetId}" has no dataUrl.`,
            })
          }
        }
      }
    }

    // Vector asset reference must resolve if set
    if (node.vector?.assetId) {
      if (!allAssetIds.has(node.vector.assetId)) {
        diag.push({
          severity: 'warning',
          code: 'ASSET_REF_MISSING',
          nodeId: node.id,
          nodeName: node.name,
          message: `vector.assetId "${node.vector.assetId}" is not present in the assets dictionary.`,
        })
      } else {
        // Embedded vector assets must have an svgString
        const asset = pkg.assets[node.vector.assetId]
        if (asset && asset.source === 'embedded' && !asset.deferred) {
          const vec = asset as { svgString?: string }
          if (!vec.svgString) {
            diag.push({
              severity: 'warning',
              code: 'EMBEDDED_ASSET_MISSING_DATA',
              nodeId: node.id,
              nodeName: node.name,
              message: `Embedded vector asset "${node.vector.assetId}" has no svgString.`,
            })
          }
        }
      }
    }
  }

  // ── Mask data ─────────────────────────────────────────────────────────────

  for (const node of Object.values(nodes)) {
    if (!node.mask) continue

    if (node.mask.isMask && node.parentId && !allNodeIds.has(node.parentId)) {
      diag.push({
        severity: 'warning',
        code: 'MASK_PARENT_MISSING',
        nodeId: node.id,
        nodeName: node.name,
        message: `Mask source "${node.name}" has parentId "${node.parentId}" not present in nodes dictionary.`,
      })
    }
  }

  for (const rel of pkg.maskRelationships) {
    if (!allNodeIds.has(rel.maskSourceId)) {
      diag.push({
        severity: 'warning',
        code: 'MASK_SOURCE_MISSING',
        nodeId: rel.maskSourceId,
        nodeName: '',
        message: `Mask relationship references maskSourceId "${rel.maskSourceId}" not in nodes dictionary.`,
      })
    }
    if (!allNodeIds.has(rel.parentId)) {
      diag.push({
        severity: 'warning',
        code: 'MASK_PARENT_MISSING',
        nodeId: rel.parentId,
        nodeName: '',
        message: `Mask relationship references parentId "${rel.parentId}" not in nodes dictionary.`,
      })
    }
    const sourceNode = nodes[rel.maskSourceId]
    if (sourceNode && (!sourceNode.mask || !sourceNode.mask.isMask)) {
      diag.push({
        severity: 'warning',
        code: 'MASK_SOURCE_NOT_MASK',
        nodeId: rel.maskSourceId,
        nodeName: sourceNode.name,
        message: `Mask relationship references "${sourceNode.name}" as mask source but node.mask.isMask is not true.`,
      })
    }
  }

  // ── Editable fields ───────────────────────────────────────────────────────

  const seenFieldIds = new Set<string>()

  for (const field of pkg.editableFields) {

    if (seenFieldIds.has(field.id)) {
      diag.push({
        severity: 'error',
        code: 'DUPLICATE_FIELD_ID',
        nodeId: field.nodeId,
        nodeName: field.id,
        message: `Duplicate editable field ID "${field.id}".`,
      })
    } else {
      seenFieldIds.add(field.id)
    }

    if (!allNodeIds.has(field.nodeId)) {
      diag.push({
        severity: 'error',
        code: 'FIELD_NODE_MISSING',
        nodeId: field.nodeId,
        nodeName: field.id,
        message: `Field "${field.id}" references nodeId "${field.nodeId}" which is not in the nodes dictionary.`,
      })
    }

    // Image fields: verify assetRef (or defaultValue) resolves against assets
    if (field.type === 'image') {
      const ref = field.assetRef
        ?? (typeof field.defaultValue === 'string' ? field.defaultValue : undefined)
      if (ref && !resolveAssetRef(ref, pkg.assets)) {
        diag.push({
          severity: 'warning',
          code: 'IMAGE_FIELD_ASSET_MISSING',
          nodeId: field.nodeId,
          nodeName: field.id,
          assetId: ref,
          message: `Editable image field "${field.id}" references "${ref}", but no matching asset was found.`,
          details: { fieldId: field.id, assetRef: ref },
        })
      }
    }
  }
}

// ══════ exporters/packageExporter.ts ══════

// ═══════════════════════════════════════════════════════════════════════════
// Template Package v1 — plugin export contract (version: PLUGIN_VERSION)
// ═══════════════════════════════════════════════════════════════════════════


// ── Helpers ───────────────────────────────────────────────────────────────────

// E3c: root/page/projection/preview roles are observations, not new canvas authority.
interface BackgroundEntry {sourceIndex:number;status:'captured'|'partial';value:AppearanceJsonRecord;notes:AppearanceCaptureIssue[]}
interface PageBackgroundCapture {role:'figma-page-canvas-context';sourceProperty:'backgrounds';sourcePath:string;status:'captured'|'partial'|'not-exposed'|'unavailable';entries?:BackgroundEntry[];reason?:string}
interface BackgroundNote {reason:string;evidencePaths:string[];projectionPaths:string[]}
interface LegacyBackground {sourceRole:'root-fill'|'page-background'|'none';sourceIndex:number|null;evidencePath:string|null;projectionPath:'/canvas/background';operation:'legacy-first-visible-solid-round-3';value:NormalizedColor|null;notes:BackgroundNote[]}
interface BackgroundCapture {
  schemaVersion:'figma-background-capture-v1'
  source:{rootNodeId:string;pageId:string}
  rootPaints:{role:'template-root-paints';capturePath:string}
  pageBackgrounds:PageBackgroundCapture
  legacyCanvas:LegacyBackground
  zipPreviewPolicy:{role:'zip-source-preview-policy';targetRootId:string;settings:{format:'PNG';constraint:{type:'SCALE';value:1}};alphaInterpretation:'unverified'}
  templateCanvasIntent:{status:'unresolved';reason:'requires-source-led-sdk-authority-migration'}
}
function backgroundBase(id:string):string{return `/nodes/${appearancePointer(id)}/extensions/figma/backgroundCapture`}
function backgroundFailure(root:TemplateNode,pageId:string,reason:string,property='backgrounds'):never {
  const capture:PageBackgroundCapture={role:'figma-page-canvas-context',sourceProperty:'backgrounds',sourcePath:geometrySource(pageId,'backgrounds'),status:'unavailable',reason}
  throw new ExportJobError('SOURCE_CAPTURE_FAILED',`Could not capture page backgrounds. Check the source and retry.`,[{severity:'error',code:'SOURCE_BACKGROUND_CAPTURE_UNAVAILABLE',nodeId:root.id,nodeName:root.name,message:'Could not capture page backgrounds or their legacy projection.',details:{family:'background',property,sourcePath:capture.sourcePath,capturePath:`${backgroundBase(root.id)}/${property==='backgrounds'?'pageBackgrounds':'legacyCanvas'}`,captureStatus:'unavailable',capture}}])
}
function backgroundPaintNotes(value:AppearanceJsonRecord):AppearanceCaptureIssue[] {
  if(typeof value.type!=='string'||!value.type)throw new Error('Paint type is missing')
  const variant=Object.prototype.hasOwnProperty.call(PAINT_CAPTURE_VARIANTS,value.type)?PAINT_CAPTURE_VARIANTS[value.type as Paint['type']]:undefined
  if(!variant)return [{path:'/type',reason:'unrecognized-variant-retained-metadata-only'}]
  if(variant.required.some(k=>!(k in value)))throw new Error('Required paint value missing')
  if(value.type==='SOLID'){
    const color=value.color
    if(!appearanceValueRecord(color)||!['r','g','b'].every(k=>typeof color[k]==='number'&&Number.isFinite(color[k]))||value.opacity!==undefined&&(typeof value.opacity!=='number'||!Number.isFinite(value.opacity))||value.visible!==undefined&&typeof value.visible!=='boolean')throw new Error('Malformed solid paint')
  }
  return Object.keys(value).filter(k=>!variant.fields.includes(k)).map(k=>({path:`/${appearancePointer(k)}`,reason:'unrecognized-field-retained'}))
}
function capturePageBackgrounds(root:TemplateNode,page:PageNode):PageBackgroundCapture {
  const base={role:'figma-page-canvas-context' as const,sourceProperty:'backgrounds' as const,sourcePath:geometrySource(page.id,'backgrounds')}
  let raw:unknown
  try {if(!('backgrounds'in page))return {...base,status:'not-exposed'};raw=page.backgrounds}
  catch(_error){return backgroundFailure(root,page.id,'property-read-failed')}
  try {
    const issues:AppearanceCaptureIssue[]=[],values=copyAppearanceValue(raw,'',issues)
    if(!Array.isArray(values)||issues.length)throw new Error('Unsafe background array')
    const entries:BackgroundEntry[]=values.map((value,sourceIndex)=>{if(!appearanceValueRecord(value))throw new Error('Paint is not a value record');const notes=backgroundPaintNotes(value);return {sourceIndex,status:notes.length?'partial':'captured',value,notes}})
    return {...base,status:entries.some(e=>e.status==='partial')?'partial':'captured',entries}
  }catch(_error){return backgroundFailure(root,page.id,'unsafe-or-malformed-backgrounds')}
}
function backgroundPreviewPolicy(rootId:string):BackgroundCapture['zipPreviewPolicy'] {
  return {role:'zip-source-preview-policy',targetRootId:rootId,settings:{format:'PNG',constraint:{type:'SCALE',value:1}},alphaInterpretation:'unverified'}
}
function legacyBackground(root:TemplateNode,page:PageBackgroundCapture):LegacyBackground {
  const family=(root.extensions.figma.appearanceCapture as AppearanceCapture).fills,rootEntries=family.entries??[],pageEntries=page.entries??[]
  const fromRoot=rootEntries.find(e=>e.value.type==='SOLID'&&e.value.visible!==false),fromPage=pageEntries.find(e=>e.value.type==='SOLID'&&e.value.visible!==false),selected=fromRoot??fromPage
  const sourceRole=fromRoot?'root-fill':fromPage?'page-background':'none',evidencePath=selected?`${fromRoot?`${appearanceBase(root.id)}/fills`:`${backgroundBase(root.id)}/pageBackgrounds`}/entries/${selected.sourceIndex}/value`:null
  const value=selected?normalizeRgba(selected.value.color as unknown as RGB,selected.value.opacity as number|undefined??1):null
  if(!appearanceJsonSafe(value))throw new Error('Legacy background projection is not representable')
  const notes:BackgroundNote[]=[],add=(reason:string,evidencePaths:string[],projectionPaths=['/canvas/background'])=>notes.push({reason,evidencePaths,projectionPaths})
  if(fromRoot)add('root-fill-reused-for-canvas',[evidencePath!],[`/nodes/${appearancePointer(root.id)}/appearance/fills`,'/canvas/background'])
  else if(fromPage)add('page-context-used-as-legacy-canvas',[evidencePath!])
  const active=(fromRoot?rootEntries:pageEntries).filter(e=>e.value.visible!==false)
  if(selected&&active.length>1)add('ordered-paints-collapsed-to-first-visible-solid',[fromRoot?`${appearanceBase(root.id)}/fills`:`${backgroundBase(root.id)}/pageBackgrounds`])
  if(selected&&value){const color=selected.value.color as AppearanceJsonRecord,opacity=selected.value.opacity??1;if(value.r!==color.r||value.g!==color.g||value.b!==color.b||value.a!==opacity)add('legacy-color-or-opacity-rounded',[evidencePath!])}
  if(fromRoot&&root.appearance.opacity!==1)add('root-node-opacity-not-applied-to-legacy-canvas',[`/nodes/${appearancePointer(root.id)}/appearance/opacity`])
  return {sourceRole,sourceIndex:selected?.sourceIndex??null,evidencePath,projectionPath:'/canvas/background',operation:'legacy-first-visible-solid-round-3',value,notes}
}
function captureBackground(root:TemplateNode,page:PageNode,diagnostics:Diagnostic[]):BackgroundCapture {
  const pageBackgrounds=capturePageBackgrounds(root,page)
  let legacyCanvas:LegacyBackground
  try {legacyCanvas=legacyBackground(root,pageBackgrounds)}catch(_error){return backgroundFailure(root,page.id,'legacy-projection-unavailable','legacyCanvas')}
  const capture:BackgroundCapture={schemaVersion:'figma-background-capture-v1',source:{rootNodeId:root.id,pageId:page.id},rootPaints:{role:'template-root-paints',capturePath:`${appearanceBase(root.id)}/fills`},pageBackgrounds,legacyCanvas,zipPreviewPolicy:backgroundPreviewPolicy(root.id),templateCanvasIntent:{status:'unresolved',reason:'requires-source-led-sdk-authority-migration'}}
  if(pageBackgrounds.status==='partial')diagnostics.push({severity:'warning',code:'SOURCE_BACKGROUND_CAPTURE_PARTIAL',nodeId:root.id,nodeName:root.name,message:'Page-background metadata is retained with unrecognized fields or variants; additional resource bytes are not exported.',details:{family:'background',sourcePath:pageBackgrounds.sourcePath,capturePath:`${backgroundBase(root.id)}/pageBackgrounds`,captureStatus:'partial',notes:pageBackgrounds.entries!.filter(e=>e.notes.length).map(e=>({sourceIndex:e.sourceIndex,notes:e.notes}))}})
  if(legacyCanvas.notes.length)diagnostics.push({severity:'warning',code:'SOURCE_BACKGROUND_PROJECTION_LIMITATION',nodeId:root.id,nodeName:root.name,message:'Background roles are retained; the legacy canvas projection may reuse root paints or page context. Transparency is not certified.',details:{family:'background',capturePath:backgroundBase(root.id),producerProjectionPath:'/canvas/background',limitations:legacyCanvas.notes}})
  return capture
}
function readCanvasBackground(root:TemplateNode,diagnostics:Diagnostic[],capture:BackgroundCapture):NormalizedColor|null {
  const fills=getRawFills(root.extensions.figma.appearanceCapture as AppearanceCapture)
  if(fills&&!fills.some(p=>p.type==='SOLID'&&p.visible!==false)&&fills.some(p=>p.visible!==false&&p.type!=='SOLID'))diagnostics.push({severity:'info',code:'CANVAS_BACKGROUND_UNSUPPORTED_FILL',nodeId:root.id,nodeName:root.name,message:'Root frame has non-solid fills; cannot represent as canvas.background. Trying page background. Captured fill metadata is retained in extensions.figma.appearanceCapture.',details:{family:'fills',capturePath:`${appearanceBase(root.id)}/fills`,producerProjectionPath:'/canvas/background'}})
  return capture.legacyCanvas.value
}
function validateBackgroundCapture(nodes:Record<string,TemplateNode>,rootId:string,pageId?:string,background?:NormalizedColor|null):void {
  const invalid=():never=>{throw new ExportJobError('INVALID_SOURCE_CAPTURE','Background capture evidence is invalid. Retry the export.')},same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
  try {
    const root=nodes[rootId],c=root.extensions.figma.backgroundCapture as BackgroundCapture
    if(!appearanceJsonSafe(c)||!same(Object.keys(c),['schemaVersion','source','rootPaints','pageBackgrounds','legacyCanvas','zipPreviewPolicy','templateCanvasIntent'])||c.schemaVersion!=='figma-background-capture-v1')return invalid()
    if(!same(Object.keys(c.source),['rootNodeId','pageId'])||c.source.rootNodeId!==rootId||typeof c.source.pageId!=='string'||!c.source.pageId||pageId!==undefined&&c.source.pageId!==pageId)return invalid()
    if(Object.values(nodes).some(n=>n.id!==rootId&&n.extensions.figma.backgroundCapture!==undefined)||!same(c.rootPaints,{role:'template-root-paints',capturePath:`${appearanceBase(rootId)}/fills`}))return invalid()
    const p=c.pageBackgrounds,base={role:'figma-page-canvas-context',sourceProperty:'backgrounds',sourcePath:geometrySource(c.source.pageId,'backgrounds')}
    if(p.status==='not-exposed'){if(!same(p,{...base,status:'not-exposed'}))return invalid()}
    else {
      if(!['captured','partial'].includes(p.status)||!Array.isArray(p.entries))return invalid()
      const entries=p.entries.map((entry,i)=>{if(!appearanceValueRecord(entry.value))throw new Error('Invalid background entry');const notes=backgroundPaintNotes(entry.value),expected={sourceIndex:i,status:notes.length?'partial':'captured',value:entry.value,notes};if(!same(entry,expected))throw new Error('Invalid background index/status/notes');return expected})
      if(!same(p,{...base,status:entries.some(e=>e.status==='partial')?'partial':'captured',entries}))return invalid()
    }
    if(!same(c.legacyCanvas,legacyBackground(root,p))||background!==undefined&&!same(background,c.legacyCanvas.value)||!same(c.zipPreviewPolicy,backgroundPreviewPolicy(rootId))||!same(c.templateCanvasIntent,{status:'unresolved',reason:'requires-source-led-sdk-authority-migration'}))return invalid()
  }catch(error){if(error instanceof ExportJobError)throw error;return invalid()}
}

// ── Color token helpers ───────────────────────────────────────────────────────

function r3pkg(v: number): number {
  return Math.round(v * 1000) / 1000
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function namedColorToken(hex: string, usedIndex: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  const brightness = (r * 299 + g * 587 + b * 114) / 1000
  const maxC = Math.max(r, g, b)
  const minC = Math.min(r, g, b)
  const saturation = maxC === 0 ? 0 : (maxC - minC) / maxC

  if (brightness > 220 && saturation < 0.15) return 'color-white'
  if (brightness < 40) return 'color-black'
  if (saturation < 0.12) return brightness > 150 ? 'color-white' : 'color-black'
  if (r > g && r > b) return 'color-primary'
  if (g > r && g > b) return 'color-accent'
  if (b > r && b > g) return 'color-accent'
  return `color-${usedIndex + 1}`
}

function buildColorTokens(nodes: Record<string, TemplateNode>): Record<string, ColorToken> {
  const colorMap = new Map<string, { rgba: { r: number; g: number; b: number; a: number }; usedBy: Set<string> }>()

  for (const node of Object.values(nodes)) {
    const allPaints = [...node.appearance.fills, ...node.appearance.strokes]
    for (const paint of allPaints) {
      if (paint.type === 'SOLID' && paint.color && paint.visible !== false) {
        const hex = rgbToHex(paint.color.r, paint.color.g, paint.color.b)
        const existing = colorMap.get(hex)
        if (existing) {
          existing.usedBy.add(node.id)
        } else {
          colorMap.set(hex, {
            rgba: { r: r3pkg(paint.color.r), g: r3pkg(paint.color.g), b: r3pkg(paint.color.b), a: r3pkg(paint.color.a ?? 1) },
            usedBy: new Set([node.id]),
          })
        }
      }
    }
  }

  const usedNames = new Set<string>()
  const result: Record<string, ColorToken> = {}
  let tokenIndex = 0

  for (const [hex, data] of colorMap) {
    let name = namedColorToken(hex, tokenIndex)
    if (usedNames.has(name)) {
      let n = 2
      while (usedNames.has(`${name}-${n}`)) n++
      name = `${name}-${n}`
    }
    usedNames.add(name)
    result[name] = {
      value: hex,
      rgba: data.rgba,
      usedBy: [...data.usedBy].sort(),
    }
    tokenIndex++
  }

  return result
}

// ── Mask relationship derivation ─────────────────────────────────────────────

function buildMaskRelationships(nodes: Record<string, TemplateNode>): DerivedMaskRelationship[] {
  const relationships: DerivedMaskRelationship[] = []

  for (const node of Object.values(nodes)) {
    if (node.children.length === 0) continue
    const children = node.children
    for (let i = 0; i < children.length; i++) {
      const child = nodes[children[i]]
      if (!child || !child.mask || !child.mask.isMask) continue
      const affected: string[] = []
      for (let j = i + 1; j < children.length; j++) {
        affected.push(children[j])
      }
      relationships.push({
        maskSourceId: child.id,
        affectedSiblingIds: affected,
        parentId: node.id,
        scopeTerminationReason: 'end_of_siblings',
      })
    }
  }

  return relationships
}

// ── Font requirements derivation ─────────────────────────────────────────────

function fontFaceKey(family:string,style:string):string{return JSON.stringify([family,style])}
function fontRequirementsEvidence(nodes:Record<string,TemplateNode>,requirements:FontRequirement[],faces:Set<string>):FontRequirementsCapture {
  const checked=new Map<string,{family:string;style:string;available:boolean}>(),usages=new Map<string,string[]>()
  for(const n of Object.values(nodes))for(const [i,d] of ((n.extensions.figma.fontCapture as FontCapture|undefined)?.weightDecisions??[]).entries()){
    const id=fontReqId(d.family,d.style,d.weight),paths=usages.get(id)??[];paths.push(`${fontBase(n.id)}/weightDecisions/${i}`);usages.set(id,paths)
  }
  for(const r of requirements)checked.set(fontFaceKey(r.family,r.style),{family:r.family,style:r.style,available:faces.has(fontFaceKey(r.family,r.style))})
  return {schemaVersion:'figma-font-requirements-capture-v1',availability:{status:'captured',method:'figma.listAvailableFontsAsync',scope:'family-style-presence-only',checkedFaces:[...checked.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,v])=>v)},requirements:requirements.map(r=>({requirementId:r.id,usagePaths:(usages.get(r.id)??[]).sort()}))}
}
function buildFontRequirements(nodes:Record<string,TemplateNode>,editableFields:EditableField[],availableFontFaces:Set<string>,diagnostics:Diagnostic[]):FontRequirement[] {
  const editable=new Set(editableFields.filter(f=>['text','textarea','number','date'].includes(f.type)).map(f=>f.nodeId))
  const map=new Map<string,{tuple:string;family:string;style:string;weight:number;inferred:boolean;nodeIds:Set<string>;characters:Set<string>}>()
  for(const node of Object.values(nodes)){
    if(!node.text)continue
    const c=node.extensions.figma.fontCapture as FontCapture
    for(const d of c.weightDecisions){
      const id=fontReqId(d.family,d.style,d.weight),tuple=JSON.stringify([d.family,d.style,d.cssStyle,d.weight])
      let entry=map.get(id)
      if(entry&&entry.tuple!==tuple)throw new ExportJobError('FONT_REQUIREMENT_IDENTITY_CONFLICT','Distinct font requests share an identity. No package was published.')
      if(!entry){entry={tuple,family:d.family,style:d.style,weight:d.weight,inferred:false,nodeIds:new Set(),characters:new Set()};map.set(id,entry)}
      entry.inferred ||= d.origin==='style-name-inference'||d.origin==='default-400'
      entry.nodeIds.add(node.id);for(const char of node.text.characters.slice(d.start,d.end))entry.characters.add(char)
    }
  }
  const requirements:FontRequirement[]=[...map].map(([id,e])=>{const usedBy=[...e.nodeIds].sort();return {id,family:e.family,style:e.style,cssStyle:deriveCssStyle(e.style),weight:e.weight,postScriptName:null,usedBy,characters:[...e.characters].sort().join(''),editable:usedBy.some(n=>editable.has(n)),mixedStyle:usedBy.some(n=>(nodes[n].text?.styleRanges?.length??0)>1),source:e.inferred?'figma-inferred' as const:'figma' as const,availableInFigma:availableFontFaces.has(fontFaceKey(e.family,e.style))}}).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
  for(const r of requirements)if(!r.availableInFigma)diagnostics.push({severity:'warning',code:'SOURCE_FONT_NOT_AVAILABLE',nodeId:r.usedBy[0]??null,nodeName:nodes[r.usedBy[0]]?.name??null,message:`Figma's available-font list does not contain ${r.family} / ${r.style}. Font bytes are not included.`,details:{requirementId:r.id,producerProjectionPath:'/fontRequirements',availabilityScope:'family-style-presence-only',availableInFigma:false}})
  return requirements
}
function fontAvailabilityFailure(reason:string):never {
  throw new ExportJobError('FONT_AVAILABILITY_FAILED','Could not check font availability in Figma. Retry the export.',[{severity:'error',code:'SOURCE_FONT_AVAILABILITY_UNAVAILABLE',nodeId:'',nodeName:'',message:'Font availability could not be checked; no missing-face claim or package was published.',details:{method:'figma.listAvailableFontsAsync',status:'unavailable',availability:'unknown',reason,producerProjectionPath:'/fontRequirements'}}])
}
async function getAvailableFontFaces(assertCurrent:AssertExportJobCurrent):Promise<Set<string>> {
  assertCurrent()
  try {
    const fonts=await awaitCurrentExport(assertCurrent,()=>figma.listAvailableFontsAsync());assertCurrent()
    // Detach only declared Font.fontName records; do not serialize host objects or installed inventory.
    if(!Array.isArray(fonts))return fontAvailabilityFailure('malformed-font-list')
    const faces=new Set<string>()
    for(let i=0;i<fonts.length;i++){
      const descriptor=Object.getOwnPropertyDescriptor(fonts,String(i)),item=descriptor&&'value'in descriptor?descriptor.value:undefined
      if(!item||typeof item!=='object')return fontAvailabilityFailure('malformed-font-entry')
      const field=Object.getOwnPropertyDescriptor(item,'fontName')
      if(!field||!('value'in field))return fontAvailabilityFailure('unsafe-font-name')
      const issues:AppearanceCaptureIssue[]=[],name=copyAppearanceValue(field.value,'',issues)
      if(issues.length||!validFontName(name))return fontAvailabilityFailure('malformed-font-name')
      faces.add(fontFaceKey(name.family as string,name.style as string))
    }
    return faces
  }catch(error){if(error instanceof ExportJobError)throw error;return fontAvailabilityFailure('font-enumeration-failed')}
}
function validateFontRequirementsCapture(pkg:TemplatePackage):void {
  const invalid=():never=>{throw new ExportJobError('INVALID_SOURCE_CAPTURE','Font requirements evidence is invalid. Retry the export.')}
  try {
    validateFontCaptures(pkg.nodes)
    const c=pkg.nodes[pkg.rootNodeId].extensions.figma.fontRequirementsCapture as FontRequirementsCapture
    if(!appearanceJsonSafe(c)||c.schemaVersion!=='figma-font-requirements-capture-v1'||Object.values(pkg.nodes).some(n=>n.id!==pkg.rootNodeId&&n.extensions.figma.fontRequirementsCapture!==undefined)||!Array.isArray(c.availability.checkedFaces))return invalid()
    const faces=new Set<string>(),keys=new Set<string>()
    for(const f of c.availability.checkedFaces){if(!validFontName(f)||typeof f.available!=='boolean'||keys.has(fontFaceKey(f.family,f.style)))return invalid();keys.add(fontFaceKey(f.family,f.style));if(f.available)faces.add(fontFaceKey(f.family,f.style))}
    const req=buildFontRequirements(pkg.nodes,pkg.editableFields,faces,[])
    if(JSON.stringify(req)!==JSON.stringify(pkg.fontRequirements)||JSON.stringify(c)!==JSON.stringify(fontRequirementsEvidence(pkg.nodes,req,faces)))return invalid()
  }catch(_error){return invalid()}
}

// ── Main entry point ──────────────────────────────────────────────────────────

async function buildPackage(root: SceneNode, job: ExportJob): Promise<TemplatePackage> {
  const assertCurrent = () => ensureCurrentJob(job)
  assertCurrent()
  const capture = clonePreparedSource(job)
  assertExportLayoutSupported(capture.nodes)
  const now = job.exportedAt
  const {nodes,diagnostics,editableFields} = capture
  const assets = await extractAllAssets(nodes, diagnostics, assertCurrent, root.id)
  assertCurrent()
  const background = capture.background
  diagnostics.push(...capture.backgroundDiagnostics)

  // E1B: font requirements
  const availableFaces = await getAvailableFontFaces(assertCurrent)
  assertCurrent()
  const fontRequirements = buildFontRequirements(nodes, editableFields, availableFaces, diagnostics)
  nodes[capture.rootNodeId].extensions.figma.fontRequirementsCapture=fontRequirementsEvidence(nodes,fontRequirements,availableFaces)

  // Back-fill image field defaultValues and assetRef with resolved asset IDs
  for (const field of editableFields) {
    if (field.type === 'image' && field.defaultValue === null) {
      const node = nodes[field.nodeId]
      if (node && node.image && node.image.assetId) {
        const assetId = node.image.assetId
        field.defaultValue = assetId
        field.assetRef = assetId
      }
    }
  }

  // Derive mask relationships from node tree
  const maskRelationships = buildMaskRelationships(nodes)

  const renderHints = {
    preferredMode: 'bounds-first',
    layoutBehavior: 'use-layout-for-editing',
    boundsBehavior: 'source-of-truth-for-initial-render',
    absolutePositioning: 'preserve',
    clipBehavior: 'figma-compatible',
    assetBehavior: 'render-from-assets-manifest',
    textBehavior: 'use-exported-text-bounds-and-style',
  }

  const tokens = { colors: buildColorTokens(nodes) }

  const pkg: TemplatePackage = {
    schemaVersion: '1.0',
    packageId: makePackageId(root.id),
    name: capture.name,
    source: {
      type: 'figma',
      rootNodeId: root.id,
      exportedAt: now,
      pluginVersion: PLUGIN_VERSION,
      packageContract: 'template-package-v1',
    },
    canvas: {
      width: capture.width,
      height: capture.height,
      background,
      coordinateSpace: 'figma',
    },
    rootNodeId: root.id,
    nodes,
    editableFields,
    assets,
    renderHints,
    tokens,
    fontRequirements,
    maskRelationships,
    motion: {
      raw: {},
      format: 'figma-motion-v1',
      linking: {
        matchedNodeIds: [],
        missingNodeIds: [],
        extraPackageNodeIds: [],
        status: 'unchecked',
      },
    },
    diagnostics,
  }

  validateAssembledPackage(pkg,capture.pageId)
  return pkg
}

// Mutable package validation stays complete and independent of source preparation.
function validateAssembledPackage(pkg:TemplatePackage,pageId:string):void {
  for (const node of Object.values(pkg.nodes)) validateAppearanceCapture(node.extensions.figma.appearanceCapture, node.id)
  validateGeometryCaptures(pkg.nodes, pkg.rootNodeId, pkg.canvas)
  validateLayoutCaptures(pkg.nodes,pkg.rootNodeId)
  validateBackgroundCapture(pkg.nodes,pkg.rootNodeId,pageId,pkg.canvas.background)
  assertExportLayoutSupported(pkg.nodes)
  validateResourceCapture(pkg)
  validateFieldCapture(pkg.nodes,pkg.rootNodeId,pkg.editableFields,'package')
  validateFontRequirementsCapture(pkg)
  validateTextCaptures(pkg.nodes)
  checkPackage(pkg)
  const errors = pkg.diagnostics.filter(d => d.severity === 'error')
  if (errors.length) throw new ExportJobError('INVALID_PACKAGE', errors[0].message, errors)
}

// ══════ src/code.ts ══════

// Plugin controller — thin wiring layer.
// All export/traversal logic lives in the imported modules.

// ── Types ─────────────────────────────────────────────────────────────────────

type Params = Record<string, never>
interface FrameInputDraftV1 {
  version: 1
  motionJson: string
  mcpLink: string
  updatedAt: number
}

type RunMsg =
  | { type: 'action'; id: string; params?: { mcpPaste?: string; motionJson?: string }; operationId: string; rootNodeId: string; inputRevision: number }
  | { type: 'cancel-export'; operationId: string }
  | { type: 'resize'; height: number }
  | { type: 'save-frame-input-draft'; frameId: string; motionJson: string; mcpLink: string }
  | { type: 'load-frame-input-draft'; frameId: string; inputRevision?: number }

interface ZipFileEntry {
  path: string
  b64: string | null   // base64-encoded bytes for binary files
  text: string | null  // raw text for JSON/SVG files
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TOOL_ID = '1792e81c-119a-4bb8-8e90-c9faeeac881a'
const DISPLAY_NAME = 'Template package exporter'
const VALID_ROOT_TYPES = new Set<string>(['FRAME', 'COMPONENT', 'INSTANCE'])

let isExecuting = false
let activeExportJob: ExportJob | null = null
const recentOperationIds = new Set<string>()

// ── Draft persistence via clientStorage ──────────────────────────────────────

function draftStorageKey(frameId: string): string {
  let docKey: string
  try {
    docKey = figma.fileKey ?? figma.root.id
  } catch (_e) {
    docKey = figma.root.id
  }
  return `figma-exporter:frame-input:v1:${docKey}:${frameId}`
}

async function saveDraft(frameId: string, motionJson: string, mcpLink: string): Promise<void> {
  const draft: FrameInputDraftV1 = {
    version: 1,
    motionJson,
    mcpLink,
    updatedAt: Date.now(),
  }
  await figma.clientStorage.setAsync(draftStorageKey(frameId), draft)
}

async function loadDraft(frameId: string): Promise<FrameInputDraftV1 | null> {
  try {
    const raw = await figma.clientStorage.getAsync(draftStorageKey(frameId))
    if (raw && typeof raw === 'object' && raw.version === 1) return raw as FrameInputDraftV1
  } catch (_e) { /* ignore */ }
  return null
}

async function loadAndSendDraft(frameId: string, inputRevision?: number): Promise<void> {
  const draft = await loadDraft(frameId)
  figma.ui.postMessage({
    type: 'frame-input-draft-loaded',
    frameId,
    inputRevision,
    draft,
  })
}

function isValidRoot(node: SceneNode): boolean {
  return VALID_ROOT_TYPES.has(node.type)
}

function singleSelectedTarget(): SceneNode | null {
  const sel = figma.currentPage.selection
  return sel.length === 1 ? (sel[0] ?? null) : null
}

function uniqueSceneNodes(nodes: readonly SceneNode[]): SceneNode[] {
  return [...new Set(nodes)].filter((n) => !n.removed)
}

function attachRelaunch(nodes: readonly SceneNode[]): void {
  const unique = uniqueSceneNodes(nodes)
  if (unique.length > 0) {
    for (const n of unique) n.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME })
  } else {
    figma.root.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME })
  }
}

function getDescendantCount(node: SceneNode): number {
  if (!('children' in node)) return 0
  let count = 0
  for (const child of (node as unknown as ChildrenMixin).children) {
    count += 1 + getDescendantCount(child)
  }
  return count
}

function getNodeDimension(node: SceneNode, dim: 'width' | 'height'): number {
  return dim in node
    ? Math.round((node as unknown as Record<string, number>)[dim])
    : 0
}

// ── Selection info ────────────────────────────────────────────────────────────

function sendSelectionInfo(): void {
  const sel = figma.currentPage.selection
  if (sel.length !== 1) {
    figma.ui.postMessage({ type: 'frame-info', valid: false })
    return
  }
  const node = sel[0]
  if (!node || !isValidRoot(node)) {
    figma.ui.postMessage({
      type: 'frame-info',
      valid: false,
      invalidType: node ? node.type : null,
    })
    return
  }
  figma.ui.postMessage({
    type: 'frame-info',
    valid: true,
    name: node.name,
    nodeId: node.id,
    width: getNodeDimension(node, 'width'),
    height: getNodeDimension(node, 'height'),
    nodeType: node.type,
    descendantCount: getDescendantCount(node),
  })
}

// ── Action: JSON export ───────────────────────────────────────────────────────

function evaluateEnabled(selection: readonly SceneNode[]): boolean {
  return selection.length === 1 && isValidRoot(selection[0])
}

function actionTarget(): SceneNode | null {
  try {
    const t = singleSelectedTarget()
    return t !== null && !t.removed && evaluateEnabled([t]) ? t : null
  } catch (_e) { return null }
}

async function generate(target: SceneNode, job: ExportJob): Promise<void> {
  const pkg = await buildPackage(target, job)
  ensureCurrentJob(job)
  const assetValues = Object.values(pkg.assets)
  publishExport(job, {
    type: 'export-result',
    rootNodeId: target.id,
    frameName: pkg.name,
    packageJson: JSON.stringify(pkg, null, 2),
    motionJson: '{}',
    diagnostics: pkg.diagnostics,
    summary: {
      name: pkg.name,
      width: pkg.canvas.width,
      height: pkg.canvas.height,
      editableFieldCount: pkg.editableFields.length,
      embeddedImages: assetValues.filter((a) => a.type === 'image' && !a.deferred).length,
      embeddedVectors: assetValues.filter((a) => a.type === 'svg' && !a.deferred).length,
      hasMotion: Object.keys(pkg.motion.raw).length > 0,
      fontRequirementCount: ((pkg as unknown as Record<string, unknown[]>).fontRequirements ?? []).length,
      unavailableFontCount: ((pkg as unknown as Record<string, unknown[]>).fontRequirements ?? []).filter((f: unknown) => !(f as Record<string, boolean>).availableInFigma).length,
    },
  })
}

// ── MCP link parsing ─────────────────────────────────────────────────────────

interface McpData {
  version: number
  type: string
  source: string
  purpose: string
  url: string
  fileKey: string | null
  nodeIdFromUrl: string | null
  nodeId: string | null
  hasNodeId: boolean
}

function parseMcpPaste(text: string): McpData | null {
  const trimmed = (text || '').trim()
  if (!trimmed) return null
  const urlMatch = /https?:\/\/(?:www\.)?figma\.com\/design\/([^\s/]+)[^\s]*/i.exec(trimmed)
  if (!urlMatch) return null
  const url = urlMatch[0].replace(/[.,;!?)\]>]+$/, '')
  const fileKey = urlMatch[1] || null
  const nodeIdMatch = /[?&]node-id=([0-9]+-[0-9]+)/.exec(url)
  const nodeIdFromUrl = nodeIdMatch ? nodeIdMatch[1] : null
  const nodeId = nodeIdFromUrl ? nodeIdFromUrl.replace('-', ':') : null
  return {
    version: 1,
    type: 'figma-dev-mode-mcp-link',
    source: 'manual-paste',
    purpose: 'template-tool-enrichment',
    url,
    fileKey,
    nodeIdFromUrl,
    nodeId,
    hasNodeId: nodeIdFromUrl !== null,
  }
}

// ── Action: ZIP export ────────────────────────────────────────────────────────

function dataUrlToBase64Parts(dataUrl: string): { b64: string; mimeType: string } | null {
  const m = /^data:([^;]+);base64,(.+)$/.exec(dataUrl)
  if (!m) return null
  return { b64: m[2], mimeType: m[1] }
}

function mimeTypeToExt(mime: string): string {
  if (mime === 'image/png')  return 'png'
  if (mime === 'image/jpeg') return 'jpg'
  if (mime === 'image/gif')  return 'gif'
  if (mime === 'image/webp') return 'webp'
  return 'bin'
}

function makeReadableSlug(index: number, nodeName: string): string {
  const safe = nodeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24)
  const num = String(index + 1).padStart(3, '0')
  return safe ? `asset_${safe}_${num}` : `asset_${num}`
}

// Parse SVG viewBox string → { width, height } in logical units.
function parseSvgViewBox(viewBox: string | null): { width: number; height: number } | null {
  if (!viewBox) return null
  const parts = viewBox.trim().split(/[\s,]+/)
  if (parts.length < 4) return null
  const w = parseFloat(parts[2])
  const h = parseFloat(parts[3])
  if (!isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) return null
  return { width: Math.round(w), height: Math.round(h) }
}

// Rewrite diagnostics that describe assets as "embedded" to use ZIP-specific "externalized" wording.
function rewriteZipDiagnostic(
  d: Diagnostic,
  assetIdToSlug: Map<string, string>,
  assetIdToBytes: Map<string, number>,
): Diagnostic {
  const assetIdRe = /(asset:[a-z]+:[a-f0-9]+)/
  const m = assetIdRe.exec(d.message)
  const origId = m ? m[1] : null
  const slug = origId ? (assetIdToSlug.get(origId) ?? null) : null

  if (!slug) return d

  const bytes = origId ? (assetIdToBytes.get(origId) ?? 0) : 0
  const kb = Math.round(bytes / 1024)

  if (d.code === 'IMAGE_ASSET_EMBEDDED') {
    const mimeMatch = /\(([^,)]+),/.exec(d.message)
    const mime = mimeMatch ? mimeMatch[1] : 'image'
    return { ...d, code: 'IMAGE_ASSET_EXTERNALIZED', message: `Externalized image ${slug} (${mime}, ${kb} KB).` }
  }
  if (d.code === 'LARGE_EMBEDDED_ASSET') {
    return { ...d, code: 'LARGE_EXTERNAL_ASSET', message: `Large external asset ${slug} (${kb} KB).` }
  }
  if (d.code === 'SVG_ASSET_EMBEDDED') {
    const charsMatch = /\((\d+) chars\)/.exec(d.message)
    const chars = charsMatch ? charsMatch[1] : String(bytes)
    return { ...d, code: 'SVG_ASSET_EXTERNALIZED', message: `Externalized SVG ${slug} (${chars} chars).` }
  }
  if (d.code === 'ASSET_DEDUPED') {
    return { ...d, message: d.message.replace(`existing asset ${origId}`, `externalized asset ${slug}`) }
  }
  return d
}

function resourceSerializationFailure(assetId: string): ExportJobError {
  return new ExportJobError('RESOURCE_SERIALIZATION_FAILED', 'Could not serialize all required resource bytes. Retry the export.', [
    {severity:'error',code:'RESOURCE_SERIALIZATION_FAILED',nodeId:'',nodeName:'',assetId,message:'Required resource serialization failed.',details:{assetId}}])
}
function validateSerializedResources(pkg: TemplatePackage, external: TemplatePackage, manifest: Array<Record<string,unknown>>, files: ZipFileEntry[]): void {
  try {
    for(const id of Object.keys(pkg.nodes))for(const key of ['fontCapture','fontRequirementsCapture','textCapture','fieldCapture'])if(JSON.stringify(external.nodes[id]?.extensions.figma[key])!==JSON.stringify(pkg.nodes[id].extensions.figma[key]))throw new Error('Font evidence differs')
    if(JSON.stringify(external.fontRequirements)!==JSON.stringify(pkg.fontRequirements))throw new Error('Font requirements differ')
    if(JSON.stringify(external.nodes[external.rootNodeId]?.extensions.figma.backgroundCapture)!==JSON.stringify(pkg.nodes[pkg.rootNodeId].extensions.figma.backgroundCapture))throw new Error('Background evidence differs')
    for(const id of Object.keys(pkg.nodes))if(JSON.stringify(external.nodes[id]?.extensions.figma.layoutCapture)!==JSON.stringify(pkg.nodes[id].extensions.figma.layoutCapture))throw new Error('Layout evidence differs')
    for(const id of Object.keys(pkg.nodes))if(JSON.stringify(external.nodes[id]?.extensions.figma.geometryCapture)!==JSON.stringify(pkg.nodes[id].extensions.figma.geometryCapture))throw new Error('Geometry evidence differs')
    if(JSON.stringify(external.nodes[external.rootNodeId]?.extensions.figma.resourceCapture)!==JSON.stringify(pkg.nodes[pkg.rootNodeId].extensions.figma.resourceCapture))throw new Error('Resource evidence differs')
    const entries=Object.entries(pkg.assets),paths=new Set<string>()
    if(manifest.length!==entries.length || files.filter(f=>f.path.startsWith('assets/')).length!==entries.length)throw new Error('Resource count')
    for(let i=0;i<entries.length;i++) {
      const [id,asset]=entries[i],entry=manifest[i],ta=external.assets[id] as unknown as Record<string,unknown>
      if(!entry || typeof entry.path!=='string' || paths.has(entry.path) || !entry.path.startsWith('assets/') || entry.path.includes('..') || !ta || ta.id!==id || ta.path!==entry.path || ta.src!==`asset://${entry.id}` || ta.source!=='external' || ta.dataUrl!==undefined || ta.svgString!==undefined || entry.byteSize!==(asset as ImageAsset).byteSize || entry.mimeType!==(asset as ImageAsset).mimeType || JSON.stringify(entry.aliases)!==JSON.stringify(Array.from(new Set([id,...((asset as ImageAsset).aliases||[])]))))throw new Error('Resource manifest')
      paths.add(entry.path)
      const matches=files.filter(f=>f.path===entry.path)
      if(matches.length!==1)throw new Error('Resource member')
      const file=matches[0]
      const bytes=file.text!==null && file.text!==undefined?resourceUtf8Encode(file.text):resourceBase64Decode(file.b64!)
      if(!resourceBytesEqual(bytes,resourcePayload(asset)))throw new Error('Resource bytes')
    }
    const serialized=files.filter(f=>f.path==='assets.json')
    if(serialized.length && (serialized.length!==1 || serialized[0].text!==JSON.stringify({version:1,assets:manifest},null,2)))throw new Error('Serialized manifest')
  }catch(_error){throw resourceSerializationFailure('resource-table')}
}

async function generateZip(target: SceneNode, mcpPaste: string | null, motionJson: string | null, job: ExportJob): Promise<void> {
  const assertCurrent = () => ensureCurrentJob(job)
  const pkg = await buildPackage(target, job)
  assertCurrent()
  const files: ZipFileEntry[] = []
  const warnings: string[] = []
  const assetsManifest: Array<Record<string, unknown>> = []

  // Deep-clone the package for ZIP-specific modifications
  const templatePkg = JSON.parse(JSON.stringify(pkg)) as TemplatePackage
  const templateAssets = templatePkg.assets as unknown as Record<string, Record<string, unknown>>

  // Mark the export mode in source metadata
  ;(templatePkg.source as unknown as Record<string, unknown>)['exportMode'] = 'zip-external-assets'

  // Tracking for diagnostic rewriting
  const assetIdToSlug = new Map<string, string>()
  const assetIdToBytes = new Map<string, number>()

  let assetIndex = 0

  for (const [assetId, asset] of Object.entries(pkg.assets)) {
    assertCurrent()
    if (asset.deferred) continue

    if (asset.type === 'image') {
      const imgAsset = asset as ImageAsset
      const parts = dataUrlToBase64Parts(imgAsset.dataUrl)
      if (!parts) throw resourceSerializationFailure(assetId)
      const ext = mimeTypeToExt(parts.mimeType)
      const nodeName = (pkg.nodes[imgAsset.nodeId] || { name: 'image' }).name
      const slug = makeReadableSlug(assetIndex++, nodeName)
      const filePath = `assets/${slug}.${ext}`

      // Use the exact uncompressed byte size from the asset for manifest and diagnostics
      const assetBytes = imgAsset.byteSize
      assetIdToSlug.set(assetId, slug)
      assetIdToBytes.set(assetId, assetBytes)

      files.push({ path: filePath, b64: parts.b64, text: null })

      // Replace embedded data with external ref in the cloned template
      const ta = templateAssets[assetId]
      if (ta) {
        ta['dataUrl'] = undefined
        ta['source'] = 'external'
        ta['src'] = `asset://${slug}`
        ta['path'] = filePath
      }

      // Reuse extraction-time dimensions; serialization performs no host lookup.
      const fileDimensions = imgAsset.width === undefined || imgAsset.height === undefined ? {} : {width: imgAsset.width, height: imgAsset.height}

      // Usage dimensions = Figma node rendered size (canvas bounds)
      const tNode = pkg.nodes[imgAsset.nodeId]
      const usageBounds = tNode ? tNode.bounds.absolute : null

      assetsManifest.push({
        id: slug,
        aliases: Array.from(new Set([assetId, ...(asset.aliases || [])])),
        name: nodeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
        type: 'image',
        path: filePath,
        mimeType: parts.mimeType,
        byteSize: assetBytes,
        sourceNodeId: imgAsset.nodeId,
        file: fileDimensions,
        usage: {
          nodeId: imgAsset.nodeId,
          width: usageBounds ? Math.round(usageBounds.width) : null,
          height: usageBounds ? Math.round(usageBounds.height) : null,
          scaleMode: imgAsset.scaleMode ?? null,
        },
      })
    } else if (asset.type === 'svg') {
      const vecAsset = asset as VectorAsset
      if (!vecAsset.svgString) throw resourceSerializationFailure(assetId)
      const nodeName = (pkg.nodes[vecAsset.nodeId] || { name: 'vector' }).name
      const slug = makeReadableSlug(assetIndex++, nodeName)
      const filePath = `assets/${slug}.svg`

      const svgByteLen = vecAsset.byteSize
      assetIdToSlug.set(assetId, slug)
      assetIdToBytes.set(assetId, svgByteLen)

      files.push({ path: filePath, b64: null, text: vecAsset.svgString })

      const ta = templateAssets[assetId]
      if (ta) {
        ta['svgString'] = undefined
        ta['source'] = 'external'
        ta['src'] = `asset://${slug}`
        ta['path'] = filePath
      }

      // SVG file dimensions from viewBox; usage from node bounds
      const tNode = pkg.nodes[vecAsset.nodeId]
      const usageBounds = tNode ? tNode.bounds.absolute : null
      const viewBoxDims = parseSvgViewBox(vecAsset.viewBox)

      assetsManifest.push({
        id: slug,
        aliases: Array.from(new Set([assetId, ...(asset.aliases || [])])),
        name: nodeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
        type: 'vector',
        path: filePath,
        mimeType: 'image/svg+xml',
        byteSize: svgByteLen,
        sourceNodeId: vecAsset.nodeId,
        file: {
          width: viewBoxDims ? viewBoxDims.width : (usageBounds ? Math.round(usageBounds.width) : null),
          height: viewBoxDims ? viewBoxDims.height : (usageBounds ? Math.round(usageBounds.height) : null),
        },
        usage: {
          nodeId: vecAsset.nodeId,
          width: usageBounds ? Math.round(usageBounds.width) : null,
          height: usageBounds ? Math.round(usageBounds.height) : null,
          scaleMode: null,
        },
      })
    }
  }

  validateSerializedResources(pkg, templatePkg, assetsManifest, files)

  // Rewrite "embedded" diagnostics to "externalized" for ZIP mode
  const patchedDiagnostics = templatePkg.diagnostics.map((d) =>
    rewriteZipDiagnostic(d, assetIdToSlug, assetIdToBytes)
  )

  // assets.json manifest (always emitted, even when empty)
  const assetsJsonText = JSON.stringify({ version: 1, assets: assetsManifest }, null, 2)
  files.push({
    path: 'assets.json',
    b64: null,
    text: assetsJsonText,
  })
  if (assetsManifest.length === 0) {
    warnings.push('No image assets found in this template.')
  }

  // Preview PNG
  let hasPreview = false
  try {
    const exportable = target as unknown as {
      exportAsync(s: { format: 'PNG'; constraint: { type: 'SCALE'; value: number } }): Promise<Uint8Array>
    }
    const previewBytes = await awaitCurrentExport(assertCurrent, () => exportable.exportAsync((pkg.nodes[pkg.rootNodeId].extensions.figma.backgroundCapture as BackgroundCapture).zipPreviewPolicy.settings))
    assertCurrent()
    if (!previewBytes || previewBytes.length === 0) {
      throw new ExportJobError('PREVIEW_CAPTURE_FAILED', 'Could not capture the source preview. Retry the export.')
    }
    files.push({ path: 'preview.png', b64: uint8ToBase64(previewBytes), text: null })
    hasPreview = true
  } catch (error) {
    if (error instanceof ExportJobError) throw error
    throw new ExportJobError('PREVIEW_CAPTURE_FAILED', 'Could not capture the source preview. Retry the export.')
  }

  // ── MCP link ──────────────────────────────────────────────────────────────
  let mcpStatus: 'included' | 'included-no-node-id' | 'invalid' | 'none' = 'none'
  let mcpNodeId: string | null = null
  const mcpData = parseMcpPaste(mcpPaste || '')
  if (mcpPaste && mcpPaste.trim()) {
    if (mcpData) {
      files.push({ path: 'mcp.json', b64: null, text: JSON.stringify(mcpData, null, 2) })
      mcpNodeId = mcpData.nodeId
      mcpStatus = mcpData.hasNodeId ? 'included' : 'included-no-node-id'
    } else {
      mcpStatus = 'invalid'
    }
  }

  // ── Motion JSON ─────────────────────────────────────────────────────────
  let motionStatus: 'manual' | 'auto' | 'invalid' | 'none' = 'none'
  let motionFidelity: 'unverified' | 'approximate' | null = null
  const autoMotionRaw = pkg.motion.raw
  const hasAutoMotion = Object.keys(autoMotionRaw).length > 0

  if (motionJson && motionJson.trim()) {
    try {
      const parsed = JSON.parse(motionJson)
      files.push({ path: 'motion.json', b64: null, text: JSON.stringify(parsed, null, 2) })
      motionStatus = 'manual'
      motionFidelity = 'unverified'
      if (hasAutoMotion) {
        warnings.push('Both pasted and automatic motion data available — using pasted version; animation fidelity is unverified.')
      }
    } catch (_e) {
      motionStatus = 'invalid'
      if (hasAutoMotion) {
        files.push({ path: 'motion.json', b64: null, text: JSON.stringify(autoMotionRaw, null, 2) })
        motionStatus = 'invalid'
        motionFidelity = 'approximate'
      }
    }
  } else if (hasAutoMotion) {
    files.push({ path: 'motion.json', b64: null, text: JSON.stringify(autoMotionRaw, null, 2) })
    motionStatus = 'auto'
    motionFidelity = 'approximate'
  }

  // template.json with patched diagnostics, first in ZIP
  const zipTemplatePkg = { ...templatePkg, diagnostics: patchedDiagnostics }
  files.unshift({
    path: 'template.json',
    b64: null,
    text: JSON.stringify(zipTemplatePkg, null, 2),
  })

  validateSerializedResources(pkg, templatePkg, assetsManifest, files)
  publishExport(job, {
    type: 'zip-export-result',
    rootNodeId: target.id,
    frameName: pkg.name,
    pluginVersion: PLUGIN_VERSION,
    files,
    summary: {
      assetsExported: assetsManifest.length,
      hasPreview,
      warnings,
      mcpStatus,
      mcpNodeId,
      motionStatus,
      motionFidelity,
      motionLinking: null,
      motionSummary: null,
    },
    diagnostics: patchedDiagnostics,
  })
}

// ── E1: one bounded export job over detached captured inputs ─────────────────
interface ExportSourceCapture {
  rootNodeId: string
  pageId: string
  name: string
  width: number
  height: number
  background: NormalizedColor | null
  backgroundDiagnostics: Diagnostic[]
  nodes: Record<string, TemplateNode>
  diagnostics: Diagnostic[]
  editableFields:EditableField[]
}
interface ExportJob {
  operationId: string
  rootNodeId: string
  inputRevision: number
  captureId: string
  exportedAt: string
  target: SceneNode
  page: PageNode
  capture: ExportSourceCapture | null
  fingerprint: string
  preparedSource: PreparedExportSource | null
  preparedSources: Set<PreparedExportSource>
  invalidReason: string | null
  closed: boolean
}
class ExportJobError extends Error {
  constructor(readonly code: string, message: string, readonly diagnostics: Diagnostic[] = []) {
    super(message)
    this.name = 'ExportJobError'
  }
}
function captureExportSource(target: SceneNode): ExportSourceCapture {
  if (target.removed) throw new ExportJobError('SOURCE_CHANGED', 'The selected frame was removed. Select a frame and retry.')
  const { nodes, diagnostics } = traverseNodeTree(target)
  const backgroundDiagnostics: Diagnostic[] = []
  const root = nodes[target.id]
  const decisions=new Map<string,FieldLegacyDecision>()
  const editableFields=buildEditableFields(nodes,diagnostics,decisions)
  if(!appearanceJsonSafe(editableFields))throw new ExportJobError('SOURCE_CAPTURE_FAILED','Could not capture field defaults safely. Check the source and retry.',[{severity:'error',code:'SOURCE_FIELD_CAPTURE_UNAVAILABLE',nodeId:target.id,nodeName:root.name,message:'The existing field projection is not JSON-safe.',details:{producerProjectionPath:'/editableFields',captureStatus:'unavailable'}}])
  const fieldCapture=deriveFieldCapture(nodes,target.id,decisions)
  root.extensions.figma.fieldCapture=fieldCapture
  diagnostics.push(...fieldCaptureDiagnostics(fieldCapture,nodes))
  const backgroundCapture = captureBackground(root,figma.currentPage,backgroundDiagnostics)
  root.extensions.figma.backgroundCapture = backgroundCapture
  const capture = {
    rootNodeId: target.id, pageId: figma.currentPage.id, name: target.name,
    width: Math.round(geometryDimension(nodes[target.id].extensions.figma.geometryCapture as GeometryCapture, 'width')), height: Math.round(geometryDimension(nodes[target.id].extensions.figma.geometryCapture as GeometryCapture, 'height')),
    background: readCanvasBackground(root, backgroundDiagnostics, backgroundCapture), backgroundDiagnostics,
    nodes, diagnostics, editableFields,
  }
  // Source readers detach values; preparation validates and seals their JSON representation.
  return capture
}
function validateCapturedSource(capture: ExportSourceCapture): void {
  validateFieldCapture(capture.nodes,capture.rootNodeId,capture.editableFields)
  validateTextCaptures(capture.nodes)
  validateFontCaptures(capture.nodes)
  validateGeometryCaptures(capture.nodes, capture.rootNodeId, capture)
  validateLayoutCaptures(capture.nodes,capture.rootNodeId)
  validateBackgroundCapture(capture.nodes,capture.rootNodeId,capture.pageId,capture.background)
  for (const node of Object.values(capture.nodes)) validateAppearanceCapture(node.extensions.figma.appearanceCapture, node.id)
}
function serializeCapturedSource(capture: ExportSourceCapture): string {
  validateCapturedSource(capture)
  return JSON.stringify(capture)
}

interface PreparedExportSource {
  readonly capture: Readonly<ExportSourceCapture>
  readonly fingerprint: string
}
function freezeCapturedValue<T>(value:T):T {
  // Only JSON.parse output enters here: no host objects, accessors or cycles.
  if(value!==null&&typeof value==='object'){
    for(const key of Object.keys(value))freezeCapturedValue((value as Record<string,unknown>)[key])
    Object.freeze(value)
  }
  return value
}
function prepareExportSource(job:ExportJob):PreparedExportSource {
  const fingerprint=serializeCapturedSource(captureExportSource(job.target))
  const capture=freezeCapturedValue(JSON.parse(fingerprint) as ExportSourceCapture)
  const prepared=Object.freeze({capture,fingerprint})
  job.preparedSources.add(prepared)
  return prepared
}
function requirePreparedSource(job:ExportJob):PreparedExportSource {
  const p=job.preparedSource
  if(!p||!job.preparedSources.has(p)||p.capture!==job.capture||p.fingerprint!==job.fingerprint||p.capture.rootNodeId!==job.rootNodeId||p.capture.pageId!==job.page.id){
    throw new ExportJobError('INVALID_SOURCE_CAPTURE','Prepared source capture is invalid. Retry the export.')
  }
  return p
}
function clonePreparedSource(job:ExportJob):ExportSourceCapture {
  return JSON.parse(requirePreparedSource(job).fingerprint) as ExportSourceCapture
}
function ensureCurrentJob(job: ExportJob): void {
  if (job.closed || activeExportJob !== job) throw new ExportJobError('STALE_OPERATION', 'This export is no longer active.')
  if (job.invalidReason || job.target.removed || figma.currentPage !== job.page || actionTarget()?.id !== job.rootNodeId) {
    throw new ExportJobError('SOURCE_CHANGED', job.invalidReason || 'The source changed. Generate a fresh export.')
  }
}
function publishExport(job: ExportJob, result: Record<string, unknown>): void {
  ensureCurrentJob(job)
  const initial=requirePreparedSource(job)
  const current=prepareExportSource(job)
  if (current.fingerprint !== initial.fingerprint) {
    throw new ExportJobError('SOURCE_CHANGED', 'The source changed while exporting. Generate a fresh export.')
  }
  ensureCurrentJob(job)
  figma.ui.postMessage({ ...result, operationId: job.operationId, rootNodeId: job.rootNodeId,
    inputRevision: job.inputRevision, captureId: job.captureId })
}
function jobStatus(job: Pick<ExportJob, 'operationId' | 'rootNodeId' | 'inputRevision' | 'captureId'>,
  state: 'running' | 'succeeded' | 'failed' | 'cancelled', error?: ExportJobError): void {
  figma.ui.postMessage({ type: 'export-job-status', operationId: job.operationId,
    rootNodeId: job.rootNodeId, inputRevision: job.inputRevision, captureId: job.captureId,
    state, code: error?.code, message: error?.message, diagnostics: error?.diagnostics })
}
async function runExportJob(msg: Extract<RunMsg, { type: 'action' }>): Promise<void> {
  if (recentOperationIds.has(msg.operationId)) return
  const identity = { operationId: msg.operationId, rootNodeId: msg.rootNodeId,
    inputRevision: msg.inputRevision, captureId: `${msg.operationId}:source` }
  if (typeof msg.operationId !== 'string' || !msg.operationId || msg.operationId.length > 120 ||
      typeof msg.rootNodeId !== 'string' || !Number.isSafeInteger(msg.inputRevision) || msg.inputRevision < 0) {
    jobStatus(identity, 'failed', new ExportJobError('INVALID_REQUEST', 'Refresh the plugin and retry.'))
    return
  }
  recentOperationIds.add(msg.operationId)
  if (recentOperationIds.size > 128) recentOperationIds.delete(recentOperationIds.values().next().value!)
  if (activeExportJob) {
    jobStatus(identity, 'failed', new ExportJobError('EXPORT_BUSY', 'An export is still running. Retry when it finishes.'))
    return
  }
  const target = actionTarget()
  if (!target || target.id !== msg.rootNodeId) {
    jobStatus(identity, 'cancelled', new ExportJobError('SOURCE_CHANGED', 'Selection changed. Select a frame and retry.'))
    return
  }
  const job: ExportJob = { ...identity, target, page: figma.currentPage, capture: null,
    exportedAt: new Date().toISOString(), fingerprint: '', preparedSource:null, preparedSources:new Set(), invalidReason: null, closed: false }
  activeExportJob = job
  isExecuting = true
  const invalidate = () => { job.invalidReason = 'The source changed while exporting. Generate a fresh export.' }
  let pageSubscribed = false
  let styleSubscribed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let succeeded = false
  try {
    jobStatus(job, 'running')
    pushActionStates()
    job.page.on('nodechange', invalidate)
    pageSubscribed = true
    figma.on('stylechange', invalidate)
    styleSubscribed = true
    const params = msg.params || {}
    if (params.motionJson?.trim()) {
      try { JSON.parse(params.motionJson) } catch (_e) {
        throw new ExportJobError('INVALID_MOTION_JSON', 'Fix or clear the invalid Motion JSON before exporting.')
      }
    }
    const prepared=prepareExportSource(job)
    job.preparedSource=prepared
    job.capture=prepared.capture
    job.fingerprint=prepared.fingerprint
    assertExportLayoutSupported(job.capture.nodes)
    const work = msg.id === 'generate'
      ? generate(target, job)
      : generateZip(target, params.mcpPaste || null, params.motionJson || null, job)
    await Promise.race([work, new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new ExportJobError('EXPORT_TIMEOUT', 'Export timed out. Retry after the source finishes loading.')), 30_000)
    })])
    ensureCurrentJob(job)
    jobStatus(job, 'succeeded')
    succeeded = true
  } catch (error) {
    const failure = error instanceof ExportJobError ? error
      : new ExportJobError('EXPORT_FAILED', error instanceof Error ? error.message : String(error))
    const diagnosed=withFieldFailureEvidence(job,failure)
    jobStatus(job, failure.code === 'SOURCE_CHANGED' || failure.code === 'CANCELLED' ? 'cancelled' : 'failed', diagnosed)
  } finally {
    job.closed = true
    job.preparedSources.clear()
    job.preparedSource=null
    job.capture=null
    job.fingerprint=''
    if (timer !== undefined) clearTimeout(timer)
    if (pageSubscribed) { try { job.page.off('nodechange', invalidate) } catch (_e) { /* removed page */ } }
    if (styleSubscribed) { try { figma.off('stylechange', invalidate) } catch (_e) { /* closing host */ } }
    if (activeExportJob === job) activeExportJob = null
    isExecuting = false
    if (succeeded && !target.removed) { try { attachRelaunch([target]) } catch (_e) { /* artifact already prepared */ } }
    try { sendSelectionInfo() } catch (_e) { figma.ui.postMessage({ type: 'frame-info', valid: false }) }
    pushActionStates()
  }
}

// ── UI state sync ─────────────────────────────────────────────────────────────

function pushActionStates(): void {
  const enabled = !isExecuting && actionTarget() != null
  figma.ui.postMessage({
    type: 'action-state',
    actions: {
      generate: { enabled, label: 'Generate export', status: undefined },
      'generate-zip': { enabled, label: 'Export ZIP', status: undefined },
    },
  })
}

function refreshSelection(): void {
  if (activeExportJob) activeExportJob.invalidReason = 'Selection changed while exporting. Select a frame and retry.'
  sendSelectionInfo()
  pushActionStates()
}

// ── Startup ───────────────────────────────────────────────────────────────────

const html = __html__

figma.root.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME })
figma.showUI(html, { width: 380, height: 320 })
figma.ui.postMessage({ type: 'plugin-version', version: PLUGIN_VERSION })
sendSelectionInfo()
pushActionStates()
figma.on('selectionchange', refreshSelection)

figma.ui.onmessage = (msg: RunMsg) => {
  if (msg.type === 'resize') {
    figma.ui.resize(380, Math.max(120, Math.min(900, Math.round(msg.height))))
    return
  }
  if (msg.type === 'save-frame-input-draft') {
    const m = msg as { type: string; frameId: string; motionJson: string; mcpLink: string }
    if (m.frameId) {
      void saveDraft(m.frameId, m.motionJson || '', m.mcpLink || '')
    }
    return
  }
  if (msg.type === 'load-frame-input-draft') {
    if (msg.frameId) {
      void loadAndSendDraft(msg.frameId, msg.inputRevision)
    }
    return
  }
  if (msg.type === 'cancel-export') {
    if (activeExportJob?.operationId === msg.operationId) activeExportJob.invalidReason = 'Export inputs changed. Generate a fresh export.'
    return
  }
  if (msg.type === 'action' && (msg.id === 'generate' || msg.id === 'generate-zip')) {
    void runExportJob(msg)
  }
}
