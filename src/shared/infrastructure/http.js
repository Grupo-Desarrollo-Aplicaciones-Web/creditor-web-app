export class ApiError extends Error {
  constructor(message, status = 0, code = 'network_error', fields = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function normalizeBase(value) {
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) ||
      url.username || url.password || url.search || url.hash || url.pathname.replace(/\/$/, '') !== '/api/v1') {
    throw new Error('VITE_API_BASE_URL must be an HTTPS or local HTTP URL ending in /api/v1.');
  }
  return url.href.replace(/\/$/, '');
}

export function createHttpClient({ baseUrl, language, token, unauthorized, transport = fetch }) {
  const base = normalizeBase(baseUrl);

  async function request(path, { method = 'GET', body, signal, format = 'json', anonymous = false } = {}) {
    const accessToken = anonymous ? null : token();
    const headers = { 'Accept-Language': language(), Accept: format === 'json' ? 'application/json' : '*/*' };
    if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
    const multipart = body instanceof FormData;
    if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json';

    let response;
    try {
      response = await transport(base + path, {
        method, headers, signal, credentials: 'omit', redirect: 'error',
        body: body === undefined || multipart ? body : JSON.stringify(body),
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new ApiError('Could not reach CREDITOR.');
    }
    if (!response.ok) {
      const problem = await response.json().catch(() => ({}));
      if (response.status === 401 && accessToken) unauthorized(accessToken);
      throw new ApiError(problem.detail || problem.title || response.statusText,
        response.status, problem.code, problem.errors);
    }

    if (format === 'file') return response.blob();
    if (response.status === 204) return null;
    return response.json();
  }

  async function list(path, filters = {}, signal) {
    const items = [];
    for (let page = 1; ; page++) {
      const params = new URLSearchParams({ page, pageSize: 100 });
      for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
      const result = await request(path + '?' + params, { signal });
      items.push(...result.items);
      if (!result.items.length || result.items.length < 100 || page * 100 >= result.totalCount) return items;
    }
  }

  return { request, list };
}
