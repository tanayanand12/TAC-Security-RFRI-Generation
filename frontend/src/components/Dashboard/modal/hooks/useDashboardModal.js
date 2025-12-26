import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchRequirementsMap } from "../../../../Store/slices/rfiSlice";
import { checkEligibility, getEligibilityStatus } from "../../../../services/rfpApi.service";

export default function useDashboardModal({ isOpen, jobId, onClose }) {
  const [activeTab, setActiveTab] = useState("Overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);

  const dispatch = useDispatch();
  const { status, interpreterOutput, requirementsMap } = useSelector(
    (state) => state.rfi || {}
  );

  const hasLoadedRef = useRef(false);
  const eligibilityStartedRef = useRef(false);

  // Data synchronization effect
  useEffect(() => {
    if (requirementsMap) {
      setData(requirementsMap);
      setLoading(false);
      hasLoadedRef.current = true;
    } else if (interpreterOutput && !requirementsMap) {
      if (!hasLoadedRef.current) setLoading(true);
      setData({
        what_needs_to_be_filled: [],
        what_needs_to_be_created: [],
        what_needs_to_be_uploaded: [],
        risks_red_flags_exclusions: [],
        response_strategy_recommendations: [],
      });
    } else if (!jobId) {
      setLoading(false);
      setData({
        what_needs_to_be_filled: [],
        what_needs_to_be_created: [],
        what_needs_to_be_uploaded: [],
        risks_red_flags_exclusions: [],
        response_strategy_recommendations: [],
      });
    }
  }, [requirementsMap, interpreterOutput, jobId]);

  // Modal close effect
  useEffect(() => {
    if (!isOpen) {
      setData(null);
      setError("");
      setLoading(false);
      hasLoadedRef.current = false;
      setActiveTab("Overview");
      eligibilityStartedRef.current = false;
      setEligibilityLoading(false);
    }
  }, [isOpen]);

  // Eligibility auto-check effect (runs after overview data has finished loading)
  useEffect(() => {
    if (!isOpen) return;
    if (!jobId) return;
    if (loading) return;
    if (!data) return;
    if (eligibilityStartedRef.current) return;

    const runEligibility = async () => {
      eligibilityStartedRef.current = true;
      setEligibilityLoading(true);
      try {
        const existingElig = await getEligibilityStatus(jobId);
        const eligStatusStr = String(
          existingElig?.status || existingElig?.eligibility_status || ""
        ).toUpperCase();
        const eligDone =
          existingElig?.eligibility_checked === true ||
          eligStatusStr === "ELIGIBILITY_CHECKED" ||
          eligStatusStr === "COMPLETED" ||
          eligStatusStr === "COMPLETE";

        if (!eligDone) {
          try {
            await checkEligibility({ job_id: jobId });
          } catch (e) {
            const detail = e?.response?.data?.detail || "";
            if (String(detail).includes("No interpreter output")) {
              await new Promise((r) => setTimeout(r, 7000));
              await checkEligibility({ job_id: jobId });
            } else {
              throw e;
            }
          }
        }

        try {
          await dispatch(fetchRequirementsMap(jobId)).unwrap();
        } catch (_) {
          // Swallow requirements map refresh errors for eligibility flow
        }
      } catch (_) {
        // Ignore eligibility failures in the modal hook to avoid blocking UI
      } finally {
        setEligibilityLoading(false);
      }
    };

    runEligibility();
  }, [isOpen, jobId, loading, data, dispatch]);

  const handleClose = () => {
    if (typeof onClose === "function") onClose(false);
  };

  return {
    // state
    activeTab,
    setActiveTab,
    loading,
    error,
    data,
    eligibilityLoading,
    // actions
    handleClose,
  };
}