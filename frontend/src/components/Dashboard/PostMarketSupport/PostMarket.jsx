// PostMarketModule.jsx
import React, { useState } from 'react';
import { BookOpen, MessageCircle, Send, HelpCircle, FileText, Users, AlertTriangle } from 'lucide-react';
import { supportActions } from '../../../Store/slices/supportSlice';
import styles from './PostMarket.module.css';

const PostMarketModule = () => {
  const [chatMessage, setChatMessage] = useState('');

  const trainingModules = [
    {
      title: 'Device Setup & Installation',
      description: 'Step-by-step guide for initial device configuration',
      progress: 100,
      duration: '15 min'
    },
    {
      title: 'Basic Operation Procedures',
      description: 'Standard operating procedures and safety protocols',
      progress: 75,
      duration: '25 min'
    },
    {
      title: 'Troubleshooting Guide',
      description: 'Common issues and resolution steps',
      progress: 45,
      duration: '20 min'
    },
    {
      title: 'Advanced Features',
      description: 'Optimize device performance with advanced settings',
      progress: 0,
      duration: '30 min'
    }
  ];

  const chatMessages = [
    { type: 'bot', content: 'Hello! How can I help you today?' },
    { type: 'user', content: 'Having trouble with device calibration' },
    { type: 'bot', content: 'I can help with that. What specific issue are you experiencing during calibration?' }
  ];

  const supportTickets = [
    {
      id: 'T-001',
      title: 'Calibration Error Code 45',
      priority: 'high',
      description: 'Device showing error during startup calibration sequence'
    },
    {
      id: 'T-002',
      title: 'User Manual Request',
      priority: 'low',
      description: 'Need updated user manual for latest software version'
    },
    {
      id: 'T-003',
      title: 'Training Session Booking',
      priority: 'medium',
      description: 'Schedule on-site training for new staff members'
    }
  ];

  const handleSendMessage = () => {
    if (chatMessage.trim()) {
      setChatMessage('');
    }
  };

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case 'high': return styles.priorityHigh;
      case 'medium': return styles.priorityMedium;
      case 'low': return styles.priorityLow;
      default: return styles.priorityLow;
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Module 10: Post-Market Support & Training</h1>
        <p className={styles.subtitle}>
          Provides post-market support, real-time guidance, and continuous education through 
          interactive training to ensure sustained adoption and optimal use.
        </p>
      </div>

      {/* Stats Grid */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statValue}>1,247</div>
          <div className={styles.statLabel}>Active Users</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statValue}>94%</div>
          <div className={styles.statLabel}>Training Completion</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statValue}>4.8</div>
          <div className={styles.statLabel}>Support Rating</div>
        </div>
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Learning Library */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <BookOpen className={styles.cardIcon} size={24} />
              Learning Library
            </h2>
            <button className={styles.actionButton}>View All</button>
          </div>

          <div className={styles.learningGrid}>
            {trainingModules.map((module, index) => (
              <div key={index} className={styles.moduleCard}>
                <div className={styles.moduleHeader}>
                  <h3 className={styles.moduleTitle}>{module.title}</h3>
                  <span className={styles.moduleProgress}>{module.duration}</span>
                </div>
                <p className={styles.moduleDescription}>{module.description}</p>
                <div className={styles.progressBar}>
                  <div 
                    className={styles.progressFill}
                    style={{ width: `${module.progress}%` }}
                  />
                </div>
                <div className="mt-2 text-xs text-gray-500">
                  {module.progress}% Complete
                </div>
              </div>
            ))}
          </div>

          <div className={styles.quickActions}>
            <div className={styles.quickAction}>
              <FileText className={styles.quickActionIcon} size={20} />
              <div className={styles.quickActionText}>Usage Guidelines</div>
            </div>
            <div className={styles.quickAction}>
              <Users className={styles.quickActionIcon} size={20} />
              <div className={styles.quickActionText}>Interactive Modules</div>
            </div>
          </div>
        </div>

        {/* Live Support */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <MessageCircle className={styles.cardIcon} size={24} />
              Live Support
            </h2>
            <div className={styles.chatStatus}>
              <div className={styles.statusDot}></div>
              Online
            </div>
          </div>

          <div className={styles.chatContainer}>
            <div className={styles.chatHeader}>
              <div className="text-sm font-medium text-gray-700">Technical Support</div>
              <div className="text-xs text-gray-500">Avg response time: 2 minutes</div>
            </div>

            <div className={styles.chatMessages}>
              {chatMessages.map((message, index) => (
                <div key={index} className={`${styles.message} ${
                  message.type === 'bot' ? styles.messageBot : styles.messageUser
                }`}>
                  <div className={`${styles.messageContent} ${
                    message.type === 'bot' ? styles.messageContentBot : styles.messageContentUser
                  }`}>
                    {message.content}
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.chatInput}>
              <div className={styles.inputGroup}>
                <input
                  type="text"
                  className={styles.textInput}
                  placeholder="Type your question..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                />
                <button 
                  className={styles.sendButton}
                  onClick={handleSendMessage}
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </div>

          <div className={styles.quickActions}>
            <div className={styles.quickAction}>
              <HelpCircle className={styles.quickActionIcon} size={20} />
              <div className={styles.quickActionText}>FAQ</div>
            </div>
            <div className={styles.quickAction}>
              <AlertTriangle className={styles.quickActionIcon} size={20} />
              <div className={styles.quickActionText}>Report Issue</div>
            </div>
          </div>
        </div>
      </div>

      {/* Support Tickets */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h2 className={styles.cardTitle}>Recent Support Tickets</h2>
          <button className={styles.actionButton}>Create Ticket</button>
        </div>

        <div className={styles.supportTickets}>
          {supportTickets.map((ticket) => (
            <div key={ticket.id} className={styles.ticketItem}>
              <div className={styles.ticketHeader}>
                <span className={styles.ticketTitle}>#{ticket.id} - {ticket.title}</span>
                <span className={`${styles.ticketPriority} ${getPriorityStyle(ticket.priority)}`}>
                  {ticket.priority}
                </span>
              </div>
              <p className={styles.ticketDescription}>{ticket.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PostMarketModule;