import { useState } from 'react';
import { Database } from 'lucide-react';
import Navbar from './components/layout/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SyncProvider, useSync } from './context/SyncContext';
import { ThemeProvider } from './context/ThemeContext';
import AuthPage from './pages/AuthPage';
import CalendarPage from './pages/CalendarPage';
import MoneyPage from './pages/MoneyPage';
import NotebookPage from './pages/NotebookPage';
import RulesPage from './pages/RulesPage';
import TodayPage from './pages/TodayPage';
import { getTodayString } from './utils/dateUtils';

function LifeOSApp() {
  const [activeTab, setActiveTab] = useState('today');
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const { status } = useSync();

  const handleJumpToDay = (dateStr) => {
    setSelectedDate(dateStr);
    setActiveTab('today');
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#18181B] transition-colors duration-200 dark:bg-[#121212] dark:text-[#F5F2EB]">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />

      {status === 'disconnected' && (
        <div className="border-b border-[#F59E0B]/30 bg-[#FEF3C7]/70 px-4 py-2 text-center text-xs text-[#92400E] dark:bg-[#451A03]/40 dark:text-[#FCD34D]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Database size={13} />
            MongoDB is not connected yet. Paste your MongoDB driver URL into{' '}
            <code className="rounded bg-black/10 px-1.5 py-0.5 font-mono">server/.env</code> as{' '}
            <code className="rounded bg-black/10 px-1.5 py-0.5 font-mono">MONGO_URI</code>, then restart the server.
          </span>
        </div>
      )}

      <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6">
        {activeTab === 'today' && (
          <TodayPage
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onNavigateTab={setActiveTab}
          />
        )}
        {activeTab === 'calendar' && <CalendarPage onJumpToDay={handleJumpToDay} />}
        {activeTab === 'notebook' && <NotebookPage />}
        {activeTab === 'money' && <MoneyPage />}
        {activeTab === 'rules' && <RulesPage />}
      </main>
    </div>
  );
}

function AppRouter() {
  const { user, loading, sessionError, retrySession } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F2EB] text-sm text-[#71717A] dark:bg-[#121212] dark:text-[#A1A1AA]">
        Preparing your Life OS...
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F2EB] px-4 text-[#18181B] dark:bg-[#121212] dark:text-[#F5F2EB]">
        <div className="max-w-md rounded-2xl border border-[#E8E4DC] bg-white p-7 text-center shadow-paper dark:border-[#2E2E2E] dark:bg-[#1E1E1E]">
          <h1 className="text-lg font-semibold">Could not restore your session</h1>
          <p className="mt-2 text-sm text-[#71717A] dark:text-[#A1A1AA]">{sessionError}</p>
          <button
            type="button"
            onClick={retrySession}
            className="mt-5 rounded-full bg-[#18181B] px-5 py-2 text-sm font-medium text-white dark:bg-[#F5F2EB] dark:text-[#18181B]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return user ? <LifeOSApp /> : <AuthPage />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SyncProvider>
          <AppRouter />
        </SyncProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
