import React, { useState, useEffect } from 'react';
import styles from './Share.module.css';

import FacebookIcon from '../../../assets/share/facebook.svg';
import LinkedInIcon from '../../../assets/share/linkedin.svg';
import NotionIcon from '../../../assets/share/notion.svg';
import SlackIcon from '../../../assets/share/slack.svg';
import RedditIcon from '../../../assets/share/reddit.svg';
import JiraIcon from '../../../assets/share/jira.svg';
import TrelloIcon from '../../../assets/share/trello.svg';
import TeamsIcon from '../../../assets/share/teams.svg'
import AsanaIcon from '../../../assets/share/asana.svg'
import XIcon from '../../../assets/share/x.svg'

const ShareModal = ({ onClose }) => {
  const [shareText, setShareText] = useState('https://chat.example.com/conv...');
  const [selectedDownloads, setSelectedDownloads] = useState(new Set(['Pdf']));

  const sharePlatforms = [
    { name: 'Teams', iconSrc: TeamsIcon },
    { name: 'Slack', iconSrc: SlackIcon },
    { name: 'Notion', iconSrc: NotionIcon },
    { name: 'Asana', iconSrc: AsanaIcon },
    { name: 'Jira', iconSrc: JiraIcon },
    { name: 'Trello', iconSrc: TrelloIcon },
    { name: 'Facebook', iconSrc: FacebookIcon },
    { name: 'LinkedIn', iconSrc: LinkedInIcon },
    { name: 'X', iconSrc: XIcon },
    { name: 'Reddit', iconSrc: RedditIcon }
  ];

  const downloadFormats = [
    { name: 'Pdf' },
    { name: 'Txt' },
    { name: 'Docx' }
  ];

  const handleDownloadClick = (formatName) => {
    setSelectedDownloads(prev => {
      const newSet = new Set(prev);
      if (newSet.has(formatName)) {
        newSet.delete(formatName);
      } else {
        newSet.add(formatName);
      }
      return newSet;
    });
  };

  const handlePlatformClick = (platformName) => {
    console.log('Sharing to:', platformName);
    // Add platform-specific sharing logic here
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(shareText);
    console.log('URL copied to clipboard');
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  return (
    <div className={styles.overlay} onClick={handleOverlayClick}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Share</h2>
          <button 
            onClick={onClose}
            className={styles.closeButton}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* Share Platforms Grid */}
        <div className={styles.platformsGrid}>
          {sharePlatforms.map((platform) => (
            <button
              key={platform.name}
              onClick={() => handlePlatformClick(platform.name)}
              className={styles.platformButton}
            >
              <div >
                {platform.iconSrc ? (
                  <img src={platform.iconSrc} alt={platform.name}  />
                ) : (
                  <div className={styles.placeholderIcon}></div>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* URL Section */}
        <div className={styles.urlSection}>
          <div className={styles.inputContainer}>
            <input
              type="text"
              value={shareText}
              onChange={(e) => setShareText(e.target.value)}
              className={styles.urlInput}
              readOnly
            />
            <button 
              className={styles.copyButton}
              onClick={handleCopyUrl}
              aria-label="Copy URL"
            >
              <svg className={styles.copyIcon} viewBox="0 0 20 20" fill="currentColor">
                <path d="M8 2a1 1 0 000 2h2a1 1 0 100-2H8z" />
                <path d="M3 5a2 2 0 012-2 3 3 0 003 3h6a3 3 0 003-3 2 2 0 012 2v6h-4.586l1.293-1.293a1 1 0 00-1.414-1.414l-3 3a1 1 0 000 1.414l3 3a1 1 0 001.414-1.414L13.414 13H18v3a2 2 0 01-2 2H5a2 2 0 01-2-2V5z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Divider */}
        <div className={styles.divider}></div>

        {/* Download Section */}
        <div className={styles.downloadSection}>
          <h3 className={styles.downloadTitle}>Download</h3>
          <div className={styles.downloadGrid}>
            {downloadFormats.map((format) => (
              <button
                key={format.name}
                onClick={() => handleDownloadClick(format.name)}
                className={`${styles.downloadButton} ${
                  selectedDownloads.has(format.name) ? styles.activeDownload : ''
                }`}
              >
                {format.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;