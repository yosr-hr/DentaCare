import { createHash, timingSafeEqual } from "node:crypto";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SHA256_PATTERN = /^[0-9a-f]{64}$/i;

/**
 * Application-level conflict raised when an idempotency key is reused with
 * a request that is different from the original request.
 */
export class IdempotencyConflictError extends Error {
  constructor() {
    super("The idempotency key has already been used for a different request");
    this.name = "IdempotencyConflictError";
    this.code = "IDEMPOTENCY_KEY_REUSED";
    this.statusCode = 409;
  }
}

/**
 * Validate and normalize an Idempotency-Key value.
 * Only RFC 4122 versioned UUIDs are accepted, and they are stored lowercase.
 */
export function validateIdempotencyKey(value) {
  if (typeof value !== "string" || !UUID_PATTERN.test(value.trim())) {
    throw new TypeError("Idempotency-Key must be a valid UUID");
  }

  return value.trim().toLowerCase();
}

function isPlainObject(value) {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/**
 * Normalize values before hashing. This intentionally handles JSON-like
 * request data only; ambiguous JavaScript values are rejected.
 *
 * Rules:
 * - Object keys are sorted recursively.
 * - Object properties with undefined values are rejected; only genuinely
 *   omitted properties are absent from the canonical representation.
 * - null remains explicit and is different from an omitted property.
 * - Array order is preserved; undefined array elements are rejected.
 * - Strings are trimmed, while numbers must be finite.
 */
export function normalizeForHash(value, path = "request") {
  if (value === null) {
    return null;
  }

  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new TypeError(`${path} contains a non-finite number`);
    }

    return value;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "undefined") {
    throw new TypeError(`${path} contains an unsupported undefined value`);
  }

  if (typeof value === "bigint" || typeof value === "function" || typeof value === "symbol") {
    throw new TypeError(`${path} contains an unsupported value`);
  }

  if (Array.isArray(value)) {
    return value.map((item, index) => {
      if (typeof item === "undefined") {
        throw new TypeError(`${path}[${index}] contains an unsupported undefined value`);
      }

      return normalizeForHash(item, `${path}[${index}]`);
    });
  }

  if (!isPlainObject(value)) {
    throw new TypeError(`${path} must contain JSON-compatible values`);
  }

  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, normalizeForHash(value[key], `${path}.${key}`)]),
  );
}

export function canonicalizeRequest(value) {
  return JSON.stringify(normalizeForHash(value));
}

/**
 * Hash an operation context and payload together. Callers should provide the
 * operation name and all relevant resource identifiers (for example dentist,
 * patient, record, or treatment IDs) in context.
 */
export function hashRequest({ operation, context = {}, payload = {} }) {
  if (typeof operation !== "string" || operation.trim() === "") {
    throw new TypeError("Hash operation is required");
  }

  const canonicalRequest = canonicalizeRequest({
    operation: operation.trim(),
    context,
    payload,
  });

  return createHash("sha256").update(canonicalRequest, "utf8").digest("hex");
}

function normalizeHash(value) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  return SHA256_PATTERN.test(normalized) ? normalized : null;
}

/**
 * Compare SHA-256 hashes without leaking whether a valid hash partially
 * matched. Invalid hashes are treated as non-matching.
 */
export function requestHashesMatch(left, right) {
  const leftHash = normalizeHash(left);
  const rightHash = normalizeHash(right);

  if (leftHash === null || rightHash === null) {
    return false;
  }

  return timingSafeEqual(Buffer.from(leftHash, "ascii"), Buffer.from(rightHash, "ascii"));
}

export function assertMatchingRequestHash(expectedHash, actualHash) {
  if (!requestHashesMatch(expectedHash, actualHash)) {
    throw new IdempotencyConflictError();
  }
}
