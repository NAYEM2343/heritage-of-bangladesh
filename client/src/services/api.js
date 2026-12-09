const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

let cachedCsrfToken = null;
let pendingCsrfRequest = null;

export function clearCsrfToken() {
  cachedCsrfToken = null;
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function ensureCsrfToken({ signal, forceRefresh = false } = {}) {
  if (!forceRefresh && cachedCsrfToken) {
    return cachedCsrfToken;
  }

  if (!forceRefresh && pendingCsrfRequest) {
    return pendingCsrfRequest;
  }

  const fetchToken = async () => {
    const response = await fetch('/api/auth/csrf-token', {
      method: 'GET',
      credentials: 'include',
      signal,
    });
    const payload = await parseJsonSafe(response);

    if (!response.ok || payload?.success === false || !payload?.csrfToken) {
      const error = new Error(
        payload?.message || 'Unable to establish a secure request token.'
      );
      error.status = response.status;
      throw error;
    }

    cachedCsrfToken = payload.csrfToken;
    return cachedCsrfToken;
  };

  if (forceRefresh) {
    cachedCsrfToken = null;
  }

  const requestPromise = fetchToken().finally(() => {
    if (pendingCsrfRequest === requestPromise) {
      pendingCsrfRequest = null;
    }
  });

  pendingCsrfRequest = requestPromise;
  return requestPromise;
}

export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, signal, skipCsrf = false } = {}
) {
  const normalizedMethod = String(method || 'GET').toUpperCase();
  const isMutation = !SAFE_METHODS.has(normalizedMethod);

  const buildHeaders = (csrfToken) => {
    const nextHeaders = { ...headers };
    if (body !== undefined && !(body instanceof FormData) && !nextHeaders['Content-Type']) {
      nextHeaders['Content-Type'] = 'application/json';
    }
    if (isMutation && !skipCsrf && csrfToken) {
      nextHeaders['X-CSRF-Token'] = csrfToken;
    }
    return nextHeaders;
  };

  const serializeBody = () => {
    if (body === undefined) return undefined;
    if (body instanceof FormData || typeof body === 'string') return body;
    return JSON.stringify(body);
  };

  const execute = async (forceRefreshCsrf = false) => {
    const csrfToken =
      isMutation && !skipCsrf
        ? await ensureCsrfToken({ signal, forceRefresh: forceRefreshCsrf })
        : null;

    const response = await fetch(path, {
      method: normalizedMethod,
      credentials: 'include',
      headers: buildHeaders(csrfToken),
      body: serializeBody(),
      signal,
    });

    const payload = await parseJsonSafe(response);
    return { response, payload };
  };

  let { response, payload } = await execute(false);

  if (
    isMutation &&
    !skipCsrf &&
    response.status === 403 &&
    typeof payload?.message === 'string' &&
    payload.message.toLowerCase().includes('csrf')
  ) {
    clearCsrfToken();
    ({ response, payload } = await execute(true));
  }

  if (!response.ok || payload?.success === false) {
    const error = new Error(
      payload?.message || `Request failed (HTTP ${response.status})`
    );
    error.status = response.status;
    error.data = payload;
    throw error;
  }

  return payload;
}
