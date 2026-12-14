// DESTINATION: src/shared/api/api-error.ts
//
// Parallel to flutter-bootstrap's core/error/app_error.dart +
// core/network/dio_error_mapper.dart: ONE discriminated union every layer
// above the HTTP client speaks, and ONE function that produces it.
//
// The rule this file exists to enforce: no component, hook, or transformer
// ever inspects an AxiosError. If a `.tsx` file imports from 'axios', the
// mapping is missing, not the component taking a shortcut.
//
// Error bodies are read through an explicit, ordered adapter list:
//   1. RFC 9457 Problem Details (application/problem+json) — the default contract.
//   2. The legacy { error: { code, message, fields } } envelope — kept for existing
//      backends. Delete this adapter once every backend emits Problem Details.
// Add a project adapter to ERROR_BODY_ADAPTERS rather than special-casing a component.
import { isAxiosError } from 'axios';

/** Fields every server-response variant carries. `code` is the problem `type` or legacy code. */
interface ServerFields {
  status: number;
  code?: string;
}

export type AppError =
  | { kind: 'canceled'; message: string }
  | { kind: 'timeout'; message: string }
  | { kind: 'network'; message: string }
  | ({ kind: 'unauthorized'; message: string } & ServerFields)
  | ({ kind: 'forbidden'; message: string } & ServerFields)
  | ({ kind: 'notFound'; message: string } & ServerFields)
  | ({ kind: 'conflict'; message: string } & ServerFields)
  | ({ kind: 'validation'; message: string; fields: Record<string, string[]> } & ServerFields)
  | ({ kind: 'rateLimited'; message: string; retryAfterSeconds?: number } & ServerFields)
  | ({ kind: 'server'; message: string } & ServerFields)
  | { kind: 'unknown'; message: string; status?: number; code?: string };

/** RFC 9457 members plus the field-error extension this template understands. */
export interface ProblemDetails {
  type: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  /** Extension: [{ pointer: '#/email', detail: '...' }] or { email: ['...'] }. */
  errors?: unknown;
  [extension: string]: unknown;
}

/** What an error-body adapter extracts. Every member is optional; absent means "use the default". */
export interface ErrorBody {
  message?: string;
  code?: string;
  fields?: Record<string, string[]>;
}

export type ErrorBodyAdapter = (data: unknown, contentType: string) => ErrorBody | null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

/** '#/address/city' -> 'address.city'; RFC 6901 escapes (~1, ~0) are decoded. */
function fieldFromPointer(pointer: string): string {
  return pointer
    .replace(/^#?\//, '')
    .split('/')
    .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'))
    .join('.');
}

function addField(fields: Record<string, string[]>, name: string, message: string): void {
  (fields[name] ??= []).push(message);
}

function problemFields(errors: unknown): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  if (Array.isArray(errors)) {
    for (const item of errors) {
      if (!isRecord(item)) continue;
      const message = text(item.detail) ?? text(item.message) ?? text(item.title);
      const pointer = text(item.pointer);
      const name = pointer ? fieldFromPointer(pointer) : (text(item.field) ?? text(item.name));
      if (name && message) addField(fields, name, message);
    }
  } else if (isRecord(errors)) {
    for (const [name, value] of Object.entries(errors)) {
      const messages = Array.isArray(value) ? value : [value];
      for (const message of messages) if (text(message)) addField(fields, name, message as string);
    }
  }
  return fields;
}

/** Returns the parsed problem, or null when the body is not RFC 9457 Problem Details. */
export function parseProblemDetails(data: unknown, contentType = ''): ProblemDetails | null {
  if (!isRecord(data)) return null;
  const declared = /application\/problem\+json/i.test(contentType);
  // Without the media type, accept only an unambiguous problem shape, never the legacy envelope.
  const shaped = (text(data.type) !== undefined || text(data.title) !== undefined)
    && (data.status === undefined || typeof data.status === 'number')
    && !('error' in data);
  if (!declared && !shaped) return null;
  return {
    ...data,
    // RFC 9457 section 3.1.1: an absent type means "about:blank".
    type: text(data.type) ?? 'about:blank',
    title: text(data.title),
    status: typeof data.status === 'number' ? data.status : undefined,
    detail: text(data.detail),
    instance: text(data.instance),
  };
}

/** Adapter 1: RFC 9457 Problem Details. */
export const problemDetailsAdapter: ErrorBodyAdapter = (data, contentType) => {
  const problem = parseProblemDetails(data, contentType);
  if (!problem) return null;
  return {
    message: problem.detail ?? problem.title,
    code: problem.type === 'about:blank' ? undefined : problem.type,
    fields: problemFields(problem.errors),
  };
};

/** Adapter 2: the legacy { error: { code, message, fields } } or { message } envelope. */
export const legacyEnvelopeAdapter: ErrorBodyAdapter = (data) => {
  if (!isRecord(data)) return null;
  const envelope = isRecord(data.error) ? data.error : null;
  const message = text(envelope?.message) ?? text(data.message);
  if (!envelope && message === undefined) return null;
  return {
    message,
    code: text(envelope?.code),
    fields: problemFields(envelope?.fields),
  };
};

/** Ordered: the first adapter that recognizes the body wins. */
export const ERROR_BODY_ADAPTERS: readonly ErrorBodyAdapter[] = [problemDetailsAdapter, legacyEnvelopeAdapter];

export function readErrorBody(data: unknown, contentType = ''): ErrorBody {
  for (const adapter of ERROR_BODY_ADAPTERS) {
    const body = adapter(data, contentType);
    if (body) return body;
  }
  return {};
}

/** Retry-After is either delay-seconds or an HTTP-date (RFC 9110 section 10.2.3). */
export function parseRetryAfter(value: unknown, now = Date.now()): number | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds;
  const date = Date.parse(String(value));
  return Number.isNaN(date) ? undefined : Math.max(0, Math.ceil((date - now) / 1000));
}

function headerValue(headers: unknown, name: string): unknown {
  if (!isRecord(headers)) return undefined;
  const getter = (headers as { get?: unknown }).get;
  if (typeof getter === 'function') {
    const value: unknown = (getter as (key: string) => unknown).call(headers, name);
    if (value !== undefined && value !== null) return value;
  }
  return headers[name];
}

/**
 * Maps anything thrown by the HTTP layer into an AppError.
 *
 * Ordering matters: cancellation is checked before timeout, and timeout
 * before the generic no-response case, because axios reports all three
 * through the same "no response" shape and only the codes tell them apart.
 */
export function toAppError(error: unknown): AppError {
  if (isAxiosError(error)) {
    if (error.code === 'ERR_CANCELED') {
      return { kind: 'canceled', message: 'Request was canceled.' };
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return { kind: 'timeout', message: 'The request timed out.' };
    }

    const response = error.response;
    if (!response) {
      return { kind: 'network', message: 'Could not reach the server.' };
    }

    const { status, data } = response;
    const contentType = String(headerValue(response.headers, 'content-type') ?? '');
    const body = readErrorBody(data, contentType);
    const server = (fallback: string) => ({ status, message: body.message ?? fallback, ...(body.code ? { code: body.code } : {}) });

    switch (true) {
      case status === 401:
        return { kind: 'unauthorized', ...server('Your session has expired.') };
      case status === 403:
        return { kind: 'forbidden', ...server('You do not have access to this.') };
      case status === 404:
        return { kind: 'notFound', ...server('Not found.') };
      case status === 409:
        return { kind: 'conflict', ...server('This conflicts with existing data.') };
      case status === 422 || status === 400:
        return { kind: 'validation', ...server('Some fields need attention.'), fields: body.fields ?? {} };
      case status === 429:
        return {
          kind: 'rateLimited',
          ...server('Too many requests. Try again shortly.'),
          retryAfterSeconds: parseRetryAfter(headerValue(response.headers, 'retry-after')),
        };
      case status >= 500:
        return { kind: 'server', ...server('The server had a problem.') };
      default:
        return { kind: 'unknown', ...server(`Unexpected response (${String(status)}).`) };
    }
  }

  if (error instanceof Error) {
    return { kind: 'unknown', message: error.message };
  }
  return { kind: 'unknown', message: 'An unexpected error occurred.' };
}

/** True for errors where showing the user a "Retry" button is honest. */
export function isRetryable(error: AppError): boolean {
  return error.kind === 'network' || error.kind === 'timeout' || error.kind === 'server';
}

/**
 * What the API layer actually THROWS.
 *
 * The union above is the data; this is the carrier. Throwing a bare object
 * would lose stack traces, break `instanceof Error` checks in error
 * boundaries, and confuse every logger — but a plain `Error` subclass with a
 * `message` string would lose the exhaustive `switch` that makes the union
 * worth having. Carrying the union on `.detail` keeps both.
 *
 *   catch (e) {
 *     const detail = asApiError(e).detail;
 *     switch (detail.kind) { case 'validation': ... }
 *   }
 */
export class ApiError extends Error {
  readonly detail: AppError;

  constructor(detail: AppError) {
    super(detail.message);
    this.name = 'ApiError';
    this.detail = detail;
  }

  get kind(): AppError['kind'] {
    return this.detail.kind;
  }
}

/** Normalizes anything caught into an ApiError, mapping only when needed. */
export function asApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError(toAppError(error));
}
