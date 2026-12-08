// Identity-based reuse requires deeply frozen plain data. A shallow freeze,
// accessor, or object with another prototype cannot establish that boundary.
const immutableValues = new WeakSet<object>();

export function isImmutableData(value: unknown, visiting?: WeakSet<object>): boolean {
  if (!value || typeof value !== "object") return typeof value !== "function";
  if (immutableValues.has(value)) return true;
  if (!Object.isFrozen(value) || visiting?.has(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== Array.prototype && prototype !== null) return false;
  const ancestors = visiting ?? new WeakSet<object>();
  ancestors.add(value);
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key)!;
    if (!("value" in descriptor) || !isImmutableData(descriptor.value, ancestors)) {
      ancestors.delete(value);
      return false;
    }
  }
  ancestors.delete(value);
  immutableValues.add(value);
  return true;
}
