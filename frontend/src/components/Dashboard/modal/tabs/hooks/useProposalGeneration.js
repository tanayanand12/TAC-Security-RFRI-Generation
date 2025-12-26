import { useCallback, useEffect, useState } from "react";
import { generateProposal, getProposalStatus, getProposalHtml } from "../../../../../services/rfpApi.service";

export default function useProposalGeneration({ jobId, setContent }) {
  const [generating, setGenerating] = useState(false);
  const [proposal, setProposal] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState(null);
  const [firstOpen, setFirstOpen] = useState(true);
  const [status, setStatus] = useState("");
  const [progressPercent, setProgressPercent] = useState(null);
  const [progressText, setProgressText] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setFirstOpen(false), 800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer = null;

    const applyStatus = (s) => {
      const s1 = s?.generation_status || s?.status || "";
      const upper = String(s1).toUpperCase();
      setStatus(upper);
      // try to read optional fields
      const pct = typeof s?.progress_percent === 'number' ? s.progress_percent
        : typeof s?.progress === 'number' ? s.progress : null;
      setProgressPercent(pct);
      const txt = s?.progress_text || s?.message || "";
      setProgressText(txt);
      const isReady = upper === "PROPOSAL_CREATED" || upper === "CREATED" || upper === "COMPLETED";
      const isGenerating = upper === "GENERATING" || upper === "CREATING_PROPOSAL" || upper === "IN_PROGRESS" || upper === "PENDING";
      setGenerating(isGenerating);
      if (isReady) setProposal(s);
      return { isReady, isGenerating };
    };

    const poll = async () => {
      if (!jobId || cancelled) return;
      try {
        const s = await getProposalStatus(jobId);
        if (cancelled) return;
        const { isReady } = applyStatus(s || {});
        if (isReady) return; // stop polling
        // Always continue polling until ready (covers NOT_STARTED -> IN_PROGRESS transitions)
        timer = setTimeout(poll, 5000);
      } catch (_) {
        if (!cancelled) timer = setTimeout(poll, 5000);
      }
    };

    // initial status fetch when entering tab
    poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [jobId]);

  const loadHtmlContent = useCallback(async (id) => {
    if (!id) return;
    setPdfLoading(true);
    setPdfError(null);
    try {
      const html = await getProposalHtml(id);
      if (!html || html.trim().length === 0) {
        throw new Error('No HTML content received from API');
      }
      setContent(html);
    } catch (error) {
      console.error("Error loading HTML:", error);
      console.error("Error stack:", error.stack);
      setPdfError(`Failed to load proposal content (HTML): ${error.message}`);
    } finally {
      setPdfLoading(false);
    }
  }, [setContent]);

  useEffect(() => {
    const isReady = proposal?.status === "PROPOSAL_CREATED" || proposal?.status === "created" || proposal?.generation_status === "COMPLETED";
    if (isReady && jobId) {
      loadHtmlContent(jobId);
    }
  }, [proposal, jobId, loadHtmlContent]);

  const handleGenerate = async () => {
    if (!jobId) return;
    if (proposal?.status === "PROPOSAL_CREATED" || proposal?.generation_status === "COMPLETED") return;
    try {
      setGenerating(true);
      const res = await generateProposal({ job_id: jobId, include_eligibility_insights: true, custom_notes: null });
      // apply immediate status after trigger
      setProposal(res);
      setStatus(String(res?.generation_status || res?.status || "").toUpperCase());
    } catch (e) {
      console.error("Generate proposal failed", e);
      alert("Failed to generate proposal. Please try again.");
    } finally {
      // keep generating state driven by status poller
    }
  };

  const isProposalReady = proposal?.status === "PROPOSAL_CREATED" || proposal?.status === "created" || proposal?.generation_status === "COMPLETED" || status === "COMPLETED" || status === "PROPOSAL_CREATED" || status === "CREATED";

  return { proposal, isProposalReady, generating, handleGenerate, pdfLoading, pdfError, loadHtmlContent, firstOpen, status, progressText, progressPercent };
}
