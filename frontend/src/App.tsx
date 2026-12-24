import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout, type TabKey } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { ChatPage } from './pages/ChatPage';
import { JobsPage } from './pages/JobsPage';
import { ResumePage } from './pages/ResumePage';
import { MemoryPage } from './pages/MemoryPage';

function AppContent() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('chat');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 bg-bento-grid flex items-center justify-center text-slate-500 dark:text-slate-400 text-sm">
        Loading CareerPilot AI...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <Layout activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'chat' && <ChatPage />}
      {activeTab === 'jobs' && <JobsPage />}
      {activeTab === 'resume' && <ResumePage />}
      {activeTab === 'memory' && <MemoryPage />}
    </Layout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
