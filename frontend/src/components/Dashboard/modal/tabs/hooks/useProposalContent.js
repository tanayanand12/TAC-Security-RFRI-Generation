import { useState, useCallback, useRef } from "react";
import { getProposalHtml } from "../../../../../services/rfpApi.service";

export default function useProposalContent({ jobId }) {
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const lastLoadedJobId = useRef(null);

  const loadContent = useCallback(async (forceReload = false) => {
    if (!jobId) return;
    
    // Skip if already loaded for this job (unless forced)
    if (!forceReload && lastLoadedJobId.current === jobId && content) {
      return content;
    }
    
    try {
      setIsLoading(true);
      setError(null);
      const htmlContent = await getProposalHtml(jobId);
      setContent(htmlContent);
      lastLoadedJobId.current = jobId;
      return htmlContent;
    } catch (err) {
      setError(err.message || 'Failed to load proposal content');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [jobId, content]);

  const resetContent = useCallback(() => {
    setContent("");
    setError(null);
    lastLoadedJobId.current = null;
  }, []);

  const updateContent = useCallback((newContent) => {
    setContent(newContent);
  }, []);

  return {
    content,
    isLoading,
    error,
    loadContent,
    resetContent,
    updateContent,
    isLoaded: lastLoadedJobId.current === jobId && !!content
  };
}
