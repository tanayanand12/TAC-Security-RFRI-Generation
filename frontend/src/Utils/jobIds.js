export const JOB_IDS_KEY = 'rfp_job_ids';

export function getJobIds() {
  try {
    const raw = localStorage.getItem(JOB_IDS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function addJobId(id) {
  if (!id) return;
  const ids = getJobIds();
  if (!ids.includes(id)) {
    ids.unshift(id);
    // keep recent 20
    const trimmed = ids.slice(0, 20);
    localStorage.setItem(JOB_IDS_KEY, JSON.stringify(trimmed));
  }
}

export function clearJobIds() {
  localStorage.removeItem(JOB_IDS_KEY);
}
