// components/ChatMessage.jsx
import React from 'react';
import FormattedAiResponse from './FormattedAiResponse';
import styles from '../AskAi.module.css';
import { aiChatActions } from '../../../Store/slices/aiChatSlice';
import SourcesAccordion from './SourceAccordian.jsx';
import TabbedMessageContent from './Tabbedmessagecontent.jsx';
const ChatMessage = ({ message }) => {
  const { type, content, timestamp, sources, metadata } = message;
  console.log('sources', sources);
  const formatTime = (isoString) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (error) {
      return 'Now';
    }
  };
  

  // Safety check for message structure
  if (!message || !type) {
    return null;
  }

  if (type === 'user') {
    return (
      <div className={styles.messageWrapper}>
        <div className={styles.userMessage}>
          <div className={styles.messageHeader}>
            <div className={styles.userAvatar}>
              <svg className={styles.userIcon} viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
            </div>
            <span className={styles.messageTime}>{formatTime(timestamp)}</span>
          </div>
          <div className={styles.messageContent}>
            <p className={styles.userText}>{String(content || '')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'assistant') {
    return (
      <div className={styles.messageWrapper}>
        <div className={styles.assistantMessage}>
          <div className={styles.messageHeader}>
            <div className={styles.assistantAvatar}>
              <svg className={styles.botIcon} viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2a1 1 0 000 2h6a1 1 0 100-2H7zm6 7a1 1 0 11-2 0 1 1 0 012 0zM7 10a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
              </svg>
            </div>
            <div className={styles.messageActions}>
              <button className={styles.actionBtn} aria-label="Copy message">
                <svg className={styles.actionIcon} viewBox="0 0 20 20" fill="currentColor">
                  <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                  <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                </svg>
              </button>
              <button className={styles.actionBtn} aria-label="Share message">
                <svg className={styles.actionIcon} viewBox="0 0 20 20" fill="currentColor">
                  <path d="M13 4.5a2.5 2.5 0 11.702 1.737L6.97 9.604a2.518 2.518 0 010 .792l6.733 3.367a2.5 2.5 0 11-.671 1.341l-6.733-3.367a2.5 2.5 0 110-3.475l6.733-3.367A2.52 2.52 0 0113 4.5z" />
                </svg>
              </button>
            </div>
          </div>
          <div className={styles.messageContent}>
  <TabbedMessageContent content={content} sources={sources} />
</div>
        </div>
      </div>
    );
  }

  if (type === 'error') {
    return (
      <div className={styles.messageWrapper}>
        <div className={styles.errorMessage}>
          <div className={styles.errorIcon}>
            <svg className={styles.errorSvg} viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className={styles.errorContent}>
            <p className={styles.errorText}>{String(content || 'An error occurred')}</p>
            <span className={styles.messageTime}>{formatTime(timestamp)}</span>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

// Error Boundary Component


export default ChatMessage;