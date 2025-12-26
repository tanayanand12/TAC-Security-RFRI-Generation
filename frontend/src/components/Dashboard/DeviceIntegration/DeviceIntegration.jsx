// DeviceIntegrationModule.jsx
import React from 'react';
import { Cpu, Activity, Wifi, Database, Router, Settings } from 'lucide-react';
import styles from './DeviceIntegration.module.css';
import { deviceActions } from '../../../Store/slices/deviceSlice';

const DeviceIntegrationModule = () => {
  const connectedDevices = [
    {
      name: 'Cardiac Monitor XR-450',
      type: 'Cardiac Device',
      status: 'connected',
      lastSync: '2 min ago',
      protocol: 'HL7'
    },
    {
      name: 'Infusion Pump IP-200',
      type: 'Infusion System',
      status: 'syncing',
      lastSync: '5 min ago',
      protocol: 'FHIR'
    },
    {
      name: 'Ventilator VT-300',
      type: 'Respiratory Device',
      status: 'disconnected',
      lastSync: '1 hour ago',
      protocol: 'Custom API'
    }
  ];

  const availableConnectors = [
    { name: 'HL7 FHIR R4', status: 'active' },
    { name: 'HL7 v2.x', status: 'active' },
    { name: 'DICOM', status: 'inactive' },
    { name: 'Custom REST API', status: 'active' }
  ];

  const dataStreams = [
    { name: 'Blood Pressure', value: '120/80', unit: 'mmHg' },
    { name: 'Heart Rate', value: '72', unit: 'BPM' },
    { name: 'O2 Saturation', value: '98', unit: '%' },
    { name: 'Temperature', value: '98.6', unit: '°F' }
  ];

  const iotHubs = [
    {
      name: 'Primary IoT Hub',
      endpoint: 'hub-primary.company.com',
      status: 'online',
      devices: 12
    },
    {
      name: 'Backup IoT Hub',
      endpoint: 'hub-backup.company.com',
      status: 'online',
      devices: 3
    },
    {
      name: 'Test Environment',
      endpoint: 'hub-test.company.com',
      status: 'pending',
      devices: 1
    }
  ];

  const getDeviceStatusStyle = (status) => {
    switch (status) {
      case 'connected': return styles.statusConnected;
      case 'syncing': return styles.statusSyncing;
      case 'disconnected': return styles.statusDisconnected;
      default: return styles.statusDisconnected;
    }
  };

  const getStatusDotStyle = (status) => {
    switch (status) {
      case 'online':
      case 'connected':
      case 'active': return styles.statusOnline;
      case 'pending':
      case 'syncing': return styles.statusPending;
      case 'offline':
      case 'disconnected':
      case 'inactive': return styles.statusOffline;
      default: return styles.statusOffline;
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Module 9: Device Integration & IoT Connectivity</h1>
        <p className={styles.subtitle}>
          Integrates with medical devices via standardized APIs for real-time data ingestion 
          and analytics, with an extensible, future-proof architecture.
        </p>
      </div>

      {/* Alert Banner */}
      <div className={styles.alertBanner}>
        <p className={styles.alertText}>
          3 devices connected • 2 data streams active • Last sync: 2 minutes ago
        </p>
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Device Catalog */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <Cpu className={styles.cardIcon} size={24} />
              Device Catalog
            </h2>
            <div className={styles.statusIndicator}>
              <div className={styles.statusDot + ' ' + styles.statusOnline}></div>
              <span className="text-green-600">3 Connected</span>
            </div>
          </div>

          <div className={styles.deviceList}>
            {connectedDevices.map((device, index) => (
              <div key={index} className={styles.deviceItem}>
                <div className={styles.deviceHeader}>
                  <div>
                    <div className={styles.deviceName}>{device.name}</div>
                    <div className={styles.deviceType}>{device.type}</div>
                  </div>
                  <span className={`${styles.deviceStatus} ${getDeviceStatusStyle(device.status)}`}>
                    {device.status}
                  </span>
                </div>
                <div className={styles.deviceMeta}>
                  {device.protocol} • Last sync: {device.lastSync}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Available Connectors</h3>
            <div className={styles.connectorsList}>
              {availableConnectors.map((connector, index) => (
                <div key={index} className={styles.connectorItem}>
                  <span className={styles.connectorName}>{connector.name}</span>
                  <div className="flex items-center">
                    <div className={styles.statusDot + ' ' + getStatusDotStyle(connector.status)}></div>
                    <span className={styles.connectorStatus}>{connector.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Stream Monitor */}
        <div className={`${styles.card} lg:col-span-2`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <Activity className={styles.cardIcon} size={24} />
              Stream Monitor
            </h2>
            <button className={styles.actionButton}>Configure</button>
          </div>

          <div className={styles.streamGrid}>
            {dataStreams.map((stream, index) => (
              <div key={index} className={styles.streamCard}>
                <div className={styles.streamHeader}>
                  <span className={styles.streamName}>{stream.name}</span>
                  <span className={styles.streamValue}>{stream.value} {stream.unit}</span>
                </div>
                <div className={styles.streamChart}>
                  Real-time chart placeholder
                </div>
              </div>
            ))}
          </div>

          <div className={styles.metricsGrid}>
            <div className={styles.metricCard}>
              <div className={styles.metricValue}>1.2k</div>
              <div className={styles.metricLabel}>Messages/min</div>
            </div>
            <div className={styles.metricCard}>
              <div className={styles.metricValue}>99.8%</div>
              <div className={styles.metricLabel}>Uptime</div>
            </div>
            <div className={styles.metricCard}>
              <div className={styles.metricValue}>0.3ms</div>
              <div className={styles.metricLabel}>Avg Latency</div>
            </div>
          </div>

          <div className={styles.schemaSection}>
            <div className={styles.schemaTitle}>Schema Mapping</div>
            <div className={styles.schemaMapping}>
              <div>pressure → patient.vitals.bloodPressure</div>
              <div>heartRate → patient.vitals.pulse</div>
              <div>oxygenSat → patient.vitals.spO2</div>
            </div>
          </div>
        </div>
      </div>

      {/* IoT Hub Status */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h2 className={styles.cardTitle}>
            <Router className={styles.cardIcon} size={24} />
            IoT Hub Status
          </h2>
          <button className={styles.actionButton}>Manage Hubs</button>
        </div>

        <div className={styles.hubStatus}>
          {iotHubs.map((hub, index) => (
            <div key={index} className={styles.hubItem}>
              <div className={styles.hubInfo}>
                <Database className={styles.hubIcon} size={20} />
                <div>
                  <div className={styles.hubName}>{hub.name}</div>
                  <div className={styles.hubEndpoint}>{hub.endpoint}</div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-sm text-gray-600">{hub.devices} devices</span>
                <div className="flex items-center">
                  <div className={styles.statusDot + ' ' + getStatusDotStyle(hub.status)}></div>
                  <span className="text-sm">{hub.status}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DeviceIntegrationModule;