import { useCallback, useMemo, useState } from "react";
import { performGetRequest } from "../../../../../services/sendRequet.service";
import axiosService from "../../../../../services/axios.service";
import { uploadHeader } from "../../../../../services/auth.service";

export default function useEmailResponse({ jobId, previewApi }) {
  const [open, setOpen] = useState(false);
  const [emailDefaults, setEmailDefaults] = useState({ subject: null, body: null });
  const [submissionDetails, setSubmissionDetails] = useState(null);

  const latestAttachment = useMemo(() => {
    if (previewApi.latestBlob && previewApi.latestFilename) {
      try {
        return new File([previewApi.latestBlob], previewApi.latestFilename, { type: "application/pdf" });
      } catch {
        return null;
      }
    }
    return null;
  }, [previewApi.latestBlob, previewApi.latestFilename]);

  const onEmailResponse = useCallback(async () => {
    try {
      if (!jobId) {
        setEmailDefaults({ subject: null, body: null });
        setOpen(true);
        return;
      }
      const d = await performGetRequest(`/api/v1/agents/interpreter/submission-details/${jobId}`);
      setSubmissionDetails(d || null);
      const title = d?.rfp_title || "RFP";
      const agency = d?.agency_name || d?.contact_info?.agency || "";
      const deadline = d?.submission_deadline ? new Date(d.submission_deadline).toLocaleString() : null;
      const solicitation = d?.solicitation_number || "";
      const subject = `Proposal submission for ${title}${solicitation ? ` (Solicitation ${solicitation})` : ''}`;
      const bodyLines = [];
      bodyLines.push("Hello,");
      bodyLines.push("");
      bodyLines.push(`Please find attached our proposal for ${title}${agency ? ` issued by ${agency}` : ''}${solicitation ? ` (Solicitation ${solicitation})` : ''}.`);
      if (deadline) bodyLines.push(`We understand the submission deadline is ${deadline}.`);
      if (d?.submission_instructions) bodyLines.push(`Per instructions: ${d.submission_instructions}`);
      bodyLines.push("");
      bodyLines.push("Kind regards,");
      bodyLines.push("Team");
      setEmailDefaults({ subject, body: bodyLines.join("\n") });
    } catch (e) {
      setEmailDefaults({ subject: null, body: null });
    } finally {
      setOpen(true);
    }
  }, [jobId]);

  const fetchEmails = useCallback(async () => {
    try {
      if (!jobId) return [];
      const d = await performGetRequest(`/api/v1/agents/interpreter/submission-details/${jobId}`);
      const emails = Array.isArray(d?.submission_emails) ? d.submission_emails : [];
      return emails.map((e) => ({ email: e }));
    } catch {
      return [];
    }
  }, [jobId]);

  const onSend = useCallback(async (payload) => {
    try {
      const fd = new FormData();
      const to = Array.isArray(payload?.to) ? payload.to.filter(Boolean) : [];
      fd.append('to_emails', to.join(','));
      const title = submissionDetails?.rfp_title || 'RFP';
      const agency = submissionDetails?.agency_name || submissionDetails?.contact_info?.agency || '';
      fd.append('rfp_title', title);
      if (agency) fd.append('agency_name', agency);
      if (payload?.body) fd.append('custom_message', payload.body);
      const file = latestAttachment || null;
      if (!file) {
        alert('No proposal PDF available. Please generate or preview the proposal first.');
        return;
      }
      if (file) {
        fd.append('proposal_pdf', file, file.name || 'Proposal.pdf');
      }
      await axiosService({ url: '/api/v1/agents/proposal/send-custom', method: 'POST', data: fd, headers: uploadHeader() });
      setOpen(false);
    } catch (e) {
      console.error('Failed to send email:', e);
      alert('Failed to send email. Please try again.');
    }
  }, [latestAttachment, submissionDetails]);

  return {
    open,
    setOpen,
    emailDefaults,
    setEmailDefaults,
    submissionDetails,
    latestAttachment,
    onEmailResponse,
    fetchEmails,
    onSend,
  };
}
