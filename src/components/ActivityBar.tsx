import { 
    Files, 
    Search, 
    GitBranch, 
    Bot, 
    Layers, 
    Settings, 
    Bug,
    Monitor
} from "lucide-react";
import { useIDEStore, ActivityView } from "@/store/ide-store";

export function ActivityBar() {
    const { activeActivity, setActiveActivity, showSettingsMessage } = useIDEStore();

    const handleClick = (view: ActivityView) => {
        if (activeActivity === view) {
            setActiveActivity(null);
        } else {
            setActiveActivity(view);
        }
    };

    type ActivityIcon = React.ComponentType<React.SVGProps<SVGSVGElement>>;

    const ActivityButton = ({ view, icon: Icon, label }: { view: ActivityView; icon: ActivityIcon; label: string }) => (
        <button
            onClick={() => handleClick(view)}
            className={`w-full h-11 flex items-center justify-center relative group transition-colors ${
                activeActivity === view 
                    ? "text-foreground bg-[hsl(var(--sidebar-bg))]" 
                    : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--sidebar-bg))]"
            }`}
            title={label}
        >
            {activeActivity === view && (
                <div className="absolute left-0 top-2 bottom-2 w-0.5 rounded bg-primary" />
            )}
            <Icon className="h-5 w-5" strokeWidth={1.5} />
        </button>
    );

    return (
        <div className="w-11 bg-[hsl(var(--sidebar-bg))] border-r border-[hsl(var(--sidebar-border))] flex flex-col justify-between py-2 z-20">
            <div className="flex flex-col gap-2">
                <ActivityButton view="explorer" icon={Files} label="Explorer" />
                <ActivityButton view="search" icon={Search} label="Search" />
                <ActivityButton view="git" icon={GitBranch} label="Source Control" />
                <ActivityButton view="extensions" icon={Layers} label="Extensions" />
            </div>
            
            <div className="flex flex-col gap-2">
                <button
                    className="w-full h-11 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--sidebar-bg))] transition-colors"
                    title="Settings"
                    onClick={showSettingsMessage}
                >
                    <Settings className="h-5 w-5" strokeWidth={1.5} />
                </button>
            </div>
        </div>
    );
}
