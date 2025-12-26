import React from 'react';

const Module08 = () => {
  return (
    <div style={{ padding: '24px' }}>
      <h1>Module 8: Clinician Decision Support</h1>
      <p style={{ maxWidth: 900 }}>
        Delivers real-time guidance, prioritized alerts, and automated documentation to reduce workload and decision fatigue.
      </p>

      <section style={{ marginTop: 24 }}>
        <h2>UI preview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Guidelines & Protocols</h3>
            <ul>
              <li>Instant retrieval</li>
              <li>Site-specific pathways</li>
            </ul>
          </div>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Alerts & Notes</h3>
            <p>Priority alerts and AI-generated clinical notes for EHR export.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Module08;


