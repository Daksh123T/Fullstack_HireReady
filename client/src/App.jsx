import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { API_BASE_URL } from './services/api';
import { AuthProvider } from './context/AuthContext';
import { DriveProvider } from './context/DriveContext';
import { ToastProvider } from './context/ToastContext';
import { ChatProvider } from './context/ChatContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import ChatWidget from './components/ChatWidget';
import LoginRegisterPage from './pages/LoginRegisterPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import SelectionPage from './pages/SelectionPage';
import AptitudePage from './pages/AptitudePage';
import TechnicalPage from './pages/TechnicalPage';
import HRPage from './pages/HRPage';
import ResultPage from './pages/ResultPage';
import ProgressPage from './pages/ProgressPage';

function AuthenticatedLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F2] text-[#20251F]">
      <Navbar />
      <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>
      <ChatWidget />
    </div>
  );
}

const ENV_GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const HAS_ENV_GOOGLE_CLIENT_ID = Boolean(
  ENV_GOOGLE_CLIENT_ID && !ENV_GOOGLE_CLIENT_ID.startsWith('your_google_client_id')
);

export default function App() {
  const [googleClientId, setGoogleClientId] = useState(
    HAS_ENV_GOOGLE_CLIENT_ID ? ENV_GOOGLE_CLIENT_ID : ''
  );

  useEffect(() => {
    if (HAS_ENV_GOOGLE_CLIENT_ID) return;
    let active = true;
    fetch(`${API_BASE_URL}/auth/google-config`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.googleClientId) {
          setGoogleClientId(data.googleClientId);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <DriveProvider>
              <ChatProvider>
                <Routes>
                  <Route path="/login" element={<LoginRegisterPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />

                  <Route element={<ProtectedRoute />}>
                    <Route element={<AuthenticatedLayout />}>
                      <Route path="/selection" element={<SelectionPage />} />
                      <Route path="/round/aptitude" element={<AptitudePage />} />
                      <Route path="/round/technical" element={<TechnicalPage />} />
                      <Route path="/round/hr" element={<HRPage />} />
                      <Route path="/result" element={<ResultPage />} />
                      <Route path="/progress" element={<ProgressPage />} />
                    </Route>
                  </Route>

                  <Route path="*" element={<Navigate to="/selection" replace />} />
                </Routes>
              </ChatProvider>
            </DriveProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </GoogleOAuthProvider>
  );
}
