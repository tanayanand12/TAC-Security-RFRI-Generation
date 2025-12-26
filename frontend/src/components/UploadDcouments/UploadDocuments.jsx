import React from "react";
import styles from "./UploadDocuments.module.css";
import { calculateRelevanceScore } from "../../services/rfpApi.service";
import { API_CONFIG } from "../../Utils/api.config";

const UploadDocuments = () => {
  const [file, setFile] = React.useState(null);
  const [description, setDescription] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [scoring, setScoring] = React.useState(false);
  const fileInputRef = React.useRef(null);

  const onChooseClick = () => {
    fileInputRef.current?.click();
  };

  const onFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setStatus("");
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setStatus("Please choose a .pdf, .doc, or .docx file.");
      return;
    }
    try {
      setUploading(true);
      setStatus("");
      const form = new FormData();
      form.append("file", file);
      if (description) form.append("description", description);

      const uploadUrl = API_CONFIG.BASE_URL + API_CONFIG.ENDPOINTS.RFP_INTERPRETER.UPLOAD_AND_PROCESS;
      const res = await fetch(uploadUrl, {
        method: "POST",
        body: form,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(data?.detail || `Upload failed (${res.status})`);
        return;
      }
      
      // Upload complete - reset button state immediately
      setUploading(false);
      setStatus(`Uploaded: Job ID ${data.job_id}`);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      // Immediately trigger relevance scoring for this uploaded job (non-blocking)
      if (data?.job_id) {
        try {
          setScoring(true);
          await calculateRelevanceScore(data.job_id);
          setStatus((prev) => `${prev} • Scoring completed`);
        } catch (scoreErr) {
          console.warn("Relevance score error", scoreErr);
          setStatus((prev) => `${prev} • Scoring failed`);
        } finally {
          setScoring(false);
        }
      }
    } catch (err) {
      setStatus("Upload error. Please try again.");
    } finally {
      if (uploading) {
        setUploading(false);
      }
    }
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Upload Documents</h1>
      <p className={styles.subtitle}>
        Securely upload financial documents for analysis and processing
      </p>

      <form onSubmit={onSubmit} className={styles.uploadBox}>
        <p className={styles.uploadText}>Upload your documents</p>
        <p className={styles.uploadSubText}>
          Drag and drop files here, or click to browse your computer
        </p>
        <p className={styles.supportedText}>
          Supports: PDF, Word (.pdf, .doc, .docx)
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx"
          style={{ display: "none" }}
          onChange={onFileChange}
        />

        <div style={{ display: "flex", gap: 12, alignItems: "center" , justifyContent: "center" }}>
          <button type="button" className={styles.chooseBtn} onClick={onChooseClick}>
            {file ? "Change File" : "Choose File"}
          </button>
          {file && <span style={{ fontSize: 12 }}>{file.name}</span>}
        </div>

        <div style={{ marginTop: 12 }}>
          <textarea
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={styles.descriptionTextarea}
          />
        </div>

        <div style={{ marginTop: 16 }}>
          <button type="submit" className={styles.chooseBtn} disabled={uploading}>
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </div>

        {status && (
          <div style={{ marginTop: 12, fontSize: 12 }}>
            {status}
            {scoring && <span> • Calculating relevance score...</span>}
          </div>
        )}
      </form>

      <div className={styles.guidelinesBox}>
        <h2 className={styles.guidelinesTitle}>Document Upload Guidelines</h2>
        <ul className={styles.guidelinesList}>
          <li>
            <strong>• Financial Statements:</strong> Upload current and historical P&L,
            Balance Sheet, and Cash Flow statements
          </li>
          <li>
            <strong>• Bank Statements:</strong> Recent 3–6 months of business bank account statements
          </li>
          <li>
            <strong>• Tax Documents:</strong> Previous year tax returns and quarterly filings
          </li>
          <li>
            <strong>• Contracts & Agreements:</strong> Key vendor contracts, loan agreements, and legal documents
          </li>
          <li>
            <strong>• Payroll Records:</strong> Recent payroll summaries and employee benefit information
          </li>
        </ul>
      </div>
    </div>
  );
};

export default UploadDocuments;
