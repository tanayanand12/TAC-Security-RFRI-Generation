import React from 'react';

const Module06 = () => {
  return (
    <div style={{ padding: '24px' }}>
      <h1>Module 6: Automated Coding & Reimbursement</h1>
      <p style={{ maxWidth: 900 }}>
        Automates documentation, coding, and reimbursement optimization using NLP and predictive analytics to ensure accurate claims and reduce denials.
      </p>

      <section style={{ marginTop: 24 }}>
        <h2>UI preview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Encounter Details</h3>
            <ul>
              <li>Procedure mapping</li>
              <li>Diagnosis & codes</li>
            </ul>
          </div>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>AI Coding & Validation</h3>
            <p>Suggested CPT/ICD codes, denial risk scores, and pre-submission checks.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Module06;


