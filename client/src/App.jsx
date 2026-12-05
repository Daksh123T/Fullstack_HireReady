import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext';
import { DriveProvider } from './context/DriveContext';
import { ToastProvider } from './context/ToastContext';
import { ChatProvider } from './context/ChatContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import ChatWidget from './components/ChatWidget';
import LoginRegisterPage from './pages/LoginRegisterPage';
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

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export default function App() {
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <DriveProvider>
              <ChatProvider>
                <Routes>
                  <Route path="/login" element={<LoginRegisterPage />} />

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
