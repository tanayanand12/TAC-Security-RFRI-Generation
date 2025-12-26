import React, { useState } from 'react';
import styles from './Company.module.css';
import { uploadAndIndexCompanyDocs } from '../../../services/rfpApi.service';

const CompanyUpload = () => {
  const [companyName, setCompanyName] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(selectedFiles);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!companyName.trim()) {
      setMessage('Please enter a company name');
      return;
    }
    
    if (files.length === 0) {
      setMessage('Please select at least one file');
      return;
    }

    setUploading(true);
    setMessage('Uploading and indexing documents...');

    try {
      const response = await uploadAndIndexCompanyDocs({
        company_name: companyName,
        files: files
      });
      
      setMessage(`Successfully uploaded and indexed ${files.length} documents for ${companyName}`);
      setFiles([]);
      setCompanyName('');
      e.target.reset();
      
    } catch (error) {
      console.error('Company upload error:', error);
      setMessage(`Upload failed: ${error.message || 'Unknown error'}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={styles.companyUploadContainer}>
      <div className={styles.uploadHeader}>
        <h2>Upload Company Documents</h2>
        <p>Upload your company's capability documents, past proposals, and qualifications to enable eligibility checking and proposal generation.</p>
      </div>

      <form onSubmit={handleSubmit} className={styles.uploadForm}>
        <div className={styles.formGroup}>
          <label htmlFor="companyName" className={styles.formLabel}>
            Company Name *
          </label>
          <input
            type="text"
            id="companyName"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className={styles.formInput}
            placeholder="Enter your company name"
            required
          />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="files" className={styles.formLabel}>
            Documents *
          </label>
          <input
            type="file"
            id="files"
            multiple
            onChange={handleFileChange}
            className={styles.fileInput}
            accept=".pdf,.doc,.docx,.txt"
            required
          />
          <div className={styles.fileInfo}>
            <p>Accepted formats: PDF, DOC, DOCX, TXT</p>
            {files.length > 0 && (
              <p className={styles.selectedFiles}>
                {files.length} file(s) selected: {files.map(f => f.name).join(', ')}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={uploading}
          className={`${styles.uploadButton} ${uploading ? styles.uploading : ''}`}
        >
          {uploading ? 'Uploading...' : 'Upload & Index Documents'}
        </button>
      </form>

      {message && (
        <div className={`${styles.message} ${message.includes('failed') ? styles.error : styles.success}`}>
          {message}
        </div>
      )}

      <div className={styles.uploadInfo}>
        <h3>Why Upload Company Documents?</h3>
        <ul>
          <li>Enables automatic eligibility checking against RFP requirements</li>
          <li>Provides context for AI-powered proposal generation</li>
          <li>Helps identify capability gaps and mitigation strategies</li>
          <li>Improves proposal quality with relevant company experience</li>
        </ul>
      </div>
    </div>
  );
};

export default CompanyUpload;
