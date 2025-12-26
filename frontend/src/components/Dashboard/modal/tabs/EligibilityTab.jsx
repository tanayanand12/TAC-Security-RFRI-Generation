import { useRef, useState } from "react";
import { FileText, Upload, CheckCircle, AlertCircle, X as CloseIcon } from "lucide-react";
import Button from "../../../Common/Button";
import { uploadAndIndexCompanyDocs } from "../../../../services/rfpApi.service";

export default function EligibilityTab({ loading, data }) {
  const fileInputRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState({});
  const [uploading, setUploading] = useState({});

  const handleClickUpload = (idx) => {
    setActiveIndex(idx);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file != null && activeIndex != null) {
      setSelectedFiles((prev) => ({ ...prev, [activeIndex]: file }));
      try {
        setUploading((prev) => ({ ...prev, [activeIndex]: true }));
        await uploadAndIndexCompanyDocs({ files: [file] });
      } catch (err) {
        console.error("Upload & index failed:", err);
      } finally {
        setUploading((prev) => ({ ...prev, [activeIndex]: false }));
      }
    }
    e.target.value = "";
  };

  const handleClear = (idx) => {
    setSelectedFiles((prev) => {
      const next = { ...prev };
      delete next[idx];
      return next;
    });
  };

  const truncateName = (name, max = 28) => {
    if (!name) return "";
    if (name.length <= max) return name;
    const lastDot = name.lastIndexOf(".");
    const ext = lastDot > -1 ? name.slice(lastDot) : "";
    const base = lastDot > -1 ? name.slice(0, lastDot) : name;
    const keep = Math.max(1, max - ext.length - 3);
    return base.slice(0, keep) + "..." + ext;
  };

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="flex items-center gap-2 mb-2">
          <span className="text-muted-foreground">State:</span>
          <div className="w-5 h-5 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="flex items-center gap-3 mb-2">
          <span className="text-muted-foreground">State:</span>
          {(() => {
            const label = data?.response_strategy_recommendations?.[0] || "Unknown";
            const isRed = /\bRED\b/i.test(label);
            const isYellow = /\b(YELLOW|AMBER)\b/i.test(label);
            const isGreen = /\b(GREEN|GO)\b/i.test(label);
            const color = isRed ? "bg-red-500" : isYellow ? "bg-yellow-500" : isGreen ? "bg-green-500" : "bg-gray-300";
            return <span className={`flex items-center w-6 rounded-full h-6 ${color} gap-2`} title={label} />;
          })()}
        </div>
      )}

      <div className="bg-card-highlight p-4 rounded-lg border border-border">
        <h3 className="font-semibold text-foreground mb-3">Eligibility & Required Documents</h3>
        {loading && (
          <div className="flex justify-center items-center py-6">
            <div className="w-8 h-8 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && (
          <>
            <ul className="space-y-2 text-sm text-muted-foreground mb-4">
              {(data?.response_strategy_recommendations || []).map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>

            <div className="space-y-3">
              {(data?.what_needs_to_be_uploaded || []).map((doc, index) => {
                const isUploaded = selectedFiles[index];
                const isUploading = uploading[index];
                return (
                  <div key={index} className={`relative overflow-hidden rounded-xl border p-3 ${isUploaded ? "bg-green-50 border-green-200" : "bg-white border-gray-200"}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <div className={`flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${isUploaded ? "bg-green-100" : "bg-blue-100"}`}>
                          {isUploaded ? <CheckCircle className="w-4 h-4 text-green-600" /> : <FileText className="w-4 h-4 text-blue-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">{doc}</div>
                          <div className="text-xs text-gray-500 mt-0.5">{isUploaded ? "Uploaded" : "Click to upload"}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isUploaded ? (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full">
                              <CheckCircle className="w-3 h-3" />
                              {truncateName(selectedFiles[index]?.name || "")}
                            </span>
                            <button type="button" className="text-gray-400 hover:text-red-500 p-1 rounded" onClick={() => handleClear(index)} disabled={isUploading}>
                              <CloseIcon className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <Button type="button" onClick={() => handleClickUpload(index)} className="gap-2 bg-blue-600 hover:bg-blue-700 text-white" disabled={isUploading}>
                            {isUploading ? (
                              <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span className="text-xs">Uploading...</span>
                              </>
                            ) : (
                              <div className="flex gap-1">
                                <Upload className="w-4 h-4" />
                                <span className="text-xs font-medium">Upload</span>
                              </div>
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                    {isUploading && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 animate-pulse" />}
                  </div>
                );
              })}
              <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} accept=".pdf,.doc,.docx,.txt" />
              <div className="mt-2 p-3 bg-blue-50 rounded border border-blue-200 text-xs text-blue-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5" />
                <div>
                  {((data?.what_needs_to_be_uploaded || []).length === 0)
                    ? "No documents needed"
                    : `${Object.keys(selectedFiles).length} of ${(data?.what_needs_to_be_uploaded || []).length} documents uploaded`}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
