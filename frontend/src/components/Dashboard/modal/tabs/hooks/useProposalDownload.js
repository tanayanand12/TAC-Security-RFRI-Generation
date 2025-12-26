import { useCallback, useState } from "react";
import { downloadProposalPdf, generatePdfFromHtml } from "../../../../../services/rfpApi.service";

export default function useProposalDownload({ jobId, editor, latestBlob = null, latestFilename = null }) {
  const [downloading, setDownloading] = useState(false);

  const downloadEdited = useCallback(async () => {
    if (!jobId || !editor) return;
    try {
      setDownloading(true);
      const htmlContent = editor.getHTML();
      const inlined = wrapHtmlForPdf(htmlContent, { title: `Proposal ${jobId}` });
      const blob = await generatePdfFromHtml({ html: inlined, title: `Proposal ${jobId}`, filename: `${jobId}.pdf`, jobId });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `proposal-${jobId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }, [jobId, editor]);

  const downloadOriginal = useCallback(async () => {
    if (!jobId) return;
    setDownloading(true);
    try {
      const blob = latestBlob || await downloadProposalPdf(jobId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = latestFilename || `proposal-${jobId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }, [jobId, latestBlob, latestFilename]);

  const download = useCallback(async ({ hasEdits }) => {
    setDownloading(true);
    try {
      if (latestBlob) {
        const url = window.URL.createObjectURL(latestBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = latestFilename || `proposal-${jobId}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        return;
      }
      if (hasEdits) {
        await downloadEdited();
      } else {
        await downloadOriginal();
      }
    } finally {
      setDownloading(false);
    }
  }, [latestBlob, latestFilename, jobId, downloadEdited, downloadOriginal]);

  return { downloading, download, downloadEdited, downloadOriginal };
}

// Inline the critical proposal CSS to ensure the PDF generator respects page breaks & layout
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
    .proposal-style h1, .proposal-style h2, .proposal-style h3, .proposal-style h4 { break-inside: avoid; page-break-inside: avoid; }
    .proposal-style h1:not(:first-of-type) { break-before: page; page-break-before: always; }
    .proposal-style h1 + p, .proposal-style h1 + ul, .proposal-style h1 + ol,
    .proposal-style h2 + p, .proposal-style h2 + ul, .proposal-style h2 + ol,
    .proposal-style h3 + p, .proposal-style h3 + ul, .proposal-style h3 + ol { break-before: avoid; page-break-before: avoid; }
    .proposal-style table, .proposal-style ul, .proposal-style ol { break-inside: avoid; page-break-inside: avoid; }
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
