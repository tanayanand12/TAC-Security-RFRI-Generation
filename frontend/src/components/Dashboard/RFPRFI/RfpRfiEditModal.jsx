// RfiRfpEditModal.jsx
import React, { useState } from 'react';
import { X, Download, Sparkles, Eye } from 'lucide-react';
import styles from './RfiRfpModule.module.css';

const RfiRfpEditModal = ({ isOpen, onClose, rfiData }) => {
  const [coverLetterContent, setCoverLetterContent] = useState('');
  const [lastEdited, setLastEdited] = useState('Dev edited 7 minutes ago');
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  const handleGeneratePassages = async () => {
    setIsGenerating(true);
    // Simulate API call to generate content
    setTimeout(() => {
      setCoverLetterContent(
        `As a key partner in this application, RoarTech provides a proven, government-grade cloud and DevSecOps environment aligned with FedRAMP and NIST standards—substantiated by our successful engagements with Department of State (DoS), National Institutes of Health (NIH), the Department of Veterans Affairs (VA), and the U.S. Air Force (USAF)—and offers unique partnership access to the Intrahealth AI platform's transparent, citation-backed, and Quality (AHRQ) Notice of Funding Opportunity (NOFO) PA-24-251, titled "Examining the Impact and Adoption of Safety Net AI," is a profit entity. RoarTech's participation is structured in accordance with Intrahealth's organization outlines the eligibility to receive this award under AI-984 policy; as a for-profit entity, RoarTech's participation is structured in accordance with Intrahealth's rules and policies.

Our proposed project directly aligns with the NOFO's purpose to determine how breakthrough uses of AI systems affect patient safety and quality—especially for underserved populations. This study will evaluate an already-deployed clinical AI system, leveraging RoarTech's`
      );
      setLastEdited('Dev edited just now');
      setIsGenerating(false);
    }, 2000);
  };

  const handleSaveDraft = () => {
    // Save draft logic
    console.log('Saving draft:', coverLetterContent);
    setLastEdited('Dev edited just now');
  };

  const handleExport = () => {
    // Export logic
    console.log('Exporting document');
  };

  const handleViewContentPlan = () => {
    // View content plan logic
    console.log('Viewing content plan');
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleSection}>
            <h2 className={styles.modalTitle}>{rfiData.title}</h2>
          </div>
          
          <div className={styles.modalActions}>
            <button 
              className={styles.modalActionButton} 
              onClick={handleExport}
              title="Export"
            >
              <Download size={20} />
              <span>Export</span>
            </button>
            
            <button 
              className={styles.modalSaveButton}
              onClick={handleSaveDraft}
            >
              <span>Save Draft</span>
            </button>
            
            <button className={styles.modalCloseButton} onClick={onClose}>
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Edit Section Header */}
        <div className={styles.editHeader}>
          <div className={styles.editHeaderLeft}>
            <h3 className={styles.editTitle}>Cover Letter</h3>
            <button 
              className={styles.generateButton}
              onClick={handleGeneratePassages}
              disabled={isGenerating}
            >
              <Sparkles size={18} />
              <span>{isGenerating ? 'Generating...' : 'Generate Passages'}</span>
            </button>
          </div>
          
          <button 
            className={styles.viewPlanButton}
            onClick={handleViewContentPlan}
          >
            <Eye size={18} />
            <span>View Content Plan</span>
          </button>
        </div>

        {/* Section Title */}
        <div className={styles.sectionHeader}>
          <h4 className={styles.sectionTitle}>Introduction and Eligibility</h4>
          <span className={styles.lastEdited}>{lastEdited}</span>
        </div>

        {/* Modal Body - Editable Content */}
        <div className={styles.modalBody}>
          <div className={styles.editContent}>
            <textarea
              className={styles.editTextarea}
              value={coverLetterContent}
              onChange={(e) => setCoverLetterContent(e.target.value)}
              placeholder="Start typing or click 'Generate Passages' to create content using AI..."
            />
            
            {isGenerating && (
              <div className={styles.generatingOverlay}>
                <div className={styles.generatingSpinner}>
                  <Sparkles className={styles.sparkleIcon} size={32} />
                  <p className={styles.generatingText}>Generating content...</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className={styles.modalFooter}>
          <div className={styles.footerLeft}>
            <button className={styles.footerButton}>
              Add Section
            </button>
          </div>
          
          <div className={styles.footerRight}>
            <button 
              className={styles.footerCancelButton}
              onClick={onClose}
            >
              Cancel
            </button>
            <button 
              className={styles.footerSaveButton}
              onClick={handleSaveDraft}
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RfiRfpEditModal;