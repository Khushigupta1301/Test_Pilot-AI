import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AnalysisHistory from './pages/AnalysisHistory';
import AnalysisResults from './pages/AnalysisResults';
import CompareProjects from './pages/CompareProjects';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';
import Reports from './pages/Reports';
import RiskAnalysis from './pages/RiskAnalysis';
import Settings from './pages/Settings';
import TestRecommendations from './pages/TestRecommendations';
import { request } from './api/client';
import AuthScreen from './AuthScreen';
import CodeAssistant from './CodeAssistant';
import CodeOptimizer from './CodeOptimizer';
import LegacyApp from './LegacyApp';
import LegacySurface from './LegacySurface';
import Layout from './components/Layout';
import { useToast } from './components/Toast';

function LegacyWorkspace({ onSignOut }) {
  return (
    <LegacySurface>
      <LegacyApp onSignOut={onSignOut} />
    </LegacySurface>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    let active = true;
    request('/api/auth/me')
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const clearAuth = () => {
    localStorage.removeItem('tp.selectedId');
    setUser(null);
  };

  const signOut = async () => {
    try {
      await request('/api/auth/logout', { method: 'POST' });
      clearAuth();
    } catch (error) {
      toast(error.message || 'Could not sign out.', 'danger');
    }
  };

  if (authLoading) {
    return <main className="session-loading">Loading your workspace…</main>;
  }

  if (!user) {
    return (
      <LegacySurface>
        <AuthScreen onAuthenticated={setUser} />
      </LegacySurface>
    );
  }

  return (
    <Routes>
      <Route element={<Layout user={user} onSignOut={signOut} />}>
        <Route index element={<Dashboard />} />
        <Route path="compare" element={<CompareProjects />} />
        <Route path="results" element={<AnalysisResults />} />
        <Route path="results/:id" element={<AnalysisResults />} />
        <Route path="risk" element={<RiskAnalysis />} />
        <Route path="risk/:id" element={<RiskAnalysis />} />
        <Route path="recommendations" element={<TestRecommendations />} />
        <Route path="recommendations/:id" element={<TestRecommendations />} />
        <Route path="history" element={<AnalysisHistory />} />
        <Route path="reports" element={<Reports />} />
        <Route path="reports/:id" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="ai-assistant" element={<CodeAssistant />} />
        <Route path="ai-optimizer" element={<CodeOptimizer />} />
        <Route path="home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="classic" element={<LegacyWorkspace onSignOut={clearAuth} />} />
    </Routes>
  );
}
