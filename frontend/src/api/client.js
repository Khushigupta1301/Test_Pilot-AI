// Low-level HTTP helpers. All requests go to the FastAPI backend at VITE_API_URL.

const RAW_URL = import.meta.env.VITE_API_URL;

export const API_URL = (RAW_URL && RAW_URL.trim() ? RAW_URL.trim() : '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, network = false, body = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.network = network;
    this.body = body;
  }
}

function messageFromBody(body, status) {
  if (!body) return `Request failed (HTTP ${status}).`;
  if (typeof body === 'string') return body.slice(0, 300);
  const detail = body.detail ?? body.message ?? body.error;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d?.msg || JSON.stringify(d)).join('; ');
  }
  return `Request failed (HTTP ${status}).`;
}

const networkMessage = `Cannot reach the backend${API_URL ? ` at ${API_URL}` : ''}. Check that the server is running.`;

async function parseErrorBody(res) {
  const text = await res.text().catch(() => '');
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function request(path, { method = 'GET', signal, headers, body, responseType = 'json' } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, signal, headers, body, credentials: 'include' });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(networkMessage, { network: true });
  }

  if (!res.ok) {
    const parsed = await parseErrorBody(res);
    throw new ApiError(messageFromBody(parsed, res.status), { status: res.status, body: parsed });
  }

  if (res.status === 204) return null;
  if (responseType === 'text') return res.text();
  if (responseType === 'response') return res;

  try {
    return await res.json();
  } catch {
    throw new ApiError('The backend returned a response that is not valid JSON.', { status: res.status });
  }
}

// multipart upload with progress (fetch cannot report upload progress, XHR can)
export function uploadForm(path, formData, { onProgress, onUploadDone, signal } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}${path}`);
    xhr.withCredentials = true;
    xhr.responseType = 'text';

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.upload.onload = () => onUploadDone && onUploadDone();

    xhr.onerror = () => reject(new ApiError(networkMessage, { network: true }));
    xhr.ontimeout = () => reject(new ApiError('The request timed out.', { network: true }));
    xhr.onabort = () => reject(new DOMException('Aborted', 'AbortError'));

    xhr.onload = () => {
      let parsed = null;
      try {
        parsed = JSON.parse(xhr.responseText);
      } catch {
        parsed = xhr.responseText;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        if (parsed === null || typeof parsed === 'string') {
          reject(new ApiError('The backend returned a response that is not valid JSON.', { status: xhr.status }));
        } else {
          resolve(parsed);
        }
      } else {
        reject(new ApiError(messageFromBody(parsed, xhr.status), { status: xhr.status, body: parsed }));
      }
    };

    if (signal) {
      if (signal.aborted) {
        xhr.abort();
        return;
      }
      signal.addEventListener('abort', () => xhr.abort(), { once: true });
    }

    xhr.send(formData);
  });
}
