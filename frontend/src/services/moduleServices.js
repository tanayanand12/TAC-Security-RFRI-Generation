// src/services/moduleServices.js
import { performGetRequest, performPostRequest, performDeleteRequest } from '../Utils/apiService.js';
import { API_CONFIG } from '../Utils/api.config.js';

// Module 1: Research & Literature Review Services
export const researchService = {
  async searchLiterature(searchParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.RESEARCH.SEARCH,
      body: {
        query: searchParams.query,
        device: searchParams.device,
        sources: searchParams.sources,
        filters: searchParams.filters
      }
    });
  },

  async getPredicateDevices(deviceType) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.RESEARCH.PREDICATE_DEVICES,
      query: { deviceType }
    });
  },

  async analyzeLiterature(analysisParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.RESEARCH.LITERATURE_ANALYSIS,
      body: analysisParams
    });
  }
};

// Module 2: Clinical Protocol Design & Optimization Services
export const protocolService = {
  async analyzeProtocol(protocolData) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.PROTOCOL.ANALYZE,
      body: {
        population: protocolData.population,
        inclusion: protocolData.inclusion,
        exclusion: protocolData.exclusion,
        intervention: protocolData.intervention,
        primaryEndpoint: protocolData.primaryEndpoint,
        secondaryEndpoints: protocolData.secondaryEndpoints,
        followUpDuration: protocolData.followUpDuration,
        powerAnalysis: protocolData.powerAnalysis,
        significanceLevel: protocolData.significanceLevel
      }
    });
  },

  async optimizeEndpoints(endpointData) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.PROTOCOL.OPTIMIZE,
      body: endpointData
    });
  },

  async validateProtocol(protocolId) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.PROTOCOL.VALIDATE,
      query: { protocolId }
    });
  },
  async getInclusionExclusionCriteria(queryData) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.PROTOCOL.INCLUSION_EXCLUSION,
      body: {
        user_query: queryData.user_query,
        local_model_id: queryData.local_model_id || 'restorative-therapies',
        context: queryData.context || {}
      }
    });
  }
};

// Module 3: Trial Data Management & Real-Time Monitoring Services
export const trialService = {
  async getSiteStatus() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.TRIAL.SITES
    });
  },

  async getEnrollmentData(dateRange) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.TRIAL.ENROLLMENT,
      query: dateRange
    });
  },

  async getTrialAlerts() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.TRIAL.ALERTS
    });
  },

  async getMonitoringData() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.TRIAL.MONITORING
    });
  }
};

// Module 4: Endpoint Analytics & Comparative Benchmarking Services
export const endpointService = {
  async analyzeEndpoints(endpointParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.ENDPOINT.ANALYTICS,
      body: {
        selectedEndpoints: endpointParams.selectedEndpoints,
        deviceCategory: endpointParams.deviceCategory,
        comparatorDevices: endpointParams.comparatorDevices
      }
    });
  },

  async compareWithPredicate(comparisonParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.ENDPOINT.COMPARISON,
      body: comparisonParams
    });
  },

  async getBenchmarkingData(benchmarkParams) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.ENDPOINT.BENCHMARKING,
      query: benchmarkParams
    });
  },
  async getBenchmarkAnalysis(benchmarkParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.ENDPOINT.BENCHMARK,
      body: benchmarkParams
    });
  }
};

// Module 5: Predictive Endpoint Recommendations & Validation Services
export const predictiveService = {
  async getRecommendations(requestData) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.PREDICTIVE.RECOMMENDATIONS,
      body: {
        query: requestData.query,
        csv_model_id: requestData.csv_model_id || 'ct_endpoints1',
        docs_model_id: requestData.docs_model_id || 'restorative-therapies',
        top_k_docs: requestData.top_k_docs || 8,
        top_k_csv: requestData.top_k_csv || 12,
        return_trials: requestData.return_trials || 6
      }
    });
  },

  async validateEndpoints(validationParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.PREDICTIVE.VALIDATION,
      body: validationParams
    });
  },

  async getSimilarTrials(trialParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.PREDICTIVE.SIMILARITY,
      body: trialParams
    });
  }
  
};



