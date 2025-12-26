// EndpointAnalyticsModule.jsx
import React, { useState } from 'react';
import ModelDropdown from '../../Common/ModelDropdown';
import { useDispatch, useSelector } from 'react-redux';
import { Target, BarChart3, TrendingUp, Search, FileText, AlertTriangle, CheckCircle, ChevronDown, ChevronUp, X } from 'lucide-react';
import { endpointService } from '../../../services/moduleServices';
import { endpointActions } from '../../../Store/slices/endpointSlice';
import styles from './Endpoint.module.css';

const EndpointAnalyticsModule = () => {
  const dispatch = useDispatch();
  const { benchmarkAnalysis, loading, error } = useSelector(state => state.endpoint);
  const [queryInput, setQueryInput] = useState('');
  const [modelId, setModelId] = useState('restorative-therapies');
  const [selectedEndpoints, setSelectedEndpoints] = useState({
    primary: true,
    secondary: true,
  });
  
  // State for expandable content
  const [expandedSections, setExpandedSections] = useState({
    localStudy: false,
    executiveSummary: false,
    trialComparisons: {},
    modalContent: null
  });

  const handleBenchmarkAnalysis = async () => {
    if (!queryInput.trim()) {
      alert('Please enter a query for benchmark analysis');
      return;
    }
  
    try {
      dispatch(endpointActions.analyzeStart());
      
      const result = await endpointService.getBenchmarkAnalysis({
        query: queryInput.trim(),
        model_id: modelId
      });
      
      dispatch(endpointActions.setBenchmarkAnalysis(result)); 
    } catch (error) {
      console.error('API failed:', error);
      dispatch(endpointActions.analyzeFailure(error.message || 'Analysis failed. Please try again.'));
    }
  };

  const handleEndpointChange = (type, checked) => {
    setSelectedEndpoints(prev => ({ ...prev, [type]: checked }));
  };

  const toggleSection = (section, id = null) => {
    setExpandedSections(prev => {
      if (section === 'trialComparisons' && id) {
        return {
          ...prev,
          trialComparisons: {
            ...prev.trialComparisons,
            [id]: !prev.trialComparisons[id]
          }
        };
      }
      return {
        ...prev,
        [section]: !prev[section]
      };
    });
  };

  const openModal = (content, title) => {
    setExpandedSections(prev => ({
      ...prev,
      modalContent: { content, title }
    }));
  };

  const closeModal = () => {
    setExpandedSections(prev => ({
      ...prev,
      modalContent: null
    }));
  };

  const renderModal = () => {
    if (!expandedSections.modalContent) return null;

    return (
      <div className={styles.modalOverlay} onClick={closeModal}>
        <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
          <div className={styles.modalHeader}>
            <h2 className={styles.modalTitle}>{expandedSections.modalContent.title}</h2>
            <button onClick={closeModal} className={styles.modalCloseButton}>
              <X size={24} />
            </button>
          </div>
          <div className={styles.modalBody}>
            <div className={styles.modalText}>
              {expandedSections.modalContent.content}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSimilarityChart = () => {
    if (!benchmarkAnalysis?.combined_comparison?.Statistics?.Similarity) return null;

    const similarities = benchmarkAnalysis.combined_comparison.Statistics.Similarity;
    const maxSimilarity = Math.max(...similarities.map(s => s.percentage_similarity));

    return (
      <div className={styles.chartContainer}>
        <h4 className={styles.chartTitle}>Clinical Trial Similarity Analysis</h4>
        <div className={styles.barChart}>
          {similarities.map((item, index) => (
            <div key={index} className={styles.barItem}>
              <div className={styles.barLabel}>{item.CT_ID}</div>
              <div className={styles.barTrack}>
                <div 
                  className={styles.barFill}
                  style={{ width: `${(item.percentage_similarity / maxSimilarity) * 100}%` }}
                />
              </div>
              <div className={styles.barValue}>{item.percentage_similarity}%</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTrialComparisons = () => {
    if (!benchmarkAnalysis?.individual_comparison) return null;

    return (
      <div className={styles.trialsSection}>
        <h3 className={styles.sectionTitle}>Individual Trial Comparisons</h3>
        <div className={styles.trialsGrid}>
          {Object.entries(benchmarkAnalysis.individual_comparison).map(([trialId, comparison]) => (
            <div key={trialId} className={styles.trialCard}>
              <div className={styles.trialHeader}>
                <h4 className={styles.trialId}>{trialId}</h4>
                <div className={styles.trialStatus}>
                  <CheckCircle className={styles.statusIcon} size={16} />
                  Analyzed
                </div>
              </div>
              <div className={styles.trialContent}>
                <div className={styles.comparisonText}>
                  {expandedSections.trialComparisons[trialId] 
                    ? comparison
                    : (comparison.length > 300 
                        ? `${comparison.substring(0, 300)}...`
                        : comparison
                      )
                  }
                </div>
                <div className={styles.trialActions}>
                  {comparison.length > 300 && (
                    <button 
                      className={styles.expandButton}
                      onClick={() => toggleSection('trialComparisons', trialId)}
                    >
                      {expandedSections.trialComparisons[trialId] ? (
                        <>
                          <ChevronUp size={16} />
                          Show Less
                        </>
                      ) : (
                        <>
                          <ChevronDown size={16} />
                          View Full Analysis
                        </>
                      )}
                    </button>
                  )}
                  <button 
                    className={styles.modalButton}
                    onClick={() => openModal(comparison, `${trialId} - Detailed Comparison`)}
                  >
                    <FileText size={16} />
                    Open in Modal
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderClinicalTrialsData = () => {
    if (!benchmarkAnalysis?.clinical_trials?.data) return null;

    const trials = Object.values(benchmarkAnalysis.clinical_trials.data);

    return (
      <div className={styles.clinicalTrialsSection}>
        <h3 className={styles.sectionTitle}>Referenced Clinical Trials</h3>
        <div className={styles.trialsTable}>
          <div className={styles.tableHeader}>
            <div className={styles.tableHeaderCell}>NCT ID</div>
            <div className={styles.tableHeaderCell}>Title</div>
            <div className={styles.tableHeaderCell}>Status</div>
            <div className={styles.tableHeaderCell}>Enrollment</div>
            <div className={styles.tableHeaderCell}>Sponsor</div>
          </div>
          {trials.map((trial, index) => (
            <div key={index} className={styles.tableRow}>
              <div className={styles.tableCell}>
                <span className={styles.nctId}>
                  {trial.protocolSection?.identificationModule?.nctId || 'N/A'}
                </span>
              </div>
              <div className={styles.tableCell}>
                <span className={styles.trialTitle}>
                  {trial.protocolSection?.identificationModule?.briefTitle || 'N/A'}
                </span>
              </div>
              <div className={styles.tableCell}>
                <span className={`${styles.statusBadge} ${styles[trial.protocolSection?.statusModule?.overallStatus?.toLowerCase()]}`}>
                  {trial.protocolSection?.statusModule?.overallStatus || 'Unknown'}
                </span>
              </div>
              <div className={styles.tableCell}>
                <span className={styles.enrollmentCount}>
                  {trial.protocolSection?.designModule?.enrollmentInfo?.count || 'N/A'}
                </span>
              </div>
              <div className={styles.tableCell}>
                <span className={styles.sponsorName}>
                  {trial.protocolSection?.sponsorCollaboratorsModule?.leadSponsor?.name || 'N/A'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderLocalStudySummary = () => {
    if (!benchmarkAnalysis?.local_study) return null;

    const fullContent = benchmarkAnalysis.local_study;
    const previewContent = fullContent.substring(0, 500);

    return (
      <div className={styles.localStudySection}>
        <h3 className={styles.sectionTitle}>
          <FileText className={styles.sectionIcon} size={20} />
          Local Study Analysis
        </h3>
        <div className={styles.studyContent}>
          <div className={styles.studyText}>
            {expandedSections.localStudy ? fullContent : `${previewContent}...`}
          </div>
          <div className={styles.studyActions}>
            <button 
              className={styles.readMoreButton}
              onClick={() => toggleSection('localStudy')}
            >
              {expandedSections.localStudy ? (
                <>
                  <ChevronUp size={16} />
                  Show Less
                </>
              ) : (
                <>
                  <ChevronDown size={16} />
                  Read Full Analysis
                </>
              )}
            </button>
            <button 
              className={styles.modalButton}
              onClick={() => openModal(fullContent, 'Local Study - Complete Analysis')}
            >
              <FileText size={16} />
              Open in Modal
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Endpoint Analytics & Comparative Benchmarking</h1>
        <p className={styles.subtitle}>
          Benchmarks your trial endpoints against historical FDA approvals and clinical trials database.
        </p>
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Query Input Section */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <Search className={styles.cardIcon} size={24} />
              Benchmark Analysis Query
            </h2>
          </div>

          <div className={styles.querySection}>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Research Query</label>
              <textarea
                className={styles.queryInput}
                placeholder="Enter your research query (e.g., 'Compare FES cycling modulate spasticity')"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                rows={3}
              />
            </div>

            <div className={styles.configRow}>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Model ID</label>
                <ModelDropdown
                  className={styles.select}
                  selectedModelID={modelId}
                  onChange={id => setModelId(id)}
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Endpoint Categories</label>
                <div className={styles.checkboxGroup}>
                  <div className={styles.checkboxItem}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={selectedEndpoints.primary}
                      onChange={(e) => handleEndpointChange('primary', e.target.checked)}
                    />
                    <span className={styles.checkboxLabel}>Primary</span>
                  </div>
                  <div className={styles.checkboxItem}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={selectedEndpoints.secondary}
                      onChange={(e) => handleEndpointChange('secondary', e.target.checked)}
                    />
                    <span className={styles.checkboxLabel}>Secondary</span>
                  </div>
                </div>
              </div>
            </div>

            <button 
              className={`${styles.analyzeButton} ${loading ? styles.loading : ''}`}
              onClick={handleBenchmarkAnalysis}
              disabled={loading}
            >
              {loading ? 'Analyzing...' : 'Run Benchmark Analysis'}
            </button>
          </div>
        </div>

        {/* Results Section */}
        <div className={styles.resultsContainer}>
          {error && (
            <div className={styles.errorCard}>
              <AlertTriangle className={styles.errorIcon} size={24} />
              <div className={styles.errorContent}>
                <h3 className={styles.errorTitle}>Analysis Failed</h3>
                <p className={styles.errorMessage}>{error}</p>
              </div>
            </div>
          )}

          {!benchmarkAnalysis && !loading && !error && (
            <div className={styles.emptyState}>
              <TrendingUp className={styles.emptyIcon} />
              <h3 className={styles.emptyTitle}>No Analysis Yet</h3>
              <p className={styles.emptyDescription}>
                Enter your research query and click "Run Benchmark Analysis" to get started
              </p>
            </div>
          )}

          {benchmarkAnalysis && (
            <>
              {/* Performance Metrics */}
              {benchmarkAnalysis.combined_comparison?.Statistics && (
                <div className={styles.metricsCard}>
                  <div className={styles.cardHeader}>
                    <h2 className={styles.cardTitle}>
                      <BarChart3 className={styles.cardIcon} size={24} />
                      Performance Metrics
                    </h2>
                  </div>
                  <div className={styles.metricsGrid}>
                    <div className={styles.metricItem}>
                      <div className={styles.metricValue}>
                        {benchmarkAnalysis.combined_comparison.Statistics.Precision}
                      </div>
                      <div className={styles.metricLabel}>Precision</div>
                    </div>
                    <div className={styles.metricItem}>
                      <div className={styles.metricValue}>
                        {benchmarkAnalysis.combined_comparison.Statistics.Recall}
                      </div>
                      <div className={styles.metricLabel}>Recall</div>
                    </div>
                    <div className={styles.metricItem}>
                      <div className={styles.metricValue}>
                        {benchmarkAnalysis.combined_comparison.Statistics['F1 Score']}
                      </div>
                      <div className={styles.metricLabel}>F1 Score</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Similarity Chart */}
              {renderSimilarityChart()}

              {/* Local Study Summary */}
              {renderLocalStudySummary()}

              {/* Clinical Trials Data */}
              {renderClinicalTrialsData()}

              {/* Trial Comparisons */}
              {renderTrialComparisons()}

              {/* Combined Comparison Summary */}
              {benchmarkAnalysis.combined_comparison?.Response && (
                <div className={styles.summaryCard}>
                  <div className={styles.cardHeader}>
                    <h2 className={styles.cardTitle}>Executive Summary</h2>
                  </div>
                  <div className={styles.summaryContent}>
                    <div className={styles.summaryText}>
                      {expandedSections.executiveSummary 
                        ? benchmarkAnalysis.combined_comparison.Response
                        : `${benchmarkAnalysis.combined_comparison.Response.substring(0, 800)}...`
                      }
                    </div>
                    <div className={styles.summaryActions}>
                      <button 
                        className={styles.expandButton}
                        onClick={() => toggleSection('executiveSummary')}
                      >
                        {expandedSections.executiveSummary ? (
                          <>
                            <ChevronUp size={16} />
                            Show Less
                          </>
                        ) : (
                          <>
                            <ChevronDown size={16} />
                            View Full Summary
                          </>
                        )}
                      </button>
                      <button 
                        className={styles.modalButton}
                        onClick={() => openModal(benchmarkAnalysis.combined_comparison.Response, 'Executive Summary - Complete Analysis')}
                      >
                        <FileText size={16} />
                        Open in Modal
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal */}
      {renderModal()}
    </div>
  );
};

export default EndpointAnalyticsModule;