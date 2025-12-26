import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Module from './Module';
import styles from './Module.module.css';
import { authActions } from '../../Store/slices/authSlice';

const ModuleMain = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('Last Visited');

  const modules = [
    // {
    //   id: 1,
    //   title: 'Research & Literature Review',
    //   description: 'A smart research engine that consolidates scientific literature, clinical data, and citations to identify predicate devices, benchmark outcomes, and extract critical insights on efficacy, safety, and patient experience.',
    //   link: '/module-01',
    //   isLarge: true
    // },
    // {
    //   id: 2,
    //   title: 'Clinical Inclusion & Exclusion',
    //   description: 'Design and refine clinical trial protocols by aligning with FDA predicate criteria, predicting optimal endpoints, and applying statistical rigor to accelerate regulatory approval and product development.',
    //   link: '/module-02',
    //   isLarge: false
    // },
    // {
    //   id: 4,
    //   title: 'Endpoint Analytics & Benchmarking',
    //   description: 'Compare trial endpoints against historical FDA approvals, highlighting safety and effectiveness standards to ensure alignment with predicate devices and streamline regulatory submissions.',
    //   link: '/module-04',
    //   isLarge: false
    // },
    // {
    //   id: 5,
    //   title: 'Predictive Endpoint Recommendations',
    //   description: 'Use predictive modeling and real-time insights to recommend, validate, and refine trial endpoints, strengthening regulatory alignment and improving the chances of successful outcomes.',
    //   link: '/predictive',
    //   isLarge: false
    // },
    {
      id: 13,
      title: 'Quick RFI Response',
      description: 'Create RFI responses, assemble PWS, schedule submissions, track status with AI-powered assistance.',
      link: '/RfpRfiModule',
      isLarge: false
    }
    // {
    //   id: 12,
    //   title: 'Video Generation',
    //   description: 'Generate adaptive video modules for real-time clinician training and therapy guidance.',
    //   link: '/video-generation',
    //   isLarge: true,
    //   icon: '🎥'
    // },
    // {
    //   id: 3,
    //   title: 'Trial Data Management & Monitoring',
    //   description: 'Enable real-time trial oversight with continuous data ingestion, anomaly detection, live dashboards, automated documentation, and rapid response recommendations to safeguard trial integrity.',
    //   link: '/module-03',
    //   isLarge: false
    // },
    
    
    // {
    //   id: 6,
    //   title: 'Automated Coding & Reimbursement',
    //   description: 'Streamline clinical documentation and billing with NLP-driven coding, claims validation, and revenue optimization to reduce denials and maximize reimbursement efficiency.',
    //   link: '/module-06',
    //   isLarge: false
    // },
    // {
    //   id: 7,
    //   title: 'Real-Time Patient Care & Precision Medicine',
    //   description: 'Integrate patient vitals, biomarkers, and procedural data to detect anomalies early, personalize care plans, and deliver precision medicine for better outcomes and quality of care.',
    //   link: '/module-07',
    //   isLarge: false
    // },
    // {
    //   id: 8,
    //   title: 'Clinician Decision Support',
    //   description: 'Provide instant access to clinical guidelines, prioritized alerts, and automated documentation to ease administrative burden, streamline workflows, and reduce decision fatigue.',
    //   link: '/module-08',
    //   isLarge: false
    // },
    // {
    //   id: 9,
    //   title: 'Device Integration & IoT Connectivity',
    //   description: 'Connect seamlessly with medical devices using standardized APIs, enabling real-time data ingestion, analytics, and scalable support for future device innovations.',
    //   link: '/module-09',
    //   isLarge: false
    // },
    // {
    //   id: 10,
    //   title: 'Post-Market Support & Training',
    //   description: 'Deliver real-time clinical guidance, interactive training, and continuous education to ensure long-term adoption and optimal use of new medical products.',
    //   link: '/module-10',
    //   isLarge: false
    // },
    // {
    //   id: 11,
    //   title: 'IP Management & Commercialization',
    //   description: 'Capture and evaluate intellectual property, automate patent documentation, and generate commercialization strategies to protect innovations and unlock new revenue opportunities.',
    //   link: '/module-11',
    //   isLarge: false
    // },
  ];
  

  const handleAskAI = (link) => {
    console.log('Ask AI clicked for:', link);
  };

  const handleView = (link) => {
    console.log('View clicked for:', link);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    dispatch(authActions.logout());
    navigate('/login');
  };

  const filteredModules = modules.filter(module =>
    module.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.pageTitle}>Modules</h1>
        <div className={styles.controls}>
          <div className={styles.searchContainer}>
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
            <div className={styles.searchIcon}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M7.333 12.667A5.333 5.333 0 1 0 7.333 2a5.333 5.333 0 0 0 0 10.667ZM14 14l-2.9-2.9"
                  stroke="currentColor"
                  strokeWidth="1.333"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={styles.sortSelect}
          >
            <option value="Last Visited">Last Visited</option>
            <option value="Alphabetical">Alphabetical</option>
            <option value="Most Recent">Most Recent</option>
          </select>
        </div>
      </div>

      <div className={styles.modulesGrid}>
        {filteredModules.map((module) => (
          <Module
            key={module.id}
            title={module.title}
            description={module.description}
            link={module.link}
            isLarge={module.isLarge}
            icon={module.icon}
            onAskAI={handleAskAI}
            onView={handleView}
          />
        ))}
      </div>
    </div>
  );
};

export default ModuleMain;