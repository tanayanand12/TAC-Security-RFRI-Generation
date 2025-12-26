import styles from './ModuleCard.module.css';

const ModuleCard = () => {
  return (
    <div className={styles.moduleCard}>
      <div className={styles.circle} />
      <div className={styles.title}>Module 01</div>
      <div className={styles.description}>
        Lorem ipsum dolor sit amet consectetur. Faucibus ac id pellentesque sed morbi diam tellus. Aliquam libero aliquet molestie eget.
      </div>
      <div className={styles.actions}>
        <button className={styles.askAi}>Ask AI</button>
        <button className={styles.view}>View</button>
      </div>
    </div>
  );
}

export default ModuleCard