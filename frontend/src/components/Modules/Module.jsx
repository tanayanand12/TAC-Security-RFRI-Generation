import { useNavigate } from 'react-router-dom';
import styles from './Module.module.css';

const Module = ({ 
  title, 
  description, 
  link, 
  onAskAI, 
  onView, 
  isLarge = false,
  icon = null
}) => {
  const navigate = useNavigate();

  const handleView = () => {
    if (link) {
      navigate(link);
      return;
    }
    onView && onView(link);
  };

  return (
    <div className={`${styles.moduleCard} `}>
      <div className={styles.iconContainer}>
        {icon ? (
          <div className={styles.customIcon}>{icon}</div>
        ) : (
          <div className={styles.icon}></div>
        )}
      </div>
      
      <h3 className={styles.title}>{title}</h3>
      
      {description && (
        <p className={styles.description}>{description}</p>
      )}
      
      <div className={styles.buttonContainer}>
          {/* <button 
            className={styles.askAIButton}
            onClick={() => onAskAI && onAskAI(link)}
          >
            Ask AI
          </button> */}
        <button 
          className={styles.viewButton}
          onClick={handleView}
        >
          View
        </button>
      </div>
    </div>
  );
};

export default Module;