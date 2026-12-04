// One function per backend endpoint used by the UI.
import { request, uploadForm } from './client';

export async function getHealth(signal) {
  const started = performance.now();
  const data = await request('/api/health', { signal });
  return { data, latencyMs: Math.round(performance.now() - started) };
}

export const getDashboard = (signal) => request('/api/dashboard', { signal });

export const getAnalyses = (signal) => request('/api/analyses', { signal });

export const getAnalysis = (id, signal) => request(`/api/analyses/${encodeURIComponent(id)}`, { signal });

// returns the raw report text so it can be saved byte-for-byte
export const getReportText = (id, signal) =>
  request(`/api/analyses/${encodeURIComponent(id)}/report`, { signal, responseType: 'text' });

export function compareProjects(originalFile, modifiedFile, projectName, { onProgress, onUploadDone, signal } = {}) {
  const form = new FormData();
  form.append('base_archive', originalFile);
  form.append('target_archive', modifiedFile);
  form.append('project_name', projectName);
  return uploadForm('/api/analyze/compare', form, { onProgress, onUploadDone, signal });
}
