import React from 'react';

const Module02 = () => {
  return (
    <div style={{ padding: '24px' }}>
      <h1>Module 2: Clinical Protocol Design & Optimization</h1>
      <p style={{ maxWidth: 900 }}>
        Designs and optimizes clinical protocols by aligning with FDA predicate criteria, predicting optimal endpoints, and ensuring statistical rigor to accelerate approvals.
      </p>

      <section style={{ marginTop: 24 }}>
        <h2>What it does</h2>
        <ul>
          <li>Correlates protocol design with FDA predicate device criteria</li>
          <li>Predicts optimal primary/secondary/procedural endpoints</li>
          <li>Performs statistical power analysis and enrollment sizing</li>
        </ul>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>How it helps</h2>
        <ul>
          <li>Increases regulatory acceptance likelihood</li>
          <li>Reduces rework by aligning early with successful precedents</li>
          <li>Strengthens protocol robustness</li>
        </ul>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>UI preview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Protocol Inputs</h3>
            <ul>
              <li>Population and inclusion/exclusion</li>
              <li>Interventions</li>
              <li>Endpoints</li>
            </ul>
          </div>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>AI Recommendations</h3>
            <p>Suggested endpoints, sample size, and alignment notes with predicate devices.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Module02;


