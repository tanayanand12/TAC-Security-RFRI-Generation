import React from 'react';
import styles from '../AskAi.module.css';

const Suggestions = ({ items, onSelect }) => {
  return (
    <div className={styles.suggestions} style={{ marginTop: 12 }}>
      {items.map((text, idx) => (
        <button
          key={idx}
          type="button"
          className={styles.suggestionRow}
          onClick={() => onSelect(text)}
          aria-label={`Use suggestion: ${text}`}
        >
          <span className={styles.plus}>+</span>
          <span>{text}</span>
        </button>
      ))}
    </div>
  );
};

export default Suggestions;