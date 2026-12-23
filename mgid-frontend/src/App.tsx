import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AccountProvider } from './context/AccountContext';
import { ToastProvider } from './context/ToastContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoadingState } from './components/common/States';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { MgidAccountPage } from './pages/account/MgidAccountPage';
import { CampaignsPage } from './pages/campaigns/CampaignsPage';
import { CreateCampaignPage } from './pages/campaigns/CreateCampaignPage';
import { CampaignDetailPage } from './pages/campaigns/CampaignDetailPage';
import { TeasersPage } from './pages/teasers/TeasersPage';
import { CreateTeaserPage } from './pages/teasers/CreateTeaserPage';
import { TeaserDetailPage } from './pages/teasers/TeaserDetailPage';
import { ReportingPage } from './pages/reporting/ReportingPage';
import { CampaignStatsPage } from './pages/statistics/CampaignStatsPage';
import { TeaserStatsPage } from './pages/statistics/TeaserStatsPage';
import { SettingsPage } from './pages/settings/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <LoadingState message="Restoring session..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <AccountProvider>
            <BrowserRouter basename="/mgid">
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<DashboardPage />} />
                  <Route path="account" element={<MgidAccountPage />} />
                  <Route path="campaigns" element={<CampaignsPage />} />
                  <Route path="campaigns/new" element={<CreateCampaignPage />} />
                  <Route path="campaigns/:campaignId" element={<CampaignDetailPage />} />
                  <Route path="teasers" element={<TeasersPage />} />
                  <Route path="teasers/new" element={<CreateTeaserPage />} />
                  <Route path="teasers/:teaserId" element={<TeaserDetailPage />} />
                  <Route path="reporting" element={<ReportingPage />} />
                  <Route path="statistics/campaigns" element={<CampaignStatsPage />} />
                  <Route path="statistics/teasers" element={<TeaserStatsPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AccountProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
