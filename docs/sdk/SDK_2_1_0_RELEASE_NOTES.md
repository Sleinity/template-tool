# SDK 2.1.0 candidate

<!-- delivery-context:start -->
These notes describe the local fixed-version Core, Browser and React candidate.
<!-- delivery-context:end -->

## Import and compatibility

- Import existing Figma Exporter 0.6.1 ZIPs and reopen saved SDK 2.0.1 V2 records.
- Import validated Exporter 0.6.2 ZIPs. Eligible axis-aligned designs use exact local geometry. PNG export retains fractional logical sizes and rounds up the pixel dimensions.
- Source asset size recommendations are informational. Actual ZIP limits and host-specific image-rule warnings retain their own diagnostics.

## Editing

- Native V2 sessions reuse validated field definitions during content-only edits. React keeps the accepted renderer input coherent as the preview catches up.
- Optional V2 field descriptions can be inherited, overridden or cleared per Family design. Existing fields can omit descriptions.
- Hosts continue to own their control layout, keyboard navigation and autosave scheduling. Studio's Steps and Compact views are application features. See [V2 integration](V2_INTEGRATION.md) and [host lifecycle](HOST_LIFECYCLE.md).

Use the matching Core, Browser and React archives together. Candidate archive
checks, source fidelity and registry verification have their own acceptance
records.
