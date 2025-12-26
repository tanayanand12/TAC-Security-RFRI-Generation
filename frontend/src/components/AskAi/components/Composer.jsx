// components/Composer.jsx
import React, { useEffect, useRef, useState } from 'react';
import styles from '../AskAi.module.css';
import attachmentIconUrl from '../../../assets/askai/attachments.svg';
import moreIconUrl from '../../../assets/askai/llm.svg';
import moduleIconUrl from '../../../assets/askai/modules.svg';
import sendIconUrl from '../../../assets/askai/send.svg';

const Composer = ({ 
  value, 
  onChange, 
  onSend, 
  disabled = false,
  userModels = [],
  selectedModelID = null,
  onSelectModel
}) => {
  const textareaRef = useRef(null);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [showAgentDropdown, setShowAgentDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const agentDropdownRef = useRef(null);
  const [agents, setAgents] = useState({
    local: true,
    pubmed: false,
    clinical_trials: false,
    fda: false,
    release: true
  });

  // Agent configuration for the popup
  const agentConfig = [
    { key: 'local', label: 'Local', icon: null },
    { key: 'pubmed', label: 'PubMed', icon: null },
    { key: 'fda', label: 'FDA', icon: null },
    { key: 'clinical_trials', label: 'Clinical Trials', icon: null }
  ];

  // Get the selected model object
  const selectedModel = userModels.find(model => model.dataset === selectedModelID);
  const displayName = selectedModel?.modelName || 'Select Model';

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowModelDropdown(false);
      }
      if (agentDropdownRef.current && !agentDropdownRef.current.contains(event.target)) {
        setShowAgentDropdown(false);
      }
    };

    if (showModelDropdown || showAgentDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showModelDropdown, showAgentDropdown]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!disabled) {
        onSend(agents);
      }
    }
  };

  const handleAttachment = () => {
    console.log('Attach file clicked');
  };

  const handleAgentDropdownToggle = () => {
    setShowAgentDropdown(!showAgentDropdown);
  };

  const toggleAgent = (key) => {
    setAgents(prev => {
      const next = { ...prev, [key]: !prev[key] };
      console.debug('[Composer] toggleAgent', key, '=>', next);
      return next;
    });
  };

  const handleModuleSelect = () => {
    setShowModelDropdown(!showModelDropdown);
  };

  const handleSelectModel = (modelDatasetId) => {
    onSelectModel(modelDatasetId);
    setShowModelDropdown(false);
  };

  // Count active agents for display
  const activeAgentCount = agentConfig.reduce((count, a) => count + (agents[a.key] ? 1 : 0), 0);

  return (
    <div className={styles.composer}>
      <div className={styles.leftIcons}>
        <button 
          type="button" 
          className={styles.iconBtn} 
          aria-label="Add attachment"
          onClick={handleAttachment}
          disabled={disabled}
        >
          <img src={attachmentIconUrl} alt="Attach" className={styles.attachmentIcon} />
        </button>

        {/* Agent selector with popup */}
        {/* <div className={styles.agentSelectorWrapper} ref={agentDropdownRef}>
          <button 
            type="button" 
            className={`${styles.agentSelectorBtn} ${showAgentDropdown ? styles.active : ''}`}
            onClick={handleAgentDropdownToggle}
            aria-label="Select agents"
            disabled={disabled}
            title="Select AI Agents"
          >
            <img src={moreIconUrl} alt="Agents" className={styles.attachmentIcon} />
            {activeAgentCount > 0 && (
              <span className={styles.agentCount}>{activeAgentCount}</span>
            )}
          </button>

          {showAgentDropdown && (
            <div className={styles.agentDropdown}>
              <div className={styles.agentDropdownHeader}>
                <span>AI Agents</span>
              </div>
              {agentConfig.map((agent) => (
                <div 
                  key={agent.key}
                  className={styles.agentDropdownItem}
                  onClick={() => toggleAgent(agent.key)}
                >
                  <div className={styles.agentInfo}>
                    {agent.icon && (
                      <img src={agent.icon} alt="" className={styles.agentItemIcon} />
                    )}
                    <span className={styles.agentLabel}>{agent.label}</span>
                  </div>
                  <div className={`${styles.agentToggle} ${agents[agent.key] ? styles.agentToggleActive : ''}`}>
                    <div className={styles.agentToggleSlider}></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div> */}
      </div>

      <textarea
        ref={textareaRef}
        className={styles.textarea}
        placeholder={disabled ? "Generating response..." : (selectedModel ? `Ask ${selectedModel.modelName}` : 'Select a model to begin')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={1}
        disabled={disabled}
      />

      <div className={styles.moduleSelectWrapper} ref={dropdownRef}>
        <div 
          className={styles.moduleSelect} 
          role="button" 
          aria-label="Select model"
          onClick={handleModuleSelect}
          tabIndex={0}
          style={{ opacity: disabled ? 0.5 : 1, pointerEvents: disabled ? 'none' : 'auto', userSelect: 'none' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <img src={moduleIconUrl} alt="model" style={{ width: 14, height: 14, opacity: 0.7 }} />
            {selectedModel ? (
              <>
                <b>{selectedModel.modelName}</b>
              </>
            ) : (
              <span style={{ color: '#888' }}>Select Model</span>
            )}
          </span>
          <span className={styles.caret} />
        </div>

        {showModelDropdown && userModels.length > 0 && (
          <div className={styles.modelDropdown}>
            {userModels.map((model, idx) => {
              const isActive = model.dataset === selectedModelID;
              return (
                <button
                  key={model.dataset || model.modelName || idx}
                  className={`${styles.modelDropdownItem} ${isActive ? styles.modelDropdownItemActive : ''}`}
                  onClick={() => handleSelectModel(model.dataset)}
                >
                  <span className={styles.modelName} style={{ fontWeight: isActive ? 600 : 400 }}>{model.modelName}</span>
                  {model.trained && (
                    <span className={styles.modelBadge}>Trained</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button 
        type="button" 
        className={styles.sendBtn} 
        aria-label="Send message" 
        onClick={() => { console.debug('[Composer] onSend agents', agents); onSend(agents); }}
        disabled={!value.trim() || disabled || !selectedModel}
      >
        <img src={sendIconUrl} alt="Send" className={styles.sendIcon} />
      </button>
    </div>
  );
};

export default Composer;