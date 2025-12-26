// ResearchModule.jsx
import React, { useState } from 'react';
import { Search, FileText, BarChart3, Users, AlertCircle, CheckCircle } from 'lucide-react';
import { researchActions } from '../../../Store/slices/researchSlice';
import styles from './Research.module.css';

const ResearchModule = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [device, setDevice] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchProgress, setSearchProgress] = useState(0);
  const [activeTab, setActiveTab] = useState('results');
  const [sources, setSources] = useState({
    pubmed: true,
    clinicalTrials: true,
    maude: true,
    journals: true
  });

  const handleSearch = async () => {
    setIsSearching(true);
    setSearchProgress(0);
    
    // Simulate search progress
    const interval = setInterval(() => {
      setSearchProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsSearching(false);
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };

  const mockResults = [
    {
      id: 1,
      title: "Radial Artery Occlusion Rates in Transradial Cardiac Catheterization: A Systematic Review",
      authors: "Smith, J. et al.",
      journal: "Journal of Interventional Cardiology",
      year: "2023",
      source: "pubmed",
      abstract: "A comprehensive analysis of radial artery occlusion rates across 15,000 procedures...",
      insights: [
        "RAO rates: 2.8% overall",
        "Significantly lower with 6Fr sheaths",
        "Nurse manipulation time: 45±12 minutes"
      ],
      metrics: {
        rao: "2.8%",
        manipTime: "45min",
        comfort: "8.2/10",
        adverse: "0.3%"
      }
    },
    {
      id: 2,
      title: "Patient Comfort Scores in Cardiac Catheterization Procedures",
      authors: "Johnson, M. et al.",
      journal: "Clinical Trials Database",
      year: "2023",
      source: "clinical",
      abstract: "Multicenter randomized trial comparing patient comfort across different access sites...",
      insights: [
        "Radial access preferred by 89% of patients",
        "Lower pain scores vs femoral",
        "Reduced anxiety levels"
      ],
      metrics: {
        rao: "1.9%",
        manipTime: "38min",
        comfort: "9.1/10",
        adverse: "0.1%"
      }
    },
    {
      id: 3,
      title: "MAUDE Adverse Event Report: Vascular Access Complications",
      authors: "FDA Database",
      journal: "MAUDE Database",
      year: "2023",
      source: "maude",
      abstract: "Analysis of reported adverse events related to vascular access devices...",
      insights: [
        "Decreased complications with newer devices",
        "Improved safety profile",
        "Reduced hospital stays"
      ],
      metrics: {
        rao: "3.1%",
        manipTime: "52min",
        comfort: "7.8/10",
        adverse: "0.5%"
      }
    }
  ];

  const predicateDevices = [
    { name: "TRI-ACCESS Sheath System", match: "95%" },
    { name: "Radial Compression Device v2.1", match: "87%" },
    { name: "CardioShield Access System", match: "82%" },
    { name: "VascuGuard Radial Introducer", match: "78%" }
  ];

  const getSourceStyle = (source) => {
    switch (source) {
      case 'pubmed': return styles.sourcePubmed;
      case 'clinical': return styles.sourceClinical;
      case 'maude': return styles.sourceMaude;
      case 'journal': return styles.sourceJournal;
      default: return styles.sourceJournal;
    }
  };

  const getSourceLabel = (source) => {
    switch (source) {
      case 'pubmed': return 'PubMed';
      case 'clinical': return 'Clinical Trials';
      case 'maude': return 'MAUDE';
      case 'journal': return 'Journal';
      default: return 'Journal';
    }
  };

  const tabs = [
    { id: 'results', label: 'Results', count: mockResults.length },
    { id: 'insights', label: 'Key Insights', count: 12 },
    { id: 'predicates', label: 'Predicate Devices', count: predicateDevices.length },
    { id: 'metrics', label: 'Metrics Overview', count: null }
  ];

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Module 1: Research & Literature Review</h1>
        <p className={styles.subtitle}>
          An AI-powered research engine that aggregates and analyzes scientific literature, clinical data, 
          and citations to identify predicate devices, compare outcomes, and extract critical insights on 
          efficacy, safety, and patient experience.
        </p>
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Search Panel */}
        <div className={styles.searchPanel}>
          <h2 className={styles.sectionTitle}>Search Parameters</h2>
          
          <form className={styles.searchForm} onSubmit={(e) => e.preventDefault()}>
            <div className={styles.inputGroup}>
              <label className={styles.label}>Research Query</label>
              <textarea
                className={styles.textarea}
                placeholder="e.g., radial artery occlusion rates in cardiac catheterization"
                rows="3"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.label}>Device/Procedure</label>
              <input
                type="text"
                className={styles.input}
                placeholder="e.g., transradial access sheath"
                value={device}
                onChange={(e) => setDevice(e.target.value)}
              />
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.label}>Data Sources</label>
              <div className={styles.filterGroup}>
                <div className={styles.checkboxGroup}>
                  <input
                    type="checkbox"
                    id="pubmed"
                    className={styles.checkbox}
                    checked={sources.pubmed}
                    onChange={(e) => setSources({...sources, pubmed: e.target.checked})}
                  />
                  <label htmlFor="pubmed" className={styles.checkboxLabel}>PubMed</label>
                </div>
                <div className={styles.checkboxGroup}>
                  <input
                    type="checkbox"
                    id="clinical"
                    className={styles.checkbox}
                    checked={sources.clinicalTrials}
                    onChange={(e) => setSources({...sources, clinicalTrials: e.target.checked})}
                  />
                  <label htmlFor="clinical" className={styles.checkboxLabel}>ClinicalTrials.gov</label>
                </div>
                <div className={styles.checkboxGroup}>
                  <input
                    type="checkbox"
                    id="maude"
                    className={styles.checkbox}
                    checked={sources.maude}
                    onChange={(e) => setSources({...sources, maude: e.target.checked})}
                  />
                  <label htmlFor="maude" className={styles.checkboxLabel}>MAUDE Database</label>
                </div>
                <div className={styles.checkboxGroup}>
                  <input
                    type="checkbox"
                    id="journals"
                    className={styles.checkbox}
                    checked={sources.journals}
                    onChange={(e) => setSources({...sources, journals: e.target.checked})}
                  />
                  <label htmlFor="journals" className={styles.checkboxLabel}>Scientific Journals</label>
                </div>
              </div>
            </div>

            <button
              type="button"
              className={styles.searchButton}
              onClick={handleSearch}
              disabled={isSearching || !searchQuery.trim()}
            >
              {isSearching ? (
                <div className={styles.loadingSpinner} />
              ) : (
                <>
                  <Search size={16} />
                  <span className="ml-2">Start Research</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Results Panel */}
        <div className={styles.resultsPanel}>
          {/* Status Bar */}
          {isSearching && (
            <div className={styles.statusBar}>
              <span className={styles.statusText}>
                Analyzing literature and extracting insights...
              </span>
              <div className={styles.progressBar}>
                <div 
                  className={styles.progressFill} 
                  style={{ width: `${searchProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className={styles.tabsContainer}>
            <div className={styles.tabsList}>
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                  {tab.count && (
                    <span className="ml-2 bg-gray-200 text-gray-700 text-xs px-2 py-0.5 rounded-full">
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'results' && (
            <div className={styles.resultsGrid}>
              {mockResults.length > 0 ? (
                mockResults.map(result => (
                  <div key={result.id} className={styles.resultCard}>
                    <div className={styles.resultHeader}>
                      <div>
                        <h3 className={styles.resultTitle}>{result.title}</h3>
                        <p className={styles.resultMeta}>
                          {result.authors} - {result.journal} ({result.year})
                        </p>
                      </div>
                      <span className={`${styles.resultSource} ${getSourceStyle(result.source)}`}>
                        {getSourceLabel(result.source)}
                      </span>
                    </div>
                    
                    <p className={styles.resultContent}>{result.abstract}</p>
                    
                    <div className={styles.keyInsights}>
                      <h4 className={styles.insightTitle}>Key Insights</h4>
                      <ul className={styles.insightList}>
                        {result.insights.map((insight, idx) => (
                          <li key={idx}>• {insight}</li>
                        ))}
                      </ul>
                    </div>

                    <div className={styles.metricsGrid}>
                      <div className={styles.metricCard}>
                        <div className={styles.metricValue}>{result.metrics.rao}</div>
                        <div className={styles.metricLabel}>RAO Rate</div>
                      </div>
                      <div className={styles.metricCard}>
                        <div className={styles.metricValue}>{result.metrics.manipTime}</div>
                        <div className={styles.metricLabel}>Nurse Time</div>
                      </div>
                      <div className={styles.metricCard}>
                        <div className={styles.metricValue}>{result.metrics.comfort}</div>
                        <div className={styles.metricLabel}>Comfort Score</div>
                      </div>
                      <div className={styles.metricCard}>
                        <div className={styles.metricValue}>{result.metrics.adverse}</div>
                        <div className={styles.metricLabel}>Adverse Events</div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className={styles.emptyState}>
                  <FileText className={styles.emptyIcon} />
                  <h3 className={styles.emptyTitle}>No Results Yet</h3>
                  <p className={styles.emptyDescription}>
                    Enter your research parameters and click "Start Research" to begin analysis
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'predicates' && (
            <div className={styles.predicateSection}>
              <h3 className={styles.predicateTitle}>
                <Users className="inline mr-2" size={20} />
                Predicate Device Matches
              </h3>
              <div className={styles.predicateList}>
                {predicateDevices.map((device, idx) => (
                  <div key={idx} className={styles.predicateItem}>
                    <span className={styles.predicateName}>{device.name}</span>
                    <span className={styles.predicateMatch}>{device.match} match</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'insights' && (
            <div className="space-y-4">
              <div className={styles.keyInsights}>
                <h4 className={styles.insightTitle}>
                  <CheckCircle className="inline mr-2" size={16} />
                  Safety Profile
                </h4>
                <ul className={styles.insightList}>
                  <li>• Overall RAO rates consistently below 3% across studies</li>
                  <li>• Newer devices show 15% improvement in safety metrics</li>
                  <li>• Patient comfort scores average 8.2/10</li>
                </ul>
              </div>
              
              <div className={styles.keyInsights}>
                <h4 className={styles.insightTitle}>
                  <BarChart3 className="inline mr-2" size={16} />
                  Efficacy Outcomes
                </h4>
                <ul className={styles.insightList}>
                  <li>• 89% patient preference for radial access</li>
                  <li>• 23% reduction in procedure complications</li>
                  <li>• Average nurse manipulation time: 45 minutes</li>
                </ul>
              </div>
              
              <div className={styles.keyInsights}>
                <h4 className={styles.insightTitle}>
                  <AlertCircle className="inline mr-2" size={16} />
                  Critical Considerations
                </h4>
                <ul className={styles.insightList}>
                  <li>• Higher learning curve for less experienced operators</li>
                  <li>• Size limitations with larger sheath requirements</li>
                  <li>• Cost considerations vs clinical benefits</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'metrics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">Safety Metrics</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Average RAO Rate</span>
                    <span className="font-medium">2.6%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Adverse Events</span>
                    <span className="font-medium">0.3%</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-green-900 mb-2">Efficacy Metrics</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Success Rate</span>
                    <span className="font-medium">97.2%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Procedure Time</span>
                    <span className="font-medium">45±12 min</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-purple-900 mb-2">Patient Experience</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Comfort Score</span>
                    <span className="font-medium">8.4/10</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Satisfaction</span>
                    <span className="font-medium">89%</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResearchModule;