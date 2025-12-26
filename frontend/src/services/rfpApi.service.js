// rfpApi.service.js
import axiosService from './axios.service';

const API_BASE = import.meta.env?.VITE_API_BASE_URL || '';

// Helper to build URL: if API_BASE is set, always prefix; else use relative path
const trim = (s) => (s || '').replace(/\/$/, '');
const u = (path) => API_BASE ? `${trim(API_BASE)}${path}` : path;

// Local storage helpers
const LS_KEY = 'rfp_jobs';
export const loadJobs = () => {
  try {
    const s = localStorage.getItem(LS_KEY);
    return Array.isArray(JSON.parse(s)) ? JSON.parse(s) : [];
  } catch {
    return [];
  }
};
export const saveJob = (job) => {
  const jobs = loadJobs();
  const exists = jobs.find((j) => j.job_id === job.job_id);
  const next = exists
    ? jobs.map((j) => (j.job_id === job.job_id ? { ...j, ...job } : j))
    : [...jobs, job];
  localStorage.setItem(LS_KEY, JSON.stringify(next));
  return next;
};
export const removeJob = (job_id) => {
  const jobs = loadJobs().filter((j) => j.job_id !== job_id);
  localStorage.setItem(LS_KEY, JSON.stringify(jobs));
  return jobs;
};

// Agent 1: RFP Interpreter
export const uploadRfp = async (file) => {
  const form = new FormData();
  form.append('file', file);
  const res = await axiosService({
    url: u('/api/v1/agents/interpreter/upload'),
    method: 'POST',
    data: form,
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return res;
};

export const calculateRelevanceScore = async (job_id) => {
  return await axiosService({ 
    url: u(`/api/v1/relevance/score/${job_id}`), 
    method: 'POST',
    data: {}
  });
};

export const processInterpreter = async (job_id) => {
  return await axiosService({ url: u(`/api/v1/agents/interpreter/process/${job_id}`), method: 'POST' });
};

export const getInterpreterStatus = async (job_id) => {
  return await axiosService({ url: u(`/api/v1/agents/interpreter/status/${job_id}`), method: 'GET' });
};

export const getInterpreterResult = async (job_id) => {
  return await axiosService({ url: u(`/api/v1/agents/interpreter/result/${job_id}`), method: 'GET' });
};

export const deleteInterpreterJob = async (job_id) => {
  return await axiosService({ url: u(`/api/v1/agents/interpreter/job/${job_id}`), method: 'DELETE' });
};

// Company Management
export const uploadAndIndexCompanyDocs = async ({ company_name, files }) => {
  const form = new FormData();
  if (company_name) {
    form.append('company_name', company_name);
  }
  (files || []).forEach((f) => form.append('files', f));
  return await axiosService({
    url: u('/api/v1/company/upload-and-index'),
    method: 'POST',
    data: form,
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};
export const indexCompanyFromDirectory = async ({ company_name, docs_directory }) => {
  return await axiosService({
    url: u('/api/v1/company/index-from-directory'),
    method: 'POST',
    data: { company_name, docs_directory }
  });
};
export const listIndexedCompanies = async () => axiosService({ url: u('/api/v1/company/status'), method: 'GET' });
export const getCompanyIndexStatus = async (company_name) => axiosService({ url: u(`/api/v1/company/${company_name}`), method: 'GET' });
export const deleteCompanyIndex = async (company_name) => axiosService({ url: u(`/api/v1/company/${company_name}`), method: 'DELETE' });

// Agent 2: Eligibility Checker
export const checkEligibility = async ({ job_id, company_name }) => {
  return await axiosService({
    url: u(`/api/v1/agents/eligibility/check/${job_id}`),
    method: 'POST',
    data: { company_name }
  });
};

export const getEligibilityStatus = async (job_id) => axiosService({ url: u(`/api/v1/agents/eligibility/status/${job_id}`), method: 'GET' });
export const getEligibilityResult = async (job_id) => axiosService({ url: u(`/api/v1/agents/eligibility/result/${job_id}`), method: 'GET' });
export const getEligibilitySummary = async (job_id) => axiosService({ url: u(`/api/v1/agents/eligibility/summary/${job_id}`), method: 'GET' });
export const getRequirementsMap = async (job_id) => axiosService({ url: u(`/api/v1/agents/eligibility/requirements-map/${job_id}`), method: 'GET' });

// Agent 3: Proposal Creator
export const generateProposal = async ({ job_id, include_eligibility_insights = true, custom_notes = null }) => {
  return await axiosService({
    url: u(`/api/v1/agents/proposal/generate/${job_id}`),
    method: 'POST',
    data: { include_eligibility_insights, custom_notes }
  });
};
export const getProposalStatus = async (job_id) => axiosService({ url: u(`/api/v1/agents/proposal/status/${job_id}`), method: 'GET' });
export const getProposalResult = async (job_id) => axiosService({ url: u(`/api/v1/agents/proposal/result/${job_id}`), method: 'GET' });
export const getProposalHtml = async (job_id) => {
  const API_BASE = import.meta.env?.VITE_API_BASE_URL || '';
  const trim = (s) => (s || '').replace(/\/$/, '');
  const u = (path) => API_BASE ? `${trim(API_BASE)}${path}` : path;
  const ts = Date.now();
  const response = await fetch(u(`/api/v1/agents/proposal/html/${job_id}?t=${ts}`), {
    method: 'GET',
    headers: { 'Accept': 'text/html', 'Cache-Control': 'no-cache' },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Failed to fetch HTML: ${response.status}`);
  return await response.text();
};

export const saveProposalHtml = async (job_id, html_content) => {
  return await axiosService({
    url: u(`/api/v1/agents/proposal/html/${job_id}`),
    method: 'PUT',
    data: { html_content }
  });
};

export const downloadProposalPdf = async (job_id) => axiosService({
  url: u(`/api/v1/agents/proposal/download/${job_id}`),
  method: 'GET',
  responseType: 'blob',
  params: { t: Date.now() },
  headers: { 'Cache-Control': 'no-cache' }
});
export const getProposalAnswers = async (job_id) => axiosService({ url: u(`/api/v1/agents/proposal/answers/${job_id}`), method: 'GET' });
export const clearProposalCache = async (job_id) => axiosService({ url: u(`/api/v1/agents/proposal/cache/${job_id}`), method: 'DELETE' });

// PDF generation (server-side HTML→PDF)
export const generatePdfFromHtml = async ({ html, title = 'Document', filename = 'document.pdf', jobId = null }) => {
  if (!html || !html.trim()) throw new Error('HTML content is required');
  const res = await axiosService({
    url: u('/api/v1/pdf/generate'),
    method: 'POST',
    data: { html, title, filename, job_id: jobId },
    responseType: 'blob'
  });
  return res;
};

export const generatePdfFromMarkdown = async ({ markdown, title = 'Document', filename = 'document.pdf' }) => {
  if (!markdown || !markdown.trim()) throw new Error('Markdown content is required');
  const res = await axiosService({
    url: u('/api/v1/pdf/generate'),
    method: 'POST',
    data: { markdown, title, filename },
    responseType: 'blob'
  });
  return res;
};
