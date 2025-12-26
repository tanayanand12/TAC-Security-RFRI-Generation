// TrialManagementModule.jsx
import React from 'react';
import { MapPin, Activity, AlertTriangle, FileText, TrendingUp, Users, Calendar } from 'lucide-react';
import styles from './TrialManagement.module.css';
import { trialActions } from '../../../Store/slices/trialSlice';

const TrialManagementModule = () => {
  const sites = [
    {
      name: 'Johns Hopkins Medical Center',
      status: 'on-track',
      enrollmentToday: 3,
      totalEnrolled: 47,
      target: 50,
      openQueries: 2,
      adverseEvents: 0
    },
    {
      name: 'Mayo Clinic - Rochester',
      status: 'behind',
      enrollmentToday: 1,
      totalEnrolled: 23,
      target: 35,
      openQueries: 8,
      adverseEvents: 1
    },
    {
      name: 'Cleveland Clinic',
      status: 'critical',
      enrollmentToday: 0,
      totalEnrolled: 12,
      target: 40,
      openQueries: 15,
      adverseEvents: 3
    }
  ];

  const queries = [
    { text: 'Missing lab values - Patient 001-045', priority: 'high', age: '2 days' },
    { text: 'Consent form signature unclear', priority: 'medium', age: '1 day' },
    { text: 'Dosage verification required', priority: 'high', age: '4 hours' },
    { text: 'Follow-up visit overdue', priority: 'low', age: '1 week' }
  ];

  const adverseEvents = [
    {
      description: 'Mild nausea reported post-procedure',
      severity: 'mild',
      site: 'Johns Hopkins',
      date: 'Today, 10:30 AM'
    },
    {
      description: 'Moderate allergic reaction to contrast',
      severity: 'moderate',
      site: 'Mayo Clinic',
      date: 'Yesterday, 3:15 PM'
    },
    {
      description: 'Severe bleeding at catheter site',
      severity: 'severe',
      site: 'Cleveland Clinic',
      date: 'Yesterday, 8:45 AM'
    }
  ];

  const trialStats = [
    { label: 'Total Enrolled', value: '82', trend: '+12', trendType: 'up' },
    { label: 'Enrollment Rate', value: '4.2/day', trend: '+0.8', trendType: 'up' },
    { label: 'Open Queries', value: '25', trend: '-3', trendType: 'down' },
    { label: 'Adverse Events', value: '4', trend: '+2', trendType: 'up' }
  ];

  const getStatusStyle = (status) => {
    switch (status) {
      case 'on-track': return styles.statusOnTrack;
      case 'behind': return styles.statusBehind;
      case 'critical': return styles.statusCritical;
      default: return styles.statusOnTrack;
    }
  };

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case 'high': return styles.priorityHigh;
      case 'medium': return styles.priorityMedium;
      case 'low': return styles.priorityLow;
      default: return styles.priorityMedium;
    }
  };

  const getSeverityStyle = (severity) => {
    switch (severity) {
      case 'mild': return styles.severityMild;
      case 'moderate': return styles.severityModerate;
      case 'severe': return styles.severitySevere;
      default: return styles.severityMild;
    }
  };

  const getTrendStyle = (trendType) => {
    switch (trendType) {
      case 'up': return styles.trendUp;
      case 'down': return styles.trendDown;
      default: return styles.trendFlat;
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Module 3: Trial Data Management & Real-Time Monitoring</h1>
        <p className={styles.subtitle}>
          Real-time ingestion, anomaly monitoring, automated flagging, live dashboards, 
          and rapid recommendations to ensure trial integrity.
        </p>
      </div>

      {/* Alert Banners */}
      <div className={`${styles.alertBanner} ${styles.alertCritical}`}>
        <div className={styles.alertBannerContent}>
          <div className={`${styles.alertText} ${styles.alertCriticalText}`}>
            <AlertTriangle className={styles.alertIcon} size={20} />
            Severe adverse event reported at Cleveland Clinic - immediate review required
          </div>
          <button className={`${styles.actionButton} ${styles.criticalAction}`}>
            Review Now
          </button>
        </div>
      </div>

      <div className={`${styles.alertBanner} ${styles.alertWarning}`}>
        <div className={styles.alertBannerContent}>
          <div className={`${styles.alertText} ${styles.alertWarningText}`}>
            <TrendingUp className={styles.alertIcon} size={20} />
            Enrollment rate below target - consider protocol amendments
          </div>
          <button className={`${styles.actionButton} ${styles.warningAction}`}>
            View Details
          </button>
        </div>
      </div>

      {/* Stats Header */}
      <div className={styles.statsHeader}>
        {trialStats.map((stat, index) => (
          <div key={index} className={styles.statCard}>
            <div className={styles.statNumber}>{stat.value}</div>
            <div className={styles.statLabel}>{stat.label}</div>
            <div className={`${styles.statTrend} ${getTrendStyle(stat.trendType)}`}>
              {stat.trend}
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Site Status */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <MapPin className={styles.cardIcon} size={24} />
              Site Status
            </h2>
            <span className={`${styles.statusIndicator} ${styles.statusActive}`}>
              3 Active Sites
            </span>
          </div>

          <div className={styles.sitesList}>
            {sites.map((site, index) => (
              <div key={index} className={styles.siteItem}>
                <div className={styles.siteHeader}>
                  <div className={styles.siteName}>{site.name}</div>
                  <span className={`${styles.siteStatus} ${getStatusStyle(site.status)}`}>
                    {site.status.replace('-', ' ')}
                  </span>
                </div>
                <div className={styles.siteMetrics}>
                  <div className={styles.metricItem}>
                    <div className={styles.metricValue}>{site.enrollmentToday}</div>
                    <div className={styles.metricLabel}>Today</div>
                  </div>
                  <div className={styles.metricItem}>
                    <div className={styles.metricValue}>{site.openQueries}</div>
                    <div className={styles.metricLabel}>Queries</div>
                  </div>
                  <div className={styles.metricItem}>
                    <div className={styles.metricValue}>{site.adverseEvents}</div>
                    <div className={styles.metricLabel}>AE Alerts</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-3 mt-4">Open Queries</h3>
          <div className={styles.queriesList}>
            {queries.map((query, index) => (
              <div key={index} className={styles.queryItem}>
                <div className={styles.queryInfo}>
                  <div className={`${styles.queryPriority} ${getPriorityStyle(query.priority)}`}></div>
                  <span className={styles.queryText}>{query.text}</span>
                </div>
                <span className={styles.queryAge}>{query.age}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Live Dashboard */}
        <div className={`${styles.card} lg:col-span-2`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <Activity className={styles.cardIcon} size={24} />
              Live Dashboard
            </h2>
          </div>

          <div className={styles.dashboardGrid}>
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Enrollment Progress</h3>
              <div className={styles.miniChart}>Enrollment trend chart</div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Adverse Events</h3>
              <div className={styles.miniChart}>AE frequency chart</div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Protocol Deviations</h3>
              <div className={styles.miniChart}>Deviations by site</div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Data Quality</h3>
              <div className={styles.miniChart}>Query resolution rate</div>
            </div>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-3">Recent Adverse Events</h3>
          <div className={styles.adverseEventsList}>
            {adverseEvents.map((event, index) => (
              <div key={index} className={styles.adverseEvent}>
                <div className={styles.eventHeader}>
                  <span className={styles.eventDescription}>{event.description}</span>
                  <span className={`${styles.eventSeverity} ${getSeverityStyle(event.severity)}`}>
                    {event.severity}
                  </span>
                </div>
                <div className={styles.eventMeta}>
                  {event.site} • {event.date}
                </div>
              </div>
            ))}
          </div>

          <div className={styles.recommendationBox}>
            <div className={styles.recommendationTitle}>Suggested Actions</div>
            <div className={styles.recommendationList}>
              <div>• Schedule safety review meeting for Cleveland Clinic</div>
              <div>• Increase monitoring frequency for sites with high AE rates</div>
              <div>• Review protocol adherence training materials</div>
              <div>• Consider enrollment rate optimization strategies</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrialManagementModule;