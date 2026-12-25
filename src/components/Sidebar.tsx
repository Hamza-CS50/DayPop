import {
  BarChart3,
  BookText,
  Image as ImageIcon,
  KanbanSquare,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { ActiveView, WorkspacePreferences } from '../types';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  openTaskCount: number;
  noteCount: number;
  preferences: WorkspacePreferences;
  onOpenSettings: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveView;
  label: string;
  icon: typeof Sun;
}> = [
  { id: 'today', label: 'Today', icon: Sun },
  { id: 'projects', label: 'Projects', icon: KanbanSquare },
  { id: 'writer', label: 'Writer', icon: BookText },
  { id: 'visuals', label: 'Visuals', icon: ImageIcon },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
];

export function Sidebar({
  activeView,
  onSelectView,
  openTaskCount,
  noteCount,
  preferences,
  onOpenSettings,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#FFFFFF] border-r border-[#D9DCE6] px-4 py-5">
      <div>
        <div className="flex items-center justify-between px-2 mb-8">
          <button
            type="button"
            onClick={() => {
              onSelectView('today');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="font-display text-[23px] font-extrabold tracking-tight text-[#151828]">
              Daypop
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            const trailingCount =
              item.id === 'projects'
                ? openTaskCount
                : item.id === 'writer'
                ? noteCount
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#2243E8] text-white border-2 border-[#151828] shadow-[2px_2px_0_0_#151828]'
                    : 'text-[#4E5468] border-2 border-transparent hover:bg-[#EEF1F8] hover:text-[#151828]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? 'text-[#FFBE0B]' : 'text-[#6E7488]'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {trailingCount !== null && (
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      active ? 'text-white/85' : 'text-[#6E7488]'
                    }`}
                  >
                    {trailingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#D9DCE6] pt-4">
        <div className="flex items-center gap-3 px-2">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#EEF1F8] border-2 border-[#151828]">
            <img
              src={preferences.avatarUrl}
              alt={`${preferences.displayName} avatar`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#151828]">
              {preferences.displayName}
            </p>
            <p className="truncate text-xs text-[#4E5468] tabular-nums">
              {preferences.dailyFocusGoalMinutes >= 60
                ? `${Math.floor(preferences.dailyFocusGoalMinutes / 60)}h${
                    preferences.dailyFocusGoalMinutes % 60
                      ? ` ${preferences.dailyFocusGoalMinutes % 60}m`
                      : ''
                  } daily goal`
                : `${preferences.dailyFocusGoalMinutes}m daily goal`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            aria-label="Workspace settings"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] transition-colors cursor-pointer"
          >
            <Settings className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#151828]/45 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[268px] max-w-[84vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
