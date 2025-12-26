import React, { useState } from 'react';
import FormattedAiResponse from './FormattedAiResponse';
import SourcesAccordion from './SourceAccordian';
import './Tabbedmessagecontent.css';

const TabbedMessageContent = ({ content, sources }) => {
  const [activeTab, setActiveTab] = useState('response');
  
  const hasValidSources = sources && Array.isArray(sources) && sources.length > 0;
  
  return (
    <div className="tabbed-message-content">
      <div className="tab-navigation">
        <button
          className={`tab-button ${activeTab === 'response' ? 'active' : ''}`}
          onClick={() => setActiveTab('response')}
        >
          <span className="tab-label">Response</span>
          {content && (
            <span className="content-indicator">
              {/* Small dot indicator */}
            </span>
          )}
        </button>
        
        {hasValidSources && (
          <button
            className={`tab-button ${activeTab === 'sources' ? 'active' : ''}`}
            onClick={() => setActiveTab('sources')}
          >
            <span className="tab-label">Sources</span>
            <span className="source-count">
              {sources.length}
            </span>
          </button>
        )}
      </div>
      
      <div className="tab-content">
        {activeTab === 'response' && (
          <div className="response-tab">
              <FormattedAiResponse content={content} />
            
          </div>
        )}
        
        {activeTab === 'sources' && hasValidSources && (
          <div className="sources-tab">
            <SourcesAccordion sources={sources} />
          </div>
        )}
      </div>
    </div>
  );
  
};


export default TabbedMessageContent;