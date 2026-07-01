"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { 
  Sparkles, 
  BarChart3, 
  Layers, 
  TrendingUp, 
  Zap, 
  ShieldCheck, 
  Database,
  ArrowRight,
  ChevronRight,
  TrendingDown,
  Info
} from "lucide-react";

export default function LandingPage() {
  const { user } = useAuth();

  const features = [
    {
      icon: Database,
      title: "Multiple Format Uploads",
      desc: "Drag & drop CSV, Excel (.xlsx), or JSON files. Parses complex structures instantly via Pandas."
    },
    {
      icon: Layers,
      title: "Semantic Column Profiling",
      desc: "Automatically detects ID, date/time, categorical, currency, and numerical column relationships."
    },
    {
      icon: ShieldCheck,
      title: "Chart Compatibility Engine",
      desc: "Intelligently validates data structure matching prior to render to eliminate graphing errors."
    },
    {
      icon: TrendingUp,
      title: "AI Recommendation & Trends",
      desc: "Auto-identifies correlation matrices, outliers, and applies regression lines to suggest visualizations."
    },
    {
      icon: BarChart3,
      title: "Interactive Recharts",
      desc: "Sleek, customizable dashboard cards with animations, drag states, tooltips, and customizable filters."
    },
    {
      icon: Zap,
      title: "Local Database Saving",
      desc: "Secure user authentication (JWT) to save, edit, and export custom layout configurations."
    }
  ];

  return (
    <div className="min-h-screen bg-[#030014] text-foreground flex flex-col relative overflow-hidden">
      {/* Premium subtle glow backdrops */}
      <div className="absolute top-[-20%] left-[10%] h-[600px] w-[600px] rounded-full bg-indigo-500/5 blur-[140px] pointer-events-none" />
      <div className="absolute top-[40%] right-[-10%] h-[600px] w-[600px] rounded-full bg-teal-500/3 blur-[140px] pointer-events-none" />

      {/* Navigation Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-[#030014]/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/10">
              <Sparkles className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="font-bold text-base leading-none tracking-tight text-white">
              SmartDash AI
            </span>
          </div>
          <div className="flex items-center gap-6">
            {user ? (
              <Link 
                href="/upload" 
                className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/10"
              >
                Go to Workspace
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors">
                  Sign In
                </Link>
                <Link 
                  href="/signup" 
                  className="px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors shadow-lg shadow-primary/10"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center text-center p-6 max-w-6xl mx-auto gap-8 pt-20 pb-20 relative z-10">
        {/* Subtle, premium active pill badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-card/60 text-muted-foreground text-[10px] font-medium tracking-wide">
          <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
          <span>Active MVP Release</span>
          <ChevronRight className="h-3 w-3 text-muted-foreground/60" />
        </div>
        
        {/* Sleek metallic header */}
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.1] max-w-4xl bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
          Transform Your Datasets Into AI-Powered Dashboards
        </h1>
        
        <p className="text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
          Upload CSV, Excel, or JSON files. SmartDash AI profiles your columns, checks compatibility, suggests trends, and builds interactive dashboards in seconds.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mt-2 w-full sm:w-auto">
          <Link 
            href={user ? "/upload" : "/signup"} 
            className="px-6 py-3 rounded-lg bg-primary hover:bg-primary/95 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg shadow-primary/15"
          >
            Create Your Dashboard <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link 
            href="/login" 
            className="px-6 py-3 rounded-lg border border-border bg-card/40 hover:bg-card/75 text-foreground text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            Access Account
          </Link>
        </div>

        {/* Hero Interactive App Mockup - Makes it look highly premium */}
        <div className="w-full mt-12 rounded-xl border border-border/80 bg-[#080718]/40 p-4 shadow-2xl relative overflow-hidden max-w-4xl">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary via-purple-500 to-accent opacity-70" />
          
          <div className="flex gap-4 min-h-[300px]">
            {/* Sidebar mock */}
            <div className="w-1/4 rounded-lg bg-[#030014]/60 border border-border/60 p-3 hidden sm:flex flex-col gap-4 text-left">
              <div className="flex items-center gap-2 border-b border-border/40 pb-2">
                <div className="h-5 w-5 rounded bg-primary/20 flex items-center justify-center"><Sparkles className="h-3 w-3 text-primary" /></div>
                <span className="text-[10px] font-bold text-white">SmartDash AI</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="h-6 rounded bg-primary/10 border border-primary/20 text-[9px] font-semibold text-primary flex items-center px-2 gap-2"><Database className="h-3 w-3" /> Upload Dataset</div>
                <div className="h-6 rounded hover:bg-secondary/40 text-[9px] text-muted-foreground flex items-center px-2 gap-2"><BarChart3 className="h-3 w-3" /> Visual Builder</div>
                <div className="h-6 rounded hover:bg-secondary/40 text-[9px] text-muted-foreground flex items-center px-2 gap-2"><Layers className="h-3 w-3" /> Saved Layouts</div>
              </div>
            </div>

            {/* Dashboard area mock */}
            <div className="flex-1 rounded-lg bg-[#030014]/30 border border-border/40 p-4 flex flex-col gap-4">
              <div className="flex justify-between items-center border-b border-border/40 pb-2.5">
                <div className="text-left">
                  <div className="text-[11px] font-bold text-white">SaaS Performance Dashboard</div>
                  <div className="text-[8px] text-muted-foreground">dataset: sample_dataset.csv</div>
                </div>
                <span className="bg-accent/10 border border-accent/20 text-accent text-[8px] font-bold px-2 py-0.5 rounded-full">AI Insights Loaded</span>
              </div>

              {/* Grid of stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-2.5 rounded bg-card/60 border border-border/50 text-left">
                  <div className="text-[8px] text-muted-foreground">Total Revenue</div>
                  <div className="text-xs font-bold text-white mt-0.5">$36,700</div>
                  <div className="text-[7px] text-emerald-400 font-semibold mt-0.5">↑ 18.2% vs last month</div>
                </div>
                <div className="p-2.5 rounded bg-card/60 border border-border/50 text-left">
                  <div className="text-[8px] text-muted-foreground">New Signups</div>
                  <div className="text-xs font-bold text-white mt-0.5">1,240</div>
                  <div className="text-[7px] text-emerald-400 font-semibold mt-0.5">↑ 5.4% conversion</div>
                </div>
                <div className="p-2.5 rounded bg-card/60 border border-border/50 text-left">
                  <div className="text-[8px] text-muted-foreground">Avg NPS Score</div>
                  <div className="text-xs font-bold text-white mt-0.5">8.9 / 10</div>
                  <div className="text-[7px] text-primary font-semibold mt-0.5">High customer satisfaction</div>
                </div>
              </div>

              {/* Chart line mock */}
              <div className="flex-1 rounded bg-[#030014]/60 border border-border/50 p-3 flex flex-col justify-between">
                <div className="flex justify-between text-[9px]">
                  <span className="font-semibold text-white">Revenue Trend Over Time</span>
                  <span className="text-muted-foreground font-mono">X: Date &bull; Y: Revenue</span>
                </div>
                {/* SVG mock graph */}
                <div className="h-20 w-full flex items-end gap-1.5 pb-2">
                  <div className="h-6 w-full bg-primary/20 rounded-t border-t border-primary/50 relative"><div className="absolute top-[-3px] right-[50%] h-1.5 w-1.5 rounded-full bg-primary"></div></div>
                  <div className="h-10 w-full bg-primary/25 rounded-t border-t border-primary/60 relative"><div className="absolute top-[-3px] right-[50%] h-1.5 w-1.5 rounded-full bg-primary"></div></div>
                  <div className="h-8 w-full bg-primary/20 rounded-t border-t border-primary/50 relative"><div className="absolute top-[-3px] right-[50%] h-1.5 w-1.5 rounded-full bg-primary"></div></div>
                  <div className="h-14 w-full bg-primary/30 rounded-t border-t border-primary/70 relative"><div className="absolute top-[-3px] right-[50%] h-1.5 w-1.5 rounded-full bg-primary"></div></div>
                  <div className="h-12 w-full bg-primary/25 rounded-t border-t border-primary/60 relative"><div className="absolute top-[-3px] right-[50%] h-1.5 w-1.5 rounded-full bg-primary"></div></div>
                  <div className="h-18 w-full bg-gradient-to-t from-primary/30 to-accent/40 rounded-t border-t border-accent/80 relative"><div className="absolute top-[-3px] right-[50%] h-1.5 w-1.5 rounded-full bg-accent"></div></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-6 py-12 relative z-10">
        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold text-white mb-2">
            Core Platform Capabilities
          </h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Everything you need to dynamically upload, profile, validate, and chart your data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat, index) => {
            const Icon = feat.icon;
            return (
              <div 
                key={index} 
                className="p-5 rounded-xl glass-panel glass-card-hover flex flex-col gap-2.5 text-left"
              >
                <div className="h-9 w-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-1">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="font-bold text-sm text-white leading-snug">
                  {feat.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60 bg-background/30 py-8 text-center text-xs text-muted-foreground mt-auto relative z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="font-bold text-white text-xs">SmartDash AI</span>
          </div>
          <p>&copy; {new Date().getFullYear()} SmartDash AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
