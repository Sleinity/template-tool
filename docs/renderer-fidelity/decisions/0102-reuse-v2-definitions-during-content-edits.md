# ADR 0102: Reuse immutable V2 definitions during content edits

## Context

Rapid typing in the Studio output editor exposed repeated source preparation on
the browser main thread. The existing batcher coalesces literal input, but each
accepted update prepared a Family variant again, and V2 materialization
serialized the complete source package into every content revision.

## Decision

Core reuses only data established as deeply frozen plain data by the existing
validation proof. The V2 materialization fingerprint reuses the hash state
after the immutable package prefix and appends the current content suffix.
This yields the same revision string as hashing the complete historical
serialization. Mutable callers still compute the prefix from current data.

Core keeps one successful selected-variant definition per immutable Family
identity, using weak keys. Variant selection, source, configuration, or the
selected asset overlay select a new preparation. Public Family results remain
detached. Browser sessions retain one current input keyed by accepted sources
and exact asset dictionaries. The effective Family package can retain its
published immutable identity between content-only edits. Reset and disposal
drop the session cache.

The existing reducer, materializer, layout/appearance authorities, resource
ownership and revision-bound renderer/export readiness still process every
accepted value. There is no reuse of a mutable public input, previous edit's
geometry, font evidence or PNG readiness.

Studio transfers its already captured recovery record into the autosave
queue. The generic copying entry remains available for borrowed values.
Capture time, the 650 ms write schedule, Retry and write ordering follow the
existing coordinator. The output editor uses a 75 ms trailing pause and keeps
the 325 ms continuous-edit ceiling. Explicit flushes continue to use the
existing serialized coordinator. See [paired measurements](../../architecture/studio-rapid-editing.md).
