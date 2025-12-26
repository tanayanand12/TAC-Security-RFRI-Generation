// src/Utils/api.config.js
export const API_CONFIG = {
    BASE_URL: import.meta.env.VITE_API_BASE_URL || '',
    ENDPOINTS: {
      // Module 1: Research & Literature Review
      RESEARCH: {
        SEARCH: 'features/api/v1/research/search',
        PREDICATE_DEVICES: 'features/api/v1/research/predicate-devices',
        LITERATURE_ANALYSIS: 'features/api/v1/research/literature-analysis'
      },
      
      // Module 2: Clinical Protocol Design & Optimization
      PROTOCOL: {
        INCLUSION_EXCLUSION: 'features/api/v1/protocol/inclusion-exclusion'
      },
      
      // Module 3: Trial Data Management & Real-Time Monitoring
      TRIAL: {
        SITES: 'features/api/v1/trial/sites',
        ENROLLMENT: 'features/api/v1/trial/enrollment',
        ALERTS: 'features/api/v1/trial/alerts',
        MONITORING: 'features/api/v1/trial/monitoring'
      },
      // RFI/RFP Management
      RFI_RFP: {
        QUEUE: '/rfi-rfp/queue',
        DETAILS: '/rfi-rfp/details',
        PDF: '/rfi-rfp/pdf',
        GENERATE_DRAFT: '/rfi-rfp/generate-draft',
        SAVE_DRAFT: '/rfi-rfp/save-draft',
        STATUS: '/rfi-rfp/status',
        EXPORT: '/rfi-rfp/export',
        SEARCH: '/rfi-rfp/search',
        STATISTICS: '/rfi-rfp/statistics',
        BEGIN_RESPONSE: '/rfi-rfp/begin-response',
        CONTENT_PLAN: '/rfi-rfp/content-plan',
        GENERATE_PASSAGES: '/rfi-rfp/generate-passages'
      },
      
      // RFI/RFP Processing - Agent 1: RFP Interpreter
      RFP_INTERPRETER: {
        UPLOAD_AND_PROCESS: 'api/v1/agents/interpreter/upload',
        STATUS: '/api/v1/agents/interpreter/status',
        RESULT: '/api/v1/agents/interpreter/result',
        DELETE_JOB: '/api/v1/agents/interpreter/job'
      },
      
      // Agent 2: Eligibility Checker
      ELIGIBILITY: {
        CHECK: '/api/v1/agents/eligibility/check',
        STATUS: '/api/v1/agents/eligibility/status',
        RESULT: '/api/v1/agents/eligibility/result',
        SUMMARY: '/api/v1/agents/eligibility/summary',
        REQUIREMENTS_MAP: '/api/v1/agents/eligibility/requirements-map'
      },
      
      // RFI Processing (legacy - keeping for backward compatibility if needed)
      RFI: {
        FETCH_LIST: 'features/api/v1/rfi/fetch-list'
      },
      
      // Module 4: Endpoint Analytics & Comparative Benchmarking
      ENDPOINT: {
        BENCHMARK: 'features/api/v1/endpoint/benchmark'
      },
      
      // Module 5: Predictive Endpoint Recommendations & Validation
      PREDICTIVE: {
        RECOMMENDATIONS: 'features/api/v1/predictive/recommendations',
        VALIDATION: 'features/api/v1/predictive/validation',
        SIMILARITY: 'features/api/v1/predictive/similarity',
        ENDPOINT_PREDICTION: 'features/api/v1/predictive/endpoint-prediction',
        ANALYSIS_HISTORY: 'features/api/v1/predictive/history'
      },
      
      // Module 6: Automated Coding & Reimbursement
      CODING: {
        ANALYZE: 'features/api/v1/coding/analyze',
        SUGGESTIONS: 'features/api/v1/coding/suggestions',
        VALIDATION: 'features/api/v1/coding/validation'
      },
      
      // Module 7: Real-Time Patient Care & Precision Medicine
      PATIENT: {
        VITALS: 'features/api/v1/patient/vitals',
        RECOMMENDATIONS: 'features/api/v1/patient/recommendations',
        ALERTS: 'features/api/v1/patient/alerts'
      },
      
      // Module 8: Clinician Decision Support
      CLINICIAN: {
        GUIDELINES: 'features/api/v1/clinician/guidelines',
        ALERTS: 'features/api/v1/clinician/alerts',
        DOCUMENTATION: 'features/api/v1/clinician/documentation'
      },
      
      // Module 9: Device Integration & IoT Connectivity
      DEVICE: {
        STATUS: 'features/api/v1/device/status',
        STREAMS: 'features/api/v1/device/streams',
        CONNECTORS: 'features/api/v1/device/connectors'
      },
      
      // Module 10: Post-Market Support & Training
      SUPPORT: {
        TRAINING: 'features/api/v1/support/training',
        TICKETS: 'features/api/v1/support/tickets',
        CHAT: 'features/api/v1/support/chat'
      },
      
      // Module 11: IP Management & Commercialization
      IP: {
        DISCLOSURES: 'features/api/v1/ip/disclosures',
        PORTFOLIO: 'features/api/v1/ip/portfolio',
        COMMERCIALIZATION: 'features/api/v1/ip/commercialization'
      },
      
      // Video Generation Module
      VIDEO: {
        GENERATE_PROMPT: 'features/api/v1/video/generate/prompt',
        GENERATE_SEGMENTS: 'features/api/v1/video/generate/segments',
        GENERATE_FILE: 'features/api/v1/video/generate/file',
        JOB_STATUS: 'features/api/v1/video/job/{jobId}/status',
        LIST_JOBS: 'features/api/v1/video/jobs',
        DELETE_JOB: 'features/api/v1/video/job/{jobId}',
        DOWNLOAD: 'features/api/v1/video/download/{jobId}',
        MODELS: 'features/api/v1/video/models',
        HEALTH: 'features/api/v1/video/health'
      },
      
      // AskAi Module
      AI_CHAT: {
        SEND_MESSAGE: 'user/convo',
        EXPORT: 'user/export-convo',
        HEALTH_CHECK: 'features/api/v1/ai/health'
      },
      
      // General endpoints
      AUTH: {
        LOGIN: 'features/api/v1/auth/login',
        LOGOUT: 'features/api/v1/auth/logout',
        REFRESH: 'features/api/v1/auth/refresh'
      },
      
      USER: {
        PROFILE: '/api/v1/user/profile',
        PREFERENCES: '/api/v1/user/preferences'
      }
    },
    
    TIMEOUTS: {
      DEFAULT: 30000,
      UPLOAD: 120000,
      ANALYSIS: 60000,
      VIDEO_GENERATION: 300000,
      AI_CHAT: 45000
    }
  };
  
  export function getDefaultHeaders(token) {
    const headers = {
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }
  
  export function handleApiError(error) {
    const status = error.status || error.response?.status;
    
    switch (status) {
      case 400:
        return 'Invalid request. Please check your input and try again.';
      case 401:
        return 'Authentication required. Please log in and try again.';
      case 403:
        return 'Access denied. You do not have permission to perform this action.';
      case 404:
        return 'Resource not found. The requested data may no longer exist.';
      case 429:
        return 'Too many requests. Please wait a moment and try again.';
      case 500:
        return 'Server error. Please try again later.';
      case 502:
      case 503:
      case 504:
        return 'Service temporarily unavailable. Please try again later.';
      default:
        return error.message || 'An unexpected error occurred. Please try again.';
    }
  }