import { Outlet } from 'react-router-dom';
import LayoutMain from './components/Layout/Layout/LayoutMain';

const App = () => {
  return (
    <LayoutMain>
      <Outlet />
    </LayoutMain>
  );
};

export default App;
