"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { 
  Settings, 
  User, 
  Sparkles, 
  Info, 
  Moon, 
  Sun, 
  Database,
  Cpu,
  RefreshCw
} from "lucide-react";

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const handleClearCache = () => {
    localStorage.removeItem("theme");
    alert("Local client cache successfully cleared!");
    window.location.reload();
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">System Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage user profiles, interface preferences, and view platform architecture configurations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Side: General Profile Card */}
        <div className="md:col-span-1 flex flex-col gap-6">
          <div className="glass-panel p-5 rounded-xl flex flex-col items-center text-center gap-4">
            <div className="h-16 w-16 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white font-extrabold text-xl uppercase pulse-glow">
              {user?.username.slice(0, 2)}
            </div>
            
            <div>
              <h3 className="font-bold text-base text-foreground leading-none mb-1">{user?.username}</h3>
              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Active Member</p>
            </div>

            <div className="w-full border-t border-border pt-4 text-left flex flex-col gap-2 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Account ID:</span>
                <span className="font-semibold text-foreground font-mono">#{user?.id}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Member Since:</span>
                <span className="font-semibold text-foreground">
                  {user ? new Date(user.created_at).toLocaleDateString() : "N/A"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Configuration Blocks */}
        <div className="md:col-span-2 flex flex-col gap-6">
          {/* Interface Customization */}
          <div className="glass-panel p-5 rounded-xl flex flex-col gap-4">
            <h3 className="font-bold text-sm flex items-center gap-2 border-b border-border pb-3">
              <Sparkles className="h-4 w-4 text-primary" /> Visual Customization
            </h3>
            
            <div className="flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold">Display Theme</p>
                <p className="text-muted-foreground text-[10px]">Toggle between light and dark default workspace layouts.</p>
              </div>
              <button
                onClick={toggleTheme}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-foreground transition-colors cursor-pointer"
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-accent" />
                    <span>Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-primary" />
                    <span>Dark Mode</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-border/80 pt-4 text-xs">
              <div>
                <p className="font-semibold">Reset Client Storage</p>
                <p className="text-muted-foreground text-[10px]">Clears interface flags and cached items in local storage.</p>
              </div>
              <button
                onClick={handleClearCache}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-destructive/20 bg-destructive/5 text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 animate-spin-hover" />
                <span>Reset Cache</span>
              </button>
            </div>
          </div>

          {/* System Specs */}
          <div className="glass-panel p-5 rounded-xl flex flex-col gap-4">
            <h3 className="font-bold text-sm flex items-center gap-2 border-b border-border pb-3">
              <Cpu className="h-4 w-4 text-accent" /> Technical Architecture Specs
            </h3>

            <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
              <div className="flex flex-col gap-1">
                <span className="font-bold text-foreground">Frontend Framework</span>
                <span>Next.js 14 (App Router)</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-bold text-foreground">Styling Engine</span>
                <span>Tailwind CSS v4 & Vanilla CSS</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-bold text-foreground">Backend Engine</span>
                <span>FastAPI Python 3.12</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-bold text-foreground">Analytical Engine</span>
                <span>Pandas, NumPy, Scikit-learn</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-bold text-foreground">Database Schema</span>
                <span>SQLite (SQLAlchemy Engine)</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-bold text-foreground">Authorization Rules</span>
                <span>JWT Middleware Token Bearers</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
