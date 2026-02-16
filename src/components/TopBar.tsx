
import { Sparkles, Search, Settings, Play, Bell, User, Menu } from "lucide-react";
import { useIDEStore } from "@/store/ide-store";

export function TopBar() {
  const { runProject, showSettingsMessage, showNotificationsMessage, showProfileMessage } = useIDEStore();
  return (
    <div className="h-10 bg-[hsl(var(--sidebar-header))] border-b border-[hsl(var(--sidebar-border))] flex items-center justify-between px-3 select-none">
      {/* Left: Logo & Menu */}
      <div className="flex items-center gap-3">
        <button className="text-muted-foreground hover:text-foreground transition-colors">
            <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">Code Weaver</span>
        </div>
        
        {/* Breadcrumbs / Project Name */}
        <div className="ml-4 flex items-center gap-1 text-[11px] text-muted-foreground">
            <span>code-weaver</span>
            <span>/</span>
            <span className="text-foreground">src</span>
            <span>/</span>
            <span className="text-foreground">index.tsx</span>
        </div>
      </div>

      {/* Center: Search Bar */}
      <div className="flex-1 max-w-md mx-4">
        <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                <Search className="h-3.5 w-3.5 text-muted-foreground group-focus-within:text-foreground" />
            </div>
            <input 
                type="text" 
                placeholder="Search files, symbols, or actions..." 
                className="w-full h-7 pl-8 pr-3 bg-[hsl(var(--background))] text-foreground text-xs rounded-[calc(var(--radius)_-_2px)] border border-[hsl(var(--border))] focus:border-primary/60 focus:outline-none transition-all placeholder:text-muted-foreground"
            />
            <div className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none">
                <span className="text-[10px] text-muted-foreground bg-[hsl(var(--sidebar-header))] px-1 rounded border border-[hsl(var(--sidebar-border))]">⌘K</span>
            </div>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1">
        <button
          className="h-7 w-7 flex items-center justify-center rounded-[var(--radius)] hover:bg-[hsl(var(--sidebar-bg))] text-muted-foreground hover:text-emerald-400 transition-colors"
          title="Run Project"
          onClick={runProject}
        >
            <Play className="h-3.5 w-3.5" />
        </button>
        
        <div className="h-4 w-px bg-[hsl(var(--sidebar-border))] mx-1" />

        <button
          className="h-7 w-7 flex items-center justify-center rounded-[var(--radius)] hover:bg-[hsl(var(--sidebar-bg))] text-muted-foreground hover:text-foreground transition-colors"
          title="Settings"
          onClick={showSettingsMessage}
        >
            <Settings className="h-4 w-4" />
        </button>
        <button
          className="h-7 w-7 flex items-center justify-center rounded-[var(--radius)] hover:bg-[hsl(var(--sidebar-bg))] text-muted-foreground hover:text-foreground transition-colors"
          title="Notifications"
          onClick={showNotificationsMessage}
        >
            <Bell className="h-4 w-4" />
        </button>
        <button
          className="ml-1 h-7 w-7 flex items-center justify-center rounded-full bg-primary/15 border border-primary/40 text-primary-foreground/80 hover:bg-primary hover:text-primary-foreground transition-colors"
          title="Profile"
          onClick={showProfileMessage}
        >
            <User className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
