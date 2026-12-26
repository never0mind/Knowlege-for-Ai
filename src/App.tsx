import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Header } from '@/components/Header';
import { DesignProofPage } from '@/pages/DesignProofPage';

export function App() {
  return (
    <HashRouter>
      <Header />
      <Routes>
        <Route path="/" element={<DesignProofPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
