import { ChevronDown, LogOut, Moon, Settings2, Sun, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import ProfileSettingsModal from './ProfileSettingsModal';

export const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'notebook', label: 'Notebook' },
  { id: 'money', label: 'Money' },
  { id: 'rules', label: 'Rules' },
];

export default function Navbar({ activeTab, onSelectTab }) {
  const { darkMode, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const initials = (user?.name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#FAF8F4]/90 backdrop-blur-md transition-colors dark:border-[#2A2A2A] dark:bg-[#161616]/90">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: Minimalist App Icon + 7 Pill Tabs */}
        <div className="flex min-w-0 items-center gap-3 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onSelectTab('today')}
            aria-label="Life OS Home"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E8E4DC] bg-white shadow-paper transition hover:scale-[1.03] dark:border-[#2E2E2E] dark:bg-[#1E1E1E]"
          >
            <div className="grid grid-cols-2 gap-[3px]">
              <span className="h-1.5 w-1.5 rounded-[2px] bg-[#18181B] dark:bg-[#F5F2EB]" />
              <span className="h-1.5 w-1.5 rounded-[2px] bg-[#18181B] dark:bg-[#F5F2EB]" />
              <span className="h-1.5 w-1.5 rounded-[2px] bg-[#18181B] dark:bg-[#F5F2EB]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#71717A]" />
            </div>
          </button>

          <nav className="flex items-center gap-1" aria-label="Primary Navigation">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-[#18181B] text-white shadow-sm dark:bg-[#F5F2EB] dark:text-[#18181B]'
                      : 'text-[#52525B] hover:bg-[#EDE9E0] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#262626] dark:hover:text-[#F5F2EB]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Theme Toggle and Account Menu */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle Light/Dark theme"
            title={darkMode ? 'Switch to Warm Paper Light Mode' : 'Switch to Dark Mode'}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E4DC] bg-white text-[#18181B] transition hover:bg-[#FAF8F4] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB] dark:hover:bg-[#2A2A2A]"
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-[#E8E4DC] bg-white py-1 pl-1 pr-2.5 text-sm font-medium text-[#18181B] transition hover:border-[#D4CFC5] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EDE9E0] text-[10px] font-bold text-[#45413A] dark:bg-[#34312C] dark:text-[#F5F2EB]">
                {initials || <UserRound size={14} />}
              </span>
              <span className="hidden max-w-28 truncate sm:inline">{user?.name}</span>
              <ChevronDown size={14} className="text-[#71717A]" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-11 z-50 w-48 rounded-2xl border border-[#E8E4DC] bg-white p-1.5 shadow-xl dark:border-[#2E2E2E] dark:bg-[#1E1E1E]"
              >
                <p className="truncate px-3 py-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  {user?.email}
                </p>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setProfileOpen(true);
                  }}
                  className="flex h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-sm hover:bg-[#F5F2EB] dark:hover:bg-[#2A2A2A]"
                >
                  <Settings2 size={15} />
                  Edit profile
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={logout}
                  className="flex h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <ProfileSettingsModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </header>
  );
}