// Module 6: Automated Coding & Reimbursement Services
export const codingService = {
  async analyzeEncounter(encounterData) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.CODING.ANALYZE,
      body: {
        patientId: encounterData.patientId,
        procedures: encounterData.procedures,
        diagnoses: encounterData.diagnoses,
        provider: encounterData.provider,
        insurance: encounterData.insurance
      }
    });
  },

  async getCodeSuggestions(clinicalData) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.CODING.SUGGESTIONS,
      body: clinicalData
    });
  },

  async validateCoding(codingData) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.CODING.VALIDATION,
      body: codingData
    });
  }
};

// Module 7: Real-Time Patient Care & Precision Medicine Services
export const patientService = {
  async getPatientVitals(patientId) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.PATIENT.VITALS,
      query: { patientId }
    });
  },

  async getPatientRecommendations(patientId, clinicalData) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.PATIENT.RECOMMENDATIONS,
      body: { patientId, clinicalData }
    });
  },

  async getPatientAlerts(patientId) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.PATIENT.ALERTS,
      query: { patientId }
    });
  }
};

// Module 8: Clinician Decision Support Services
export const clinicianService = {
  async searchGuidelines(searchQuery) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.CLINICIAN.GUIDELINES,
      query: { search: searchQuery }
    });
  },

  async getAlerts() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.CLINICIAN.ALERTS
    });
  },

  async generateDocumentation(documentationData) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.CLINICIAN.DOCUMENTATION,
      body: documentationData
    });
  }
};

// Module 9: Device Integration & IoT Connectivity Services
export const deviceService = {
  async getDeviceStatus() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.DEVICE.STATUS
    });
  },

  async getDataStreams() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.DEVICE.STREAMS
    });
  },

  async getConnectors() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.DEVICE.CONNECTORS
    });
  }
};

// Module 10: Post-Market Support & Training Services
export const supportService = {
  async getTrainingModules() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.SUPPORT.TRAINING
    });
  },

  async getSupportTickets() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.SUPPORT.TICKETS
    });
  },

  async sendChatMessage(message) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.SUPPORT.CHAT,
      body: { message }
    });
  }
};

// Video Generation Services
export const videoService = {
  async generateFromPrompt(request) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.VIDEO.GENERATE_PROMPT,
      body: request
    });
  },

  async generateFromSegments(request) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.VIDEO.GENERATE_SEGMENTS,
      body: request
    });
  },

  async generateFromFile(file, config) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('model_type', config.model_type || 'veo3');
    formData.append('use_fast', config.use_fast || false);
    formData.append('duration_seconds', config.duration_seconds || 8);
    formData.append('generate_audio', config.generate_audio !== false);
    formData.append('upload_to_gcs', config.upload_to_gcs !== false);

    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.VIDEO.GENERATE_FILE,
      body: formData,
      headers: {
        // Remove Content-Type to let browser set it with boundary for FormData
      }
    });
  },

  async getJobStatus(jobId) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.VIDEO.JOB_STATUS.replace('{jobId}', jobId)
    });
  },

  async listJobs() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.VIDEO.LIST_JOBS
    });
  },

  async deleteJob(jobId) {
    return performDeleteRequest({
      path: API_CONFIG.ENDPOINTS.VIDEO.DELETE_JOB.replace('{jobId}', jobId)
    });
  },

  async downloadVideo(jobId) {
    // Special handling for video download - need to get blob response
    const url = buildUrl(API_CONFIG.BASE_URL, API_CONFIG.ENDPOINTS.VIDEO.DOWNLOAD.replace('{jobId}', jobId));
    
    try {
      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Accept': 'video/mp4, application/octet-stream'
        }
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Download failed: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      // Return the blob directly
      return await response.blob();
    } catch (error) {
      console.error('Video download error:', error);
      throw error;
    }
  },

  async getModels() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.VIDEO.MODELS
    });
  },

  async healthCheck() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.VIDEO.HEALTH
    });
  }
};


