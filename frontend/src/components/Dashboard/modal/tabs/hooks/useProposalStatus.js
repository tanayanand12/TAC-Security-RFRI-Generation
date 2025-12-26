import { useState, useEffect, useCallback } from "react";
import { getProposalStatus } from "../../../../../services/rfpApi.service";

export default function useProposalStatus({ jobId }) {
  const [status, setStatus] = useState(null);
  const [progressText, setProgressText] = useState(null);
  const [progressPercent, setProgressPercent] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStatus = useCallback(async () => {
    if (!jobId) return;
    
    try {
      setIsLoading(true);
      setError(null);
      const response = await getProposalStatus(jobId);
      setStatus(response.generation_status);
      setProgressText(response.progress_text);
      setProgressPercent(response.progress_percent);
    } catch (err) {
      setError(err.message || 'Failed to fetch status');
    } finally {
      setIsLoading(false);
    }
  }, [jobId]);

  const resetStatus = useCallback(() => {
    setStatus(null);
    setProgressText(null);
    setProgressPercent(null);
    setError(null);
  }, []);

  const isCompleted = status === 'COMPLETED';
  const isGenerating = status === 'GENERATING' || status === 'IN_PROGRESS';
  const hasError = !!error;

  return {
    status,
    progressText,
    progressPercent,
    isLoading,
    error,
    fetchStatus,
    resetStatus,
    isCompleted,
    isGenerating,
    hasError
  };
}
