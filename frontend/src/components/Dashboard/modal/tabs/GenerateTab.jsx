import { useEffect, useState, useRef } from "react";
import "../../../../styles/proposalStyle.css";
import { EditorContent } from "@tiptap/react";
import EditorToolbar from "./EditorToolbar";
import useProposalDownload from "./hooks/useProposalDownload";
import useProposalPreview from "./hooks/useProposalPreview";
import useProposalEditor from "./hooks/useProposalEditor";
import useProposalGeneration from "./hooks/useProposalGeneration";
import useEmailResponse from "./hooks/useEmailResponse";
import useProgressSimulation from "./hooks/useProgressSimulation";
import { saveProposalHtml } from "../../../../services/rfpApi.service";
import ActionButtons from "./ActionButtons";
import EmailResponseModal from "../../../EmailResponseModal";

export default function GenerateTab({ loading, data, jobId = null }) {
  const [content, setContent] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const printRef = useRef(null);
  const { editor, hasEdits, setHasEdits } = useProposalEditor({ content });

  const previewApi = useProposalPreview({ jobId, editor });
  const downloadApi = useProposalDownload({ jobId, editor, latestBlob: previewApi.latestBlob, latestFilename: previewApi.latestFilename });
  const { isProposalReady, generating, handleGenerate, pdfLoading, pdfError, loadHtmlContent, firstOpen, status, progressText, progressPercent } = useProposalGeneration({ jobId, setContent });
  const emailApi = useEmailResponse({ jobId, previewApi });
  
  // Progress simulation for better UX
  const progressSim = useProgressSimulation({ 
    isGenerating: generating || status === 'GENERATING' || status === 'CREATING_PROPOSAL' || status === 'IN_PROGRESS' || status === 'PENDING',
    realProgress: progressPercent,
    realStatus: status
  });

  

  const handleDownload = async () => {
    await downloadApi.download({ hasEdits });
    if (hasEdits) setHasEdits(false);
  };

  const handleSave = async () => {
    if (!editor || !jobId) return;
    try {
      const htmlContent = editor.getHTML();
      await saveProposalHtml(jobId, htmlContent);
      setHasEdits(false);
    } catch (error) {
      console.error('Failed to save edited HTML:', error);
    }
  };

  // Missing documents confirmation before generation
  const pendingDocs = Array.isArray(data?.what_needs_to_be_uploaded) ? data.what_needs_to_be_uploaded : [];
  const onGenerateClick = async () => {
    if (!jobId) return;
    if (isProposalReady || generating) return;
    if (pendingDocs.length > 0) {
      setConfirmOpen(true);
      return;
    }
    await handleGenerate();
  };

  const onConfirmProceed = async () => {
    setConfirmOpen(false);
    await handleGenerate();
  };


  const didAutoOpenPreview = useRef(false);
  useEffect(() => {
    if (isProposalReady && previewApi.viewMode === "edit" && !didAutoOpenPreview.current) {
      didAutoOpenPreview.current = true;
      previewApi.toggleViewMode({ hasEdits });
    }
  }, [isProposalReady, previewApi.viewMode, hasEdits]);

  // After a save completes, mark edits as saved so future preview toggles reuse cached/original PDF
  useEffect(() => {
    if (previewApi.justSaved && hasEdits) {
      setHasEdits(false);
    }
  }, [previewApi.justSaved, hasEdits]);


  // Email handling moved to useEmailResponse hook

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/** compute explicit in-progress state; NOT_STARTED should not show spinner */}
      {(() => {})()}
      <ActionButtons
        isReady={isProposalReady}
        generating={generating || status === 'GENERATING' || status === 'CREATING_PROPOSAL'}
        jobId={jobId}
        hasEdits={hasEdits}
        downloading={downloadApi.downloading}
        onGenerate={onGenerateClick}
        onDownload={handleDownload}
        onToggleView={() => previewApi.toggleViewMode({ hasEdits })}
        viewMode={previewApi.viewMode}
        onEmailResponse={emailApi.onEmailResponse}
        saving={previewApi.saving}
        loading={loading}
        onSave={handleSave}
      />

      <div className="flex-1 bg-white border border-gray-300 rounded-lg shadow-sm overflow-hidden flex flex-col">
        {editor && isProposalReady && previewApi.viewMode === "edit" && !pdfLoading && !pdfError && (
          <EditorToolbar editor={editor} hasEdits={hasEdits} />
        )}
        <div className="flex-1 overflow-y-auto bg-white">
          {pdfLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading proposal content...</p>
              </div>
            </div>
          ) : pdfError ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-red-600 p-4">
                <p className="mb-4">{pdfError}</p>
                <button
                  onClick={() => loadHtmlContent(jobId)}
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : !isProposalReady ? (
            (loading || firstOpen) ? (
              <div className="h-full w-full p-6">
                <div className="animate-pulse space-y-4 max-w-3xl mx-auto">
                  <div className="h-8 bg-gray-200 rounded w-2/3" />
                  <div className="h-4 bg-gray-200 rounded w-full" />
                  <div className="h-4 bg-gray-200 rounded w-5/6" />
                  <div className="h-4 bg-gray-200 rounded w-4/6" />
                  <div className="h-64 bg-gray-100 rounded-md" />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                { status === 'FAILED' ? (
                  <div className="text-center text-red-600">
                    <p className="text-lg font-medium mb-1">Proposal generation failed</p>
                    <p className="text-sm text-red-500 mb-3">Please retry. If the problem persists, check server logs.</p>
                    <button onClick={handleGenerate} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">Retry</button>
                  </div>
                ) : (generating || status === 'GENERATING' || status === 'CREATING_PROPOSAL' || status === 'IN_PROGRESS' || status === 'PENDING') ? (
                  <div className="text-center max-w-md mx-auto">
                    <div className="relative w-16 h-16 mx-auto mb-4">
                      <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600" />
                      <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-blue-700">
                        {Math.round(progressSim.displayProgress)}%
                      </div>
                    </div>
                    <p className="text-gray-700 font-medium">{progressSim.displayText}</p>
                    {progressText && (
                      <p className="text-gray-500 text-sm mt-1">{progressText}</p>
                    )}
                    <div className="mt-4">
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-out" style={{ width: `${Math.max(0, Math.min(100, progressSim.displayProgress))}%` }} />
                      </div>
                      <div className="flex justify-between text-xs text-gray-500 mt-1">
                        <span>0%</span>
                        <span>{Math.round(progressSim.displayProgress)}%</span>
                        <span>100%</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-500">
                    <p className="text-lg mb-2">No proposal generated yet</p>
                    <p className="text-sm">Click "Generate Response" to create a proposal</p>
                  </div>
                )}
              </div>
            )
          ) : previewApi.viewMode === "preview" ? (
            <div className="w-full h-full flex items-stretch relative">
              {previewApi.previewLoading ? (
                <div className="flex items-center justify-center h-full w-full">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                    <p className="text-gray-600">Preparing PDF preview...</p>
                  </div>
                </div>
              ) : previewApi.previewError ? (
                <div className="flex items-center justify-center h-full w-full">
                  <div className="text-center text-red-600 p-4">
                    <p className="mb-2">{previewApi.previewError}</p>
                    <button
                      onClick={() => previewApi.toggleViewMode({ hasEdits })}
                      className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                    >
                      Back to Edit
                    </button>
                  </div>
                </div>
              ) : previewApi.previewUrl ? (
                <>
                  <iframe title="Proposal PDF Preview" src={previewApi.previewUrl} className="w-full h-[calc(100vh-280px)]" />
                  {previewApi.saving && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
                      <div className="flex items-center gap-3 text-gray-700">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
                        <span className="text-sm font-medium">Saving...</span>
                      </div>
                    </div>
                  )}
                  {!previewApi.saving && previewApi.justSaved && (
                    <div className="absolute top-3 right-3 pointer-events-none">
                      <div className="rounded-md bg-green-100 text-green-700 px-3 py-1 text-sm font-medium shadow">Saved</div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center justify-center h-full w-full text-gray-500">No preview available</div>
              )}
            </div>
          ) : (
            <div ref={printRef} id="proposal-print" className="relative max-w-4xl mx-auto my-8 bg-white rounded-xl shadow-sm p-8">
              <EditorContent editor={editor} />
            </div>
          )}
        </div>
      </div>
      <EmailResponseModal
        open={emailApi.open}
        onClose={() => emailApi.setOpen(false)}
        title="Respond via Email"
        fetchEmails={emailApi.fetchEmails}
        latestProposalPdf={
          emailApi.latestAttachment || (previewApi.latestFilename ? { name: previewApi.latestFilename } : { name: hasEdits ? "Edited_Proposal.pdf" : "Proposal.pdf" })
        }
        onSend={emailApi.onSend}
        defaultSubject={emailApi.emailDefaults.subject}
        defaultBody={emailApi.emailDefaults.body}
      />

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setConfirmOpen(false)} />
          <div className="relative bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 p-6">
            <h3 className="text-lg font-semibold mb-2">Missing documents</h3>
            <p className="text-sm text-gray-600 mb-3">The following required documents are listed as needed. Do you want to proceed with generation anyway?</p>
            <div className="max-h-48 overflow-auto border rounded-md p-3 mb-4 bg-gray-50">
              {pendingDocs.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1 text-sm text-gray-700">
                  {pendingDocs.map((d, i) => (
                    <li key={`miss-doc-${i}`}>{d}</li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-gray-500">No items.</div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" className="px-3 py-2 rounded-md border bg-white text-gray-700 hover:bg-gray-50" onClick={() => setConfirmOpen(false)}>Cancel</button>
              <button type="button" className="px-3 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700" onClick={onConfirmProceed}>Proceed anyway</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}