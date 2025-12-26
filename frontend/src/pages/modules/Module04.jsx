import React from 'react';

const Module04 = () => {
  return (
    <div style={{ padding: '24px' }}>
      <h1>Module 4: Endpoint Analytics & Comparative Benchmarking</h1>
      <p style={{ maxWidth: 900 }}>
        Benchmarks your trial endpoints against historical FDA approvals for predicate devices, highlighting safety and effectiveness alignment.
      </p>

      <section style={{ marginTop: 24 }}>
        <h2>UI preview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Endpoint Selector</h3>
            <ul>
              <li>Primary/Secondary/Procedural</li>
              <li>Comparator devices</li>
            </ul>
          </div>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Comparative Analytics</h3>
            <p>Visual comparisons vs predicate devices, with alignment scores and gaps.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Module04;


