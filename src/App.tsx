import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StudioProvider } from './context/StudioContext';
import { StudioLayout } from './components/layout/StudioLayout';
import { DashboardPage } from './pages/DashboardPage';
import { TopicDiscoveryPage } from './pages/TopicDiscoveryPage';
import { StoryConfigurationPage } from './pages/StoryConfigurationPage';
import { StoryBlueprintPage } from './pages/StoryBlueprintPage';
import { PartPlannerPage } from './pages/PartPlannerPage';
import { ScriptStudioPage } from './pages/ScriptStudioPage';
import { ScriptAuditPage } from './pages/ScriptAuditPage';
import { FinalExportPage } from './pages/FinalExportPage';
import { StoryLibraryPage } from './pages/StoryLibraryPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <BrowserRouter>
      <StudioProvider>
        <StudioLayout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/topics" element={<TopicDiscoveryPage />} />
            <Route path="/configuration" element={<StoryConfigurationPage />} />
            <Route path="/blueprint" element={<StoryBlueprintPage />} />
            <Route path="/planner" element={<PartPlannerPage />} />
            <Route path="/studio" element={<ScriptStudioPage />} />
            <Route path="/audit" element={<ScriptAuditPage />} />
            <Route path="/export" element={<FinalExportPage />} />
            <Route path="/library" element={<StoryLibraryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </StudioLayout>
      </StudioProvider>
    </BrowserRouter>
  );
}

export default App;
