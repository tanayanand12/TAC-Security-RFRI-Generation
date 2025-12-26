// src/components/AskAi/components/FormattedAiResponse.jsx
import React, { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";

const FormattedAiResponse = ({ content }) => {
  const { processedContent, citations, agentResponses } = useMemo(() => {
    if (!content) return { processedContent: '', citations: [], agentResponses: [] };
    
    let textContent = '';
    let citationData = [];
    let agentData = [];
    
    // Parse JSON content
    if (typeof content === 'string' && content.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(content);
        
        // Extract main answer
        textContent = parsed.answer || parsed.text || '';
        
        // Extract citations
        citationData = parsed.citations || [];
        
        // Extract agent responses
        agentData = parsed.agent_responses || [];
        
      } catch (e) {
        textContent = content;
      }
    } else {
      textContent = String(content || '');
    }
    
    // Process the text content
    let processed = textContent;
    
    // Handle numbered sections (like "1. Executive Summary")
    processed = processed.replace(/^(\d+\.\s+)(.+?)$/gm, '## $1$2');
    
    // Handle subsections with bullet points
    processed = processed.replace(/^(\s*-\s+)([^:\n]+:)/gm, '**$2**');
    
    // Clean up excessive line breaks
    processed = processed.replace(/\n\n\n+/g, '\n\n');
    
    return { 
      processedContent: processed, 
      citations: citationData, 
      agentResponses: agentData 
    };
  }, [content]);

  return (
    <div className="max-w-none">
      {/* Main Content */}
      <div className="markdown-body prose prose-lg max-w-none">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw, rehypeSanitize]}
          components={{
            h1: (props) => (
              <h1 className="text-3xl font-bold mt-8 mb-4 text-gray-900 border-b-2 border-blue-500 pb-2" {...props} />
            ),
            h2: (props) => (
              <h2 className="text-2xl font-semibold mt-6 mb-3 text-gray-800" {...props} />
            ),
            h3: (props) => (
              <h3 className="text-xl font-semibold mt-5 mb-2 text-gray-700" {...props} />
            ),
            h4: (props) => (
              <h4 className="text-lg font-semibold mt-4 mb-2 text-gray-700" {...props} />
            ),
            p: (props) => {
              const hasReference = React.Children.toArray(props.children).some(child => 
                typeof child === 'string' && /^\[\d+\]/.test(child.trim())
              );
              
              return (
                <p 
                  className={`leading-relaxed ${
                    hasReference 
                      ? 'my-2 text-sm text-gray-600 italic border-l-4 border-blue-200 pl-3 bg-blue-50 py-2 rounded-r' 
                      : 'my-3 text-gray-800'
                  }`} 
                  {...props} 
                />
              );
            },
            ul: (props) => (
              <ul className="list-disc list-inside space-y-2 my-3 ml-4 text-gray-700" {...props} />
            ),
            ol: (props) => (
              <ol className="list-decimal list-inside space-y-2 my-3 ml-4 text-gray-700" {...props} />
            ),
            li: (props) => (
              <li className="leading-relaxed mb-2 pl-2" {...props} />
            ),
            blockquote: (props) => (
              <blockquote className="border-l-4 border-blue-300 pl-4 italic text-gray-600 my-4 bg-blue-50 py-3 rounded-r" {...props} />
            ),
            table: (props) => (
              <div className="overflow-x-auto my-6 shadow-lg rounded-lg">
                <table className="border border-gray-300 w-full text-sm text-left bg-white" {...props} />
              </div>
            ),
            th: (props) => (
              <th className="border border-gray-300 bg-gray-100 px-4 py-3 font-semibold text-gray-900" {...props} />
            ),
            td: (props) => (
              <td className="border border-gray-300 px-4 py-3 align-top text-gray-700" {...props} />
            ),
            code: ({ inline, className, children, ...props }) =>
              inline ? (
                <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono text-red-600" {...props}>
                  {children}
                </code>
              ) : (
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto my-4 font-mono text-sm shadow-lg">
                  <code className={className} {...props}>{children}</code>
                </pre>
              ),
            a: (props) => (
              <a 
                className="text-blue-600 hover:text-blue-800 hover:underline decoration-2 underline-offset-2" 
                target="_blank" 
                rel="noopener noreferrer"
                {...props}
              />
            ),
            strong: (props) => (
              <strong className="font-semibold text-gray-900" {...props} />
            ),
            em: (props) => (
              <em className="italic text-gray-700" {...props} />
            ),
          }}
        >
          {processedContent}
        </ReactMarkdown>
      </div>

      {/* Citations Section */}
      {citations.length > 0 && (
        <div className="mt-8 pt-6 border-t-2 border-gray-200">
          <h3 className="text-xl font-semibold mb-4 text-gray-800 flex items-center">
            <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
            References & Citations
          </h3>
          <div className="space-y-3">
            {citations.map((citation, index) => (
              <div 
                key={index} 
                className="p-4 bg-gray-50 border-l-4 border-blue-400 rounded-r-lg shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start space-x-3">
                  <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-500 text-white text-xs font-bold rounded-full flex-shrink-0">
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {typeof citation === 'string' ? citation : citation.text || citation}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Agent Responses Section */}
      {agentResponses.length > 0 && (
        <div className="mt-8 pt-6 border-t-2 border-gray-200">
          <h3 className="text-xl font-semibold mb-4 text-gray-800 flex items-center">
            <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
            Additional Sources
          </h3>
          <div className="space-y-4">
            {agentResponses.map((agentResponse, index) => {
              const response = agentResponse.response;
              const agent = agentResponse.agent;
              
              if (!response || response.confidence === 0) return null;
              
              return (
                <div 
                  key={index} 
                  className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-gray-800 capitalize">
                      {agent.replace('_', ' ')} Source
                    </h4>
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                      Confidence: {Math.round(response.confidence * 100)}%
                    </span>
                  </div>
                  
                  {/* Agent-specific citations */}
                  {response.citations && response.citations.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <h5 className="text-sm font-medium text-gray-700">Additional References:</h5>
                      {response.citations.map((citation, citIndex) => (
                        <div key={citIndex} className="text-xs text-gray-600 bg-gray-50 p-2 rounded border-l-2 border-gray-300">
                          {typeof citation === 'string' ? citation : citation.text || citation}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Clinical Trial Information Banner */}
      {/* {processedContent.includes('NCT') && (
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <h4 className="font-semibold text-blue-800">Clinical Trial Information</h4>
          </div>
          <p className="text-sm text-blue-700 mt-2">
            This response includes information from clinical trials. NCT numbers can be looked up at{' '}
            <a 
              href="https://clinicaltrials.gov" 
              className="font-medium text-blue-600 hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              ClinicalTrials.gov
            </a>
          </p>
        </div>
      )} */}
    </div>
  );
};

export default FormattedAiResponse;