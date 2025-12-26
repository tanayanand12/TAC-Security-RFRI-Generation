// src/hooks/useModuleData.js
import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  researchService,
  protocolService,
  trialService,
  endpointService,
  predictiveService,
  codingService,
  patientService,
  clinicianService,
  deviceService,
  supportService,
  ipService,
  aiChatService,
  videoService
  
} from '../services/moduleServices.js';
import {
  researchActions
} from '../Store/slices/researchSlice.js';
import {
  protocolActions
} from '../Store/slices/protocolSlice.js';
import {
  trialActions
} from '../Store/slices/trialSlice.js';
import {
  endpointActions
} from '../Store/slices/endpointSlice.js';
import {
  predictiveActions
} from '../Store/slices/predictiveSlice.js';
import {
  patientActions
} from '../Store/slices/patientSlice.js';
import {
  deviceActions
} from '../Store/slices/deviceSlice.js';
import {
  supportActions
} from '../Store/slices/supportSlice.js';
import {
  ipActions
} from '../Store/slices/ipSlice.js';
import {
  aiChatActions
} from '../Store/slices/aiChatSlice.js';
import {
  videoActions
} from '../Store/slices/videoSlice.js';

// Research Module Hook
export const useResearchModule = () => {
  const dispatch = useDispatch();
  const { searchResults, predicateDevices, loading, error, searchProgress } = useSelector(state => state.research);

  const searchLiterature = async (searchParams) => {
    try {
      dispatch(researchActions.searchStart());
      
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        dispatch(researchActions.searchProgress(Math.min(searchProgress + 10, 90)));
      }, 200);

      const results = await researchService.searchLiterature(searchParams);
      clearInterval(progressInterval);
      
      dispatch(researchActions.searchSuccess(results));
      return results;
    } catch (error) {
      dispatch(researchActions.searchFailure(error.message));
      throw error;
    }
  };

  const getPredicateDevices = async (deviceType) => {
    try {
      const devices = await researchService.getPredicateDevices(deviceType);
      dispatch(researchActions.setPredicateDevices(devices));
      return devices;
    } catch (error) {
      dispatch(researchActions.searchFailure(error.message));
      throw error;
    }
  };

  return {
    searchResults,
    predicateDevices,
    loading,
    error,
    searchProgress,
    searchLiterature,
    getPredicateDevices
  };
};

// Protocol Design Module Hook
export const useProtocolModule = () => {
  const dispatch = useDispatch();
  const { analysisResults, recommendations, similarTrials, loading, error } = useSelector(state => state.protocol);

  const analyzeProtocol = async (protocolData) => {
    try {
      dispatch(protocolActions.analyzeStart());
      const results = await protocolService.analyzeProtocol(protocolData);
      dispatch(protocolActions.analyzeSuccess(results));
      return results;
    } catch (error) {
      dispatch(protocolActions.analyzeFailure(error.message));
      throw error;
    }
  };

  return {
    analysisResults,
    recommendations,
    similarTrials,
    loading,
    error,
    analyzeProtocol
  };
};

// Trial Management Module Hook
export const useTrialModule = () => {
  const dispatch = useDispatch();
  const { sites, enrollmentData, alerts, monitoringData, loading, error } = useSelector(state => state.trial);

  const fetchTrialData = async () => {
    try {
      dispatch(trialActions.fetchDataStart());
      
      const [sitesData, enrollmentStats, alertsData, monitoring] = await Promise.all([
        trialService.getSiteStatus(),
        trialService.getEnrollmentData(),
        trialService.getTrialAlerts(),
        trialService.getMonitoringData()
      ]);

      dispatch(trialActions.fetchDataSuccess({
        sites: sitesData,
        enrollmentData: enrollmentStats,
        alerts: alertsData,
        monitoringData: monitoring
      }));
      
      return { sitesData, enrollmentStats, alertsData, monitoring };
    } catch (error) {
      dispatch(trialActions.fetchDataFailure(error.message));
      throw error;
    }
  };

  return {
    sites,
    enrollmentData,
    alerts,
    monitoringData,
    loading,
    error,
    fetchTrialData
  };
};

