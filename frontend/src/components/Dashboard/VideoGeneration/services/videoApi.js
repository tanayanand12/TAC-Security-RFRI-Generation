// API service for Video Generation module
// Connects to Video Chain Generator API via Vite proxy

const API_BASE_URL = '/video-api';

/**
 * Video Generation API Service
 */
class VideoApiService {
  
  /**
   * Generate video from text prompt
   * @param {Object} request - Prompt request object
   * @returns {Promise<Object>} - Job creation response
   */
  async generateFromPrompt(request) {
    try {
      const response = await fetch(`${API_BASE_URL}/generate/prompt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error generating video from prompt:', error);
      throw new Error(`Failed to start video generation: ${error.message}`);
    }
  }

  /**
   * Generate video from predefined segments
   * @param {Object} request - Segments request object
   * @returns {Promise<Object>} - Job creation response
   */
  async generateFromSegments(request) {
    try {
      const response = await fetch(`${API_BASE_URL}/generate/segments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error generating video from segments:', error);
      throw new Error(`Failed to start video generation: ${error.message}`);
    }
  }

  /**
   * Generate video from uploaded file
   * @param {File} file - Uploaded file
   * @param {Object} config - Video configuration
   * @returns {Promise<Object>} - Job creation response
   */
  async generateFromFile(file, config) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('model_type', config.model_type || 'veo3');
      formData.append('use_fast', config.use_fast || false);
      formData.append('duration_seconds', config.duration_seconds || 8);
      formData.append('generate_audio', config.generate_audio !== false);
      formData.append('upload_to_gcs', config.upload_to_gcs !== false);

      const response = await fetch(`${API_BASE_URL}/generate/file`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error generating video from file:', error);
      throw new Error(`Failed to start video generation: ${error.message}`);
    }
  }

  /**
   * Get job status
   * @param {string} jobId - Job ID
   * @returns {Promise<Object>} - Job status
   */
  async getJobStatus(jobId) {
    try {
      const response = await fetch(`${API_BASE_URL}/job/${jobId}/status`);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting job status:', error);
      throw new Error(`Failed to get job status: ${error.message}`);
    }
  }

  /**
   * List all jobs
   * @returns {Promise<Array>} - List of jobs
   */
  async listJobs() {
    try {
      const response = await fetch(`${API_BASE_URL}/jobs`);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error listing jobs:', error);
      throw new Error(`Failed to list jobs: ${error.message}`);
    }
  }

  /**
   * Delete a job
   * @param {string} jobId - Job ID
   * @returns {Promise<Object>} - Deletion response
   */
  async deleteJob(jobId) {
    try {
      const response = await fetch(`${API_BASE_URL}/job/${jobId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error deleting job:', error);
      throw new Error(`Failed to delete job: ${error.message}`);
    }
  }

  /**
   * Download video for a completed job
   * @param {string} jobId - Job ID
   * @returns {Promise<Blob>} - Video file blob
   */
  async downloadVideo(jobId) {
    try {
      const response = await fetch(`${API_BASE_URL}/download/${jobId}`);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
      }

      return await response.blob();
    } catch (error) {
      console.error('Error downloading video:', error);
      throw new Error(`Failed to download video: ${error.message}`);
    }
  }

  /**
   * Get available models
   * @returns {Promise<Object>} - Available models
   */
  async getModels() {
    try {
      const response = await fetch(`${API_BASE_URL}/models`);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting models:', error);
      throw new Error(`Failed to get models: ${error.message}`);
    }
  }

  /**
   * Health check
   * @returns {Promise<Object>} - Health status
   */
  async healthCheck() {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error checking health:', error);
      throw new Error(`Failed to check health: ${error.message}`);
    }
  }
}

// Create and export singleton instance
const videoApiService = new VideoApiService();
export default videoApiService;
