
import * as React from "react";
import { Sparkles, Search, Settings, Play, Bell, User, Menu, ChevronRight } from "lucide-react";
import { useIDEStore } from "@/store/ide-store";
import { motion } from "framer-motion";

export function TopBar() {
  const {
    runProject,
    showSettingsMessage,
    showNotificationsMessage,
    showProfileMessage,
    activeActivity,
    setActiveActivity,
    activeFile,
  } = useIDEStore();

  const breadcrumbs = activeFile ? activeFile.split('/') : ['code-weaver'];

  return (
    <div className="h-11 bg-card/80 backdrop-blur-xl border-b border-border flex items-center justify-between px-4 select-none z-50">
      {/* Left: Logo & Menu */}
      <div className="flex items-center gap-4">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors focus:outline-none"
          title="Menu"
          type="button"
          onClick={() => setActiveActivity(activeActivity ? null : "explorer")}
        >
          <Menu className="h-4 w-4" />
        </motion.button>
        
        <div className="flex items-center gap-2 group cursor-default">
          <div className="h-7 w-7 bg-primary/10 rounded-lg flex items-center justify-center border border-primary/20 group-hover:border-primary/40 transition-colors shadow-[0_0_15px_rgba(124,58,237,0.1)]">
            <Sparkles className="h-4 w-4 text-primary group-hover:animate-pulse" />
          </div>
          <span className="text-sm font-bold bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
            Code Weaver
          </span>
        </div>
        
        {/* Breadcrumbs */}
        <div className="hidden md:flex items-center gap-2 ml-4 px-3 py-1 bg-background/40 rounded-full border border-border/50 text-[11px]">
          {breadcrumbs.map((crumb, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className={i === breadcrumbs.length - 1 ? "text-foreground font-medium" : "text-muted-foreground"}>
                {crumb}
              </span>
              {i < breadcrumbs.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground/50" />}
            </div>
          ))}
        </div>
      </div>

      {/* Center: Search Bar */}
      <div className="flex-1 max-w-xl mx-8">
        <div className="relative group">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
          </div>
          <input 
            type="text" 
            placeholder="Search files, symbols, or actions..." 
            className="w-full h-8 pl-10 pr-12 bg-background/50 text-foreground text-xs rounded-lg border border-border focus:border-primary/50 focus:bg-background/80 focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-muted-foreground/60"
          />
          <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
            <span className="text-[10px] font-medium text-muted-foreground/70 bg-muted/50 px-1.5 py-0.5 rounded border border-border">⌘K</span>
          </div>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="h-8 px-3 flex items-center gap-2 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all text-xs font-medium"
          title="Run Project"
          onClick={runProject}
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span className="hidden lg:inline">Run</span>
        </motion.button>
        
        <div className="h-4 w-px bg-border mx-2" />

        <div className="flex items-center gap-1">
          {[
            { icon: Bell, title: "Notifications", onClick: showNotificationsMessage },
            { icon: Settings, title: "Settings", onClick: showSettingsMessage },
          ].map((btn, i) => (
            <motion.button
              key={i}
              whileHover={{ scale: 1.05, backgroundColor: "rgba(255,255,255,0.05)" }}
              whileTap={{ scale: 0.95 }}
              className="h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors"
              title={btn.title}
              onClick={btn.onClick}
            >
              <btn.icon className="h-4 w-4" />
            </motion.button>
          ))}
          
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: "0 0 15px rgba(124,58,237,0.3)" }}
            whileTap={{ scale: 0.95 }}
            className="ml-2 h-8 w-8 flex items-center justify-center rounded-full bg-primary text-primary-foreground transition-all shadow-lg"
            title="Profile"
            onClick={showProfileMessage}
          >
            <User className="h-4 w-4" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}

