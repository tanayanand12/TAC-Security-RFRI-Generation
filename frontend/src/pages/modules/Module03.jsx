import React from 'react';

const Module03 = () => {
  return (
    <div style={{ padding: '24px' }}>
      <h1>Module 3: Trial Data Management & Real-Time Monitoring</h1>
      <p style={{ maxWidth: 900 }}>
        Real-time ingestion, anomaly monitoring, automated flagging, live dashboards, and rapid recommendations to ensure trial integrity.
      </p>

      <section style={{ marginTop: 24 }}>
        <h2>UI preview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Site Status</h3>
            <ul>
              <li>Enrollment today</li>
              <li>Open queries</li>
              <li>Adverse trend alerts</li>
            </ul>
          </div>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Live Dashboard</h3>
            <p>Charts for enrollment, adverse events, and deviations with alert banners and suggested actions.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Module03;


