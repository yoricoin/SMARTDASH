"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { 
  Upload, 
  LayoutDashboard, 
  BarChart3, 
  Settings, 
  LogOut, 
  Sun, 
  Moon, 
  Sparkles,
  ChevronRight
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { name: "Upload Dataset", href: "/upload", icon: Upload },
    { name: "Visualization Builder", href: "/builder", icon: BarChart3 },
    { name: "Saved Dashboards", href: "/saved", icon: LayoutDashboard },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  if (!user) return null;

  return (
    <aside className="w-64 glass-panel border-r border-border min-h-screen flex flex-col justify-between shrink-0">
      {/* Top Section */}
      <div className="flex flex-col gap-6 p-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center pulse-glow">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">SmartDash AI</h1>
            <span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">v1.0 MVP</span>
          </div>
        </Link>

        {/* Navigation links */}
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between p-3 rounded-lg text-sm transition-all duration-200 group ${
                  isActive 
                    ? "bg-primary text-white font-medium shadow-md shadow-primary/20" 
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? "text-white" : "text-primary"
                  }`} />
                  <span>{item.name}</span>
                </div>
                <ChevronRight className={`h-3 w-3 opacity-0 transition-all duration-200 group-hover:opacity-100 ${
                  isActive ? "text-white" : "text-muted-foreground"
                }`} />
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User profile & Actions */}
      <div className="p-4 border-t border-border flex flex-col gap-3">
        {/* Theme toggle */}
        <button 
          onClick={toggleTheme}
          className="flex items-center justify-between w-full p-2.5 rounded-lg text-xs text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            {theme === "dark" ? (
              <>
                <Sun className="h-4 w-4 text-accent" />
                <span>Switch to Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-primary" />
                <span>Switch to Dark Mode</span>
              </>
            )}
          </div>
          <span className="bg-muted px-1.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-widest">
            {theme}
          </span>
        </button>

        {/* User Card */}
        <div className="flex items-center justify-between p-2 rounded-lg bg-secondary/50">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-accent to-primary flex items-center justify-center text-white font-bold text-xs uppercase shrink-0">
              {user.username.slice(0, 2)}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-foreground truncate leading-none mb-1">
                {user.username}
              </p>
              <p className="text-[9px] text-muted-foreground leading-none">
                Logged In
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
            title="Log Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
