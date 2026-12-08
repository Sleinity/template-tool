// AUTO-GENERATED FILE. DO NOT EDIT.
// Edit files in src/ and run: node build.js

// ══════ exporters/types.ts ══════

// Shared type definitions for the Template Package format.

/**
 * Single source of truth for the exporter version.
 * Used in: source.pluginVersion, ZIP filename suffix, plugin UI label.
 */
const PLUGIN_VERSION = '0.6.1'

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
  source: 'figma'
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
  width: number | null
  height: number | null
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


// ══════ assets/hashAsset.ts ══════

// Hash utilities for stable asset IDs.

// First 8 chars of a hex string (e.g. a Figma image hash).
function shortHash(hex: string): string {
  return hex.length > 8 ? hex.slice(0, 8) : hex.padEnd(8, '0')
}

// FNV-1a 32-bit hash → 8-char hex. Used where no Figma hash is available.
function fnv1a(s: string): string {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    // 32-bit unsigned multiply by the FNV prime (16777619)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h.toString(16).padStart(8, '0')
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
): Promise<ImageExtractResult | null> {
  try {
    const img = figma.getImageByHash(hash)
    if (!img) return null
    const bytes = await img.getBytesAsync()
    if (!bytes || bytes.length === 0) return null
    return { bytes, mimeType: detectMimeType(bytes) }
  } catch (_e) {
    return null
  }
}

// Fetch intrinsic pixel dimensions for a Figma image hash.
async function getImagePixelSize(
  hash: string,
): Promise<{ width: number; height: number } | null> {
  try {
    const img = figma.getImageByHash(hash)
    if (!img) return null
    return await img.getSizeAsync()
  } catch (_e) {
    return null
  }
}

// ══════ assets/extractSvgAsset.ts ══════

// SVG export from vector / boolean-operation nodes.

// Decode raw SVG bytes to a string (UTF-8 assumed).
function svgBytesToString(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    try { return new TextDecoder('utf-8').decode(bytes) } catch (_e) { /* fall through */ }
  }
  // Fallback: character-by-character in 4 kB chunks
  const chunkSize = 4096
  let out = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const end = Math.min(i + chunkSize, bytes.length)
    for (let j = i; j < end; j++) {
      out += String.fromCharCode(bytes[j])
    }
  }
  return out
}

// Parse the viewBox attribute from an SVG string.
function extractViewBox(svgString: string): string | null {
  const m = /\bviewBox="([^"]+)"/.exec(svgString)
  return m ? m[1] : null
}

// Export a SceneNode as an SVG string using Figma's exportAsync API.
// Returns null if the node does not support export or if export fails.
async function extractSvgString(node: SceneNode): Promise<string | null> {
  try {
    if (!('exportAsync' in node)) return null
    const exportable = node as unknown as {
      exportAsync(settings: { format: 'SVG' }): Promise<Uint8Array>
    }
    const bytes = await exportable.exportAsync({ format: 'SVG' })
    if (!bytes || bytes.length === 0) return null
    return svgBytesToString(bytes)
  } catch (_e) {
    return null
  }
}

// ══════ assets/assetRegistry.ts ══════

// Asset registry: coordinates extraction, deduplication, and diagnostics.
//
// Images are deduped by Figma image hash — the same image fill appearing on
// multiple nodes is extracted once and shared.
//
// SVGs are deduped by content hash so structurally identical vector shapes
// (e.g. copied icons) share one asset entry.


function utf8ByteLength(str: string): number {
  let bytes = 0
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i)
    if (code <= 0x7F) bytes += 1
    else if (code <= 0x7FF) bytes += 2
    else if (code >= 0xD800 && code <= 0xDBFF) { bytes += 4; i++ }
    else bytes += 3
  }
  return bytes
}

const LARGE_ASSET_BYTES = 1_000_000  // warn above 1 MB

class AssetRegistry {
  // Keyed by Figma image hash — handles cross-node dedup.
  private readonly imageCache = new Map<string, ImageAsset>()
  // Keyed by SVG content hash — handles structurally identical shapes.
  private readonly svgCache   = new Map<string, VectorAsset>()
  // Track which asset IDs have already received a LARGE_EMBEDDED_ASSET warning.
  private readonly warnedLargeAssets = new Set<string>()
  private readonly diag: Diagnostic[]

  constructor(diag: Diagnostic[]) {
    this.diag = diag
  }

  async extractImage(node: TemplateNode): Promise<Asset> {
    const placeholder = node.image!
    const hash = placeholder.hash

    if (!hash) {
      this.diag.push({
        severity: 'warning',
        code: 'IMAGE_ASSET_EXTRACTION_FAILED',
        nodeId: node.id,
        nodeName: node.name,
        message: 'Image fill has no hash — image may not be loaded.',
      })
      return this.makeDeferredAsset('image', node.id)
    }

    // Return cached asset and note the dedup
    const cached = this.imageCache.get(hash)
    if (cached) {
      this.diag.push({
        severity: 'info',
        code: 'ASSET_DEDUPED',
        nodeId: node.id,
        nodeName: node.name,
        message: `Image reuses existing asset ${cached.id}.`,
      })
      return cached
    }

    // Extract bytes
    const result = await extractImageBytes(hash)
    if (!result) {
      this.diag.push({
        severity: 'warning',
        code: 'IMAGE_ASSET_EXTRACTION_FAILED',
        nodeId: node.id,
        nodeName: node.name,
        message: `Could not read image bytes (hash: ${shortHash(hash)}…).`,
      })
      return this.makeDeferredAsset('image', node.id)
    }

    const { bytes, mimeType } = result
    const id = `asset:image:${shortHash(hash)}`

    if (bytes.length > LARGE_ASSET_BYTES && !this.warnedLargeAssets.has(id)) {
      this.warnedLargeAssets.add(id)
      this.diag.push({
        severity: 'warning',
        code: 'LARGE_EMBEDDED_ASSET',
        nodeId: node.id,
        nodeName: node.name,
        assetId: id,
        message: 'Embedded asset is larger than the recommended threshold.',
        details: { byteSize: bytes.length, threshold: LARGE_ASSET_BYTES },
      })
    }

    // Intrinsic pixel dimensions from the image data
    const px = await getImagePixelSize(hash)
    const width: number | null  = px ? px.width  : null
    const height: number | null = px ? px.height : null

    // Rendered dimensions from node bounds
    const bounds = node.bounds.absolute
    const renderedWidth: number | null  = bounds ? Math.round(bounds.width)  : null
    const renderedHeight: number | null = bounds ? Math.round(bounds.height) : null

    const cleanHash = shortHash(hash)
    const asset: ImageAsset = {
      id,
      type:           'image',
      source:         'embedded',
      deferred:       false,
      nodeId:         node.id,
      mimeType,
      hash,
      dataUrl:        bytesToDataUrl(bytes, mimeType),
      width,
      height,
      renderedWidth,
      renderedHeight,
      byteSize:       bytes.length,
      scaleMode:      placeholder.scaleMode,
      imageTransform: placeholder.imageTransform,
      // Aliases allow importers to resolve via URI or bare-hash forms
      aliases:        [`asset://${cleanHash}`, cleanHash],
    }

    this.imageCache.set(hash, asset)
    this.diag.push({
      severity: 'info',
      code: 'IMAGE_ASSET_EMBEDDED',
      nodeId: node.id,
      nodeName: node.name,
      message: `Embedded image ${id} (${mimeType}, ${Math.round(bytes.length / 1024)} KB).`,
    })
    return asset
  }

  async extractSvg(figmaNode: SceneNode, node: TemplateNode): Promise<Asset> {
    const svgString = await extractSvgString(figmaNode)
    if (!svgString) {
      this.diag.push({
        severity: 'warning',
        code: 'SVG_ASSET_EXTRACTION_FAILED',
        nodeId: node.id,
        nodeName: node.name,
        message: `Failed to export SVG for "${node.name}".`,
      })
      return this.makeDeferredAsset('svg', node.id)
    }

    const contentHash = fnv1a(svgString)
    const id = `asset:svg:${contentHash}`

    // Return cached (structurally identical SVG)
    const cached = this.svgCache.get(contentHash)
    if (cached) {
      this.diag.push({
        severity: 'info',
        code: 'ASSET_DEDUPED',
        nodeId: node.id,
        nodeName: node.name,
        message: `SVG reuses existing asset ${cached.id}.`,
      })
      return cached
    }

    const bounds = node.bounds.absolute
    const renderedWidth: number | null  = bounds ? Math.round(bounds.width)  : null
    const renderedHeight: number | null = bounds ? Math.round(bounds.height) : null

    const viewBox = extractViewBox(svgString)
    // Prefer viewBox for intrinsic dimensions; fall back to rendered bounds
    let width: number | null  = null
    let height: number | null = null
    if (viewBox) {
      const parts = viewBox.trim().split(/[\s,]+/)
      if (parts.length >= 4) {
        const w = parseFloat(parts[2])
        const h = parseFloat(parts[3])
        if (isFinite(w) && isFinite(h) && w > 0 && h > 0) {
          width  = Math.round(w)
          height = Math.round(h)
        }
      }
    }
    if (width === null) width  = renderedWidth
    if (height === null) height = renderedHeight

    const asset: VectorAsset = {
      id,
      type:          'svg',
      source:        'embedded',
      deferred:      false,
      mimeType:      'image/svg+xml',
      nodeId:        node.id,
      svgString,
      viewBox,
      width,
      height,
      renderedWidth,
      renderedHeight,
      byteSize:      utf8ByteLength(svgString),
      aliases:       [`asset://${contentHash}`, contentHash],
    }

    this.svgCache.set(contentHash, asset)
    this.diag.push({
      severity: 'info',
      code: 'SVG_ASSET_EMBEDDED',
      nodeId: node.id,
      nodeName: node.name,
      message: `Embedded SVG ${id} (${svgString.length} chars).`,
    })
    return asset
  }

