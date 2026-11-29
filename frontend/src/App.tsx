import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { Layout } from '@/components/layout/Layout';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuthStore } from '@/store/authStore';

// Lazy load pages for code splitting
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })));
const AssociatesListPage = lazy(() => import('@/pages/associates/AssociatesListPage').then(m => ({ default: m.AssociatesListPage })));
const AssociateFormPage = lazy(() => import('@/pages/associates/AssociateFormPage').then(m => ({ default: m.AssociateFormPage })));
const AssociateDetailPage = lazy(() => import('@/pages/associates/AssociateDetailPage').then(m => ({ default: m.AssociateDetailPage })));
const DependentsPage = lazy(() => import('@/pages/dependents/DependentsPage').then(m => ({ default: m.DependentsPage })));
const PlansPage = lazy(() => import('@/pages/plans/PlansPage').then(m => ({ default: m.PlansPage })));
const BillingsPage = lazy(() => import('@/pages/billings/BillingsPage').then(m => ({ default: m.BillingsPage })));
const PaymentsPage = lazy(() => import('@/pages/payments/PaymentsPage').then(m => ({ default: m.PaymentsPage })));
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage').then(m => ({ default: m.ReportsPage })));
const UsersPage = lazy(() => import('@/pages/users/UsersPage').then(m => ({ default: m.UsersPage })));
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage').then(m => ({ default: m.SettingsPage })));
const AuditPage = lazy(() => import('@/pages/audit/AuditPage').then(m => ({ default: m.AuditPage })));
const LgpdPage = lazy(() => import('@/pages/lgpd/LgpdPage').then(m => ({ default: m.LgpdPage })));
const ProfilePage = lazy(() => import('@/pages/profile/ProfilePage').then(m => ({ default: m.ProfilePage })));

// Loading fallback
const PageLoading = () => (
  <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      <p className="text-secondary-600">Carregando...</p>
    </div>
  </div>
);

function AppRoutes() {
  const { isAuthenticated, user } = useAuthStore();

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      
      {/* Protected routes */}
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <Suspense fallback={<PageLoading />}>
              <DashboardPage />
            </Suspense>
          }
        />
        
        {/* Associates */}
        <Route
          path="associates"
          element={
            <Suspense fallback={<PageLoading />}>
              <AssociatesListPage />
            </Suspense>
          }
        />
        <Route
          path="associates/new"
          element={
            <Suspense fallback={<PageLoading />}>
              <AssociateFormPage mode="create" />
            </Suspense>
          }
        />
        <Route
          path="associates/:id"
          element={
            <Suspense fallback={<PageLoading />}>
              <AssociateDetailPage />
            </Suspense>
          }
        />
        <Route
          path="associates/:id/edit"
          element={
            <Suspense fallback={<PageLoading />}>
              <AssociateFormPage mode="edit" />
            </Suspense>
          }
        />
        
        {/* Dependents */}
        <Route
          path="associates/:socioId/dependents"
          element={
            <Suspense fallback={<PageLoading />}>
              <DependentsPage />
            </Suspense>
          }
        />
        
        {/* Plans */}
        <Route
          path="plans"
          element={
            <Suspense fallback={<PageLoading />}>
              <PlansPage />
            </Suspense>
          }
        />
        
        {/* Billings */}
        <Route
          path="billings"
          element={
            <Suspense fallback={<PageLoading />}>
              <BillingsPage />
            </Suspense>
          }
        />
        
        {/* Payments */}
        <Route
          path="payments"
          element={
            <Suspense fallback={<PageLoading />}>
              <PaymentsPage />
            </Suspense>
          }
        />
        
        {/* Reports */}
        <Route
          path="reports"
          element={
            <Suspense fallback={<PageLoading />}>
              <ReportsPage />
            </Suspense>
          }
        />
        
        {/* Admin only routes */}
        {user?.permissions?.includes('usuario:read') && (
          <>
            <Route
              path="users"
              element={
                <Suspense fallback={<PageLoading />}>
                  <UsersPage />
                </Suspense>
              }
            />
            <Route
              path="settings"
              element={
                <Suspense fallback={<PageLoading />}>
                  <SettingsPage />
                </Suspense>
              }
            />
            <Route
              path="audit"
              element={
                <Suspense fallback={<PageLoading />}>
                  <AuditPage />
                </Suspense>
              }
            />
            <Route
              path="lgpd"
              element={
                <Suspense fallback={<PageLoading />}>
                  <LgpdPage />
                </Suspense>
              }
            />
          </>
        )}
        
        {/* Profile (all authenticated users) */}
        <Route
          path="profile"
          element={
            <Suspense fallback={<PageLoading />}>
              <ProfilePage />
            </Suspense>
          }
        />
      </Route>
      
      {/* 404 */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <>
      <AppRoutes />
      <Toaster />
    </>
  );
}