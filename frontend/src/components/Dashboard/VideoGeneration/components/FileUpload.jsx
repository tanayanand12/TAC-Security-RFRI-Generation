import React, { useState, useRef } from 'react';
import styles from '../VideoGeneration.module.css';

const FileUpload = ({ onFileSelect, onFileRemove, selectedFile, disabled }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileSelect = (file) => {
    // Validate file type - Updated to match your requirements
    const allowedTypes = ['.txt', '.json', '.csv', '.jpg', '.jpeg', '.png', '.svg'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!allowedTypes.includes(fileExtension)) {
      alert('Please select a .txt, .json, .csv, .jpg, .jpeg, .png, or .svg file');
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      alert('File size must be less than 10MB');
      return;
    }

    onFileSelect(file);
  };

  const handleInputChange = (e) => {
    if (e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleRemoveFile = () => {
    onFileRemove();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop().toLowerCase();
    switch (ext) {
      case 'txt':
        return '📄';
      case 'json':
        return '📋';
      case 'csv':
        return '📊';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'svg':
        return '🖼️';
      default:
        return '📁';
    }
  };

  if (selectedFile) {
    return (
      <div className={styles.fileUploadArea} style={{ borderColor: '#28a745', background: 'rgba(40, 167, 69, 0.1)' }}>
        <div className={styles.fileUploadIcon}>{getFileIcon(selectedFile.name)}</div>
        <div style={{ color: '#28a745', fontWeight: '600', marginBottom: '0.5rem' }}>
          File Selected
        </div>
        <div style={{ color: '#333', marginBottom: '0.25rem' }}>
          <strong>{selectedFile.name}</strong>
        </div>
        <div style={{ color: '#666', fontSize: '0.9rem' }}>
          Size: {formatFileSize(selectedFile.size)}
        </div>
        <button
          type="button"
          onClick={handleRemoveFile}
          style={{
            marginTop: '1rem',
            padding: '0.5rem 1rem',
            background: '#dc3545',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '0.9rem'
          }}
        >
          Remove File
        </button>
      </div>
    );
  }

  return (
    <div
      className={`${styles.fileUploadArea} ${isDragOver ? styles.dragover : ''} ${disabled ? styles.disabled : ''}`}
      onDragOver={disabled ? undefined : handleDragOver}
      onDragLeave={disabled ? undefined : handleDragLeave}
      onDrop={disabled ? undefined : handleDrop}
      onClick={disabled ? undefined : () => fileInputRef.current?.click()}
      style={{
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.json,.csv,.jpg,.jpeg,.png,.svg"
        onChange={handleInputChange}
        disabled={disabled}
        style={{ display: 'none' }}
      />
      
      <div className={styles.fileUploadIcon}>📤</div>
      <div className={styles.fileUploadText}>
        {disabled ? 'File upload disabled during processing' : 'Drop your file here or click to browse'}
      </div>
      <div className={styles.fileUploadSubtext}>
        Supported formats: .txt, .json, .csv, .jpg, .jpeg, .png, .svg (max 10MB)
      </div>
    </div>
  );
};

export default FileUpload;
