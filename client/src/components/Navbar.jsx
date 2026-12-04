import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, RotateCcw, Settings, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDrive } from '../context/DriveContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { completedCount, resetDrive } = useDrive();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(null); // null | 'profile' | 'settings'

  const handleLogout = () => {
    setDrawerOpen(null);
    logout();
    showToast('Logged out successfully', 'info');
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `text-xs uppercase tracking-[0.14em] transition-colors pb-1 border-b ${
      isActive
        ? 'text-[#173D2B] border-[#173D2B] font-medium'
        : 'text-[#777C75] border-transparent hover:text-[#173D2B]'
    }`;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#B9CBAA]/60 bg-[#F8F8F2]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1140px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/selection"
            className="flex items-center gap-3 focus:outline-none shrink-0"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-md bg-[#173D2B] text-[#F8F8F2]"
              aria-hidden="true"
            >
              <svg viewBox="0 0 22 24" className="h-3.5 w-3.5 fill-current">
                <path d="M11 1.3c-2.1 0-3.95 1.2-4.75 2.95C3.95 4.55 2.3 6.25 2.3 8.35c0 2.3 1.9 4.2 4.3 4.2h8.8c2.4 0 4.3-1.9 4.3-4.2 0-2.1-1.65-3.8-4-4.1C14.95 2.5 13.1 1.3 11 1.3Z" />
                <path d="M9.6 12.55h2.8v4.2c1.35.3 2.45 1.15 3.15 2.4-1.35.4-2.4.15-3.15-.4v4.15H9.6v-4.15c-.75.55-1.8.8-3.15.4.7-1.25 1.8-2.1 3.15-2.4v-4.2Z" />
              </svg>
            </span>
            <span className="font-editorial text-xl font-light tracking-[-0.01em] text-[#173D2B]">
              HireReady
            </span>
          </Link>

          <nav
            className="flex items-center gap-5 sm:gap-7"
            aria-label="Primary navigation"
          >
            <NavLink to="/selection" className={navLinkClass}>
              Dashboard
            </NavLink>
            <NavLink to="/progress" className={navLinkClass}>
              Analytics
            </NavLink>
            <button
              type="button"
              onClick={() =>
                setDrawerOpen((cur) => (cur === 'profile' ? null : 'profile'))
              }
              className={`hidden sm:inline-block text-xs uppercase tracking-[0.14em] transition-colors pb-1 border-b cursor-pointer ${
                drawerOpen === 'profile'
                  ? 'text-[#173D2B] border-[#173D2B] font-medium'
                  : 'text-[#777C75] border-transparent hover:text-[#173D2B]'
              }`}
            >
              Profile
            </button>
            <button
              type="button"
              onClick={() =>
                setDrawerOpen((cur) => (cur === 'settings' ? null : 'settings'))
              }
              className={`hidden sm:inline-block text-xs uppercase tracking-[0.14em] transition-colors pb-1 border-b cursor-pointer ${
                drawerOpen === 'settings'
                  ? 'text-[#173D2B] border-[#173D2B] font-medium'
                  : 'text-[#777C75] border-transparent hover:text-[#173D2B]'
              }`}
            >
              Settings
            </button>
          </nav>

          <div className="flex items-center gap-3">
            {user && (
              <button
                type="button"
                onClick={() => setDrawerOpen('profile')}
                className="hidden md:inline-flex items-center gap-2 border border-[#B9CBAA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-normal text-[#20251F] hover:border-[#173D2B] transition-colors cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-[#557B45]" />
                <span className="max-w-[130px] truncate">{user.name}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="btn-pill inline-flex items-center gap-1.5 border border-[#173D2B] bg-[#FFFFFF] px-4 py-1.5 text-xs font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Living Green Profile / Settings Modal */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#20251F]/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md border border-[#173D2B] bg-[#F8F8F2] p-7 animate-page-enter">
            <div className="flex items-center justify-between border-b border-[#B9CBAA] pb-4">
              <div className="flex items-center gap-2.5">
                {drawerOpen === 'profile' ? (
                  <User className="h-4 w-4 text-[#173D2B]" />
                ) : (
                  <Settings className="h-4 w-4 text-[#173D2B]" />
                )}
                <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-[#173D2B]">
                  {drawerOpen === 'profile' ? 'Candidate Profile' : 'Drive Settings'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(null)}
                className="p-1 text-[#777C75] hover:text-[#173D2B] cursor-pointer"
                aria-label="Close panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {drawerOpen === 'profile' ? (
              <div className="mt-6 space-y-4">
                <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-4">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#777C75]">
                    Full Name
                  </p>
                  <p className="mt-1 font-editorial text-xl font-light text-[#173D2B]">
                    {user?.name || 'Candidate'}
                  </p>
                </div>
                <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-4">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#777C75]">
                    Verified Gmail ID
                  </p>
                  <p className="mt-1 font-mono-num text-sm text-[#20251F]">
                    {user?.email || '—'}
                  </p>
                </div>
                <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-4 flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.12em] text-[#777C75]">
                    Current Drive Status
                  </span>
                  <span className="font-mono-num text-xs font-medium text-[#173D2B]">
                    {completedCount} / 3 Rounds Completed
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-4 space-y-2">
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#173D2B]">
                    Current Session Progress
                  </p>
                  <p className="text-xs font-light leading-relaxed text-[#777C75]">
                    Reset your active drive progress to restart from Round 1 cleanly.
                    Past completed drives remain saved in Analytics.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      resetDrive();
                      showToast('Active drive progress reset', 'info');
                      setDrawerOpen(null);
                      navigate('/selection');
                    }}
                    className="btn-pill mt-2 inline-flex items-center gap-2 border border-[#173D2B] bg-[#F8F8F2] px-4 py-2 text-xs font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Active Drive
                  </button>
                </div>

                <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-4 flex items-center justify-between">
                  <span className="text-xs font-light text-[#777C75]">
                    Speech Recognition Locale
                  </span>
                  <span className="font-mono-num text-xs font-medium text-[#173D2B]">
                    en-IN
                  </span>
                </div>
              </div>
            )}

            <div className="mt-7 flex items-center justify-between border-t border-[#B9CBAA] pt-5">
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs uppercase tracking-[0.12em] text-[#777C75] hover:text-[#173D2B] cursor-pointer"
              >
                Sign out
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(null)}
                className="btn-pill bg-[#173D2B] px-6 py-2 text-xs font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
