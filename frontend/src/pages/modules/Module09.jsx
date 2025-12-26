import React from 'react';

const Module09 = () => {
  return (
    <div style={{ padding: '24px' }}>
      <h1>Module 9: Device Integration & IoT Connectivity</h1>
      <p style={{ maxWidth: 900 }}>
        Integrates with medical devices via standardized APIs for real-time data ingestion and analytics, with an extensible, future-proof architecture.
      </p>

      <section style={{ marginTop: 24 }}>
        <h2>UI preview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Device Catalog</h3>
            <ul>
              <li>HL7/FHIR connectors</li>
              <li>IoT Hub status</li>
            </ul>
          </div>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Stream Monitor</h3>
            <p>Real-time streams: pressure, suction, sensor metrics, and schema mapping.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Module09;


