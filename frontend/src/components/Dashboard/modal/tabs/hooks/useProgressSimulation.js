import { useState, useEffect, useRef } from "react";

export default function useProgressSimulation({ isGenerating, realProgress, realStatus }) {
  const [displayProgress, setDisplayProgress] = useState(0);
  const [displayText, setDisplayText] = useState("Starting...");
  const intervalRef = useRef(null);
  const lastRealProgress = useRef(0);
  const targetProgress = useRef(0);

  // Progress milestones and their descriptions
  const progressMilestones = {
    0: "Initializing proposal generation...",
    5: "Analyzing requirements...",
    10: "Processing document structure...",
    15: "Preparing content templates...",
    20: "Generating proposal outline...",
    25: "Creating proposal sections...",
    30: "Writing executive summary...",
    35: "Developing solution approach...",
    40: "Crafting value propositions...",
    45: "Building technical specifications...",
    50: "Composing implementation plan...",
    55: "Creating timeline and milestones...",
    60: "Developing pricing structure...",
    65: "Writing risk assessment...",
    70: "Generating compliance sections...",
    75: "Creating appendices...",
    80: "Finalizing proposal content...",
    85: "Reviewing and refining...",
    90: "Preparing final document...",
    95: "Almost complete...",
    100: "Complete!"
  };

  const getProgressText = (progress) => {
    const milestone = Object.keys(progressMilestones)
      .map(Number)
      .sort((a, b) => b - a)
      .find(m => progress >= m);
    return progressMilestones[milestone] || "Processing...";
  };

  useEffect(() => {
    if (isGenerating) {
      // Start simulation
      lastRealProgress.current = 0;
      targetProgress.current = 0;
      setDisplayProgress(0);
      setDisplayText(progressMilestones[0]);

      intervalRef.current = setInterval(() => {
        setDisplayProgress(prev => {
          // Smooth progress towards target
          let nextProgress = prev;
          
          // If we have real progress from backend, use it as target
          if (realProgress !== null && realProgress > lastRealProgress.current) {
            targetProgress.current = realProgress;
            lastRealProgress.current = realProgress;
          }
          
          // If no real progress yet, simulate slow progress
          if (targetProgress.current === 0) {
            nextProgress = Math.min(prev + Math.random() * 2 + 0.5, 24); // Cap at 24% until backend sends 25%
          } else if (targetProgress.current === 25) {
            nextProgress = Math.min(prev + Math.random() * 1.5 + 0.3, 69); // Cap at 69% until backend sends 70%
          } else if (targetProgress.current === 70) {
            nextProgress = Math.min(prev + Math.random() * 1 + 0.2, 89); // Cap at 89% until backend sends 90%
          } else if (targetProgress.current === 90) {
            nextProgress = Math.min(prev + Math.random() * 0.8 + 0.1, 99); // Cap at 99% until backend sends 100%
          } else if (targetProgress.current === 100) {
            nextProgress = 100;
          }
          
          // Update text based on progress
          setDisplayText(getProgressText(nextProgress));
          
          return nextProgress;
        });
      }, 500);

    } else {
      // Clean up
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      
      // Reset or set final state
      if (realProgress === 100) {
        setDisplayProgress(100);
        setDisplayText(progressMilestones[100]);
      } else {
        setDisplayProgress(0);
        setDisplayText("Ready");
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isGenerating, realProgress]);

  // Override with real progress when available
  useEffect(() => {
    if (realProgress !== null && realProgress > lastRealProgress.current) {
      setDisplayProgress(realProgress);
      setDisplayText(getProgressText(realProgress));
      lastRealProgress.current = realProgress;
      targetProgress.current = realProgress;
    }
  }, [realProgress]);

  return {
    displayProgress,
    displayText,
    isSimulating: isGenerating && (realProgress === null || realProgress < 100)
  };
}
