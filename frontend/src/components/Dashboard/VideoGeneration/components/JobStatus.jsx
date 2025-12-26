import React from 'react';
import styles from '../VideoGeneration.module.css';

const JobStatus = ({ job, onDownload, onDelete, onRefresh }) => {
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  const formatDuration = (startDate, endDate) => {
    if (!startDate || !endDate) return 'N/A';
    const duration = new Date(endDate) - new Date(startDate);
    const minutes = Math.floor(duration / 60000);
    const seconds = Math.floor((duration % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return '⏳';
      case 'processing':
        return '⚙️';
      case 'completed':
        return '✅';
      case 'failed':
        return '❌';
      default:
        return '❓';
    }
  };

  const canDownload = job.status === 'completed' && job.result;
  const canDelete = job.status === 'completed' || job.status === 'failed';

  return (
    <div className={styles.jobCard}>
      <div className={styles.jobHeader}>
        <div>
          <div className={styles.jobId}>{job.job_id}</div>
          <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
            Created: {formatDate(job.created_at)}
          </div>
          {job.completed_at && (
            <div style={{ fontSize: '0.9rem', color: '#666' }}>
              Duration: {formatDuration(job.created_at, job.completed_at)}
            </div>
          )}
        </div>
        <div className={`${styles.jobStatus} ${styles[job.status]}`}>
          {getStatusIcon(job.status)} {job.status}
        </div>
      </div>

      {job.status === 'processing' && (
        <div className={styles.jobProgress}>
          <div className={styles.progressBar}>
            <div 
              className={styles.progressFill}
              style={{ width: `${job.progress}%` }}
            />
          </div>
          <div className={styles.progressText}>
            {job.progress}% - {job.message}
          </div>
        </div>
      )}

      {job.message && job.status !== 'processing' && (
        <div className={styles.jobMessage}>
          {job.message}
        </div>
      )}

      {job.result && (
        <div style={{ marginTop: '1rem' }}>
          <h4 style={{ marginBottom: '0.5rem', color: '#333' }}>Results:</h4>
          
          {job.result.final_video_path && (
            <div style={{ marginBottom: '0.5rem' }}>
              <strong>Final Video:</strong> {job.result.final_video_path}
            </div>
          )}
          
          {job.result.final_video_gcs_url && (
            <div style={{ marginBottom: '0.5rem' }}>
              <strong>GCS URL:</strong> 
              <a 
                href={job.result.final_video_gcs_url} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ color: '#667eea', marginLeft: '0.5rem' }}
              >
                View in Cloud Storage
              </a>
            </div>
          )}
          
          {job.result.segments && job.result.segments.length > 0 && (
            <div className={styles.segmentsList}>
              <h5 style={{ marginBottom: '0.5rem', color: '#333' }}>Generated Segments:</h5>
              {job.result.segments.map((segment, index) => (
                <div key={index} className={styles.segmentItem}>
                  <div className={styles.segmentIndex}>Segment {segment.index + 1}</div>
                  <div className={styles.segmentPrompt}>{segment.prompt}</div>
                  {segment.video_path && (
                    <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
                      Video: {segment.video_path}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className={styles.jobActions}>
        <button 
          className={styles.actionButton}
          onClick={() => onRefresh(job.job_id)}
          title="Refresh status"
        >
          🔄 Refresh
        </button>
        
        {canDownload && (
          <button 
            className={`${styles.actionButton} ${styles.primary}`}
            onClick={() => onDownload(job.job_id)}
          >
            📥 Download Video
          </button>
        )}
        
        {canDelete && (
          <button 
            className={`${styles.actionButton} ${styles.danger}`}
            onClick={() => onDelete(job.job_id)}
          >
            🗑️ Delete
          </button>
        )}
      </div>
    </div>
  );
};

export default JobStatus;
