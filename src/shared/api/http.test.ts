import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { server } from '@/mocks/node';
import { ApiContractError, ApiError, upgradeReason } from './errors';
import { apiRequest, apiUrl, CSRF_HEADER } from './http';

const itemSchema = z.object({ id: z.string() });

function expectApiError(promise: Promise<unknown>) {
  return expect(promise).rejects.toBeInstanceOf(ApiError);
}

afterEach(() => {
  document.cookie = 'csrf_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
});

describe('apiUrl', () => {
  it('builds same-origin URLs under the API base and drops undefined query values', () => {
    const url = apiUrl('/shows', { level: 'A1', page: 2, free: true, topic: undefined });
    expect(url.origin).toBe(window.location.origin);
    expect(url.pathname).toBe('/api/v1/shows');
    expect(url.search).toBe('?level=A1&page=2&free=true');
  });
});

describe('apiRequest', () => {
  it('returns the validated body', async () => {
    server.use(http.get('*/api/v1/items/1', () => HttpResponse.json({ id: '1', extra: true })));
    await expect(apiRequest('/items/1', itemSchema)).resolves.toEqual({ id: '1' });
  });

  it('sends JSON bodies and the CSRF token on mutations only', async () => {
    document.cookie = 'csrf_token=abc%20123';
    const seen: { method: string; csrf: string | null; body: unknown }[] = [];
    server.use(
      http.all('*/api/v1/items', async ({ request }) => {
        seen.push({
          method: request.method,
          csrf: request.headers.get(CSRF_HEADER),
          body: request.method === 'GET' ? null : await request.json(),
        });
        return HttpResponse.json({ id: '1' });
      }),
    );

    await apiRequest('/items', itemSchema);
    await apiRequest('/items', itemSchema, { method: 'POST', body: { name: 'viaje' } });

    expect(seen).toEqual([
      { method: 'GET', csrf: null, body: null },
      { method: 'POST', csrf: 'abc 123', body: { name: 'viaje' } },
    ]);
  });

  it('sends FormData as multipart, letting the browser set the boundary', async () => {
    let contentType: string | null = null;
    let promptId: FormDataEntryValue | null = null;
    server.use(
      http.post('*/api/v1/uploads', async ({ request }) => {
        contentType = request.headers.get('Content-Type');
        promptId = (await request.formData()).get('promptId');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const form = new FormData();
    form.set('promptId', 'greeting');

    await apiRequest('/uploads', z.undefined(), { method: 'POST', body: form });

    expect(contentType).toMatch(/^multipart\/form-data; boundary=/);
    expect(promptId).toBe('greeting');
  });

  it('accepts empty 204 responses', async () => {
    server.use(http.delete('*/api/v1/items/1', () => new HttpResponse(null, { status: 204 })));
    await expect(
      apiRequest('/items/1', z.undefined(), { method: 'DELETE' }),
    ).resolves.toBeUndefined();
  });

  it('maps FastAPI string details to a typed error', async () => {
    server.use(
      http.get('*/api/v1/items/1', () =>
        HttpResponse.json({ detail: 'Upgrade required' }, { status: 402 }),
      ),
    );
    const error: unknown = await apiRequest('/items/1', itemSchema).catch((e: unknown) => e);
    expect(error).toMatchObject({
      status: 402,
      code: 'payment_required',
      message: 'Upgrade required',
    });
  });

  it('maps structured details', async () => {
    server.use(
      http.get('*/api/v1/items/1', () =>
        HttpResponse.json(
          { detail: { code: 'gone', message: 'Episode removed' } },
          { status: 404 },
        ),
      ),
    );
    await expect(apiRequest('/items/1', itemSchema)).rejects.toMatchObject({
      code: 'not_found',
      reason: 'gone',
      message: 'Episode removed',
    });
  });

  it('tells the two plan blocks (402) apart by their reason', async () => {
    const blocked = async (detail: unknown) => {
      server.use(
        http.get('*/api/v1/items/1', () => HttpResponse.json({ detail }, { status: 402 })),
      );
      return upgradeReason(await apiRequest('/items/1', itemSchema).catch((e: unknown) => e));
    };

    expect(await blocked({ code: 'plan_limit_reached', message: 'Limit' })).toBe(
      'plan_limit_reached',
    );
    expect(await blocked({ code: 'premium_required', message: 'Premium' })).toBe(
      'premium_required',
    );
    expect(await blocked('Upgrade required')).toBe('premium_required');
    expect(upgradeReason(new ApiError(404, 'not_found', 'Missing'))).toBeNull();
    expect(upgradeReason(new Error('boom'))).toBeNull();
  });

  it('can let a request outlive the page', async () => {
    server.use(http.put('*/api/v1/position', () => new HttpResponse(null, { status: 204 })));
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await apiRequest('/position', z.undefined(), { method: 'PUT', body: {}, keepalive: true });
    expect(fetchSpy.mock.calls[0]?.[1]).toMatchObject({ keepalive: true });
    fetchSpy.mockRestore();
  });

  it('maps FastAPI 422 validation errors to field errors', async () => {
    server.use(
      http.post('*/api/v1/profile', () =>
        HttpResponse.json(
          {
            detail: [
              { loc: ['body', 'goal'], msg: 'Field required', type: 'missing' },
              { loc: ['body', 'level', 0], msg: 'Invalid level', type: 'enum' },
              { loc: ['body'], msg: 'Invalid body', type: 'json' },
            ],
          },
          { status: 422 },
        ),
      ),
    );
    await expect(
      apiRequest('/profile', itemSchema, { method: 'POST', body: {} }),
    ).rejects.toMatchObject({
      code: 'validation',
      fieldErrors: { goal: 'Field required', 'level.0': 'Invalid level', _: 'Invalid body' },
    });
  });

  it('copes with error bodies that are not JSON or not FastAPI-shaped', async () => {
    server.use(
      http.get('*/api/v1/a', () => new HttpResponse('<html>Bad gateway</html>', { status: 502 })),
      http.get('*/api/v1/b', () => HttpResponse.json({ error: 'nope' }, { status: 400 })),
    );
    await expect(apiRequest('/a', itemSchema)).rejects.toMatchObject({
      status: 502,
      code: 'server',
    });
    await expect(apiRequest('/b', itemSchema)).rejects.toMatchObject({
      status: 400,
      code: 'bad_request',
    });
  });

  it('rejects successful responses that break the contract', async () => {
    server.use(
      http.get('*/api/v1/a', () => HttpResponse.json({ id: 42 })),
      http.get('*/api/v1/b', () => new HttpResponse('not json', { status: 200 })),
    );
    await expect(apiRequest('/a', itemSchema)).rejects.toBeInstanceOf(ApiContractError);
    await expect(apiRequest('/b', itemSchema)).rejects.toBeInstanceOf(ApiContractError);
  });

  it('reports network failures', async () => {
    server.use(http.get('*/api/v1/items/1', () => HttpResponse.error()));
    await expectApiError(apiRequest('/items/1', itemSchema));
    await expect(apiRequest('/items/1', itemSchema)).rejects.toMatchObject({ code: 'network' });
  });

  it('times out slow requests', async () => {
    server.use(
      http.get('*/api/v1/slow', async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return HttpResponse.json({ id: '1' });
      }),
    );
    await expect(apiRequest('/slow', itemSchema, { timeoutMs: 20 })).rejects.toMatchObject({
      code: 'timeout',
    });
  });

  it('passes caller cancellation through untouched', async () => {
    server.use(
      http.get('*/api/v1/slow', async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return HttpResponse.json({ id: '1' });
      }),
    );
    const controller = new AbortController();
    const request = apiRequest('/slow', itemSchema, { signal: controller.signal });
    controller.abort();
    const error: unknown = await request.catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: 'AbortError' });
  });
});
