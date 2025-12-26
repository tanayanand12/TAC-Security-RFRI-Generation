import { Link } from 'react-router-dom';
import { Layout } from '@components/layout/Layout/Layout';
import { Button } from '@components/ui/Button/Button';
import { Home, ArrowLeft } from 'lucide-react';
import styles from './NotFoundPage.module.css';

export const NotFoundPage = () => {
  return (
    <Layout>
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.errorCode}>404</div>
          <h1 className={styles.title}>Page Not Found</h1>
          <p className={styles.description}>
            Sorry, we couldn't find the page you're looking for. 
            The page may have been moved, deleted, or you may have entered the wrong URL.
          </p>
          
          <div className={styles.actions}>
            <Button
              variant="primary"
              size="lg"
              onClick={() => window.history.back()}
            >
              <ArrowLeft size={20} />
              Go Back
            </Button>
            
            <Link to="/">
              <Button variant="outline" size="lg">
                <Home size={20} />
                Home Page
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
};




