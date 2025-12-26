import React, { useState, useEffect, useCallback } from 'react';
import styles from './VideoGeneration.module.css';
import VideoConfig from './components/VideoConfig';
import FileUpload from './components/FileUpload';
import JobStatus from './components/JobStatus';
import { useVideoModule } from '../../../hooks/useModuleData';
import { videoActions } from '../../../Store/slices/videoSlice';

const VideoGeneration = () => {
  const [activeTab, setActiveTab] = useState('prompt');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // Form states
  const [prompt, setPrompt] = useState('');
  const [targetSegments, setTargetSegments] = useState(null);
  const [segments, setSegments] = useState([{ index: 0, prompt: '', context_from_previous: '' }]);
  const [selectedFile, setSelectedFile] = useState(null);
  
  // Configuration state
  const [config, setConfig] = useState({
    model_type: 'veo3',
    use_fast: false,
    duration_seconds: 8,
    generate_audio: true,
    enhance_prompt: true,
    aspect_ratio: '16:9',
    person_generation: 'allow_adult',
    upload_to_gcs: true
  });

  // Use the video module hook
  const {
    jobs,
    currentJob,
    models,
    loading,
    error: moduleError,
    uploadProgress,
    generateFromPrompt,
    generateFromSegments,
    generateFromFile,
    getJobStatus,
    listJobs,
    deleteJob,
    downloadVideo,
    getModels
  } = useVideoModule();

  // Clear local errors when module error changes
  useEffect(() => {
    if (moduleError) {
      setError(moduleError);
      setSuccess(null);
    }
  }, [moduleError]);

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        await getModels();
        await listJobs();
      } catch (error) {
        console.error('Error loading initial data:', error);
        setError('Failed to load initial data');
      }
    };

    loadInitialData();
  }, [getModels, listJobs]);

  // Auto-refresh job statuses for processing jobs
  useEffect(() => {
    const interval = setInterval(() => {
      const processingJobs = jobs.filter(job => job.status === 'processing');
      if (processingJobs.length > 0) {
        processingJobs.forEach(job => {
          getJobStatus(job.job_id || job.id);
        });
      }
    }, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, [jobs, getJobStatus]);

  const refreshJob = async (jobId) => {
    try {
      await getJobStatus(jobId);
    } catch (error) {
      console.error('Error refreshing job:', error);
      setError('Failed to refresh job status');
    }
  };

  const handleGenerateFromPrompt = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const request = {
        prompt: prompt.trim(),
        target_segments: targetSegments,
        config: config,
        upload_to_gcs: config.upload_to_gcs
      };

      const response = await generateFromPrompt(request);
      
      setSuccess(`Video generation started! Job ID: ${response.job_id}`);
      setPrompt('');
      setTargetSegments(null);
      
      // Refresh jobs list
      await listJobs();
      
    } catch (error) {
      console.error('Error generating video:', error);
      setError(error.message || 'Failed to generate video from prompt');
    }
  };

  const handleGenerateFromSegments = async () => {
    const validSegments = segments.filter(seg => seg.prompt.trim());
    if (validSegments.length === 0) {
      setError('Please enter at least one segment prompt');
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const request = {
        segments: validSegments,
        config: config,
        upload_to_gcs: config.upload_to_gcs
      };

      const response = await generateFromSegments(request);
      
      setSuccess(`Video generation started! Job ID: ${response.job_id}`);
      
      // Refresh jobs list
      await listJobs();
      
    } catch (error) {
      console.error('Error generating video:', error);
      setError(error.message || 'Failed to generate video from segments');
    }
  };

  const handleGenerateFromFile = async () => {
    if (!selectedFile) {
      setError('Please select a file');
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const response = await generateFromFile(selectedFile, config);
      
      setSuccess(`Video generation started! Job ID: ${response.job_id}`);
      setSelectedFile(null);
      
      // Refresh jobs list
      await listJobs();
      
    } catch (error) {
      console.error('Error generating video:', error);
      setError(error.message || 'Failed to generate video from file');
    }
  };

  const handleDownloadVideo = async (jobId) => {
    try {
      const result = await downloadVideo(jobId);
      
      // Check if result is already a blob
      let blob;
      if (result instanceof Blob) {
        blob = result;
      } else if (result && result.data instanceof Blob) {
        blob = result.data;
      } else if (result && typeof result === 'object' && result.arrayBuffer) {
        // If it's a response object, get the blob
        blob = await result.blob();
      } else {
        throw new Error('Invalid response format for video download');
      }
      
      // Verify we have a valid blob
      if (!blob || !(blob instanceof Blob)) {
        throw new Error('Failed to get video blob');
      }
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${jobId}_video.mp4`;
      document.body.appendChild(a);
      a.click();
      
      // Clean up
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setSuccess('Video downloaded successfully');
      
    } catch (error) {
      console.error('Error downloading video:', error);
      setError(`Failed to download video: ${error.message}`);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Are you sure you want to delete this job?')) {
      return;
    }

    try {
      await deleteJob(jobId);
      setSuccess('Job deleted successfully');
      await listJobs(); // Refresh jobs list
    } catch (error) {
      console.error('Error deleting job:', error);
      setError('Failed to delete job');
    }
  };

  const addSegment = () => {
    setSegments(prev => [...prev, { 
      index: prev.length, 
      prompt: '', 
      context_from_previous: '' 
    }]);
  };

  const removeSegment = (index) => {
    setSegments(prev => prev.filter((_, i) => i !== index));
  };

  const updateSegment = (index, field, value) => {
    setSegments(prev => prev.map((seg, i) => 
      i === index ? { ...seg, [field]: value } : seg
    ));
  };

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccess(null);
  }, []);

  // Clear messages after 5 seconds
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(clearMessages, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, success, clearMessages]);

  const renderPromptTab = () => (
    <div className={styles.generationCard}>
      <h2 style={{ marginBottom: '1.5rem', color: '#333' }}>Generate from Prompt</h2>
      
      <div className={styles.formGroup}>
        <label className={styles.formLabel}>Video Prompt</label>
        <textarea
          className={styles.formTextarea}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the video you want to generate... (e.g., 'A sunset over mountains with birds flying')"
          disabled={loading}
        />
      </div>

      <div className={styles.formGroup}>
        <label className={styles.formLabel}>Target Segments (Optional)</label>
        <input
          type="number"
          className={styles.formInput}
          value={targetSegments || ''}
          onChange={(e) => setTargetSegments(e.target.value ? parseInt(e.target.value) : null)}
          placeholder="Number of video segments (leave empty for auto)"
          min="1"
          max="20"
          disabled={loading}
        />
        <small style={{ color: '#666', fontSize: '0.8rem' }}>
          If not specified, the system will automatically determine the optimal number of segments
        </small>
      </div>

      <VideoConfig config={config} onChange={setConfig} models={models} disabled={loading} />

      <button
        className={styles.generateButton}
        onClick={handleGenerateFromPrompt}
        disabled={loading || !prompt.trim()}
      >
        {loading && <span className={styles.loadingSpinner} />}
        {loading ? 'Generating...' : 'Generate Video from Prompt'}
      </button>
    </div>
  );

  const renderSegmentsTab = () => (
    <div className={styles.generationCard}>
      <h2 style={{ marginBottom: '1.5rem', color: '#333' }}>Generate from Segments</h2>
      
      <div className={styles.formGroup}>
        <label className={styles.formLabel}>Video Segments</label>
        {segments.map((segment, index) => (
          <div key={index} style={{ 
            border: '1px solid #ddd', 
            borderRadius: '8px', 
            padding: '1rem', 
            marginBottom: '1rem',
            background: '#f8f9fa'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h4 style={{ margin: 0, color: '#333' }}>Segment {index + 1}</h4>
              {segments.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSegment(index)}
                  disabled={loading}
                  style={{
                    background: '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '0.25rem 0.5rem',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontSize: '0.8rem',
                    opacity: loading ? 0.6 : 1
                  }}
                >
                  Remove
                </button>
              )}
            </div>
            
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Prompt</label>
              <textarea
                className={styles.formTextarea}
                value={segment.prompt}
                onChange={(e) => updateSegment(index, 'prompt', e.target.value)}
                placeholder="Describe this segment of the video..."
                rows="3"
                disabled={loading}
              />
            </div>
            
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Context from Previous (Optional)</label>
              <input
                type="text"
                className={styles.formInput}
                value={segment.context_from_previous}
                onChange={(e) => updateSegment(index, 'context_from_previous', e.target.value)}
                placeholder="Any context to carry over from the previous segment..."
                disabled={loading}
              />
            </div>
          </div>
        ))}
        
        <button
          type="button"
          onClick={addSegment}
          disabled={loading}
          style={{
            background: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            padding: '0.75rem 1.5rem',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '0.9rem',
            opacity: loading ? 0.6 : 1
          }}
        >
          + Add Segment
        </button>
      </div>

      <VideoConfig config={config} onChange={setConfig} models={models} disabled={loading} />

      <button
        className={styles.generateButton}
        onClick={handleGenerateFromSegments}
        disabled={loading || segments.every(seg => !seg.prompt.trim())}
      >
        {loading && <span className={styles.loadingSpinner} />}
        {loading ? 'Generating...' : 'Generate Video from Segments'}
      </button>
    </div>
  );

  const renderFileTab = () => (
    <div className={styles.generationCard}>
      <h2 style={{ marginBottom: '1.5rem', color: '#333' }}>Generate from File</h2>
      
      <div className={styles.formGroup}>
        <label className={styles.formLabel}>Upload File</label>
        <FileUpload
          onFileSelect={setSelectedFile}
          onFileRemove={() => setSelectedFile(null)}
          selectedFile={selectedFile}
          disabled={loading}
        />
        <small style={{ color: '#666', fontSize: '0.8rem', display: 'block', marginTop: '0.5rem' }}>
          Supported formats: .txt, .json, .csv, .jpg, .jpeg, .png, .svg (max 10MB)
        </small>
        
        {uploadProgress > 0 && uploadProgress < 100 && (
          <div className={styles.uploadProgress}>
            <div className={styles.progressBar}>
              <div 
                className={styles.progressFill}
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <div className={styles.progressText}>
              Uploading: {uploadProgress}%
            </div>
          </div>
        )}
      </div>

      <VideoConfig config={config} onChange={setConfig} models={models} disabled={loading} />

      <button
        className={styles.generateButton}
        onClick={handleGenerateFromFile}
        disabled={loading || !selectedFile}
      >
        {loading && <span className={styles.loadingSpinner} />}
        {loading ? 'Generating...' : 'Generate Video from File'}
      </button>
    </div>
  );

  return (
    <div>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>Video Generation</h1>
          <p className={styles.subtitle}>
          Generate adaptive video modules for real-time clinician training and therapy guidance.
          </p>
        </header>

        <div className={styles.generationTabs}>
          <button
            className={`${styles.tabButton} ${activeTab === 'prompt' ? styles.active : ''}`}
            onClick={() => setActiveTab('prompt')}
            disabled={loading}
          >
            📝 Text Prompt
          </button>
          <button
            className={`${styles.tabButton} ${activeTab === 'segments' ? styles.active : ''}`}
            onClick={() => setActiveTab('segments')}
            disabled={loading}
          >
            🎬 Segments
          </button>
          <button
            className={`${styles.tabButton} ${activeTab === 'file' ? styles.active : ''}`}
            onClick={() => setActiveTab('file')}
            disabled={loading}
          >
            📁 File Upload
          </button>
        </div>

        {error && (
          <div className={styles.errorMessage}>
            <span>❌</span>
            {error}
            <button 
              onClick={clearMessages} 
              style={{ marginLeft: '1rem', background: 'transparent', border: 'none', color: '#dc3545', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
        )}

        {success && (
          <div className={styles.successMessage}>
            <span>✅</span>
            {success}
            <button 
              onClick={clearMessages} 
              style={{ marginLeft: '1rem', background: 'transparent', border: 'none', color: '#28a745', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
        )}

        {activeTab === 'prompt' && renderPromptTab()}
        {activeTab === 'segments' && renderSegmentsTab()}
        {activeTab === 'file' && renderFileTab()}

        {jobs.length > 0 && (
          <div className={styles.jobsSection}>
            <h2 className={styles.jobsTitle}>
              Generation Jobs ({jobs.length})
              <button 
                onClick={listJobs}
                disabled={loading}
                style={{
                  marginLeft: '1rem',
                  padding: '0.5rem 1rem',
                  background: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '0.8rem',
                  opacity: loading ? 0.6 : 1
                }}
              >
                🔄 Refresh All
              </button>
            </h2>
            <div className={styles.jobsList}>
              {jobs.map((job, index) => (
                <JobStatus
                  key={job.job_id || job.id || `job-${index}`}
                  job={job}
                  onDownload={handleDownloadVideo}
                  onDelete={handleDeleteJob}
                  onRefresh={refreshJob}
                />
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className={styles.loadingOverlay}>
            <div className={styles.loadingSpinner} />
            <div>Processing your request...</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoGeneration;