import { HospitalProvider, useHospital } from './context/HospitalContext';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { AICommandCenter } from './pages/AICommandCenter';
import { PatientsPage } from './pages/PatientsPage';
import { BedsPage } from './pages/BedsPage';
import { StaffPage } from './pages/StaffPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';

function AppRouter() {
  const { activePage } = useHospital();

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
      case 'ai-agents':
        return <AICommandCenter />;
      case 'patients':
        return <PatientsPage />;
      case 'beds':
        return <BedsPage />;
      case 'staff':
        return <StaffPage />;
      case 'departments':
        return <DepartmentsPage />;
      case 'analytics':
        return <AnalyticsPage />;
    }
  };

  return <Layout>{renderPage()}</Layout>;
}

export default function App() {
  return (
    <HospitalProvider>
      <AppRouter />
    </HospitalProvider>
  );
}
