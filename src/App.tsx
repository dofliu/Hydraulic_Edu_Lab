import React, { useEffect, useState } from 'react';
import { Home } from './components/Home';
import { Workspace } from './components/Workspace';
import { exerciseById } from './exercises';
import { tr } from './i18n';

// 路由只用 #A-01、#home 這種單純的名稱；舊的 #/x/A-01 也還認得
const read = () => decodeURIComponent(window.location.hash.replace(/^#\/?(x\/)?/, ''));

const App: React.FC = () => {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onHash = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const ex = exerciseById(route);
  useEffect(() => {
    document.title = ex ? `${ex.id} ${ex.title} — Hydraulic Edu Lab` : tr('Hydraulic Edu Lab — 油壓實習模擬');
  }, [ex]);

  return ex ? <Workspace key={ex.id} ex={ex} /> : <Home />;
};

export default App;
