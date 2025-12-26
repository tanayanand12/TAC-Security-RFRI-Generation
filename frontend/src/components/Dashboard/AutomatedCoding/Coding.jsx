// CodingReimbursementModule.jsx
import React from 'react';
import { FileText, Brain, CheckCircle, XCircle, DollarSign, AlertTriangle } from 'lucide-react';
import styles from './Coding.module.css';

const CodingReimbursementModule = () => {
  const procedures = [
    {
      name: 'Cardiac Catheterization - Right Heart',
      code: '93451',
      description: 'Right heart catheterization with imaging'
    },
    {
      name: 'Percutaneous Coronary Intervention',
      code: '92920',
      description: 'PCI of single vessel with drug-eluting stent'
    }
  ];

  const diagnoses = [
    {
      name: 'Coronary Artery Disease',
      code: 'I25.10',
      description: 'Atherosclerotic heart disease, unspecified'
    },
    {
      name: 'Chest Pain',
      code: 'R06.02',
      description: 'Shortness of breath'
    }
  ];

  const codingSuggestions = [
    {
      title: 'Primary Procedure Coding',
      confidence: 'high',
      codes: [
        { type: 'CPT', number: '93451', description: 'Right heart catheterization' },
        { type: 'CPT', number: '93456', description: 'Left heart catheterization' }
      ],
      riskLevel: 'low',
      riskScore: '12%'
    },
    {
      title: 'Secondary Diagnosis Coding',
      confidence: 'medium',
      codes: [
        { type: 'ICD', number: 'I25.10', description: 'Coronary artery disease' },
        { type: 'ICD', number: 'Z95.5', description: 'Presence of coronary stent' }
      ],
      riskLevel: 'medium',
      riskScore: '28%'
    }
  ];

  const validationChecks = [
    { text: 'Medical necessity documented', passed: true },
    { text: 'Primary diagnosis supports procedure', passed: true },
    { text: 'Modifier usage verified', passed: true },
    { text: 'Prior authorization obtained', passed: false },
    { text: 'Duplicate claim check passed', passed: true }
  ];

  const getConfidenceStyle = (confidence) => {
    switch (confidence) {
      case 'high': return styles.confidenceHigh;
      case 'medium': return styles.confidenceMedium;
      case 'low': return styles.confidenceLow;
      default: return styles.confidenceMedium;
    }
  };

  const getRiskStyles = (riskLevel) => {
    switch (riskLevel) {
      case 'low':
        return {
          container: styles.riskLow,
          title: styles.riskLowTitle,
          score: styles.riskLowScore
        };
      case 'medium':
        return {
          container: styles.riskMedium,
          title: styles.riskMediumTitle,
          score: styles.riskMediumScore
        };
      case 'high':
        return {
          container: styles.riskHigh,
          title: styles.riskHighTitle,
          score: styles.riskHighScore
        };
      default:
        return {
          container: styles.riskMedium,
          title: styles.riskMediumTitle,
          score: styles.riskMediumScore
        };
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Module 6: Automated Coding & Reimbursement</h1>
        <p className={styles.subtitle}>
          Automates documentation, coding, and reimbursement optimization using NLP and 
          predictive analytics to ensure accurate claims and reduce denials.
        </p>
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Encounter Details */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <FileText className={styles.cardIcon} size={24} />
              Encounter Details
            </h2>
          </div>

          <div className={styles.encounterInfo}>
            <div className={styles.encounterHeader}>
              <div className={styles.patientName}>John Smith</div>
              <div className={styles.encounterDate}>09/13/2025</div>
            </div>
            <div className={styles.encounterDetails}>
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>MRN:</span>
                <span className={styles.detailValue}>12345678</span>
              </div>
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Provider:</span>
                <span className={styles.detailValue}>Dr. Sarah Johnson</span>
              </div>
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Department:</span>
                <span className={styles.detailValue}>Cardiology</span>
              </div>
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Insurance:</span>
                <span className={styles.detailValue}>Medicare Part B</span>
              </div>
            </div>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-3">Procedure Mapping</h3>
          <div className={styles.procedureSection}>
            {procedures.map((procedure, index) => (
              <div key={index} className={styles.procedureItem}>
                <div className={styles.procedureHeader}>
                  <div className={styles.procedureName}>{procedure.name}</div>
                  <div className={styles.procedureCode}>{procedure.code}</div>
                </div>
                <div className={styles.procedureDescription}>{procedure.description}</div>
              </div>
            ))}
          </div>

          <div className={styles.diagnosisSection}>
            <h3 className="text-lg font-medium text-gray-900 mb-3">Diagnosis & Codes</h3>
            {diagnoses.map((diagnosis, index) => (
              <div key={index} className={styles.diagnosisItem}>
                <div className={styles.diagnosisHeader}>
                  <div className={styles.diagnosisName}>{diagnosis.name}</div>
                  <div className={styles.diagnosisCode}>{diagnosis.code}</div>
                </div>
                <div className="text-sm text-gray-600">{diagnosis.description}</div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Coding & Validation */}
        <div className={`${styles.card} lg:col-span-2`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <Brain className={styles.cardIcon} size={24} />
              AI Coding & Validation
            </h2>
          </div>

          <div className={styles.codingSuggestions}>
            {codingSuggestions.map((suggestion, index) => (
              <div key={index} className={styles.suggestionItem}>
                <div className={styles.suggestionHeader}>
                  <div className={styles.suggestionTitle}>{suggestion.title}</div>
                  <span className={`${styles.confidenceScore} ${getConfidenceStyle(suggestion.confidence)}`}>
                    {suggestion.confidence} confidence
                  </span>
                </div>

                <div className={styles.suggestionCodes}>
                  {suggestion.codes.map((code, codeIndex) => (
                    <div key={codeIndex} className={styles.codeRow}>
                      <div className={styles.codeInfo}>
                        <span className={`${styles.codeType} ${
                          code.type === 'CPT' ? styles.cptCode : styles.icdCode
                        }`}>
                          {code.type}
                        </span>
                        <span className={styles.codeNumber}>{code.number}</span>
                        <span className={styles.codeDescription}>{code.description}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className={`${styles.riskAssessment} ${getRiskStyles(suggestion.riskLevel).container}`}>
                  <div className={`${styles.riskTitle} ${getRiskStyles(suggestion.riskLevel).title}`}>
                    Denial Risk Assessment
                  </div>
                  <div className={`${styles.riskScore} ${getRiskStyles(suggestion.riskLevel).score}`}>
                    {suggestion.riskScore} denial probability
                  </div>
                </div>
              </div>
            ))}
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-3 mt-6">Pre-submission Validation</h3>
          <div className={styles.validationChecks}>
            {validationChecks.map((check, index) => (
              <div key={index} className={`${styles.checkItem} ${
                check.passed ? styles.checkPassed : styles.checkFailed
              }`}>
                {check.passed ? (
                  <CheckCircle className={styles.checkIcon} size={16} />
                ) : (
                  <XCircle className={styles.checkIcon} size={16} />
                )}
                <span className={styles.checkText}>{check.text}</span>
              </div>
            ))}
          </div>

          <div className={styles.revenueEstimate}>
            <div className={styles.revenueTitle}>
              <DollarSign size={16} className="inline mr-1" />
              Expected Reimbursement
            </div>
            <div className={styles.revenueAmount}>$2,847.50</div>
          </div>

          <div className={styles.actionButtons}>
            <button className={styles.primaryButton}>Submit Claim</button>
            <button className={styles.secondaryButton}>Review Codes</button>
            <button className={styles.secondaryButton}>Export Documentation</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodingReimbursementModule;