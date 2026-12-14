// Proves RFC 9457 Problem Details parsing and the explicit legacy-envelope adapter.
import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { parseProblemDetails, parseRetryAfter, toAppError } from './api-error';

function responseError(status: number, data: unknown, headers: Record<string, string> = {}): AxiosError {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  const response: AxiosResponse = { status, statusText: String(status), data, headers: new AxiosHeaders(headers), config };
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, null, response);
}

describe('toAppError with RFC 9457 Problem Details', () => {
  it('maps detail, type, and pointer field errors from application/problem+json', () => {
    const error = toAppError(responseError(422, {
      type: 'https://example.invalid/problems/validation',
      title: 'Invalid request',
      status: 422,
      detail: 'Two fields need attention.',
      errors: [
        { pointer: '#/email', detail: 'Email is required.' },
        { pointer: '#/address/city', detail: 'City is too long.' },
      ],
    }, { 'content-type': 'application/problem+json; charset=utf-8' }));

    expect(error).toEqual({
      kind: 'validation',
      status: 422,
      message: 'Two fields need attention.',
      code: 'https://example.invalid/problems/validation',
      fields: { email: ['Email is required.'], 'address.city': ['City is too long.'] },
    });
  });

  it('uses the title when detail is absent and omits the code for about:blank', () => {
    const error = toAppError(responseError(409, { title: 'Version conflict', status: 409 }, { 'content-type': 'application/problem+json' }));
    expect(error).toEqual({ kind: 'conflict', status: 409, message: 'Version conflict' });
  });

  it('recognizes an unambiguous problem shape sent as application/json', () => {
    const error = toAppError(responseError(403, { type: 'https://example.invalid/problems/denied', title: 'Denied', status: 403 }));
    expect(error).toMatchObject({ kind: 'forbidden', message: 'Denied', code: 'https://example.invalid/problems/denied' });
  });

  it('reads an HTTP-date Retry-After header', () => {
    const now = Date.parse('2026-11-12T10:00:00Z');
    expect(parseRetryAfter('Thu, 12 Nov 2026 10:00:30 GMT', now)).toBe(30);
    expect(parseRetryAfter('120')).toBe(120);
    expect(parseRetryAfter('not a date')).toBeUndefined();
  });
});

describe('legacy envelope adapter', () => {
  it('keeps the { error: { code, message, fields } } envelope working', () => {
    const error = toAppError(responseError(400, { error: { code: 'TAG_INVALID', message: 'Tag code is invalid.', fields: { tag_code: ['Unknown code.'] } } }));
    expect(error).toEqual({
      kind: 'validation', status: 400, message: 'Tag code is invalid.', code: 'TAG_INVALID', fields: { tag_code: ['Unknown code.'] },
    });
  });

  it('does not treat the legacy envelope as Problem Details', () => {
    expect(parseProblemDetails({ error: { message: 'x' }, title: 'y' })).toBeNull();
  });

  it('falls back to a generic message for a non-JSON body', () => {
    expect(toAppError(responseError(502, '<html>Bad gateway</html>'))).toEqual({ kind: 'server', status: 502, message: 'The server had a problem.' });
  });
});