// Endpoint Analytics Module Hook
export const useEndpointModule = () => {
  const dispatch = useDispatch();
  const { analyticsResults, comparisonData, benchmarkData, loading, error } = useSelector(state => state.endpoint);

  const analyzeEndpoints = async (endpointParams) => {
    try {
      dispatch(endpointActions.analyzeStart());
      const results = await endpointService.analyzeEndpoints(endpointParams);
      dispatch(endpointActions.analyzeSuccess(results));
      return results;
    } catch (error) {
      dispatch(endpointActions.analyzeFailure(error.message));
      throw error;
    }
  };

  const compareWithPredicate = async (comparisonParams) => {
    try {
      const data = await endpointService.compareWithPredicate(comparisonParams);
      dispatch(endpointActions.setComparisonData(data));
      return data;
    } catch (error) {
      dispatch(endpointActions.analyzeFailure(error.message));
      throw error;
    }
  };

  return {
    analyticsResults,
    comparisonData,
    benchmarkData,
    loading,
    error,
    analyzeEndpoints,
    compareWithPredicate
  };
};

// Predictive Endpoint Module Hook
export const usePredictiveModule = () => {
  const dispatch = useDispatch();
  const { primaryEndpoint, secondaryEndpoint, similarity, recommendations, loading, error } = useSelector(state => state.predictive);

  const getRecommendations = async (endpointData) => {
    try {
      dispatch(predictiveActions.fetchStart());
      const results = await predictiveService.getRecommendations(endpointData);
      dispatch(predictiveActions.fetchSuccess(results));
      return results;
    } catch (error) {
      dispatch(predictiveActions.fetchFailure(error.message));
      throw error;
    }
  };

  const getSimilarTrials = async (trialParams) => {
    try {
      const results = await predictiveService.getSimilarTrials(trialParams);
      dispatch(predictiveActions.fetchSuccess(results));
      return results;
    } catch (error) {
      dispatch(predictiveActions.fetchFailure(error.message));
      throw error;
    }
  };

  return {
    primaryEndpoint,
    secondaryEndpoint,
    similarity,
    recommendations,
    loading,
    error,
    getRecommendations,
    getSimilarTrials
  };
};

// Patient Care Module Hook
export const usePatientModule = () => {
  const dispatch = useDispatch();
  const { currentPatient, vitals, alerts, recommendations, loading, error } = useSelector(state => state.patient);

  const getPatientData = async (patientId) => {
    try {
      dispatch(patientActions.fetchStart());
      
      const [vitalsData, alertsData, recommendationsData] = await Promise.all([
        patientService.getPatientVitals(patientId),
        patientService.getPatientAlerts(patientId),
        patientService.getPatientRecommendations(patientId)
      ]);

      dispatch(patientActions.updateVitals(vitalsData));
      dispatch(patientActions.addAlert(alertsData));
      dispatch(patientActions.setRecommendations(recommendationsData));
      dispatch(patientActions.fetchSuccess());
      
      return { vitalsData, alertsData, recommendationsData };
    } catch (error) {
      dispatch(patientActions.fetchFailure(error.message));
      throw error;
    }
  };

  return {
    currentPatient,
    vitals,
    alerts,
    recommendations,
    loading,
    error,
    getPatientData
  };
};

// Device Integration Module Hook
export const useDeviceModule = () => {
  const dispatch = useDispatch();
  const { connectedDevices, dataStreams, iotHubs, loading, error } = useSelector(state => state.device);

  const fetchDeviceData = async () => {
    try {
      dispatch(deviceActions.fetchStart());
      
      const [deviceStatus, streams, connectors] = await Promise.all([
        deviceService.getDeviceStatus(),
        deviceService.getDataStreams(),
        deviceService.getConnectors()
      ]);

      dispatch(deviceActions.fetchSuccess({
        connectedDevices: deviceStatus,
        dataStreams: streams,
        iotHubs: connectors
      }));
      
      return { deviceStatus, streams, connectors };
    } catch (error) {
      dispatch(deviceActions.fetchFailure(error.message));
      throw error;
    }
  };

  return {
    connectedDevices,
    dataStreams,
    iotHubs,
    loading,
    error,
    fetchDeviceData
  };
};

