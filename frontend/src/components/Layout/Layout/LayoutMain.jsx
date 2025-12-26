import SidebarMain from '../Sidebar/SidebarMain';
import styles from './Layout.module.css';

const LayoutMain = ({ children }) => {
  return (
    <div className={styles.container}>
      <SidebarMain />
      <main className={styles.content}>{children}</main>
    </div>
  );
};

export default LayoutMain;