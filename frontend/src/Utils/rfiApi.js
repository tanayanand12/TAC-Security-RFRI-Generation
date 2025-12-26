import { API_CONFIG } from './api.config.js';
import axiosService from '../services/axios.service';
import { performGetRequest } from '../services/sendRequet.service';

/**
 * Upload and process RFP/RFI file (Agent 1: RFP Interpreter)
 * This automatically starts processing - no separate process call needed
 * @param {File|Blob|string} file - File to upload, or URL to fetch file from
 * @param {string} description - Optional description
 * @returns {Promise<Object>} Response with job_id
 */
export async function uploadAndProcessRfp(file, description = null) {
  const endpoint = API_CONFIG.ENDPOINTS.RFP_INTERPRETER.UPLOAD_AND_PROCESS;
  
  try {
    // If file is a URL/string, fetch it first
    let fileBlob = file;
    if (typeof file === 'string') {
      const response = await fetch(file);
      if (!response.ok) {
        throw new Error(`Failed to fetch file from URL: ${response.statusText}`);
      }
      fileBlob = await response.blob();
    }

    // Create FormData for file upload
    const formData = new FormData();
    
    // Convert blob to File if needed
    const fileToUpload = fileBlob instanceof File 
      ? fileBlob 
      : new File([fileBlob], 'rfi-document.pdf', { type: fileBlob.type || 'application/pdf' });
    
    formData.append('file', fileToUpload);
    if (description) {
      formData.append('description', description);
    }

    const response = await axiosService({
      url: endpoint,
      method: 'POST',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    return response; // Should contain job_id
  } catch (error) {
    console.error('Error uploading and processing RFP:', error);
    throw error;
  }
}

/**
 * Get status of RFP processing job
 * @param {string} jobId - UUID of the job
 * @returns {Promise<Object>} Job status with interpreter_output if complete
 */
export async function getInterpreterStatus(jobId) {
  const endpoint = `${API_CONFIG.ENDPOINTS.RFP_INTERPRETER.STATUS}/${jobId}`;
  
  try {
    const response = await performGetRequest(endpoint);
    return response;
  } catch (error) {
    console.error('Error getting interpreter status:', error);
    throw error;
  }
}

/**
 * Get requirements map for frontend (Agent 2: Eligibility Checker)
 * @param {string} jobId - UUID of the job
 * @returns {Promise<Object>} Requirements map data formatted for frontend
 */
export async function getRequirementsMap(jobId) {
  const endpoint = `${API_CONFIG.ENDPOINTS.ELIGIBILITY.REQUIREMENTS_MAP}/${jobId}`;
  
  try {
    const response = await performGetRequest(endpoint);
    return response;
  } catch (error) {
    console.error('Error getting requirements map:', error);
    throw error;
  }
}

/**
 * Extract requirements map from interpreter output or fetch it
 * @param {Object} interpreterOutput - Interpreter output from status endpoint
 * @param {string} jobId - Optional job ID to fetch requirements map if not in output
 * @returns {Promise<Object>} Requirements map data
 */
export async function extractRequirementsMap(interpreterOutput, jobId = null) {
  // If we have interpreter output, we can extract basic data
  if (interpreterOutput) {
    // Map interpreter output to frontend format
    const requirementsMap = {
      what_needs_to_be_filled: [],
      what_needs_to_be_created: [],
      what_needs_to_be_uploaded: [],
      risks_red_flags_exclusions: [],
      response_strategy_recommendations: []
    };

    // Extract questions as "what needs to be filled"
    if (interpreterOutput.questions && Array.isArray(interpreterOutput.questions)) {
      requirementsMap.what_needs_to_be_filled = interpreterOutput.questions.map(q => q.question_text || q.questionText || '');
    }

    // Extract requirements as "what needs to be created"
    if (interpreterOutput.requirements_map && Array.isArray(interpreterOutput.requirements_map)) {
      requirementsMap.what_needs_to_be_created = interpreterOutput.requirements_map.map(r => r.requirement_text || r.requirementText || '');
    }

    // Try to get full requirements map from eligibility endpoint if jobId provided
    if (jobId) {
      try {
        const fullMap = await getRequirementsMap(jobId);
        if (fullMap && (fullMap.what_needs_to_be_filled || fullMap.whatNeedsToBeFilled)) {
          return {
            what_needs_to_be_filled: fullMap.what_needs_to_be_filled || fullMap.whatNeedsToBeFilled || [],
            what_needs_to_be_created: fullMap.what_needs_to_be_created || fullMap.whatNeedsToBeCreated || [],
            what_needs_to_be_uploaded: fullMap.what_needs_to_be_uploaded || fullMap.whatNeedsToBeUploaded || [],
            risks_red_flags_exclusions: fullMap.risks_red_flags_exclusions || fullMap.risksRedFlagsExclusions || [],
            response_strategy_recommendations: fullMap.response_strategy_recommendations || fullMap.responseStrategyRecommendations || []
          };
        }
      } catch (err) {
        console.warn('Could not fetch full requirements map, using interpreter output:', err);
      }
    }

    return requirementsMap;
  }

  // Fallback: return empty structure
  return {
    what_needs_to_be_filled: [],
    what_needs_to_be_created: [],
    what_needs_to_be_uploaded: [],
    risks_red_flags_exclusions: [],
    response_strategy_recommendations: []
  };
}