// Support Module Hook
export const useSupportModule = () => {
  const dispatch = useDispatch();
  const { trainingModules, supportTickets, chatMessages, loading, error } = useSelector(state => state.support);

  const fetchSupportData = async () => {
    try {
      dispatch(supportActions.fetchStart());
      
      const [training, tickets] = await Promise.all([
        supportService.getTrainingModules(),
        supportService.getSupportTickets()
      ]);

      dispatch(supportActions.fetchSuccess({
        trainingModules: training,
        supportTickets: tickets
      }));
      
      return { training, tickets };
    } catch (error) {
      dispatch(supportActions.fetchFailure(error.message));
      throw error;
    }
  };

  const sendMessage = async (message) => {
    try {
      const response = await supportService.sendChatMessage(message);
      dispatch(supportActions.addChatMessage({ type: 'user', content: message }));
      dispatch(supportActions.addChatMessage({ type: 'bot', content: response.message }));
      return response;
    } catch (error) {
      dispatch(supportActions.fetchFailure(error.message));
      throw error;
    }
  };

  return {
    trainingModules,
    supportTickets,
    chatMessages,
    loading,
    error,
    fetchSupportData,
    sendMessage
  };
};

// IP Management Module Hook
export const useIPModule = () => {
  const dispatch = useDispatch();
  const { disclosures, portfolio, commercializationData, loading, error } = useSelector(state => state.ip);

  const fetchIPData = async () => {
    try {
      dispatch(ipActions.fetchStart());
      
      const [disclosuresData, portfolioData, commercialization] = await Promise.all([
        ipService.getInventionDisclosures(),
        ipService.getIPPortfolio(),
        ipService.getCommercializationData()
      ]);

      dispatch(ipActions.fetchSuccess({
        disclosures: disclosuresData,
        portfolio: portfolioData,
        commercializationData: commercialization
      }));
      
      return { disclosuresData, portfolioData, commercialization };
    } catch (error) {
      dispatch(ipActions.fetchFailure(error.message));
      throw error;
    }
  };

  const createDisclosure = async (disclosureData) => {
    try {
      const newDisclosure = await ipService.createDisclosure(disclosureData);
      dispatch(ipActions.addDisclosure(newDisclosure));
      return newDisclosure;
    } catch (error) {
      dispatch(ipActions.fetchFailure(error.message));
      throw error;
    }
  };

  return {
    disclosures,
    portfolio,
    commercializationData,
    loading,
    error,
    fetchIPData,
    createDisclosure
  };
};

