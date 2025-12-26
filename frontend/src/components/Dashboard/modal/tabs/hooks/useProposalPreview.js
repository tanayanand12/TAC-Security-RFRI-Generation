import { useCallback, useEffect, useRef, useState } from "react";
import { downloadProposalPdf, generatePdfFromHtml, saveProposalHtml } from "../../../../../services/rfpApi.service";

export default function useProposalPreview({ jobId, editor }) {
  const [viewMode, setViewMode] = useState("edit");
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(null);
  const [latestBlob, setLatestBlob] = useState(null);
  const [latestFilename, setLatestFilename] = useState(null);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const debounceTimeoutRef = useRef(null);
  const skipNextDebounceRef = useRef(false);
  const buildSeqRef = useRef(0); // monotonically increasing build id
  const latestAppliedSeqRef = useRef(0);
  const inFlightRef = useRef(false);
  const pendingRebuildRef = useRef(false);

  const buildPreviewPdf = useCallback(async ({ hasEdits }) => {
    if (!jobId) return null;
    try {
      setPreviewError(null);
      setPreviewLoading(true);
      let blob;
      if (hasEdits && editor) {
        const htmlContent = editor.getHTML();
        const inlined = wrapHtmlForPdf(htmlContent, { title: `Proposal ${jobId}` });
        blob = await generatePdfFromHtml({ html: inlined, title: `Proposal ${jobId}`, filename: `proposal-${jobId}.pdf`, jobId });
        // filename derived but do not mutate state here to avoid races
      } else {
        blob = await downloadProposalPdf(jobId);
      }
      const url = window.URL.createObjectURL(blob);
      return { blob, url };
    } catch (e) {
      setPreviewError(`Failed to build preview: ${e.message}`);
      return null;
    } finally {
      setPreviewLoading(false);
    }
  }, [jobId, editor]);

  const toggleViewMode = useCallback(async ({ hasEdits }) => {
    if (viewMode === "edit") {
      let url = null;
      if (!hasEdits && latestBlob) {
        // Reuse cached blob without hitting API
        try {
          url = window.URL.createObjectURL(latestBlob);
        } catch {}
      }
      if (!url) {
        // We will run a manual build now; prevent the debounced handler from triggering a second call
        if (debounceTimeoutRef.current) {
          clearTimeout(debounceTimeoutRef.current);
          debounceTimeoutRef.current = null;
        }
        skipNextDebounceRef.current = true;
        const buildId = ++buildSeqRef.current;
        inFlightRef.current = true;
        const res = await buildPreviewPdf({ hasEdits });
        inFlightRef.current = false;
        if (res && buildId >= latestAppliedSeqRef.current) {
          latestAppliedSeqRef.current = buildId;
          setLatestFilename(`proposal-${jobId}.pdf`);
          setLatestBlob(res.blob);
          url = res.url;
        } else if (res) {
          // stale result
          try { window.URL.revokeObjectURL(res.url); } catch {}
        }
      }
      if (url) {
        if (previewUrl) {
          try { window.URL.revokeObjectURL(previewUrl); } catch {}
        }
        setPreviewUrl(url);
        setViewMode("preview");
      }
    } else {
      if (previewUrl) {
        try { window.URL.revokeObjectURL(previewUrl); } catch {}
      }
      setPreviewUrl(null);
      setViewMode("edit");
    }
  }, [viewMode, buildPreviewPdf, previewUrl, latestBlob]);

  useEffect(() => () => {
    if (previewUrl) {
      try { window.URL.revokeObjectURL(previewUrl); } catch {}
    }
  }, [previewUrl]);

  // Debounce-save 500ms after edits (runs in both modes). If in preview, also refresh iframe URL
  useEffect(() => {
    if (!editor) return;
    const handler = () => {
      if (debounceTimeoutRef.current) clearTimeout(debounceTimeoutRef.current);
      setSaving(true);
      debounceTimeoutRef.current = setTimeout(async () => {
        if (skipNextDebounceRef.current) {
          // Skip this scheduled build because a manual build was just performed
          skipNextDebounceRef.current = false;
          setSaving(false);
          return;
        }
        if (inFlightRef.current) {
          // mark to rebuild immediately after in-flight completes
          pendingRebuildRef.current = true;
          return;
        }
        // Save HTML using direct API call
        console.log('useProposalPreview: Saving HTML for jobId:', jobId);
        try {
          const htmlContent = editor.getHTML();
          console.log('useProposalPreview: HTML content length:', htmlContent.length);
          await saveProposalHtml(jobId, htmlContent);
          console.log('useProposalPreview: HTML saved successfully');
          setJustSaved(true);
          setTimeout(() => setJustSaved(false), 1200);
        } catch (error) {
          console.error('Failed to save edited HTML:', error);
        }
        const runBuild = async () => {
          const buildId = ++buildSeqRef.current;
          inFlightRef.current = true;
          const res = await buildPreviewPdf({ hasEdits: true });
          inFlightRef.current = false;
          if (!res) { setSaving(false); return; }
          if (buildId >= latestAppliedSeqRef.current) {
            latestAppliedSeqRef.current = buildId;
            setLatestFilename(`proposal-${jobId}.pdf`);
            setLatestBlob(res.blob);
            if (viewMode === "preview") {
              if (previewUrl) {
                try { window.URL.revokeObjectURL(previewUrl); } catch {}
              }
              setPreviewUrl(res.url);
            } else {
              // not in preview, just revoke the temporary url
              try { window.URL.revokeObjectURL(res.url); } catch {}
            }
          } else {
            try { window.URL.revokeObjectURL(res.url); } catch {}
          }
          setSaving(false);
          if (pendingRebuildRef.current) {
            pendingRebuildRef.current = false;
            // immediately run another build with the latest content
            setSaving(true);
            await runBuild();
          }
        };
        await runBuild();
      }, 500);
    };
    editor.on("update", handler);
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
      }
      setSaving(false);
      try { editor.off("update", handler); } catch {}
    };
  }, [editor, viewMode, buildPreviewPdf, previewUrl, jobId]);

  return { viewMode, previewUrl, previewLoading, previewError, setViewMode, toggleViewMode, latestBlob, latestFilename, saving, justSaved };
}

