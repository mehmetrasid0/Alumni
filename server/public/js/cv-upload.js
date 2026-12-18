/**
 * Shared by the application forms: uploads the chosen PDF and returns its link,
 * or returns the typed link when no file was chosen.
 */
window.resolveResumeUrl = async function resolveResumeUrl(fileInput, urlInput) {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return urlInput.value.trim();
  if (file.size > 5 * 1024 * 1024) throw new Error('CV dosyası en fazla 5 MB olabilir.');

  const body = new FormData();
  body.append('type', 'resume');
  body.append('file', file);
  const res = await fetch('/api/integrations/media/upload', { method: 'POST', credentials: 'same-origin', body });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error || json.reason || 'CV yüklenemedi.');
  return json.data.url;
};
