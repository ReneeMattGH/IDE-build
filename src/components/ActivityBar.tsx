import * as React from "react";
import { 
    Files, 
    Search, 
    GitBranch, 
    Layers, 
    Settings,
} from "lucide-react";
import { useIDEStore, ActivityView } from "@/store/ide-store";
import { motion, AnimatePresence } from "framer-motion";

export function ActivityBar() {
    const { activeActivity, setActiveActivity, showSettingsMessage } = useIDEStore();

    const handleClick = (view: ActivityView) => {
        setActiveActivity(activeActivity === view ? null : view);
    };

    const ActivityButton = ({ view, icon: Icon, label }: { view: ActivityView; icon: any; label: string }) => {
        const isActive = activeActivity === view;
        
        return (
            <button
                onClick={() => handleClick(view)}
                className={`w-12 h-12 flex items-center justify-center relative group transition-all duration-200 focus:outline-none ${
                    isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
                title={label}
                type="button"
            >
                {/* Active Indicator */}
                <AnimatePresence>
                    {isActive && (
                        <motion.div 
                            layoutId="active-indicator"
                            className="absolute left-0 w-0.5 h-6 bg-primary rounded-r-full shadow-[0_0_8px_rgba(124,58,237,0.5)]"
                            initial={{ opacity: 0, scaleY: 0 }}
                            animate={{ opacity: 1, scaleY: 1 }}
                            exit={{ opacity: 0, scaleY: 0 }}
                        />
                    )}
                </AnimatePresence>

                {/* Hover Background */}
                <div className={`absolute inset-1.5 rounded-xl transition-colors duration-200 ${
                    isActive ? "bg-primary/10" : "group-hover:bg-white/5"
                }`} />

                <Icon className={`h-5 w-5 relative z-10 transition-transform duration-200 ${
                    isActive ? "scale-110" : "group-hover:scale-110"
                }`} strokeWidth={isActive ? 2 : 1.5} />
                
                {/* Tooltip (Simplified) */}
                <div className="absolute left-full ml-2 px-2 py-1 bg-popover border border-border rounded text-[10px] text-popover-foreground opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-xl">
                    {label}
                </div>
            </button>
        );
    };

    return (
        <div className="w-12 bg-card border-r border-border flex flex-col justify-between py-2 z-40">
            <div className="flex flex-col items-center gap-1">
                <ActivityButton view="explorer" icon={Files} label="Explorer" />
                <ActivityButton view="search" icon={Search} label="Search" />
                <ActivityButton view="git" icon={GitBranch} label="Source Control" />
                <ActivityButton view="extensions" icon={Layers} label="Extensions" />
            </div>
            
            <div className="flex flex-col items-center pb-2">
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="w-10 h-10 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors rounded-xl hover:bg-white/5 focus:outline-none"
                    title="Settings"
                    onClick={showSettingsMessage}
                    type="button"
                >
                    <Settings className="h-5 w-5" strokeWidth={1.5} />
                </motion.button>
            </div>
        </div>
    );
}

