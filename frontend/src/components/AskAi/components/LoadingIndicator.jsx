// src/components/AskAi/components/LoadingIndicator.jsx
import React from 'react';
import styles from '../AskAi.module.css';

const LoadingIndicator = () => {
  return (
    <div className={styles.messageWrapper}>
      <div className={styles.assistantMessage}>
        <div className={styles.messageHeader}>
          <div className={styles.assistantAvatar}>
            <svg className={styles.botIcon} viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2a1 1 0 000 2h6a1 1 0 100-2H7zm6 7a1 1 0 11-2 0 1 1 0 012 0zM7 10a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
            </svg>
          </div>
        </div>
        <div className={styles.messageContent}>
          <div className={styles.loadingDots}>
            <div className={styles.typingIndicator}>
              <span></span>
              <span></span>
              <span></span>
            </div>
            <span className={styles.loadingText}>Thinking...</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoadingIndicator;