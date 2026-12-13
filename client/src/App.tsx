import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import HomePage from './pages/HomePage';
import ReportPage from './pages/ReportPage';
import IncidentPage from './pages/IncidentPage';
import ReliefPage from './pages/ReliefPage';
import ReliefFormPage from './pages/ReliefFormPage';
import AdminPage from './pages/AdminPage';
export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<AdminPage />} />
      <Route
        path="/*"
        element={
          <AppShell>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/report" element={<ReportPage />} />
              <Route path="/reports/:id" element={<IncidentPage />} />
              <Route path="/relief" element={<ReliefPage />} />
              <Route path="/relief/new" element={<ReliefFormPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        }
      />
    </Routes>
  );
}