// Module 2: RFI/RFP Queue Management & Response Services
export const rfiRfpService = {
  async getQueueItems(filters = {}) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.RFI_RFP.QUEUE,
      query: {
        search: filters.searchQuery || '',
        status: filters.status || '',
        priority: filters.priority || '',
        type: filters.type || '',
        page: filters.page || 1,
        limit: filters.limit || 20
      }
    });
  },

  async getRfiDetails(detailParams) {
    return performGetRequest({
      path: `${API_CONFIG.ENDPOINTS.RFI_RFP.DETAILS}/${detailParams.rfi_id}`,
      query: {
        rfp_number: detailParams.rfp_number,
        include_pdf: detailParams.include_pdf || true
      }
    });
  },

  async getRfiPdf(rfi_id) {
    return performGetRequest({
      path: `${API_CONFIG.ENDPOINTS.RFI_RFP.PDF}/${rfi_id}`,
      responseType: 'blob'
    });
  },

  async generateDraft(draftParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.RFI_RFP.GENERATE_DRAFT,
      body: {
        rfi_id: draftParams.rfi_id,
        rfp_number: draftParams.rfp_number,
        section: draftParams.section || 'cover_letter',
        model_id: draftParams.model_id || 'restorative-therapies',
        context: draftParams.context || {}
      }
    });
  },

  async saveDraft(saveParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.RFI_RFP.SAVE_DRAFT,
      body: {
        rfi_id: saveParams.rfi_id,
        content: saveParams.content,
        section: saveParams.section || 'cover_letter',
        metadata: saveParams.metadata || {}
      }
    });
  },

  async updateRfiStatus(statusParams) {
    return performPatchRequest({
      path: `${API_CONFIG.ENDPOINTS.RFI_RFP.STATUS}/${statusParams.rfi_id}`,
      body: {
        status: statusParams.status,
        notes: statusParams.notes || ''
      }
    });
  },

  async exportDocument(exportParams) {
    return performGetRequest({
      path: `${API_CONFIG.ENDPOINTS.RFI_RFP.EXPORT}/${exportParams.rfi_id}`,
      query: {
        format: exportParams.format || 'pdf',
        include_attachments: exportParams.include_attachments || false
      },
      responseType: 'blob'
    });
  },

  async searchRfis(searchParams) {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.RFI_RFP.SEARCH,
      query: {
        q: searchParams.query,
        filters: searchParams.filters || {},
        limit: searchParams.limit || 20
      }
    });
  },

  async getStatistics(timeRange = 'month') {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.RFI_RFP.STATISTICS,
      query: {
        time_range: timeRange
      }
    });
  },

  async beginResponse(responseParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.RFI_RFP.BEGIN_RESPONSE,
      body: {
        rfi_id: responseParams.rfi_id,
        template: responseParams.template || 'default',
        auto_populate: responseParams.auto_populate || true
      }
    });
  },

  async getContentPlan(rfi_id) {
    return performGetRequest({
      path: `${API_CONFIG.ENDPOINTS.RFI_RFP.CONTENT_PLAN}/${rfi_id}`
    });
  },

  async generatePassages(passageParams) {
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.RFI_RFP.GENERATE_PASSAGES,
      body: {
        rfi_id: passageParams.rfi_id,
        section: passageParams.section,
        context: passageParams.context || {},
        model_id: passageParams.model_id || 'restorative-therapies'
      }
    });
  }
};
// Helper function (add this if not already present)
function buildUrl(baseUrl, path, query) {
  const url = new URL(path, baseUrl || window.location.origin);
  if (query && typeof query === 'object') {
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      if (Array.isArray(value)) {
        value.forEach(v => url.searchParams.append(key, String(v)));
      } else {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

export const ipService = {
}
// AskAi Chat Services
export const aiChatService = {
  /**
   * Send a chat message to the AI chat API.
   * @param {string} question
   * @param {string} datasetName - send modelName as datasetName
   * @param {string} email
   */
  async sendMessage(question, datasetName, email, agents = {}) {
    // Ensure release flag defaults to true
    const payload = {
      question,
      email,
      datasetName,
      local: Boolean(agents.local),
      pubmed: Boolean(agents.pubmed),
      clinical_trials: Boolean(agents.clinical_trials),
      fda: Boolean(agents.fda),
      release: agents.release === undefined ? true : Boolean(agents.release)
    };

    console.debug('[aiChatService] payload', payload);
    return performPostRequest({
      path: API_CONFIG.ENDPOINTS.AI_CHAT.SEND_MESSAGE,
      body: payload
    });
  },

  async exportChatHistory(messages) {
    const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AI_CHAT.EXPORT}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/pdf'
      },
      body: JSON.stringify({ messages })
    });

    if (!response.ok) {
      throw new Error(`Export failed: ${response.statusText}`);
    }

    // Return the blob for download
    return response.blob();
  },

  async healthCheck() {
    return performGetRequest({
      path: API_CONFIG.ENDPOINTS.AI_CHAT.HEALTH_CHECK
    });
  }
};