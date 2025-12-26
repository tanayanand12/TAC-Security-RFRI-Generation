// ProtocolDesignModule.jsx
import React, { useState } from 'react';
import ModelDropdown from '../../Common/ModelDropdown';
import { useDispatch, useSelector } from 'react-redux';
import { Settings, Target, BarChart3, FileText, TrendingUp, AlertTriangle } from 'lucide-react';
import { protocolService } from '../../../services/moduleServices';
import { protocolActions } from '../../../Store/slices/protocolSlice';
import FormattedAiResponse from '../../AskAi/components/FormattedAiResponse';
import styles from './ClinicalProtocal.module.css';

const ProtocolDesignModule = () => {
  const dispatch = useDispatch();
  const { analysisResults, loading, error } = useSelector(state => state.protocol);
  
  const [formData, setFormData] = useState({
    userQuery: '',
    localModelId: 'restorative-therapies',
    population: '',
    inclusion: '',
    exclusion: '',
    intervention: '',
    primaryEndpoint: '',
    secondaryEndpoints: '',
    followUpDuration: '12',
    powerAnalysis: '80',
    significanceLevel: '0.05'
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAnalyze = async () => {
    if (!formData.userQuery.trim()) {
      alert('Please enter a research query for inclusion/exclusion criteria analysis');
      return;
    }

    try {
      dispatch(protocolActions.analyzeStart());
      
      const result = await protocolService.getInclusionExclusionCriteria({
        user_query: formData.userQuery.trim(),
        local_model_id: formData.localModelId,
        context: {}
      });
      
      dispatch(protocolActions.analyzeSuccess(result));
    } catch (error) {
      console.error('Protocol analysis error:', error);
      dispatch(protocolActions.analyzeFailure(error.message || 'Failed to analyze protocol'));
    }
  };

  const benefits = [
    {
      title: "Regulatory Acceptance",
      text: "Increases approval likelihood by aligning with FDA precedents"
    },
    {
      title: "Reduced Rework",
      text: "Minimizes protocol amendments through early alignment"
    },
    {
      title: "Statistical Rigor",
      text: "Ensures robust study design with proper power analysis"
    }
  ];

  const renderInclusionExclusionResults = () => {
    if (!analysisResults?.data?.final_response?.comprehensive_answer_parsed) return null;

    const data = analysisResults.data.final_response.comprehensive_answer_parsed;
    
    return (
      <div className={styles.resultsContainer}>
        {/* Performance Metrics */}
        {analysisResults.data.final_response.context_used && (
          <div className={styles.metricsCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <BarChart3 className={styles.cardIcon} size={24} />
                Analysis Metrics
              </h2>
            </div>
            <div className={styles.metricsGrid}>
              <div className={styles.metricItem}>
                <div className={styles.metricValue}>
                  {analysisResults.data.final_response.context_used.criteria_confidence || 0.9}
                </div>
                <div className={styles.metricLabel}>Confidence</div>
              </div>
              <div className={styles.metricItem}>
                <div className={styles.metricValue}>
                  {analysisResults.data.final_response.context_used.total_citations || 10}
                </div>
                <div className={styles.metricLabel}>Citations</div>
              </div>
              <div className={styles.metricItem}>
                <div className={styles.metricValue}>
                  {Math.round(analysisResults.data.processing_time || 0)}s
                </div>
                <div className={styles.metricLabel}>Processing Time</div>
              </div>
            </div>
          </div>
        )}

        {/* Inclusion Criteria */}
        {data.Inclusion && (
          <div className={styles.criteriaCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <Target className={styles.cardIcon} size={24} />
                Inclusion Criteria Analysis
              </h2>
            </div>
            <div className={styles.criteriaContent}>
              <FormattedAiResponse content={data.Inclusion} />
            </div>
          </div>
        )}

        {/* Exclusion Criteria */}
        {data.Exclusion && (
          <div className={styles.criteriaCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <AlertTriangle className={styles.cardIcon} size={24} />
                Exclusion Criteria Analysis
              </h2>
            </div>
            <div className={styles.criteriaContent}>
              <FormattedAiResponse content={data.Exclusion} />
            </div>
          </div>
        )}

        {/* Similar Trials */}
        {data.Similarity && (
          <div className={styles.similarityCard}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <FileText className={styles.cardIcon} size={24} />
                Similar Clinical Trials
              </h2>
            </div>
            <div className={styles.similarityList}>
              {data.Similarity.map((trial, index) => (
                <div key={index} className={styles.similarityItem}>
                  <div className={styles.similarityInfo}>
                    <div className={styles.trialId}>{trial.CT_ID}</div>
                    <div className={styles.trialTitle}>
                      Clinical Trial Reference
                    </div>
                  </div>
                  <div className={styles.similarityPercentage}>
                    {trial.percentage_similarity}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    );
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Clinical Inclusion Exclusion </h1>
        <p className={styles.subtitle}>
          Designs and optimizes clinical protocols by aligning with FDA predicate criteria, 
          predicting optimal endpoints, and ensuring statistical rigor to accelerate approvals.
        </p>
        
        <div className={styles.benefitsGrid}>
          {benefits.map((benefit, index) => (
            <div key={index} className={styles.benefitCard}>
              <div className={styles.benefitTitle}>{benefit.title}</div>
              <div className={styles.benefitText}>{benefit.text}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Protocol Inputs */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <Settings className={styles.cardIcon} size={24} />
              Protocol Analysis Query
            </h2>
          </div>

          <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>Research Query *</label>
              <textarea
                className={styles.textarea}
                rows="4"
                placeholder="e.g., What are the inclusion exclusion criteria for cardiovascular device trials?"
                value={formData.userQuery}
                onChange={(e) => handleInputChange('userQuery', e.target.value)}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>Model ID</label>
              <ModelDropdown
                className={styles.select}
                selectedModelID={formData.localModelId}
                onChange={id => handleInputChange('localModelId', id)}
              />
            </div>

            <button
              type="button"
              className={`${styles.analyzeButton} ${loading ? styles.loading : ''}`}
              onClick={handleAnalyze}
              disabled={loading}
            >
              {loading ? (
                <div className={styles.loadingSpinner} />
              ) : (
                'Analyze Protocol'
              )}
            </button>
          </form>
        </div>

        {/* AI Analysis Results */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <Target className={styles.cardIcon} size={24} />
              AI Analysis Results
            </h2>
          </div>

          {error && (
            <div className={styles.errorCard}>
              <AlertTriangle className={styles.errorIcon} size={24} />
              <div className={styles.errorContent}>
                <h3 className={styles.errorTitle}>Analysis Failed</h3>
                <p className={styles.errorMessage}>{error}</p>
              </div>
            </div>
          )}

          {!analysisResults && !loading && !error && (
            <div className={styles.emptyState}>
              <BarChart3 className={styles.emptyIcon} />
              <h3 className={styles.emptyTitle}>Protocol Analysis Pending</h3>
              <p className={styles.emptyDescription}>
                Enter your research query and click "Analyze Protocol" to receive AI-powered analysis of inclusion/exclusion criteria
              </p>
            </div>
          )}

          {analysisResults && renderInclusionExclusionResults()}
        </div>
      </div>
    </div>
  );
};

export default ProtocolDesignModule;