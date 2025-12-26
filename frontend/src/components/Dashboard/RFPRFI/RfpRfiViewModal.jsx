// RfiRfpViewModal.jsx
import React, { useState } from 'react';
import { X, Download, Sparkles, FileText, Calendar, Building, User } from 'lucide-react';
import styles from './RfiRfpModule.module.css';

const RfiRfpViewModal = ({ isOpen, onClose, rfiData, onGenerateDraft }) => {
  const [activeTab, setActiveTab] = useState('overview');

  if (!isOpen) return null;

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'timeline', label: 'Timeline' },
    { id: 'requirements', label: 'Requirements' },
    { id: 'files', label: 'Files' }
  ];

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleSection}>
            <h2 className={styles.modalTitle}>{rfiData.title}</h2>
            <p className={styles.modalSubtitle}>{rfiData.rfpNumber}</p>
          </div>
          
          <div className={styles.modalActions}>
            <button className={styles.modalActionButton} title="Save">
              <Download size={20} />
              <span>Save</span>
            </button>
            
            <button className={styles.modalActionButton}>
              <span>Begin Response</span>
            </button>
            
            <button 
              className={styles.modalGenerateButton}
              onClick={onGenerateDraft}
            >
              <Sparkles size={20} />
              <span>Generate</span>
            </button>
            
            <button className={styles.modalCloseButton} onClick={onClose}>
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className={styles.modalTabs}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`${styles.modalTab} ${activeTab === tab.id ? styles.modalTabActive : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {activeTab === 'overview' && (
            <div className={styles.overviewContent}>
              {/* Issuer Section */}
              <div className={styles.infoSection}>
                <h3 className={styles.infoSectionTitle}>Issuer</h3>
                <p className={styles.infoSectionText}>{rfiData.issuer}</p>
              </div>

              {/* Original Source */}
              <div className={styles.infoSection}>
                <h3 className={styles.infoSectionTitle}>Original Source</h3>
                <a 
                  href={rfiData.originalSource} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className={styles.sourceLink}
                >
                  {rfiData.originalSource}
                </a>
              </div>

              {/* Description */}
              <div className={styles.infoSection}>
                <h3 className={styles.infoSectionTitle}>Description</h3>
                <div className={styles.descriptionSection}>
                  <h4 className={styles.descriptionSubtitle}>I. Summary</h4>
                  <p className={styles.descriptionText}>{rfiData.description}</p>
                </div>
              </div>

              {/* PDF Viewer */}
              {rfiData.pdfUrl && (
                <div className={styles.pdfSection}>
                  <div className={styles.pdfHeader}>
                    <FileText size={20} />
                    <h3 className={styles.infoSectionTitle}>Document Preview</h3>
                  </div>
                  <div className={styles.pdfViewer}>
                    <iframe
                      src={rfiData.pdfUrl}
                      className={styles.pdfFrame}
                      title="RFI Document"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'timeline' && (
            <div className={styles.timelineContent}>
              <div className={styles.timelineItem}>
                <Calendar className={styles.timelineIcon} />
                <div className={styles.timelineDetails}>
                  <div className={styles.timelineTitle}>Due Date</div>
                  <div className={styles.timelineDate}>{rfiData.dueDate}</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'requirements' && (
            <div className={styles.requirementsContent}>
              <div className={styles.emptyTabState}>
                <FileText className={styles.emptyTabIcon} />
                <p className={styles.emptyTabText}>Requirements details will be displayed here</p>
              </div>
            </div>
          )}

          {activeTab === 'files' && (
            <div className={styles.filesContent}>
              <div className={styles.emptyTabState}>
                <FileText className={styles.emptyTabIcon} />
                <p className={styles.emptyTabText}>Attached files will be displayed here</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RfiRfpViewModal;