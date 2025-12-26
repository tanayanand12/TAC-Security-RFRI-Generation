import React, { useEffect, useState } from 'react';

import styles from "./Rfi.module.css";
const PdfPreviewer = ({ base64, fileName }) => {
  const [pdfUrl, setPdfUrl] = useState("");
  const [error, setError] = useState(null);
  
  console.log("PdfPreviewer received base64:", base64 ? `${base64.substring(0, 50)}...` : "missing");
  
  useEffect(() => {
    if (!base64) {
      console.log("No base64 data provided");
      return;
    }

    try {
      // Remove data URL prefix if present
      const base64Data = base64.replace(/^data:application\/pdf;base64,/, '');
      
      console.log("Decoding base64 data of length:", base64Data.length);
      const byteCharacters = atob(base64Data);
      const byteArray = new Uint8Array(byteCharacters.length);
      
      for (let i = 0; i < byteCharacters.length; i++) {
        byteArray[i] = byteCharacters.charCodeAt(i);
      }

      const blob = new Blob([byteArray], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
      setError(null);

      console.log("PDF URL created successfully:", url);

      return () => {
        console.log("Cleaning up PDF URL");
        URL.revokeObjectURL(url);
      };
    } catch (err) {
      console.error("Error creating PDF URL:", err);
      setError(err.message);
    }
  }, [base64]);

  if (error) {
    return (
      <div style={{ color: 'red', padding: '1rem' }}>
        Error loading PDF: {error}
      </div>
    );
  }

  if (!pdfUrl) {
    return <div className={styles.loading}>Loading PDF preview...</div>;
  }

  return (
    <div style={{ marginTop: "2rem", border: '1px solid #ddd', padding: '1rem', borderRadius: '8px' }}>
      
      <iframe
        src={pdfUrl}
        width="100%"
        height="600px"
        title="PDF Preview"
        style={{ border: "1px solid #ccc", borderRadius: "8px" }}
      />
      <div style={{ marginTop: '1rem' }}>
        <a href={pdfUrl} download={fileName || 'document.pdf'}>
          <button 
            style={{ 
              padding: '0.5rem 1rem', 
              background: '#007bff', 
              color: '#fff', 
              border: 'none', 
              borderRadius: '4px', 
              cursor: 'pointer' 
            }}
          >
            Download PDF
          </button>
        </a>
      </div>
    </div>
  );
};

const PdfModal = ({ isOpen, onClose, base64, fileName }) => {
  if (!isOpen) return null;
  useEffect(() => {
    console.log("PdfModal opened");
    fileName && console.log("File name:", fileName);
  }, []);
  return (
    <div className={styles.modalBackdrop}>
      <div className={styles.modalContent}>
        <button className={styles.closeButton} onClick={onClose}>✕</button>
        <PdfPreviewer base64={base64} fileName={fileName} />
      </div>
    </div>
  );
};

export default PdfModal;