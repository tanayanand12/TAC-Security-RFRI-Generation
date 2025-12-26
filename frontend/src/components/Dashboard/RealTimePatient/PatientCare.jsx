// PatientCareModule.jsx
import React from 'react';
import { Heart, Activity, AlertTriangle, Target, User, TrendingUp } from 'lucide-react';
import { patientActions } from '../../../Store/slices/patientSlice';
import styles from './PatientCare.module.css';

const PatientCareModule = () => {
  const vitals = [
    { label: 'Heart Rate', value: '72', unit: 'BPM' },
    { label: 'Blood Pressure', value: '120/80', unit: 'mmHg' },
    { label: 'O2 Saturation', value: '98', unit: '%' },
    { label: 'Temperature', value: '98.6', unit: '°F' }
  ];

  const biomarkers = [
    { name: 'Troponin I', value: '0.04 ng/mL' },
    { name: 'CRP', value: '2.1 mg/L' },
    { name: 'BNP', value: '125 pg/mL' },
    { name: 'D-Dimer', value: '0.3 mg/L' }
  ];

  const alerts = [
    {
      id: 1,
      title: 'RAO Risk Elevated',
      message: 'Patient shows increased risk factors for radial artery occlusion',
      type: 'warning',
      time: '5 min ago'
    },
    {
      id: 2,
      title: 'Bleeding Alert',
      message: 'Hemoglobin drop detected - monitor access site',
      type: 'critical',
      time: '2 min ago'
    }
  ];

  const recommendations = [
    {
      id: 1,
      title: 'Anticoagulation Adjustment',
      content: 'Consider reducing heparin dose based on patient weight and renal function',
      confidence: 'high',
      basedOn: 'Similar cohort outcomes (n=342)'
    },
    {
      id: 2,
      title: 'Extended Monitoring',
      content: 'Recommend 4-hour post-procedure observation due to bleeding risk factors',
      confidence: 'medium',
      basedOn: 'Patient history and current vitals'
    }
  ];

  const getAlertStyles = (type) => {
    return type === 'critical' 
      ? {
          container: styles.alertCritical,
          title: styles.alertCriticalTitle,
          message: styles.alertCriticalMessage
        }
      : {
          container: styles.alertWarning,
          title: styles.alertWarningTitle,
          message: styles.alertWarningMessage
        };
  };

  const getConfidenceStyle = (confidence) => {
    return confidence === 'high' ? styles.confidenceHigh : styles.confidenceMedium;
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Module 7: Real-Time Patient Care & Precision Medicine</h1>
        <p className={styles.subtitle}>
          Integrates real-time patient data and predictive analytics to detect anomalies 
          and personalize care for improved outcomes.
        </p>
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Patient Info & Vitals */}
        <div className={`${styles.card} lg:col-span-1`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <User className={styles.cardIcon} size={24} />
              Patient Overview
            </h2>
            <div className={styles.statusIndicator}>
              <div className={styles.statusDot + ' ' + styles.statusLive}></div>
              <span className="text-green-600">Live</span>
            </div>
          </div>

          <div className={styles.patientInfo}>
            <div className={styles.patientName}>Sarah Johnson</div>
            <div className={styles.patientDetails}>Female, 68 years • Room 3</div>
            <div className={styles.patientId}>ID: MRN-789456</div>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-3">Live Vitals</h3>
          <div className={styles.vitalsGrid}>
            {vitals.map((vital, index) => (
              <div key={index} className={styles.vitalCard}>
                <div className={styles.vitalLabel}>{vital.label}</div>
                <div className="flex items-baseline">
                  <span className={styles.vitalValue}>{vital.value}</span>
                  <span className={styles.vitalUnit}> {vital.unit}</span>
                </div>
                <div className={styles.vitalChart}>Live trend</div>
              </div>
            ))}
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-3">Biomarkers</h3>
          <div className={styles.biomarkersList}>
            {biomarkers.map((marker, index) => (
              <div key={index} className={styles.biomarkerItem}>
                <span className={styles.biomarkerName}>{marker.name}</span>
                <span className={styles.biomarkerValue}>{marker.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Alerts & Recommendations */}
        <div className={`${styles.card} lg:col-span-2`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <AlertTriangle className={styles.cardIcon} size={24} />
              Alerts & Recommendations
            </h2>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-3">Active Alerts</h3>
          <div className={styles.alertsList}>
            {alerts.map((alert) => {
              const alertStyles = getAlertStyles(alert.type);
              return (
                <div key={alert.id} className={`${styles.alertItem} ${alertStyles.container}`}>
                  <div className={`${styles.alertTitle} ${alertStyles.title}`}>
                    {alert.title}
                  </div>
                  <div className={`${styles.alertMessage} ${alertStyles.message}`}>
                    {alert.message}
                  </div>
                  <div className={styles.alertTime}>{alert.time}</div>
                </div>
              );
            })}
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-3 mt-6">Personalized Recommendations</h3>
          <div className={styles.recommendationsList}>
            {recommendations.map((rec) => (
              <div key={rec.id} className={styles.recommendationItem}>
                <div className={styles.recommendationHeader}>
                  <div className={styles.recommendationTitle}>{rec.title}</div>
                  <span className={`${styles.confidenceScore} ${getConfidenceStyle(rec.confidence)}`}>
                    {rec.confidence} confidence
                  </span>
                </div>
                <div className={styles.recommendationContent}>{rec.content}</div>
                <div className={styles.recommendationMeta}>Based on: {rec.basedOn}</div>
              </div>
            ))}
          </div>

          <div className={styles.cohortInfo}>
            <div className={styles.cohortTitle}>
              <TrendingUp size={16} className="inline mr-1" />
              Cohort Analysis
            </div>
            <div className={styles.cohortStats}>
              Similar patients (age 65-70, cardiac procedure): 89% success rate, 
              avg procedure time 45 min, 2.1% complication rate
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientCareModule;