import { Download, Eye, Edit3, Save } from "lucide-react";

export default function ActionButtons({
  isReady,
  generating,
  jobId,
  hasEdits,
  downloading,
  onGenerate,
  onDownload,
  onToggleView,
  viewMode,
  onEmailResponse,
  saving,
  loading,
  onSave,
}) {
  return (
    <div className="flex flex-wrap gap-3">
      <button
        onClick={onGenerate}
        // disabled={!jobId || generating || isReady || !!loading}
        className="gap-2 w-[180px] bg-green-500 border-2 rounded-xl border-green-700 hover:bg-green-600 disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2 text-white font-medium transition-colors"
      >
        <span className="text-[14px]">
          {generating ? "Generating..." : isReady ? "Generated" : (loading ? "Generate Response" : "Generate Response")}
        </span>
      </button>

      {isReady && (
        <button
          onClick={onDownload}
          disabled={downloading}
          className="flex items-center justify-center gap-2 w-auto bg-green-500 border-2 rounded-xl border-green-700 hover:bg-green-600 disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2 text-white font-medium transition-colors"
        >
          <Download className="w-4 h-4" />
          <span className="text-[14px]">{downloading ? "Downloading..." : (hasEdits ? "Download Edited PDF" : "Download PDF")}</span>
        </button>
      )}

      <button
        onClick={onEmailResponse}
        disabled={generating || !isReady}
        className="gap-2 w-[180px] bg-green-500 border-2 rounded-xl border-green-700 hover:bg-green-600 px-4 py-2 text-white font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span className="text-[14px]">Email Response</span>
      </button>

      {isReady && (
        <button
          onClick={onToggleView}
          disabled={!!saving}
          className="flex items-center justify-center gap-2 w-auto bg-blue-500 border-2 rounded-xl border-blue-700 hover:bg-blue-600 px-4 py-2 text-white font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {viewMode === "edit" ? <Eye className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
          <span className="text-[14px]">{saving ? "Saving..." : (viewMode === "edit" ? "Preview" : "Edit")}</span>
        </button>
      )}
    </div>
  );
}