  private makeDeferredAsset(type: 'image' | 'svg', nodeId: string): DeferredAsset {
    return {
      id:       `asset:${type}:deferred:${shortHash(fnv1a(nodeId))}`,
      type,
      source:   'deferred',
      deferred: true,
      nodeId,
    }
  }

  getAll(): Record<string, Asset> {
    const out: Record<string, Asset> = {}
    for (const a of this.imageCache.values()) out[a.id] = a
    for (const a of this.svgCache.values())   out[a.id] = a
    return out
  }
}

// ── Public entry point ────────────────────────────────────────────────────────

async function extractAllAssets(
  nodes: Record<string, TemplateNode>,
  diagnostics: Diagnostic[],
): Promise<Record<string, Asset>> {
  const reg = new AssetRegistry(diagnostics)

  for (const node of Object.values(nodes)) {

    // Image fills
    if (node.image && node.image.deferred) {
      const asset = await reg.extractImage(node)
      node.image.assetId = asset.id
      node.image.deferred = asset.deferred
    }

    // Vector / boolean-operation SVGs
    if (node.vector && node.vector.deferred) {
      const figmaNode = await figma.getNodeByIdAsync(node.id)
      if (figmaNode !== null) {
        const asset = await reg.extractSvg(figmaNode as SceneNode, node)
        node.vector.assetId = asset.id
        node.vector.deferred = asset.deferred
      } else {
        diagnostics.push({
          severity: 'warning',
          code: 'SVG_ASSET_EXTRACTION_FAILED',
          nodeId: node.id,
          nodeName: node.name,
          message: `Node no longer exists in document; SVG export skipped.`,
        })
      }
    }
  }

  return reg.getAll()
}

// ══════ figma/readBounds.ts ══════


