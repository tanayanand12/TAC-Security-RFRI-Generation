import React, { useEffect, useState, useRef } from 'react';
import styles from './Rfi.module.css';
import { useDispatch, useSelector } from 'react-redux';
import { fetchRfiList, uploadRfpFile, clearResponse, setJobId, fetchRequirementsMap } from '../../../Store/slices/rfiSlice';
import PdfModal from "./PdfModal";
import DetailModal from "../modal/DashbordModal";
import { processInterpreter, getInterpreterStatus } from "../../../services/rfpApi.service";

// ---------------- Statistics Card Component ----------------
const StatCard = ({ title, value, trend, icon, iconBg }) => (
  <div className={styles.statCard}>
    <div className={styles.statContent}>
      <div className={styles.statInfo}>
        <span className={styles.statTitle}>{title}</span>
        <h2 className={styles.statValue}>{value}</h2>
        {trend && <span className={styles.statTrend}>{trend}</span>}
      </div>
      <div className={styles.statIcon} style={{ backgroundColor: iconBg }}>
        {icon}
      </div>
    </div>
  </div>
);

const Rfi = () => {
  const [isModalOpen, setModalOpen] = useState(false);
  const [processModalOpen, setProcessModalOpen] = useState(false);
  const [processTitle, setProcessTitle] = useState("");
  const [processingJobs, setProcessingJobs] = useState(new Set());
  const modalOpenRef = useRef(false);
  const pollTimerRef = useRef(null);

  const dispatch = useDispatch();
  const { items, loading, error, processingId, jobId, status, response } = useSelector((state) => state.rfi || {});

  useEffect(() => {
    dispatch(fetchRfiList());
  }, [dispatch]);

  // Relevance score is now read directly from each job's scoring_details / relevance_score

  const handleProcess = async (item) => {
    dispatch(clearResponse());
    setProcessTitle(item.file_name || "RFI Process");

    if (!item?.id) {
      // Legacy upload fallback
      const payload = {
        file: item.file,
        fileName: item.file_name || item.fileName,
        file_name: item.file_name,
        description: null
      };
      dispatch(uploadRfpFile(payload));
      return;
    }

    const jobId = item.id;
    dispatch(setJobId(jobId));

    // Open modal immediately
    setProcessModalOpen(true);
    modalOpenRef.current = true;

    try {
      // 1) Interpreter: if already INTERPRETED, skip POST. Otherwise start it.
      let interpPromise = Promise.resolve();
      try {
        const interpStatusResp = await getInterpreterStatus(jobId);
        const interpStatusStr = String(interpStatusResp?.rfp_status || interpStatusResp?.status || '').toUpperCase();
        const alreadyInterpreted = (
          interpStatusStr === 'INTERPRETED' ||
          interpStatusStr === 'COMPLETED' ||
          interpStatusStr === 'COMPLETE'
        );
        if (!alreadyInterpreted) {
          interpPromise = processInterpreter(jobId);
        }
      } catch (_) {
        // If status check fails, attempt to start interpreter
        interpPromise = processInterpreter(jobId);
      }

      // Let interpreter progress in background; we don't need to fully await here
      await Promise.allSettled([interpPromise]);

      // 2) Fetch requirements map (Overview data). Eligibility will be handled by the Eligibility tab.
      const tryFetchReqMap = async () => {
        try {
          await dispatch(fetchRequirementsMap(jobId)).unwrap();
        } catch (e) {
          // If requirements map is not yet available, no further retries or polling
        }
      };

      await tryFetchReqMap();

    } catch (error) {
      console.error('Error during processing:', error);
      // Swallow error into console; workflow tracking removed
    }
  };

  const handleCloseProcessModal = () => {
    modalOpenRef.current = false;
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setProcessModalOpen(false);
    // Refresh the list when modal closes
    dispatch(fetchRfiList());
  };

  const dataSource = items;
  const computedLoading = loading;
  const activeRfis = Array.isArray(dataSource) ? dataSource.length : 0;

  // Jobs created in the last 7 days (for "+N this week" trend)
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 7);

  const createdThisWeek = Array.isArray(dataSource)
    ? dataSource.filter((it) => {
        const d = it?.created_at || it?.uploaded_at || it?.file_date;
        if (!d) return false;
        const dt = new Date(d);
        return !Number.isNaN(dt.getTime()) && dt >= sevenDaysAgo;
      }).length
    : 0;

  // Processed this session: count jobs where Agent 1 (interpreter) has completed
  const completedRfis = Array.isArray(dataSource)
    ? dataSource.filter((it) => it?.agent_status?.interpreter_completed).length
    : 0;

  const completionRate = activeRfis > 0 ? Math.round((completedRfis / activeRfis) * 100) : 0;

  const formatDateOnly = (date) => {
    if (!date) return "";
    return new Date(date).toISOString().split("T")[0];
  };

  return (
    <div className={styles.rfiContainer}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>RFI/RFP Management</h1>
          <p className={styles.pageSubtitle}>Create and manage RFI responses with AI-powered assistance</p>
        </div>
      </div>
      <div className={styles.statsGrid}>
        <StatCard
          title="Active RFIs/RFPs"
          value={activeRfis}
          trend={createdThisWeek ? `+${createdThisWeek} this week` : ''}
          iconBg="#dbeafe"
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#0369a1">
              <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z" />
            </svg>
          }
        />
        <StatCard
          title="Processed This Session"
          value={completedRfis}
          iconBg="#fef3c7"
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#d97706">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
          }
        />
      </div>
      <div className={styles.rfiHeader}>
        <div className={styles.searchContainer}>
          <svg className={styles.searchIcon} width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
          </svg>
          <input
            type="text"
            placeholder="Search RFIs by title, agency, or ID..."
            className={styles.searchInput}
          />
        </div>
        <button
          className={styles.refreshBtn}
          onClick={() => {
            dispatch(fetchRfiList());
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path fillRule="evenodd" d="M8 3a5 5 0 104.546 2.914.5.5 0 00-.908-.417A4 4 0 118 4v1z" />
            <path d="M8 4.466V.534a.25.25 0 01.41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 018 4.466z" />
          </svg>
          Refresh
        </button>
      </div>

      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.tableContainer}>
        <table className={styles.rfiTable}>
          <thead>
            <tr>
              <th>Type</th>
              <th>RFI/RFP DETAILS</th>
              <th>Status</th>
              <th>Uploaded</th>
              <th style={{ textAlign: "center" }}>Actions</th>
              <th style={{ textAlign: "center" }}>Score</th>
            </tr>
          </thead>

          <tbody>
            {computedLoading ? (
              [...Array(10)].map((_, i) => (
                <tr key={`skeleton-${i}`} className={styles.tableRow}>
                  <td>
                    <div className="animate-pulse h-5 bg-gray-200 rounded w-10" />
                  </td>
                  <td>
                    <div className="animate-pulse h-5 bg-gray-200 rounded w-40" />
                  </td>
                  <td>
                    <div className="animate-pulse h-5 bg-gray-200 rounded w-24" />
                  </td>
                  <td>
                    <div className="animate-pulse h-5 bg-gray-200 rounded w-28" />
                  </td>
                  <td>
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-pulse h-8 bg-gray-200 rounded w-20" />
                      <div className="animate-pulse h-8 bg-gray-200 rounded w-24" />
                    </div>
                  </td>
                  <td>
                    <div className="animate-pulse h-5 bg-gray-200 rounded w-12 mx-auto" />
                  </td>
                  <td>
                    <div className="animate-pulse h-5 bg-gray-200 rounded w-20 mx-auto" />
                  </td>
                </tr>
              ))
            ) : Array.isArray(dataSource) && dataSource.length > 0 ? (
              dataSource.map((it, idx) => (
                <tr className={styles.tableRow} key={idx}>
                  <td>
                    <span className={`${styles.typeBadge} ${styles.typeRfi}`}>
                      RFI
                    </span>
                  </td>
                  <td>
                    <div className={styles.detailsCell}>
                      <strong className={styles.fileId}>
                        {it.file_name || `RFI-${it.file_date ? new Date(it.file_date).getFullYear() : new Date().getFullYear()}-${String(idx + 1).padStart(3, '0')}`}
                      </strong>
                    </div>
                  </td>

                  <td>
                    <div className={styles.agencyCell}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="#6b7280">
                        <path d="M3 2h10v2H3V2zm0 4h10v2H3V6zm0 4h10v2H3v-2z" />
                      </svg>
                      <span>{it.status || 'N/A'}</span>
                    </div>
                  </td>

                  <td>
                    <div className={styles.dateCell}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="#6b7280">
                        <path d="M4 0a1 1 0 00-1 1v1H2a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V4a2 2 0 00-2-2h-1V1a1 1 0 10-2 0v1H5V1a1 1 0 00-1-1z" />
                      </svg>
                      <span>
                        {formatDateOnly(it.uploaded_at || it.created_at || it.file_date)}
                      </span>

                    </div>
                  </td>

                  <td className={styles.actionCell}>

                    {/* Proposal/Source button */}
                    {(it.proposal_document || it.source_url || it.public_url) && (
                      <button
                        className={styles.btnSecondary}
                        onClick={() => {
                          const raw = it.proposal_document || it.source_url || it.public_url;
                          if (!raw) return;
                          const base = (import.meta.env?.VITE_API_BASE_URL || '').replace(/\/$/, '');
                          // If this row represents a generated proposal and we have a job id, open dynamic backend URL
                          if (it.proposal_document && it.id) {
                            const url = `${base}/output/${String(it.id).replace(/^\//, '')}`;
                            window.open(url, "_blank");
                            return;
                          }
                          // Fallback to existing behavior for source/public URLs
                          const isAbsolute = /^https?:\/\//i.test(raw);
                          const url = isAbsolute ? raw : `${base}/${raw.replace(/^\//, '')}`;
                          window.open(url, "_blank");
                        }}
                      >
                        {it.proposal_document ? 'Proposal' : 'Source'}
                      </button>
                    )}

                    {/* Process button */}
                    <button
                      className={styles.btn}
                      onClick={() => handleProcess(it)}
                      disabled={processingId === it.file_name || processingId === it.gcs_uri || processingId === it.public_url || processingJobs.has(it.id)}
                    >
                      {processingId === it.file_name || processingId === it.gcs_uri || processingId === it.public_url || processingJobs.has(it.id)
                        ? "Processing..."
                        : "Process"}
                    </button>

                    {/* View PDF button (only after processing is done) */}
                    {response && (response.fileName === it.file_name || response.outputFileName === it.file_name) && (response.outputPdfBase64 || response.output_pdf_base64) && (
                      <button
                        className={styles.btnSecondary}
                        onClick={() => setModalOpen(true)}
                      >
                        View PDF
                      </button>
                    )}
                  </td>
                  <td className='text-center'>
                    {(() => {
                      const score =
                        it?.scoring_details?.relevance_score ??
                        it?.relevance_score ??
                        null;
                      if (score == null) return 'N/A';
                      const normalized =
                        typeof score === 'number' && score <= 1
                          ? Math.round(score * 100)
                          : Math.round(score);
                      return `${normalized}/100`;
                    })()}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className={styles.smallText}>
                  No RFI documents found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* Modal for PDF preview */}
      <PdfModal
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        base64={response?.outputPdfBase64 || response?.output_pdf_base64}
        fileName={response?.outputFileName || response?.output_file_name}
      />

      {/* Process (Dashboard) Modal */}
      {processModalOpen && (
        <DetailModal
          isOpen={processModalOpen}
          onClose={handleCloseProcessModal}
          title={processTitle || 'Process'}
          jobId={jobId}
        />
      )}
    </div>
  );
};

export default Rfi;
