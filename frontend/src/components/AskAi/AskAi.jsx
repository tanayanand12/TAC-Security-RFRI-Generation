import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import styles from './AskAi.module.css';
import Composer from './components/Composer';
import Suggestions from './components/Suggestions';
import ChatMessage from './components/ChatMessage';
import LoadingIndicator from './components/LoadingIndicator';
import ShareModal from '../Common/Share/ShareMain';
import { useAiChatModule } from '../../hooks/useModuleData.js';

import { fetchModelsByEmail, setSelectedModel } from '../../Store/slices/modelsSlice';

const AskAi = () => {
  const [query, setQuery] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const messagesEndRef = useRef(null);
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  // Correct selector for userModels to match redux store
  const {
    userModels = [],
    selectedModelID,
    loading: modelsLoading
  } = useSelector(state => state.models) || {};

  // Use dataset as strict ID for selection and backend
  const selectedModel = userModels.find(model => model.dataset === selectedModelID);

  // Use the custom hook for AI chat functionality
  const {
    messages,
    isTyping,
    loading,
    error,
    sendMessage,
    clearChat,
    clearError,
    exportChatHistory
  } = useAiChatModule();
  
  const suggestions = [
    'What are our current MTTD and MTTR metrics for critical security incidents, and how can we improve response times?',
    'How can we accelerate our RFI response process and improve win rates for government cybersecurity contracts?',
    'What Zero Trust Architecture components should we prioritize for our next DoD RFI submission?',
    'Can you analyze our ATO progress across all systems and identify bottlenecks in the authorization process?',
    'What are the key CMMC 2.0 requirements we need to address for upcoming defense contractor engagements?',
    'How can we improve our vulnerability remediation SLAs and meet CISA compliance deadlines?',
    'What cloud security posture improvements are needed to align with FedRAMP High baseline requirements?'
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Fetch models on mount if logged in
  useEffect(() => {
    // console.log('AskAi loaded. User:', user);
    if(user && user.email) {
      // console.log('Dispatching fetchModelsByEmail with:', user.email);
      dispatch(fetchModelsByEmail(user.email));
    } else {
      // console.log('User or email not available for model fetching');
    }
  }, [dispatch, user]);

  const handleSelectSuggestion = useCallback((text) => {
    setQuery(text);
  }, []);

  const handleSend = useCallback(async (agents = {}) => {
    if (!query.trim() || loading || !selectedModel) return;
    const currentQuery = query.trim();
    // Always use model.dataset as datasetName for the backend
    const datasetName = selectedModel.dataset;
    setQuery('');

    try {
      await sendMessage(currentQuery, datasetName, agents);
    } catch (err) {
      console.error('Error sending message:', err);
    }
  }, [query, loading, sendMessage, selectedModel]);

  const handleMenuAction = async (action) => {
    console.log('Menu action:', action);
    setShowMenu(false);
    
    switch (action) {
      case 'history':
        // Export chat history to PDF
        try {
          await exportChatHistory();
        } catch (err) {
          console.error('Export failed:', err);
          // Could add error toast here
        }
        break;
      case 'report':
        // Implement report functionality
        break;
      case 'delete':
        clearChat();
        break;
      default:
        break;
    }
  };

  const handleShareClick = () => {
    setShowShareModal(true);
  };

  const handleCloseShareModal = () => {
    setShowShareModal(false);
  };

  const handleExportClick = async () => {
    try {
      await exportChatHistory();
    } catch (err) {
      console.error('Export failed:', err);
      // Could add error toast here
    }
  };

  const handleCloseError = () => {
    clearError();
  };

  // Always set selectedModelID to dataset value
  const handleSelectModel = useCallback((idOrDataset) => {
    dispatch(setSelectedModel(idOrDataset));
  }, [dispatch]);

  const isEmpty = messages.length === 0;

  return (
    <div className={styles.pageWrapper}>
      {/* Top Right Menu */}
      <div className={styles.topMenu}>
        <div className={styles.menuButtons}>
          <button className={styles.menuBtn} aria-label="Share" onClick={handleShareClick}>
            <svg className={styles.menuIcon} viewBox="0 0 20 20" fill="currentColor">
              <path d="M13 4.5a2.5 2.5 0 11.702 1.737L6.97 9.604a2.518 2.518 0 010 .792l6.733 3.367a2.5 2.5 0 11-.671 1.341l-6.733-3.367a2.5 2.5 0 110-3.475l6.733-3.367A2.52 2.52 0 0113 4.5z" />
            </svg>
          </button>
          <button className={styles.menuBtn} aria-label="Export" onClick={handleExportClick}>
            <svg className={styles.menuIcon} viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
          <div className={styles.menuDropdown}>
            <button 
              className={styles.menuBtn} 
              aria-label="More options"
              onClick={() => setShowMenu(!showMenu)}
            >
              <svg className={styles.menuIcon} viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
            
            {showMenu && (
              <div className={styles.dropdownMenu}>
                <button 
                  className={styles.dropdownItem}
                  onClick={() => handleMenuAction('history')}
                >
                  <svg className={styles.dropdownIcon} viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                  Chat History
                </button>
                <button 
                  className={styles.dropdownItem}
                  onClick={() => handleMenuAction('report')}
                >
                  <svg className={styles.dropdownIcon} viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Report
                </button>
                <button 
                  className={styles.dropdownItem}
                  onClick={() => handleMenuAction('delete')}
                >
                  <svg className={styles.dropdownIcon} viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" clipRule="evenodd" />
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={styles.container}>
        <div className={`${styles.maxWidth} ${isEmpty ? styles.centerStage : styles.chatLayout}`}>
          {isEmpty ? (
            <>
              <header className={styles.header}>
                <h1 className={styles.title}>How can I help you today?</h1>
              </header>

              <div className={styles.composerWrap}>
                <Composer
                  value={query}
                  onChange={setQuery}
                  onSend={handleSend}
                  disabled={loading}
                  userModels={userModels}
                  selectedModelID={selectedModelID}
                  onSelectModel={handleSelectModel}
                />

                <Suggestions items={suggestions} onSelect={handleSelectSuggestion} />
              </div>
            </>
          ) : (
            <>
              {/* Chat Messages */}
              <div className={styles.messagesContainer}>
                {messages.map((message) => (
                  <ChatMessage 
                    key={message.id || `${message.timestamp}-${Math.random()}`}
                    message={message} 
                  />
                ))}
                {(loading || isTyping) && <LoadingIndicator />}
                <div ref={messagesEndRef} />
              </div>

              {/* Fixed Composer */}
              <div className={styles.fixedComposer}>
                <div className={styles.composerWrap}>
                  <Composer
                    value={query}
                    onChange={setQuery}
                    onSend={handleSend}
                    disabled={loading}
                    userModels={userModels}
                    selectedModelID={selectedModelID}
                    onSelectModel={handleSelectModel}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>


      {/* Error Display */}
      {error && (
        <div className={styles.errorBanner}>
          <span>{error}</span>
          <button onClick={handleCloseError} className={styles.errorClose}>×</button>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <ShareModal onClose={handleCloseShareModal} />
      )}
    </div>
  );
};

export default AskAi;