function readBounds(node: SceneNode, parentAbsBox: Rect | null): NodeBounds {
  const raw = 'absoluteBoundingBox' in node ? node.absoluteBoundingBox : null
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

function readLayout(node: SceneNode): LayoutData {
  if (!('layoutMode' in node)) return empty(false)

  const frame = node as FrameLike
  const mode = frame.layoutMode as 'NONE' | 'HORIZONTAL' | 'VERTICAL' | 'GRID'
  const clip = 'clipsContent' in frame ? (frame as FrameNode).clipsContent : false

  if (mode === 'NONE' || mode === 'GRID') return empty(clip)

  return {
    mode: mode as 'HORIZONTAL' | 'VERTICAL',
    wrap: 'layoutWrap' in frame ? (frame as FrameNode).layoutWrap === 'WRAP' : false,
    gap: frame.itemSpacing ?? 0,
    padding: {
      top: frame.paddingTop ?? 0,
      right: frame.paddingRight ?? 0,
      bottom: frame.paddingBottom ?? 0,
      left: frame.paddingLeft ?? 0,
    },
    primaryAlignment: frame.primaryAxisAlignItems ?? 'MIN',
    counterAlignment: frame.counterAxisAlignItems ?? 'MIN',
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

function parentIsAutoLayout(parentNode: SceneNode | null): boolean {
  if (!parentNode || !('layoutMode' in parentNode)) return false
  return (parentNode as FrameNode).layoutMode !== 'NONE'
}

function frameIsAutoLayout(node: SceneNode): boolean {
  if (!('layoutMode' in node)) return false
  return (node as FrameNode).layoutMode !== 'NONE'
}

function getDim(node: SceneNode, dim: 'width' | 'height'): number {
  const box =
    'absoluteBoundingBox' in node ? (node.absoluteBoundingBox ?? null) : null
  if (box) return dim === 'width' ? box.width : box.height
  return dim in node ? (node as unknown as Record<string, number>)[dim] ?? 0 : 0
}

function readSizing(
  node: SceneNode,
  parentNode: SceneNode | null,
): SizingData {
  const w = getDim(node, 'width')
  const h = getDim(node, 'height')

  const participates = parentIsAutoLayout(parentNode) || frameIsAutoLayout(node)
  const n = node as Partial<WithSizing>

  const hRaw: SizingMode =
    participates && n.layoutSizingHorizontal ? n.layoutSizingHorizontal : 'FIXED'
  const vRaw: SizingMode =
    participates && n.layoutSizingVertical ? n.layoutSizingVertical : 'FIXED'

  const minW = n.minWidth !== undefined ? (n.minWidth ?? null) : null
  const maxW = n.maxWidth !== undefined ? (n.maxWidth ?? null) : null
  const minH = n.minHeight !== undefined ? (n.minHeight ?? null) : null
  const maxH = n.maxHeight !== undefined ? (n.maxHeight ?? null) : null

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
  let fills: NormalizedFill[] = []
  if ('fills' in node) {
    const raw = (node as unknown as { fills: readonly Paint[] | typeof figma.mixed }).fills
    if (raw !== figma.mixed) {
      fills = normalizePaints(raw as readonly Paint[], node.id, node.name, diagnostics)
    }
  }

  // Strokes
  let strokes: NormalizedFill[] = []
  if ('strokes' in node) {
    const raw = (node as unknown as { strokes: readonly Paint[] }).strokes
    if (Array.isArray(raw)) {
      strokes = normalizePaints(raw as Paint[], node.id, node.name, diagnostics)
    }
  }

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
  let effects: NormalizedEffect[] = []
  if ('effects' in node) {
    const raw = (node as unknown as { effects: readonly Effect[] }).effects
    effects = raw.map((e) => normalizeEffect(e, node.id, node.name, diagnostics))
  }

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
  let clipContent = false
  if ('clipsContent' in node) {
    clipContent = (node as unknown as { clipsContent: boolean }).clipsContent
  }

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
function getRawFills(node: SceneNode): readonly Paint[] | null {
  if (!('fills' in node)) return null
  const raw = (node as unknown as { fills: readonly Paint[] | typeof figma.mixed }).fills
  return raw === figma.mixed ? null : (raw as readonly Paint[])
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
function fontReqId(family: string, style: string): string {
  return `font:${family.toLowerCase().replace(/\s+/g, '-')}:${style.toLowerCase().replace(/\s+/g, '-')}`
}

// ── Segment capture result ──────────────────────────────────────────────────

interface CapturedTextSegments {
  /** Canonical FontStyleRange projection for text.styleRanges */
  canonical: FontStyleRange[]
  /** Rich Figma provenance for extensions.figma.textStyleSegments */
  rich: FigmaTextStyleSegment[]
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
): CapturedTextSegments | null {
  if (node.characters.length === 0) return null

  try {
    const segments = node.getStyledTextSegments([
      'fontName',
      'fontSize',
      'fontWeight',
      'textDecoration',
      'textCase',
      'lineHeight',
      'letterSpacing',
    ])

    const canonical: FontStyleRange[] = segments.map((seg) => ({
      start: seg.start,
      end: seg.end,
      family: seg.fontName.family,
      style: seg.fontName.style,
      cssStyle: deriveCssStyle(seg.fontName.style),
      weight: seg.fontWeight,
      postScriptName: null,
    }))

    const rich: FigmaTextStyleSegment[] = segments.map((seg) => ({
      start: seg.start,
      end: seg.end,
      fontFamily: seg.fontName.family,
      fontStyle: seg.fontName.style,
      fontWeight: seg.fontWeight,
      fontSize: seg.fontSize,
      lineHeight: serializeLineHeight(seg.lineHeight),
      letterSpacing: serializeLetterSpacing(seg.letterSpacing),
      textDecoration: seg.textDecoration,
      textCase: seg.textCase,
    }))

    return { canonical, rich }
  } catch (e) {
    diagnostics.push({
      severity: 'warning',
      code: 'STYLE_RANGE_CAPTURE_FAILED',
      nodeId: node.id,
      nodeName: node.name,
      message: `Failed to capture styled text segments: ${e instanceof Error ? e.message : String(e)}`,
    })
    return null
  }
}

function readText(node: TextNode, diagnostics: Diagnostic[]): TextData {
  const fontName = notMixed(node.fontName) ? node.fontName : null
  const fontSize = notMixed(node.fontSize) ? (node.fontSize as number) : null
  const lineHeightRaw = notMixed(node.lineHeight) ? node.lineHeight : null
  const letterSpacingRaw = notMixed(node.letterSpacing) ? node.letterSpacing : null

  let textDecoration: string | null = null
  if (notMixed(node.textDecoration)) textDecoration = node.textDecoration

  let textCase: string | null = null
  if (notMixed(node.textCase)) textCase = String(node.textCase)

  let leadingTrim: 'CAP_HEIGHT' | 'NONE' | null = null
  if (notMixed(node.leadingTrim)) {
    const val = node.leadingTrim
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
    !notMixed(node.fontName) ||
    !notMixed(node.fontSize) ||
    !notMixed(node.lineHeight) ||
    !notMixed(node.letterSpacing)

  if (hasMixed) {
    diagnostics.push({
      severity: 'info',
      code: 'MIXED_TEXT_STYLE_PRESERVED',
      nodeId: node.id,
      nodeName: node.name,
      message:
        'Mixed text styles detected. Per-character range data preserved in extensions.figma.',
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
    characters: node.characters,
    fontFamily: fontName ? fontName.family : null,
    fontStyle: fontName ? fontName.style : null,
    fontWeight: fontName ? deriveFontWeight(fontName.style) : null,
    fontSize,
    lineHeight,
    letterSpacing,
    textAlignHorizontal: node.textAlignHorizontal,
    textAlignVertical: node.textAlignVertical,
    textAutoResize: node.textAutoResize,
    paragraphSpacing: notMixed(node.paragraphSpacing) ? node.paragraphSpacing : 0,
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
): EditableField[] {
  const fields: EditableField[] = []
  const seen = new Set<string>()

  for (const node of Object.values(nodes)) {
    const marker = parseMarker(node.name)
    if (!marker) continue

    // Type compatibility check
    if (TEXT_TYPES.has(marker.type) && node.type !== 'TEXT') {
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
}

function traverseNodeTree(root: SceneNode): TraversalResult {
  const nodes: Record<string, TemplateNode> = {}
  const diagnostics: Diagnostic[] = []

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
    const bounds = readBounds(node, parentAbsBox)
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
    } else if (
      parentNode !== null &&
      'layoutMode' in parentNode &&
      (parentNode as FrameNode).layoutMode !== 'NONE'
    ) {
      const lp =
        'layoutPositioning' in node
          ? (node as unknown as { layoutPositioning: string }).layoutPositioning
          : 'AUTO'
      positioning = lp === 'ABSOLUTE' ? 'ABSOLUTE' : 'FLOW'
    } else {
      positioning = 'ABSOLUTE'
    }

    // Child IDs in document order
    const childIds: string[] =
      'children' in node
        ? (node as unknown as ChildrenMixin).children.map((c) => c.id)
        : []

    // extensions.figma — raw Figma properties for debug/Phase 3
    const ext: Record<string, unknown> = { nodeType: node.type }
    if ('layoutMode' in node)
      ext.layoutMode = (node as FrameNode).layoutMode
    if ('primaryAxisSizingMode' in node)
      ext.primaryAxisSizingMode = (node as FrameNode).primaryAxisSizingMode
    if ('counterAxisSizingMode' in node)
      ext.counterAxisSizingMode = (node as FrameNode).counterAxisSizingMode
    if ('layoutPositioning' in node)
      ext.layoutPositioning = (
        node as unknown as { layoutPositioning: string }
      ).layoutPositioning
    if ('constraints' in node)
      ext.constraints = (
        node as unknown as { constraints: unknown }
      ).constraints
    if ('rotation' in node)
      ext.rotation = (node as unknown as { rotation: number }).rotation
    if ('relativeTransform' in node)
      ext.relativeTransform = (node as unknown as { relativeTransform: unknown }).relativeTransform

    // Raw sizing metadata — preserved regardless of normalized sizing fallbacks
    type RawSizingNode = {
      layoutSizingHorizontal?: string
      layoutSizingVertical?: string
      layoutGrow?: number
      layoutAlign?: string
      minWidth?: number | null
      maxWidth?: number | null
      minHeight?: number | null
      maxHeight?: number | null
      itemSpacing?: number
      counterAxisSpacing?: number
      clipsContent?: boolean
    }
    const rn = node as unknown as RawSizingNode
    if (rn.layoutSizingHorizontal !== undefined) ext.layoutSizingHorizontal = rn.layoutSizingHorizontal
    if (rn.layoutSizingVertical !== undefined) ext.layoutSizingVertical = rn.layoutSizingVertical
    if (rn.layoutGrow !== undefined) ext.layoutGrow = rn.layoutGrow
    if (rn.layoutAlign !== undefined) ext.layoutAlign = rn.layoutAlign
    if (rn.minWidth !== undefined) ext.minWidth = rn.minWidth
    if (rn.maxWidth !== undefined) ext.maxWidth = rn.maxWidth
    if (rn.minHeight !== undefined) ext.minHeight = rn.minHeight
    if (rn.maxHeight !== undefined) ext.maxHeight = rn.maxHeight
    if (rn.itemSpacing !== undefined) ext.itemSpacing = rn.itemSpacing
    if (rn.counterAxisSpacing !== undefined) ext.counterAxisSpacing = rn.counterAxisSpacing
    if (rn.clipsContent !== undefined) ext.clipsContent = rn.clipsContent

    // Raw fills for gradient preservation
    const rawFills = getRawFills(node)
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
      layout: readLayout(node),
      sizing: readSizing(node, parentNode),
      appearance: readAppearance(node, diagnostics),
      extensions: { figma: ext },
    }

    // Mask data
    const maskData = readMask(node)
    if (maskData) {
      tNode.mask = maskData
    }

    // Text payload
    if (node.type === 'TEXT') {
      tNode.text = readText(node as TextNode, diagnostics)
      // Preserve leadingTrim in extensions.figma
      if (tNode.text) ext.leadingTrim = tNode.text.leadingTrim
      // E1B: capture styled text segments → canonical + rich provenance
      const tn = node as TextNode
      if (tn.characters.length > 0) {
        const captured = captureTextSegments(tn, diagnostics)
        if (captured && captured.canonical.length > 0) {
          // Canonical projection → text.styleRanges (FontStyleRange contract)
          if (tNode.text) tNode.text.styleRanges = captured.canonical
          // Rich Figma provenance → extensions.figma.textStyleSegments
          ext.textStyleSegments = captured.rich
          ext.textStyleRangesCaptured = true
        } else {
          ext.textStyleRangesCaptured = false
        }
      }
      // E1B: capture hasMissingFont from Figma API
      try {
        ext.hasMissingFont = (node as TextNode).hasMissingFont
      } catch (_e) {
        // ignore — may not be available in all environments
      }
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
      const parentLayoutMode =
        'layoutMode' in parentNode ? (parentNode as FrameNode).layoutMode : null
      const ctx = {
        parentId,
        parentName: parentNode.name,
        parentLayoutMode,
      }

      const rawH = rn.layoutSizingHorizontal ?? null
      const rawV = rn.layoutSizingVertical ?? null
      const nGrow = rn.layoutGrow ?? 0
      const nAlign = rn.layoutAlign ?? null
      const nodeConstraints = (
        node as unknown as { constraints?: { horizontal: string; vertical: string } }
      ).constraints ?? null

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
  return { nodes, diagnostics }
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

function getCanvasDim(node: SceneNode, dim: 'width' | 'height'): number {
  const box =
    'absoluteBoundingBox' in node ? (node.absoluteBoundingBox ?? null) : null
  if (box) return Math.round(dim === 'width' ? box.width : box.height)
  return dim in node
    ? Math.round((node as unknown as Record<string, number>)[dim] ?? 0)
    : 0
}

function readCanvasBackground(
  root: SceneNode,
  diagnostics: Diagnostic[],
): NormalizedColor | null {
  if ('fills' in root) {
    const raw = (root as unknown as { fills: readonly Paint[] | typeof figma.mixed }).fills
    if (raw !== figma.mixed) {
      const fills = raw as readonly Paint[]
      const solid = fills.find(
        (p): p is SolidPaint => p.type === 'SOLID' && p.visible !== false,
      )
      if (solid) return normalizeRgba(solid.color, solid.opacity ?? 1)

      const unsupported = fills.filter((p) => p.visible !== false && p.type !== 'SOLID')
      if (unsupported.length > 0) {
        diagnostics.push({
          severity: 'info',
          code: 'CANVAS_BACKGROUND_UNSUPPORTED_FILL',
          nodeId: root.id,
          nodeName: root.name,
          message:
            'Root frame has non-solid fills; cannot represent as canvas.background. ' +
            'Trying page background. Raw fills preserved in extensions.figma.',
        })
      }
    }
  }

  try {
    const bgs = figma.currentPage.backgrounds as readonly Paint[]
    if (Array.isArray(bgs)) {
      const solid = bgs.find(
        (p): p is SolidPaint => p.type === 'SOLID' && p.visible !== false,
      )
      if (solid) return normalizeRgba(solid.color, solid.opacity ?? 1)
    }
  } catch (_e) {
    // backgrounds may throw in some contexts
  }

  return null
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

interface FontUsageEntry {
  family: string
  style: string
  nodeIds: Set<string>
  characters: Set<string>
}

function buildFontRequirements(
  nodes: Record<string, TemplateNode>,
  editableFields: EditableField[],
  availableFontFaces: Set<string>,
  _diagnostics: Diagnostic[],
): FontRequirement[] {
  // Build set of node IDs that have explicit editable field bindings
  const editableNodeIds = new Set<string>()
  for (const field of editableFields) {
    if (field.type === 'text' || field.type === 'textarea' || field.type === 'number' || field.type === 'date') {
      editableNodeIds.add(field.nodeId)
    }
  }

  // Aggregate font usage across all text nodes
  const fontMap = new Map<string, FontUsageEntry>()

  for (const node of Object.values(nodes)) {
    if (node.type !== 'TEXT' || !node.text) continue

    const chars = node.text.characters

    // Use canonical styleRanges if available (E1B primary path — FontStyleRange contract)
    if (node.text.styleRanges && node.text.styleRanges.length > 0) {
      for (const range of node.text.styleRanges) {
        const id = fontReqId(range.family, range.style)
        let entry = fontMap.get(id)
        if (!entry) {
          entry = {
            family: range.family,
            style: range.style,
            nodeIds: new Set(),
            characters: new Set(),
          }
          fontMap.set(id, entry)
        }
        entry.nodeIds.add(node.id)
        // Collect unique characters used with this font
        const rangeChars = chars.slice(range.start, range.end)
        for (const ch of rangeChars) {
          entry.characters.add(ch)
        }
      }
    } else if (node.text.fontFamily && node.text.fontStyle) {
      // Fallback: node-level font (uniform text or capture failure)
      const id = fontReqId(node.text.fontFamily, node.text.fontStyle)
      let entry = fontMap.get(id)
      if (!entry) {
        entry = {
          family: node.text.fontFamily,
          style: node.text.fontStyle,
          nodeIds: new Set(),
          characters: new Set(),
        }
        fontMap.set(id, entry)
      }
      entry.nodeIds.add(node.id)
      for (const ch of chars) {
        entry.characters.add(ch)
      }
    }
  }

  // Convert to FontRequirement array
  const requirements: FontRequirement[] = []

  for (const [id, entry] of fontMap) {
    const weight = deriveFontWeight(entry.style) ?? 400
    const cssStyle = deriveCssStyle(entry.style)
    const usedByArr = [...entry.nodeIds].sort()
    const editable = usedByArr.some((nid) => editableNodeIds.has(nid))
    // A font is "mixedStyle" if it appears in nodes that also use other fonts
    const mixedStyle = usedByArr.some((nid) => {
      const n = nodes[nid]
      return n?.text?.styleRanges != null && n.text.styleRanges.length > 1
    })
    // Collect unique characters as sorted deduplicated string
    const charsSorted = [...entry.characters].sort().join('')

    // Check availability — face-specific: verifies the exact family+style face exists
    const faceKey = `${entry.family}\0${entry.style}`
    const available = availableFontFaces.has(faceKey)

    requirements.push({
      id,
      family: entry.family,
      style: entry.style,
      cssStyle,
      weight,
      postScriptName: null,  // E1B: do not fabricate — null signals unknown
      usedBy: usedByArr,
      characters: charsSorted,
      editable,
      mixedStyle,
      source: 'figma',
      availableInFigma: available,
    })
  }

  // Sort deterministically by id
  requirements.sort((a, b) => a.id.localeCompare(b.id))

  return requirements
}

/**
 * Collect available font faces from figma.listAvailableFontsAsync().
 * Returns a Set of "family\0style" keys for face-specific availability checks.
 */
async function getAvailableFontFaces(): Promise<Set<string>> {
  try {
    const fonts = await figma.listAvailableFontsAsync()
    const faces = new Set<string>()
    for (const f of fonts) {
      faces.add(`${f.fontName.family}\0${f.fontName.style}`)
    }
    return faces
  } catch (_e) {
    return new Set<string>()
  }
}

// ── Main entry point ──────────────────────────────────────────────────────────

async function buildPackage(root: SceneNode): Promise<TemplatePackage> {
  const now = new Date().toISOString()

  const { nodes, diagnostics } = traverseNodeTree(root)
  const editableFields = buildEditableFields(nodes, diagnostics)
  const assets = await extractAllAssets(nodes, diagnostics)
  const background = readCanvasBackground(root, diagnostics)

  // E1B: font requirements
  const availableFaces = await getAvailableFontFaces()
  const fontRequirements = buildFontRequirements(nodes, editableFields, availableFaces, diagnostics)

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
    name: root.name,
    source: {
      type: 'figma',
      rootNodeId: root.id,
      exportedAt: now,
      pluginVersion: PLUGIN_VERSION,
      packageContract: 'template-package-v1',
    },
    canvas: {
      width: getCanvasDim(root, 'width'),
      height: getCanvasDim(root, 'height'),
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

  checkPackage(pkg)

  return pkg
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
  | { type: 'action'; id: string; params: Partial<Params> }
  | { type: 'resize'; height: number }
  | { type: 'save-frame-input-draft'; frameId: string; motionJson: string; mcpLink: string }
  | { type: 'load-frame-input-draft'; frameId: string }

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
let activeFrameId: string | null = null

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

async function loadAndSendDraft(frameId: string): Promise<void> {
  const draft = await loadDraft(frameId)
  figma.ui.postMessage({
    type: 'frame-input-draft-loaded',
    frameId,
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
    activeFrameId = null
    figma.ui.postMessage({ type: 'frame-info', valid: false })
    return
  }
  const node = sel[0]
  if (!node || !isValidRoot(node)) {
    activeFrameId = null
    figma.ui.postMessage({
      type: 'frame-info',
      valid: false,
      invalidType: node ? node.type : null,
    })
    return
  }
  const prevFrameId = activeFrameId
  activeFrameId = node.id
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
  if (node.id !== prevFrameId) {
    void loadAndSendDraft(node.id)
  }
}

// ── Action: JSON export ───────────────────────────────────────────────────────

function evaluateEnabled(selection: readonly SceneNode[]): boolean {
  return selection.length === 1 && isValidRoot(selection[0])
}

function actionTarget(): SceneNode | null {
  const t = singleSelectedTarget()
  return t !== null && evaluateEnabled([t]) ? t : null
}

async function generate(target: SceneNode): Promise<void> {
  const pkg = await buildPackage(target)
  const assetValues = Object.values(pkg.assets)
  figma.ui.postMessage({
    type: 'export-result',
    rootNodeId: target.id,
    frameName: target.name,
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

async function runGenerate(target: SceneNode): Promise<void> {
  isExecuting = true
  try {
    await generate(target)
    attachRelaunch([target])
    pushActionStates()
    figma.notify('Export generated')
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    figma.notify(msg, { error: true })
    throw err
  } finally {
    isExecuting = false
  }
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

async function generateZip(target: SceneNode, mcpPaste: string | null, motionJson: string | null): Promise<void> {
  const pkg = await buildPackage(target)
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
    if (asset.deferred) continue

    if (asset.type === 'image') {
      const imgAsset = asset as ImageAsset
      const parts = dataUrlToBase64Parts(imgAsset.dataUrl)
      if (!parts) {
        warnings.push(`Could not read image data for asset "${assetId}".`)
        continue
      }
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

      // Actual pixel dimensions of the exported image file
      let fileWidth: number | null = null
      let fileHeight: number | null = null
      if (imgAsset.hash) {
        try {
          const px = await getImagePixelSize(imgAsset.hash)
          if (px) { fileWidth = px.width; fileHeight = px.height }
        } catch (_e) { /* leave null */ }
      }

      // Usage dimensions = Figma node rendered size (canvas bounds)
      const tNode = pkg.nodes[imgAsset.nodeId]
      const usageBounds = tNode ? tNode.bounds.absolute : null

      assetsManifest.push({
        id: slug,
        name: nodeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
        type: 'image',
        path: filePath,
        mimeType: parts.mimeType,
        byteSize: assetBytes,
        sourceNodeId: imgAsset.nodeId,
        file: { width: fileWidth, height: fileHeight },
        usage: {
          nodeId: imgAsset.nodeId,
          width: usageBounds ? Math.round(usageBounds.width) : null,
          height: usageBounds ? Math.round(usageBounds.height) : null,
          scaleMode: imgAsset.scaleMode ?? null,
        },
      })
    } else if (asset.type === 'svg') {
      const vecAsset = asset as VectorAsset
      if (!vecAsset.svgString) {
        warnings.push(`Could not read SVG data for asset "${assetId}".`)
        continue
      }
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
    const previewBytes = await exportable.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 1 } })
    if (previewBytes && previewBytes.length > 0) {
      files.push({ path: 'preview.png', b64: uint8ToBase64(previewBytes), text: null })
      hasPreview = true
    }
  } catch (_e) {
    warnings.push('Could not export preview image.')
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
  let motionFidelity: 'exact' | 'approximate' | null = null
  const autoMotionRaw = pkg.motion.raw
  const hasAutoMotion = Object.keys(autoMotionRaw).length > 0

  if (motionJson && motionJson.trim()) {
    try {
      const parsed = JSON.parse(motionJson)
      files.push({ path: 'motion.json', b64: null, text: JSON.stringify(parsed, null, 2) })
      motionStatus = 'manual'
      motionFidelity = 'exact'
      if (hasAutoMotion) {
        warnings.push('Both pasted and automatic motion data available — using pasted version for higher fidelity.')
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

  figma.ui.postMessage({
    type: 'zip-export-result',
    rootNodeId: target.id,
    frameName: target.name,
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

async function runGenerateZip(target: SceneNode, mcpPaste: string | null, motionJson: string | null): Promise<void> {
  isExecuting = true
  try {
    await generateZip(target, mcpPaste, motionJson)
    attachRelaunch([target])
    pushActionStates()
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    figma.notify(msg, { error: true })
    throw err
  } finally {
    isExecuting = false
  }
}

// ── UI state sync ─────────────────────────────────────────────────────────────

function pushActionStates(): void {
  const enabled = actionTarget() != null
  figma.ui.postMessage({
    type: 'action-state',
    actions: {
      generate: { enabled, label: 'Generate export', status: undefined },
      'generate-zip': { enabled, label: 'Export ZIP', status: undefined },
    },
  })
}

function refreshSelection(): void {
  if (isExecuting) return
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
    const m = msg as { type: string; frameId: string }
    if (m.frameId) {
      void loadAndSendDraft(m.frameId)
    }
    return
  }
  if (msg.type === 'action') {
    if (msg.id === 'generate') {
      const t = actionTarget()
      if (t == null) return
      void runGenerate(t)
    } else if (msg.id === 'generate-zip') {
      const t = actionTarget()
      if (t == null) return
      const p = (msg as unknown as { params: { mcpPaste?: string; motionJson?: string } }).params || {}
      void runGenerateZip(t, p.mcpPaste || null, p.motionJson || null)
    }
  }
}

