import React, { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  CheckSquare,
  Compass,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Layers,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Settings,
  Share2,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { AiModeBanner, ToastStack } from '../common/CommonUi';

interface NavItem {
  to: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDIO_NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/topics', label: 'Topic Discovery', shortLabel: 'Topics', icon: Sparkles },
  { to: '/library', label: 'Story Library', shortLabel: 'Library', icon: FolderKanban },
];

const WORKFLOW_NAV: NavItem[] = [
  { to: '/configuration', label: '1. Configuration', icon: Sliders },
  { to: '/blueprint', label: '2. Story Blueprint', icon: Compass },
  { to: '/planner', label: '3. Part Planner', icon: Layers },
  { to: '/studio', label: '4. Script Studio', shortLabel: 'Studio', icon: PenTool },
  { to: '/audit', label: '5. Script Audit', shortLabel: 'Audit', icon: CheckSquare },
  { to: '/export', label: '6. Final Export', icon: Share2 },
];

const MOBILE_BOTTOM_TABS: NavItem[] = [
  { to: '/', label: 'Home', icon: LayoutDashboard },
  { to: '/topics', label: 'Topics', icon: Sparkles },
  { to: '/studio', label: 'Studio', icon: PenTool },
  { to: '/audit', label: 'Audit', icon: CheckSquare },
  { to: '/library', label: 'Library', icon: FolderKanban },
];

export function StudioLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { activeContext, saveIndicator, projects, loadProjectContext } = useStudio();
  const location = useLocation();

  const activeProject = activeContext?.project;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center ${
      collapsed ? 'md:justify-center md:px-2' : ''
    } gap-3 px-3 py-2.5 rounded-md transition-colors duration-state-change ${
      isActive
        ? 'bg-dark-primary/15 text-dark-primary font-semibold'
        : 'text-dark-on-surface-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface'
    }`;

  const workflowLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center ${
      collapsed ? 'md:justify-center md:px-2' : ''
    } gap-3 px-3 py-2 rounded-md font-body text-body-md transition-colors duration-state-change ${
      isActive
        ? 'bg-dark-primary/15 text-dark-primary font-medium'
        : 'text-dark-on-surface-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface'
    }`;

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col justify-between h-full gap-6">
      <div className="flex flex-col gap-5">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 px-1.5 pt-1">
          <Link
            to="/"
            onClick={() => setMobileDrawerOpen(false)}
            className="flex items-center gap-3 min-w-0"
          >
            <img
              src="/toony-express-icon.png"
              alt="Toony Express"
              className="w-9 h-9 rounded-md object-cover shrink-0 shadow-sm border border-dark-outline-variant/40"
            />
            {(!collapsed || isMobile) && (
              <div className="flex flex-col min-w-0">
                <span className="font-headline text-title-lg text-dark-on-surface leading-tight truncate">
                  Toony Express
                </span>
                <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
                  Hindi Story Studio
                </span>
              </div>
            )}
          </Link>

          {!isMobile ? (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-DEFAULT text-dark-on-surface-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface shrink-0"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-[18px] h-[18px]" />
              ) : (
                <PanelLeftClose className="w-[18px] h-[18px]" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="w-9 h-9 rounded-md bg-dark-surface-container text-dark-on-surface flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Active Project Quick Switcher */}
        {(!collapsed || isMobile) && (
          <div className="px-2.5 py-2.5 rounded-md bg-dark-surface-container border border-dark-outline-variant/40 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-dark-secondary uppercase tracking-wider">
                Active Story
              </span>
              {activeProject && (
                <span className="font-mono text-[11px] text-dark-on-surface-variant tabular-nums">
                  {activeProject.totalWords}w
                </span>
              )}
            </div>
            {projects.length > 0 ? (
              <select
                aria-label="Switch active story project"
                value={activeProject?.id || ''}
                onChange={(e) => {
                  if (e.target.value) loadProjectContext(e.target.value);
                }}
                className="w-full rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant/60 text-dark-on-surface font-script text-body-sm py-1.5 px-2 focus:border-dark-primary focus:ring-0"
              >
                {!activeProject && <option value="">Select a story...</option>}
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-body text-body-sm text-dark-on-surface-variant">
                No project yet — start from Topics
              </span>
            )}
          </div>
        )}

        {/* Studio Group */}
        <nav aria-label="Studio navigation" className="flex flex-col gap-1">
          {(!collapsed || isMobile) && (
            <p className="px-3 pb-1 font-label text-label-sm text-dark-outline uppercase tracking-wider">
              Studio
            </p>
          )}
          {STUDIO_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileDrawerOpen(false)}
                title={item.label}
                className={navLinkClass}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {(!collapsed || isMobile) && (
                  <span className="font-label text-label-lg truncate">{item.label}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Active Story Flow Group */}
        <nav
          aria-label="Active story workflow"
          className="flex flex-col gap-1 pt-2 border-t border-dark-outline-variant/40"
        >
          {(!collapsed || isMobile) && (
            <p className="px-3 pb-1 font-label text-label-sm text-dark-outline uppercase tracking-wider">
              Active Story Flow
            </p>
          )}
          {WORKFLOW_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileDrawerOpen(false)}
                title={item.label}
                className={workflowLinkClass}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Settings */}
        <nav
          aria-label="System settings"
          className="flex flex-col gap-1 pt-2 border-t border-dark-outline-variant/40"
        >
          <NavLink
            to="/settings"
            onClick={() => setMobileDrawerOpen(false)}
            title="Settings"
            className={navLinkClass}
          >
            <Settings className="w-5 h-5 shrink-0" />
            {(!collapsed || isMobile) && (
              <span className="font-label text-label-lg truncate">Settings</span>
            )}
          </NavLink>
        </nav>
      </div>

      {/* Bottom Context Status Pill */}
      {(!collapsed || isMobile) && (
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-md bg-dark-surface-container border border-dark-outline-variant/40">
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${
              saveIndicator === 'saving'
                ? 'bg-warning animate-pulse'
                : saveIndicator === 'unsaved'
                  ? 'bg-dark-primary'
                  : 'bg-success'
            }`}
          />
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-md text-dark-on-surface">
              {saveIndicator === 'saving'
                ? 'Saving Draft...'
                : saveIndicator === 'unsaved'
                  ? 'Unsaved Edits'
                  : 'Context Preserved'}
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant truncate">
              {activeProject ? `${activeProject.partsCount} Parts Synced` : 'All Drafts Saved'}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-dark-surface text-dark-on-surface">
      {/* Mobile Top Bar */}
      <header className="no-print md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-dark-surface-container-low/95 backdrop-blur border-b border-dark-outline-variant/40">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <img
            src="/toony-express-icon.png"
            alt="Toony Express"
            className="w-8 h-8 rounded-DEFAULT object-cover shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-headline text-headline-sm text-dark-on-surface leading-none truncate">
              Toony Express
            </span>
            {activeProject && (
              <span className="font-script text-[11px] text-dark-secondary truncate mt-0.5">
                {activeProject.title}
              </span>
            )}
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/export"
            aria-label="Final Export"
            className="w-9 h-9 rounded-md bg-dark-surface-container text-dark-on-surface-variant flex items-center justify-center border border-dark-outline-variant/40"
          >
            <FileText className="w-[18px] h-[18px]" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Toggle navigation"
            className="w-10 h-10 rounded-md bg-dark-surface-container text-dark-on-surface flex items-center justify-center border border-dark-outline-variant/50"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="no-print md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-dark-scrim/75"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full overflow-y-auto bg-dark-surface-container-low border-r border-dark-outline-variant/40 p-4">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden md:flex shrink-0 flex-col sticky top-0 h-screen overflow-y-auto bg-dark-surface-container-low border-r border-dark-outline-variant/40 p-4 transition-all duration-surface-enter ${
          collapsed ? 'md:w-20' : 'md:w-64'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 lg:p-10 pb-24 md:pb-10">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-6">
          {location.pathname !== '/settings' && <AiModeBanner />}
          {children}
        </div>
      </main>

      {/* Mobile App Bottom Navigation */}
      <nav
        aria-label="Mobile app navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 bg-dark-surface-container-low/95 backdrop-blur border-t border-dark-outline-variant/60 px-1 py-1.5"
      >
        {MOBILE_BOTTOM_TABS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-1 transition-colors ${
                  isActive ? 'text-dark-primary' : 'text-dark-on-surface-variant'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span className="font-label text-label-sm">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <ToastStack />
    </div>
  );
}
