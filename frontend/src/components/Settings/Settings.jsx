import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { initiateSharePointAuth, disconnect as disconnectSharePoint } from '../../Store/slices/sharepointSlice';
import styles from './Settings.module.css';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('Integrations');
  const [selectedConnection, setSelectedConnection] = useState('All Connections');

  // const tabs = ['General', 'Integrations', 'Personalization', 'Notifications', 'Security'];
  const tabs = ['Integrations'];


  const integrations = [
    {
      name: 'Local Storage',
      description: 'To connect with the Local Storage',
      status: 'disconnect'
    },
    {
      name: 'SharePoint',
      description: 'To connect with the SharePoint',
      status: 'connect'
    },
    {
      name: 'Google Cloud',
      description: 'To connect with the Google Cloud',
      status: 'connect'
    },
    {
      name: 'Amazon Web Services',
      description: 'To connect with the Amazon Web Services',
      status: 'connect'
    },
    {
      name: 'Dropbox',
      description: 'To connect with the Dropbox',
      status: 'connect'
    },
    {
      name: 'Google Drive',
      description: 'To connect with the Google Drive',
      status: 'connect'
    },
    {
      name: 'Azure',
      description: 'To connect with the Azure',
      status: 'connect'
    },
    {
      name: 'Microsoft OneDrive',
      description: 'To connect with the Microsoft OneDrive',
      status: 'connect'
    },
    {
      name: 'Box Data Storage',
      description: 'To connect with the Box Data Storage',
      status: 'connect'
    }
  ];

  const dispatch = useDispatch();
  const sharepointStatus = useSelector(state => state.sharepoint);

  const authUser = useSelector(state => state.auth.user);
  
  const handleConnect = (integrationName) => {
    if (integrationName === 'SharePoint') {
      const email = authUser && authUser.email ? authUser.email : 'user@example.com';
      dispatch(initiateSharePointAuth(email));
    } else if (integrationName === 'Local Storage') {
      console.log(`Connecting to ${integrationName}`);
      // Add Local Storage logic here
    } else {
      alert('Service not available for now');
    }
  };

  const handleDisconnect = (integrationName) => {
    if (integrationName === 'SharePoint') {
      dispatch(disconnectSharePoint());
    } else if (integrationName === 'Local Storage') {
      console.log(`Disconnecting from ${integrationName}`);
      // Add Local Storage disconnection logic here
    } else {
      alert('Service not available for now');
    }
  };

  // Helper function to determine if service is available
  const isServiceAvailable = (integrationName) => {
    return integrationName === 'SharePoint' || integrationName === 'Local Storage';
  };

  const renderTabContent = () => {
    if (activeTab === 'Integrations') {
      return (
        <div className={styles.integrationsContent}>
          <div className={styles.filterSection}>
            <select 
              value={selectedConnection}
              onChange={(e) => setSelectedConnection(e.target.value)}
              className={styles.filterSelect}
            >
              <option>All Connections</option>
              <option>connect</option>
              <option>disconnect</option>
            </select>
          </div>

          <div className={styles.integrationsList}>
            {integrations.map((integration, index) => (
              <div key={index} className={styles.integrationItem}>
                <div className={styles.integrationInfo}>
                  <h3 className={styles.integrationName}>{integration.name}</h3>
                  <p className={styles.integrationDescription}>{integration.description}</p>
                </div>
                <div className={styles.integrationActions}>
                  {integration.name === 'SharePoint' ? (
                    <>
                      {integration.status === 'connect' ? (
                        <button 
                          className={styles.connectButton}
                          onClick={() => handleConnect(integration.name)}
                          disabled={sharepointStatus.loading}
                        >
                          {sharepointStatus.loading ? 'Connecting...' : 'Connect'}
                        </button>
                      ) : (
                        <button 
                          className={styles.disconnectButton}
                          onClick={() => handleDisconnect(integration.name)}
                        >
                          Disconnect
                        </button>
                      )}
                      {sharepointStatus.error && <span style={{ color: 'red', marginLeft: 8 }}>{sharepointStatus.error}</span>}
                    </>
                  ) : (
                    integration.status === 'connect' ? (
                      <button 
                        className={isServiceAvailable(integration.name) ? styles.connectButton : styles.disabledButton}
                        onClick={() => handleConnect(integration.name)}
                        disabled={!isServiceAvailable(integration.name)}
                      >
                        Connect
                      </button>
                    ) : (
                      <button 
                        className={isServiceAvailable(integration.name) ? styles.disconnectButton : styles.disabledButton}
                        onClick={() => handleDisconnect(integration.name)}
                        disabled={!isServiceAvailable(integration.name)}
                      >
                        Disconnect
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className={styles.tabContent}>
        <p className={styles.placeholderText}>
          {activeTab} settings will be displayed here.
        </p>
      </div>
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Settings</h1>
      </div>

      <div>
        <div className={styles.tabsList}>
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`${styles.tab} ${activeTab === tab ? styles.activeTab : ''}`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className={styles.tabContent}>
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
};

export default Settings;