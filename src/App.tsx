import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen, OfflineIndicator } from './components/BrandLogo';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { MarketplacePage } from './pages/MarketplacePage';
import {
  AboutPage,
  AuthPage,
  BlogPage,
  BusinessSolutionsPage,
  ContactPage,
  CountriesPage,
  DevelopersPage,
  HelpCenterPage,
  HowItWorksPage,
  LegalPage,
  NumberTypesPage,
  PricingPage,
} from './pages/PublicPages';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';

const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1A36] p-4 shadow-xl flex items-start gap-3"
        >
          {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />}
          {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />}
          {toast.type === 'info' && <Info className="w-5 h-5 text-[#1E90FF] shrink-0 mt-0.5" />}
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-white">{toast.title}</div>
            {toast.description && (
              <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 break-words">{toast.description}</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

const AppShell: React.FC = () => {
  const { route, authReady, navigate } = useApp();

  if (!authReady) {
    return <LoadingScreen />;
  }

  const cleanPath = (route.split('?')[0] || '/').replace(/\/+$/, '') || '/';
  const isWorkspaceRoute = cleanPath === '/dashboard' || cleanPath === '/admin';

  const renderPage = () => {
    switch (cleanPath) {
      case '/':
        return <HomePage />;
      case '/marketplace':
        return <MarketplacePage />;
      case '/countries':
        return <CountriesPage />;
      case '/number-types':
        return <NumberTypesPage />;
      case '/pricing':
        return <PricingPage />;
      case '/how-it-works':
        return <HowItWorksPage />;
      case '/business':
        return <BusinessSolutionsPage />;
      case '/developers':
        return <DevelopersPage />;
      case '/docs':
        return <DevelopersPage isDocs />;
      case '/about':
        return <AboutPage />;
      case '/contact':
        return <ContactPage />;
      case '/help':
        return <HelpCenterPage />;
      case '/faq':
        return <HelpCenterPage faqOnly />;
      case '/blog':
        return <BlogPage />;
      case '/login':
        return <AuthPage mode="login" />;
      case '/register':
        return <AuthPage mode="register" />;
      case '/forgot-password':
        return <AuthPage mode="forgot" />;
      case '/legal/privacy':
        return <LegalPage docType="privacy" />;
      case '/legal/terms':
        return <LegalPage docType="terms" />;
      case '/legal/acceptable-use':
        return <LegalPage docType="acceptable-use" />;
      case '/legal/refund':
        return <LegalPage docType="refund" />;
      case '/legal/cookies':
        return <LegalPage docType="cookies" />;
      case '/legal/compliance':
        return <LegalPage docType="compliance" />;
      case '/dashboard':
        return <CustomerDashboard />;
      case '/admin':
        return <AdminDashboard />;
      default:
        return (
          <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
            <div className="text-4xl font-extrabold font-mono text-[#0B2D6B] dark:text-[#F4B400]">404</div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
              The requested path <code className="font-mono">{cleanPath}</code> does not exist in Global Number Hub.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-lg bg-[#0B2D6B] dark:bg-[#F4B400] px-5 py-2 text-xs font-bold text-white dark:text-[#0B2D6B] cursor-pointer"
            >
              Return Home
            </button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#07142B] text-slate-900 dark:text-slate-100">
      <Navbar />
      <div className="flex-1">{renderPage()}</div>
      {!isWorkspaceRoute && <Footer />}
      <ToastContainer />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
