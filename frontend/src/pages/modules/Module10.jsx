import React from 'react';

const Module10 = () => {
  return (
    <div style={{ padding: '24px' }}>
      <h1>Module 10: Post-Market Support & Training</h1>
      <p style={{ maxWidth: 900 }}>
        Provides post-market support, real-time guidance, and continuous education through interactive training to ensure sustained adoption and optimal use.
      </p>

      <section style={{ marginTop: 24 }}>
        <h2>UI preview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Learning Library</h3>
            <ul>
              <li>Interactive modules</li>
              <li>Usage guidelines</li>
            </ul>
          </div>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Live Support</h3>
            <p>Chat/Q&A for product use, adverse events, and optimization tips.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Module10;


