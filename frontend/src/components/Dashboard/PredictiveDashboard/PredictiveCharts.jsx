import React, { useState, useEffect } from 'react';
import { BarChart3, PieChart, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart as RechartsPieChart, Cell } from 'recharts';

const PredictiveCharts = ({ analysisResults }) => {
  const [chartData, setChartData] = useState({
    timelineData: [],
    confidenceData: [],
    similarityData: [],
    endpointComparison: []
  });

  // Helper function to extract numbers from formatted text
  const extractNumberFromText = (text, field) => {
    if (!text) return 0;
    const regex = new RegExp(`${field}[^:]*:\\s*(\\d+(?:\\.\\d+)?)`);
    const match = text.match(regex);
    return match ? parseFloat(match[1]) : 0;
  };

  // Process backend response into chart-ready data
  const processChartData = (response) => {
    if (!response) return;

    // Extract numerical data from response
    const primaryTime = extractNumberFromText(response.primary_endpoint, 'predicted_primary_time_days');
    const secondaryTime = extractNumberFromText(response.secondary_endpoint, 'predicted_secondary_time_days');
    const primaryConfidence = extractNumberFromText(response.primary_endpoint, 'confidence_score');
    const secondaryConfidence = extractNumberFromText(response.secondary_endpoint, 'confidence_score');
    const primaryWindow = extractNumberFromText(response.primary_endpoint, 'time_window_days');
    const secondaryWindow = extractNumberFromText(response.secondary_endpoint, 'time_window_days');

    // Timeline comparison data
    const timelineData = [
      {
        name: 'Primary Endpoint',
        predictedDays: primaryTime,
        timeWindow: primaryWindow,
        confidence: primaryConfidence * 100
      },
      {
        name: 'Secondary Endpoint',
        predictedDays: secondaryTime,
        timeWindow: secondaryWindow,
        confidence: secondaryConfidence * 100
      }
    ];

    // Confidence scores
    const confidenceData = [
      { name: 'Primary', value: primaryConfidence * 100, color: '#3B82F6' },
      { name: 'Secondary', value: secondaryConfidence * 100, color: '#10B981' }
    ];

    // Similarity data from backend
    const similarityData = response.similarity?.map(trial => ({
      trialId: trial.CT_ID,
      similarity: trial.percentage_similarity,
      name: trial.CT_ID.replace('NCT', '')
    })) || [];

    // Endpoint comparison
    const endpointComparison = [
      {
        endpoint: 'Primary',
        days: primaryTime,
        confidence: primaryConfidence * 100,
        window: primaryWindow
      },
      {
        endpoint: 'Secondary',
        days: secondaryTime,
        confidence: secondaryConfidence * 100,
        window: secondaryWindow
      }
    ];

    setChartData({
      timelineData,
      confidenceData,
      similarityData,
      endpointComparison
    });
  };

  // Update charts when analysisResults change
  useEffect(() => {
    if (analysisResults) {
      processChartData(analysisResults);
    }
  }, [analysisResults]);

  // Timeline Chart Component
  const TimelineChart = () => (
    <div style={{ 
      backgroundColor: 'white', 
      borderRadius: '8px', 
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
      padding: '24px', 
      marginBottom: '24px' 
    }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
        <BarChart3 style={{ width: '20px', height: '20px', color: '#3B82F6', marginRight: '8px' }} />
        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1F2937', margin: 0 }}>
          Endpoint Timeline Analysis
        </h3>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData.timelineData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis label={{ value: 'Days', angle: -90, position: 'insideLeft' }} />
          <Tooltip 
            formatter={(value, name) => [
              `${value} ${name === 'predictedDays' ? 'days' : name === 'confidence' ? '%' : 'days'}`,
              name === 'predictedDays' ? 'Predicted Days' : name === 'confidence' ? 'Confidence' : 'Time Window'
            ]}
          />
          <Bar dataKey="predictedDays" fill="#3B82F6" name="predictedDays" />
          <Bar dataKey="confidence" fill="#10B981" name="confidence" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  // Confidence Circular Chart Component
  const ConfidenceCircularChart = () => (
    <div style={{ 
      backgroundColor: 'white', 
      borderRadius: '8px', 
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
      padding: '24px', 
      marginBottom: '24px' 
    }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
        <PieChart style={{ width: '20px', height: '20px', color: '#10B981', marginRight: '8px' }} />
        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1F2937', margin: 0 }}>
          Confidence Scores
        </h3>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <RechartsPieChart>
          <Tooltip formatter={(value) => [`${value}%`, 'Confidence']} />
          <RechartsPieChart
            data={chartData.confidenceData}
            cx="50%"
            cy="50%"
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
            label={({ name, value }) => `${name}: ${value}%`}
          >
            {chartData.confidenceData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </RechartsPieChart>
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );

  // Similarity Chart Component
  const SimilarityChart = () => (
    <div style={{ 
      backgroundColor: 'white', 
      borderRadius: '8px', 
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
      padding: '24px', 
      marginBottom: '24px' 
    }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
        <TrendingUp style={{ width: '20px', height: '20px', color: '#8B5CF6', marginRight: '8px' }} />
        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1F2937', margin: 0 }}>
          Trial Similarity Analysis
        </h3>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData.similarityData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis label={{ value: 'Similarity %', angle: -90, position: 'insideLeft' }} />
          <Tooltip formatter={(value) => [`${value}%`, 'Similarity']} />
          <Line 
            type="monotone" 
            dataKey="similarity" 
            stroke="#8B5CF6" 
            strokeWidth={3}
            dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );

  // Don't render anything if no data
  if (!analysisResults) {
    return null;
  }

  return (
    <div style={{ margin: '24px 0' }}>
      {/* Charts Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', 
        gap: '24px', 
        marginBottom: '24px' 
      }}>
        <TimelineChart />
      </div>

      {/* Full width similarity chart */}
      <SimilarityChart />
    </div>
  );
};

export default PredictiveCharts;