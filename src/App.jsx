import Home from './pages/Home';
import Manage from './pages/Manage';

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/manage' ? <Manage /> : <Home />;
}