// Video Generation Module Hook
export const useVideoModule = () => {
  const dispatch = useDispatch();
  const { jobs, currentJob, models, loading, error, uploadProgress } = useSelector(state => state.video);

  const generateFromPrompt = async (request) => {
    try {
      dispatch(videoActions.generateStart());
      const result = await videoService.generateFromPrompt(request);
      dispatch(videoActions.generateSuccess(result));
      return result;
    } catch (error) {
      dispatch(videoActions.generateFailure(error.message));
      throw error;
    }
  };

  const generateFromSegments = async (request) => {
    try {
      dispatch(videoActions.generateStart());
      const result = await videoService.generateFromSegments(request);
      dispatch(videoActions.generateSuccess(result));
      return result;
    } catch (error) {
      dispatch(videoActions.generateFailure(error.message));
      throw error;
    }
  };

  const generateFromFile = async (file, config) => {
    try {
      dispatch(videoActions.generateStart());
      dispatch(videoActions.setUploadProgress(0));
      
      const result = await videoService.generateFromFile(file, config);
      dispatch(videoActions.generateSuccess(result));
      dispatch(videoActions.setUploadProgress(100));
      return result;
    } catch (error) {
      dispatch(videoActions.generateFailure(error.message));
      throw error;
    }
  };

  const getJobStatus = async (jobId) => {
    try {
      const status = await videoService.getJobStatus(jobId);
      dispatch(videoActions.updateJobStatus({ jobId, ...status }));
      return status;
    } catch (error) {
      dispatch(videoActions.generateFailure(error.message));
      throw error;
    }
  };

  const listJobs = async () => {
    try {
      const jobList = await videoService.listJobs();
      dispatch(videoActions.setJobs(jobList));
      return jobList;
    } catch (error) {
      dispatch(videoActions.generateFailure(error.message));
      throw error;
    }
  };

  const deleteJob = async (jobId) => {
    try {
      await videoService.deleteJob(jobId);
      dispatch(videoActions.removeJob(jobId));
    } catch (error) {
      dispatch(videoActions.generateFailure(error.message));
      throw error;
    }
  };

  const downloadVideo = async (jobId) => {
    try {
      return await videoService.downloadVideo(jobId);
    } catch (error) {
      dispatch(videoActions.generateFailure(error.message));
      throw error;
    }
  };

  const getModels = async () => {
    try {
      const modelList = await videoService.getModels();
      dispatch(videoActions.setModels(modelList));
      return modelList;
    } catch (error) {
      dispatch(videoActions.generateFailure(error.message));
      throw error;
    }
  };

  return {
    jobs,
    currentJob,
    models,
    loading,
    error,
    uploadProgress,
    generateFromPrompt,
    generateFromSegments,
    generateFromFile,
    getJobStatus,
    listJobs,
    deleteJob,
    downloadVideo,
    getModels
  };
};

export const useAiChatModule = () => {
  const dispatch = useDispatch();


  // Grab user at the top-level of the hook

  // Top-level selectors (no hooks inside functions)
  const { user } = useSelector(state => state.auth) || {};
  const { messages, isTyping, loading, error, sessionId } = useSelector(state => state.aiChat);

  // Updated to accept datasetName as second param, no hooks inside!
  const sendMessage = async (question, datasetName = '', agents = {}) => {
    try {
      dispatch(aiChatActions.sendMessageStart());
      dispatch(aiChatActions.addUserMessage(question));
      // Use user.email value from top-level selector
  console.debug('[useAiChatModule] sending message', { question, datasetName, email: user?.email, agents });
  const response = await aiChatService.sendMessage(question, datasetName, user?.email, agents);
      const aiResponse = {
        content: response.answer || response.response || response.content || response,
        sources: response.citations || [],
        metadata: response.metadata || {},
      };
      dispatch(aiChatActions.addAiMessage(aiResponse));
      dispatch(aiChatActions.sendMessageSuccess({
        userMessage: null,
        aiResponse: null
      }));
      return response;
    } catch (error) {
      console.error('Send message error:', error);
      dispatch(aiChatActions.sendMessageFailure(error.message));
      throw error;
    }
  };

  const clearChat = () => {
    dispatch(aiChatActions.clearMessages());
  };

  const setTyping = (typing) => {
    dispatch(aiChatActions.setTyping(typing));
  };

  const clearError = () => {
    dispatch(aiChatActions.clearError());
  };

  const exportChatHistory = async () => {
    try {
      if (!messages || messages.length === 0) {
        throw new Error('No messages to export');
      }

      // Convert Google Drive sharing link to direct download link
      const fileId = '11Zh3unP-sqlXK-KBriMxCMjzdBB5PBZS';
      const directDownloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
      
      // Create a temporary link element and trigger download
      const link = document.createElement('a');
      link.href = directDownloadUrl;
      link.download = `chat-history-${new Date().toISOString().split('T')[0]}.pdf`;
      link.target = '_blank';
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      
      return true;
    } catch (error) {
      console.error('Export error:', error);
      throw error;
    }
  };

  return {
    messages,
    isTyping,
    loading,
    error,
    sessionId,
    sendMessage,
    clearChat,
    setTyping,
    clearError,
    exportChatHistory
  };
};