import Home from './pages/Home';
import Manage from './pages/Manage';
import Tooltip from './components/Tooltip';
import ContextMenu from './components/ContextMenu';

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '');
  return (
    <>
      {path === '/manage' ? <Manage /> : <Home />}
      <Tooltip />
      <ContextMenu />
    </>
  );
}
