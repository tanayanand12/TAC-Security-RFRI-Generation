import { useCallback, useRef } from "react";
import { saveProposalHtml } from "../../../../../services/rfpApi.service"; 

export default function useProposalHtmlSave({ jobId, editor, onSaved }) {
  const saveTimeoutRef = useRef(null);
  const isSavingRef = useRef(false);

  const saveHtml = useCallback(async () => {
    if (!editor || !jobId || isSavingRef.current) return;
    
    try {
      isSavingRef.current = true;
      const htmlContent = editor.getHTML();
      await saveProposalHtml(jobId, htmlContent);
      if (onSaved) onSaved();
    } catch (error) {
      console.error('Failed to save edited HTML:', error);
    } finally {
      isSavingRef.current = false;
    }
  }, [jobId, editor, onSaved]);

  const debouncedSave = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(() => {
      saveHtml();
    }, 500);
  }, [saveHtml]);

  const immediateSave = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    return saveHtml();
  }, [saveHtml]);

  return {
    saveHtml: debouncedSave,
    immediateSave,
    isSaving: () => isSavingRef.current
  };
}
