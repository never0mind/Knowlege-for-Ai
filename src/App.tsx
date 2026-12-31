import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProgressProvider } from '@/store/progressStore';
import { Header } from '@/components/Header';
import { UpdatePromptBanner } from '@/components/UpdatePromptBanner';
import { CourseMapPage } from '@/pages/CourseMapPage';
import { UnitPage } from '@/pages/UnitPage';
import { RetrievalPage } from '@/pages/RetrievalPage';
import { FieldLogsPage } from '@/pages/FieldLogsPage';
import { DesignProofPage } from '@/pages/DesignProofPage';

export function App() {
  return (
    <ProgressProvider>
      <HashRouter>
        <Header />
        <Routes>
          <Route path="/" element={<CourseMapPage />} />
          <Route path="/unit/:unitId" element={<UnitPage />} />
          <Route path="/review" element={<RetrievalPage />} />
          <Route path="/field-logs" element={<FieldLogsPage />} />
          <Route path="/design-proof" element={<DesignProofPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <UpdatePromptBanner />
      </HashRouter>
    </ProgressProvider>
  );
}

export default App;
