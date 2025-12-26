// IPModule.jsx
import React, { useState } from 'react';
import { 
  Lightbulb, 
  TrendingUp, 
  Shield, 
  Users, 
  DollarSign, 
  Target, 
  Zap,
  FileText,
  Search,
  Calendar,
  Award,
  Briefcase,
  Plus
} from 'lucide-react';
import { ipActions } from '../../../Store/slices/ipSlice';
import styles from './IP.module.css';

const IPModule = () => {
  const [activeDisclosure, setActiveDisclosure] = useState(null);

  const stats = [
    { label: 'Active Patents', value: '24', trend: '+12%', trendUp: true },
    { label: 'IP Portfolio Value', value: '$2.4M', trend: '+8%', trendUp: true },
    { label: 'Disclosure Rate', value: '3.2/mo', trend: '+15%', trendUp: true },
    { label: 'Market Potential', value: '$45M', trend: '+22%', trendUp: true }
  ];

  const disclosures = [
    {
      id: 1,
      title: 'AI-Powered Catheter Navigation System',
      date: '2024-09-10',
      status: 'review',
      description: 'Machine learning algorithm for real-time catheter guidance with predictive positioning.',
      priorArt: [
        'US Patent 10,234,567 - Similar navigation concept',
        'EP Patent 2,456,789 - AI medical device guidance',
        'Publication: "Smart Catheter Systems" - IEEE 2023'
      ],
      patentabilityScore: 82
    },
    {
      id: 2,
      title: 'Biodegradable Stent Material Composition',
      date: '2024-09-05',
      status: 'draft',
      description: 'Novel polymer blend with controlled degradation rates for improved patient outcomes.',
      priorArt: [
        'US Patent 9,876,543 - Biodegradable materials',
        'Research paper: "Advanced Polymer Stents" - Nature 2024'
      ],
      patentabilityScore: 95
    },
    {
      id: 3,
      title: 'Wireless Vital Signs Monitoring Patch',
      date: '2024-08-28',
      status: 'filed',
      description: 'Ultra-thin, flexible patch with continuous monitoring capabilities and 30-day battery life.',
      priorArt: [
        'US Patent 11,123,456 - Wearable health monitors',
        'Patent application: "Flexible Electronics" - pending'
      ],
      patentabilityScore: 78
    }
  ];

  const commercializationPhases = [
    {
      phase: 'Phase 1: Market Analysis',
      description: 'Comprehensive market research and competitive landscape analysis',
      timeline: 'Q4 2024',
      metrics: {
        marketSize: '$2.1B',
        competitors: '12',
        opportunity: '85%'
      }
    },
    {
      phase: 'Phase 2: Partnership Development',
      description: 'Strategic partnerships with key industry players and distribution channels',
      timeline: 'Q1-Q2 2025',
      metrics: {
        partners: '5-7',
        reach: '15M patients',
        revenue: '$8.5M'
      }
    },
    {
      phase: 'Phase 3: Market Launch',
      description: 'Full market entry with scalable manufacturing and marketing strategy',
      timeline: 'Q3 2025',
      metrics: {
        roi: '245%',
        marketShare: '12%',
        expansion: '3 regions'
      }
    }
  ];

  const potentialPartners = [
    { name: 'MedTech Global', type: 'Manufacturing' },
    { name: 'HealthCare Inc.', type: 'Distribution' },
    { name: 'Innovation Labs', type: 'R&D' },
    { name: 'Strategic Ventures', type: 'Investment' },
    { name: 'BioSolutions', type: 'Regulatory' },
    { name: 'TechPartners', type: 'Technology' }
  ];

  const portfolioAssets = [
    {
      title: 'Cardiac Device Portfolio',
      value: '$1.2M',
      description: 'Comprehensive collection of cardiac intervention technologies',
      tags: ['Cardiology', 'Interventional', 'Class II']
    },
    {
      title: 'Digital Health Solutions',
      value: '$850K',
      description: 'AI-powered diagnostic and monitoring applications',
      tags: ['AI/ML', 'Software', 'SaMD']
    },
    {
      title: 'Biomaterials Innovation',
      value: '$650K',
      description: 'Advanced materials for medical device applications',
      tags: ['Materials', 'Biocompatible', 'Degradable']
    },
    {
      title: 'Surgical Instruments',
      value: '$425K',
      description: 'Next-generation minimally invasive surgical tools',
      tags: ['Surgery', 'Minimally Invasive', 'Ergonomic']
    }
  ];

  const getStatusStyle = (status) => {
    switch (status) {
      case 'draft': return styles.statusDraft;
      case 'review': return styles.statusReview;
      case 'filed': return styles.statusFiled;
      default: return styles.statusDraft;
    }
  };

  const getPatentabilityColor = (score) => {
    if (score >= 80) return styles.scoreHigh;
    if (score >= 60) return styles.scoreMedium;
    return styles.scoreLow;
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Module 11: IP Management & Commercialization</h1>
        <p className={styles.subtitle}>
          Continuously assesses IP opportunities, automates patent documentation, and generates 
          commercialization strategies to capture and monetize innovations with AI-driven insights 
          and market intelligence.
        </p>
      </div>

      {/* Stats Grid */}
      <div className={styles.statsGrid}>
        {stats.map((stat, index) => (
          <div key={index} className={styles.statCard}>
            <div className={styles.statValue}>{stat.value}</div>
            <div className={styles.statLabel}>{stat.label}</div>
            <div className={`${styles.statTrend} ${stat.trendUp ? styles.trendUp : styles.trendDown}`}>
              {stat.trend}
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Left Column */}
        <div className={styles.leftColumn}>
          {/* Invention Disclosures */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <Lightbulb className={styles.cardIcon} size={24} />
                Invention Disclosures
              </h2>
              <button className={styles.actionButton}>
                <Plus size={16} className="mr-1" />
                New
              </button>
            </div>

            <div className="space-y-4">
              {disclosures.map((disclosure) => (
                <div key={disclosure.id} className={styles.disclosureItem}>
                  <div className={styles.disclosureHeader}>
                    <div>
                      <h3 className={styles.disclosureTitle}>{disclosure.title}</h3>
                      <p className={styles.disclosureDate}>{disclosure.date}</p>
                    </div>
                    <span className={`${styles.disclosureStatus} ${getStatusStyle(disclosure.status)}`}>
                      {disclosure.status}
                    </span>
                  </div>
                  
                  <p className={styles.disclosureContent}>{disclosure.description}</p>
                  
                  <div className={styles.priorArtSection}>
                    <h4 className={styles.priorArtTitle}>
                      <Search size={14} className="inline mr-1" />
                      Prior Art Analysis
                    </h4>
                    <div className={styles.priorArtList}>
                      {disclosure.priorArt.map((art, idx) => (
                        <div key={idx}>• {art}</div>
                      ))}
                    </div>
                  </div>

                  <div className={styles.patentabilityScore}>
                    <span className={styles.scoreLabel}>Patentability Score</span>
                    <div className={styles.scoreBar}>
                      <div 
                        className={`${styles.scoreFill} ${getPatentabilityColor(disclosure.patentabilityScore)}`}
                        style={{ width: `${disclosure.patentabilityScore}%` }}
                      />
                    </div>
                    <span className={styles.scoreValue}>{disclosure.patentabilityScore}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* IP Portfolio Overview */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <Shield className={styles.cardIcon} size={24} />
                IP Portfolio
              </h2>
              <button className={styles.actionButton}>View All</button>
            </div>

            <div className={styles.portfolioGrid}>
              {portfolioAssets.map((asset, index) => (
                <div key={index} className={styles.portfolioCard}>
                  <div className={styles.portfolioHeader}>
                    <h3 className={styles.portfolioTitle}>{asset.title}</h3>
                    <span className={styles.portfolioValue}>{asset.value}</span>
                  </div>
                  <p className={styles.portfolioDescription}>{asset.description}</p>
                  <div className={styles.portfolioTags}>
                    {asset.tags.map((tag, idx) => (
                      <span key={idx} className={styles.portfolioTag}>{tag}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className={styles.rightColumn}>
          {/* Commercialization Roadmap */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <Target className={styles.cardIcon} size={24} />
                Commercialization Roadmap
              </h2>
              <button className={styles.actionButton}>Export Plan</button>
            </div>

            <div className={styles.roadmapContainer}>
              <div className={styles.timelineContainer}>
                <div className={styles.timelineLine}></div>
                
                {commercializationPhases.map((phase, index) => (
                  <div key={index} className={styles.timelineItem}>
                    <div className={`${styles.timelineMarker} ${
                      index === 0 ? styles.markerPhase1 : 
                      index === 1 ? styles.markerPhase2 : styles.markerPhase3
                    }`}>
                      {index === 0 ? <Search size={20} className="text-white" /> :
                       index === 1 ? <Users size={20} className="text-white" /> :
                       <TrendingUp size={20} className="text-white" />}
                    </div>
                    
                    <div className={styles.timelineContent}>
                      <h3 className={styles.phaseTitle}>{phase.phase}</h3>
                      <p className={styles.phaseDescription}>{phase.description}</p>
                      <div className="flex items-center mb-3">
                        <Calendar size={16} className="text-gray-400 mr-2" />
                        <span className="text-sm text-gray-600">{phase.timeline}</span>
                      </div>
                      
                      <div className={styles.phaseMetrics}>
                        {Object.entries(phase.metrics).map(([key, value]) => (
                          <div key={key} className={styles.metricCard}>
                            <div className={styles.metricLabel}>{key}</div>
                            <div className={styles.metricValue}>{value}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Strategic Partners */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <Briefcase className={styles.cardIcon} size={24} />
                Strategic Partners
              </h2>
              <button className={styles.actionButton}>Connect</button>
            </div>

            <div className={styles.partnersGrid}>
              {potentialPartners.map((partner, index) => (
                <div key={index} className={styles.partnerCard}>
                  <div className={styles.partnerLogo}></div>
                  <h3 className={styles.partnerName}>{partner.name}</h3>
                  <p className={styles.partnerType}>{partner.type}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Risk Assessment */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <Award className={styles.cardIcon} size={24} />
                Risk & Return Analysis
              </h2>
            </div>

            <div className={styles.riskMatrix}>
              <div className={`${styles.riskCard} ${styles.riskLow}`}>
                <h3 className={`${styles.riskTitle} ${styles.riskLowTitle}`}>Low Risk</h3>
                <p className={`${styles.riskDescription} ${styles.riskLowText}`}>
                  Established market, proven technology, regulatory pathway clear
                </p>
              </div>
              <div className={`${styles.riskCard} ${styles.riskMedium}`}>
                <h3 className={`${styles.riskTitle} ${styles.riskMediumTitle}`}>Medium Risk</h3>
                <p className={`${styles.riskDescription} ${styles.riskMediumText}`}>
                  Emerging market, some technical challenges, competitive landscape
                </p>
              </div>
              <div className={`${styles.riskCard} ${styles.riskHigh}`}>
                <h3 className={`${styles.riskTitle} ${styles.riskHighTitle}`}>High Risk</h3>
                <p className={`${styles.riskDescription} ${styles.riskHighText}`}>
                  Novel technology, uncertain market, complex regulatory requirements
                </p>
              </div>
            </div>
          </div>

          {/* AI Insights */}
          <div className={styles.aiInsights}>
            <h3 className={styles.insightsTitle}>
              <Zap className="mr-2" size={20} />
              AI-Powered Insights
            </h3>
            <div className={styles.insightsList}>
              <div className={styles.insightItem}>
                <div className={styles.insightBullet}></div>
                <p className={styles.insightText}>
                  Market analysis suggests 34% higher success rate for AI-powered medical devices in Q4 2024
                </p>
              </div>
              <div className={styles.insightItem}>
                <div className={styles.insightBullet}></div>
                <p className={styles.insightText}>
                  Patent landscape shows emerging opportunity in biodegradable materials with 89% patentability
                </p>
              </div>
              <div className={styles.insightItem}>
                <div className={styles.insightBullet}></div>
                <p className={styles.insightText}>
                  Strategic partnership with MedTech Global could accelerate time-to-market by 6-8 months
                </p>
              </div>
              <div className={styles.insightItem}>
                <div className={styles.insightBullet}></div>
                <p className={styles.insightText}>
                  Current IP portfolio positioned for $2.8M valuation increase within 18 months
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      <div className={styles.floatingAction}>
        <Plus size={24} />
      </div>
    </div>
  );
};

export default IPModule;