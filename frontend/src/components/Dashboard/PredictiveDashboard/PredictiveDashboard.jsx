import React, { useState } from 'react';
import ModelDropdown from '../../Common/ModelDropdown';
import { useDispatch, useSelector } from 'react-redux';
import { Brain, TrendingUp, Eye, AlertCircle, RefreshCw, Search, Settings } from 'lucide-react';
import { predictiveService } from '../../../services/moduleServices';
import { predictiveActions } from '../../../Store/slices/predictiveSlice';
import FormattedAiResponse from '../../AskAi/components/FormattedAiResponse';
import styles from './PredictiveDashboard.module.css';
import PredictiveCharts from './PredictiveCharts';

const PredictiveEndpointModule = () => {
  const dispatch = useDispatch();
  const { primaryEndpoint, secondaryEndpoint, similarity, loading, error } = useSelector(state => state.predictive);
  
  const [query, setQuery] = useState('');
  const [analysisResults, setAnalysisResults] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [requestParams, setRequestParams] = useState({
    csv_model_id: 'restorative',
    docs_model_id: 'restorative',
    top_k_docs: 8,
    top_k_csv: 12,
    return_trials: 6
  });

  const handleParamChange = (param, value) => {
    setRequestParams(prev => ({
      ...prev,
      [param]: param.includes('top_k') || param === 'return_trials' ? parseInt(value) || 0 : value
    }));
  };

  const handleAnalyze = async () => {
    if (!query.trim()) return;
    
    dispatch(predictiveActions.fetchStart());
    
    try {
      const requestData = {
        query: query.trim(),
        ...requestParams
      };
      
      const response = await predictiveService.getRecommendations(requestData);
      
      dispatch(predictiveActions.fetchSuccess({
        Primary_Endpoint: response.primary_endpoint,
        Secondary_Endpoint: response.secondary_endpoint,
        Similarity: response.similarity
      }));
      
      setAnalysisResults(response);
      
    } catch (error) {
      dispatch(predictiveActions.fetchFailure(error.message));
      console.error('Analysis failed:', error);
    }
  };

  // Enhanced search section with parameter inputs
  const SearchSection = () => (
    <div className={styles.searchSection}>
      <div className={styles.queryContainer}>
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter your endpoint prediction query (e.g., 'Predict primary and secondary endpoint for radial artery occlusions')"
          className={styles.queryInput}
          rows={3}
          autoFocus={false}
          spellCheck={false}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              handleAnalyze();
            }
          }}
          onFocus={(e) => e.target.style.outline = 'none'}
          onBlur={(e) => e.target.style.outline = ''}
        />
        <div className={styles.searchControls}>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setShowAdvanced(!showAdvanced);
            }}
            className={styles.advancedToggle}
          >
            <Settings size={16} />
            Advanced Parameters
          </button>
          <button 
            type="button"
            onClick={(e) => {
              e.preventDefault();
              handleAnalyze();
            }}
            disabled={loading || !query.trim()}
            className={styles.searchButton}
          >
            {loading ? (
              <RefreshCw className={`${styles.searchIcon} ${styles.spinning}`} size={20} />
            ) : (
              <Search className={styles.searchIcon} size={20} />
            )}
            Analyze Endpoints
          </button>
        </div>
      </div>
  
      {showAdvanced && (
        <div className={styles.advancedParams}>
          <h4 className={styles.paramsTitle}>Request Parameters</h4>
          <div className={styles.paramsGrid}>
            <div className={styles.paramGroup}>
              <label className={styles.paramLabel}>CSV Model ID</label>
              <ModelDropdown
                className={styles.paramInput}
                selectedModelID={requestParams.csv_model_id}
                onChange={id => handleParamChange('csv_model_id', id)}
              />
            </div>
            <div className={styles.paramGroup}>
              <label className={styles.paramLabel}>Docs Model ID</label>
              <ModelDropdown
                className={styles.paramInput}
                selectedModelID={requestParams.docs_model_id}
                onChange={id => handleParamChange('docs_model_id', id)}
              />
            </div>
            
            <div className={styles.paramGroup}>
              <label className={styles.paramLabel}>Top K Docs</label>
              <input
                type="number"
                value={requestParams.top_k_docs}
                onChange={(e) => handleParamChange('top_k_docs', e.target.value)}
                className={styles.paramInput}
                min="1"
                max="50"
                onFocus={(e) => e.target.style.outline = 'none'}
              />
            </div>
            
            <div className={styles.paramGroup}>
              <label className={styles.paramLabel}>Top K CSV</label>
              <input
                type="number"
                value={requestParams.top_k_csv}
                onChange={(e) => handleParamChange('top_k_csv', e.target.value)}
                className={styles.paramInput}
                min="1"
                max="50"
                onFocus={(e) => e.target.style.outline = 'none'}
              />
            </div>
            
            <div className={styles.paramGroup}>
              <label className={styles.paramLabel}>Return Trials</label>
              <input
                type="number"
                value={requestParams.return_trials}
                onChange={(e) => handleParamChange('return_trials', e.target.value)}
                className={styles.paramInput}
                min="1"
                max="20"
                onFocus={(e) => e.target.style.outline = 'none'}
              />
            </div>
          </div>
          
          <div className={styles.paramActions}>
            <button 
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setRequestParams({
                  csv_model_id: 'ct_endpoints1',
                  docs_model_id: 'restorative-therapies',
                  top_k_docs: 8,
                  top_k_csv: 12,
                  return_trials: 6
                });
              }}
              className={styles.resetButton}
            >
              Reset to Defaults
            </button>
          </div>
        </div>
      )}
    </div>
  );

  // Rest of your existing components remain the same...
  const EndpointPredictions = () => (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <h2 className={styles.cardTitle}>
          <Brain className={styles.cardIcon} size={24} />
          Endpoint Predictions
        </h2>
        {analysisResults && (
          <span className={`${styles.statusBadge} ${styles.statusActive}`}>
            Analysis Complete
          </span>
        )}
      </div>

      {analysisResults ? (
        <div className={styles.endpointSection}>
          <div className={styles.endpointCard}>
            <div className={styles.endpointHeader}>
              <span className={`${styles.endpointType} ${styles.primaryType}`}>
                Primary Endpoint
              </span>
            </div>
            <div className={styles.endpointContent}>
              <FormattedAiResponse content={analysisResults.primary_endpoint} />
            </div>
          </div>

          <div className={styles.endpointCard}>
            <div className={styles.endpointHeader}>
              <span className={`${styles.endpointType} ${styles.secondaryType}`}>
                Secondary Endpoint
              </span>
            </div>
            <div className={styles.endpointContent}>
              <FormattedAiResponse content={analysisResults.secondary_endpoint} />
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.placeholderText}>
          Enter a query above to generate endpoint predictions
        </div>
      )}
    </div>
  );

  const SimilarTrialsSection = () => (
    analysisResults?.similarity && (
      <div className={styles.similaritySection}>
        <h3 className={styles.similarityTitle}>Related Trial Analysis</h3>
        <div className={styles.similarityList}>
          {analysisResults.similarity.map((trial, index) => (
            <div key={index} className={styles.similarityItem}>
              <div className={styles.similarityInfo}>
                <div className={styles.trialId}>{trial.CT_ID}</div>
                <div className={styles.trialDetails}>
                  Clinical trial with similar endpoint characteristics
                </div>
              </div>
              <div className={styles.similarityScore}>{trial.percentage_similarity}%</div>
            </div>
          ))}
        </div>
      </div>
    )
  );

  return (
    <div className={styles.container}>
      
      <div className={styles.header}>
        <h1 className={styles.title}>Predictive Endpoint Recommendations & Validation</h1>
        <p className={styles.subtitle}>
          Predictive analytics frameworks evaluate potential FDA judgments on chosen endpoints, 
          providing expedited exploration of lesser-studied endpoints with dynamic recommendations 
          to refine clinical protocols during trial phases.
        </p>
      </div>
      <SearchSection />
      

      {error && (
        <div className={styles.errorMessage}>
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      <div className={styles.mainGrid}>
        <EndpointPredictions />
        
        <div className={styles.card}>
        <PredictiveCharts analysisResults={analysisResults} />
        </div>
      </div>

      <SimilarTrialsSection />
    </div>
  );
};

export default PredictiveEndpointModule;