const Module01 = () => {
  return (
    <div style={{ padding: '24px' }}>
      <h1>Module 1: Research & Literature Review</h1>
      <p style={{ maxWidth: 900 }}>
        An AI-powered research engine that aggregates and analyzes scientific literature, clinical data, and citations to identify predicate devices, compare outcomes, and extract critical insights on efficacy, safety, and patient experience.
      </p>

      <section style={{ marginTop: 24 }}>
        <h2>What it does</h2>
        <ul>
          <li>Aggregates articles from PubMed, ClinicalTrials.gov, MAUDE, and journals</li>
          <li>Recursively extracts citations and builds a knowledge graph</li>
          <li>Identifies predicate devices and benchmarks outcomes</li>
          <li>Summarizes findings and highlights critical insights</li>
        </ul>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>How it helps</h2>
        <ul>
          <li>Faster due diligence across thousands of documents</li>
          <li>Rapidly surfaces efficacy, safety, and procedural outcomes</li>
          <li>Supports endpoint selection and regulatory strategy</li>
        </ul>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>UI preview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Source filters</h3>
            <ul>
              <li>PubMed</li>
              <li>ClinicalTrials.gov</li>
              <li>MAUDE</li>
              <li>Journals</li>
            </ul>
          </div>
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
            <h3>Results and Insights</h3>
            <p>Summaries, predicate device matches, and key metrics like radial artery occlusion, nurse manipulation time, patient comfort scores, and adverse event trends.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Module01;