// Minimal inline CSS to ensure PDFs honor layout: includes proposal-style and page-break rules mirrored from proposalStyle.css
function wrapHtmlForPdf(bodyHtml, { title = 'Document' } = {}) {
  const css = `
    @page { margin: 0.75in; }
    .proposal-style { font-family: Helvetica, Arial, sans-serif; font-size: 11pt; line-height: 1.6; color: #333; }
    .proposal-style h1 { color: #1A5276; font-size: 24pt; font-weight: bold; margin-top: 0.5in; margin-bottom: 0.3in; border-bottom: 2pt solid #1A5276; padding-bottom: 0.1in; }
    .proposal-style h2 { color: #003366; font-size: 16pt; font-weight: bold; margin-top: 0.3in; margin-bottom: 0.15in; }
    .proposal-style h3 { color: #004080; font-size: 13pt; font-weight: bold; margin-top: 0.2in; margin-bottom: 0.1in; }
    .proposal-style p { margin-bottom: 0.15in; text-align: justify; overflow-wrap: anywhere; word-break: break-word; }
    .proposal-style table { width: 100%; border-collapse: collapse; margin: 0.2in 0; font-size: 10pt; table-layout: fixed; }
    .proposal-style th { background-color: #003366; color: #fff; padding: 0.1in; text-align: left; font-weight: bold; border: 1pt solid #003366; }
    .proposal-style td { padding: 0.08in; border: 1pt solid #ccc; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; white-space: normal; }
    /* Page-break & overlap fixes */
    .proposal-style h1, .proposal-style h2, .proposal-style h3, .proposal-style h4 { break-inside: avoid; page-break-inside: avoid; }
    .proposal-style h1:not(:first-of-type) { break-before: page; page-break-before: always; }
    .proposal-style h1 + p, .proposal-style h1 + ul, .proposal-style h1 + ol,
    .proposal-style h2 + p, .proposal-style h2 + ul, .proposal-style h2 + ol,
    .proposal-style h3 + p, .proposal-style h3 + ul, .proposal-style h3 + ol { break-before: avoid; page-break-before: avoid; }
    /* Tables: allow table to split, keep rows intact, repeat headers */
    .proposal-style table { break-inside: auto; page-break-inside: auto; }
    .proposal-style thead { display: table-header-group; }
    .proposal-style tfoot { display: table-footer-group; }
    .proposal-style tr { break-inside: avoid; page-break-inside: avoid; }
    /* Lists: allow natural splitting */
    .proposal-style ul, .proposal-style ol { break-inside: auto; page-break-inside: auto; }
    .proposal-style .cover-page { break-after: page; page-break-after: always; }
    .proposal-style .table-of-contents { break-after: page; page-break-after: always; }
    .proposal-style .cover-letter, .proposal-style h1.cover-letter, .proposal-style h2.cover-letter, .proposal-style h3.cover-letter { break-before: page; page-break-before: always; }
    @media print { .proposal-style h1, .proposal-style h2, .proposal-style h3 { margin-top: 0.4in; } }
  `;
  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>${escapeHtml(title)}</title>
      <style>${css}</style>
    </head>
    <body>
      <div class="proposal-style">${bodyHtml}</div>
    </body>
  </html>`;
}

function escapeHtml(s='') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
