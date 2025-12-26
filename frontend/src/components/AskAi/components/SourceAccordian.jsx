import React, { useState } from 'react';
import './SourcesAccordion.css';

const SourcesAccordion = ({ sources }) => {
  const [expandedItems, setExpandedItems] = useState(new Set());

  const toggleItem = (index) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedItems(newExpanded);
  };

  if (!sources || !Array.isArray(sources) || sources.length === 0) {
    return null;
  }

  return (
    <div className="sources-container">
      <div className="sources-accordion">
        {sources.map((source, index) => {
          const isExpanded = expandedItems.has(index);
          
          // Handle both string and object sources
          const isStringSource = typeof source === 'string';
          const displayName = isStringSource 
            ? `Source ${index + 1}` 
            : (source.metadata?.pdf_name || 
               source.url?.split('/').pop() || 
               `Source ${index + 1}`);
          
          return (
            <div key={index} className="accordion-item">
              <button
                className={`accordion-header ${isExpanded ? 'expanded' : ''}`}
                onClick={() => toggleItem(index)}
                aria-expanded={isExpanded}
              >
                <div className="header-content">
                  <span className="source-number">[{index + 1}]</span>
                  <span className="source-title">{displayName}</span>
                  {!isStringSource && source.metadata?.page_number && (
                    <span className="page-indicator">
                      Page {source.metadata.page_number}
                    </span>
                  )}
                </div>
                <div className="expand-indicator">
                  <div className={`chevron ${isExpanded ? 'rotated' : ''}`}>
                    &#8250;
                  </div>
                </div>
              </button>
              
              <div className={`accordion-content ${isExpanded ? 'expanded' : ''}`}>
                <div className="content-inner">
                  {/* Only show metadata details for object sources */}
                  {!isStringSource && (
                  <div className="source-details">
                    {source.url && (
                    <div className="detail-row">
                      <span className="detail-label">Source URL:</span>
                      <a 
                        href={source.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="source-link"
                      >
                        {source.url}
                      </a>
                    </div>
                    )}
                    {source.metadata?.pdf_name && (
                      <div className="detail-row">
                        <span className="detail-label">Document:</span>
                        <span className="detail-value">{source.metadata.pdf_name}</span>
                      </div>
                    )}
                    
                    {source.metadata?.page_number && (
                      <div className="detail-row">
                        <span className="detail-label">Page Number:</span>
                        <span className="detail-value">{source.metadata.page_number}</span>
                      </div>
                    )}
                    
                    {source.metadata?.author && (
                      <div className="detail-row">
                        <span className="detail-label">Author:</span>
                        <span className="detail-value">{source.metadata.author}</span>
                      </div>
                    )}
                    
                    {source.metadata?.title && (
                      <div className="detail-row">
                        <span className="detail-label">Title:</span>
                        <span className="detail-value">{source.metadata.title}</span>
                      </div>
                    )}
                  </div>
                  )}     
                  <div className="">
                    <div className="">
                      {isStringSource ? source : source.text}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SourcesAccordion;