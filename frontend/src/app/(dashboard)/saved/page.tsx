"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/services/api";
import { 
  LayoutDashboard, 
  Trash2, 
  ChevronLeft, 
  Calendar, 
  FileChartLine,
  ExternalLink,
  Loader2,
  AlertCircle
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell
} from "recharts";

interface ChartConfig {
  id: number;
  dashboard_id: number;
  title: string;
  chart_type: string;
  x_axis: string;
  y_axis: string;
  filters: any[];
  configurations: {
    theme_index?: number;
    dataset_id?: string | number;
  };
}

interface Dashboard {
  id: number;
  name: string;
  description?: string;
  layout: any[];
  charts: ChartConfig[];
  created_at: string;
}

export default function SavedDashboardsPage() {
  const router = useRouter();
  
  // Dashboard listing state
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  // Active dashboard view state
  const [activeDashboard, setActiveDashboard] = useState<Dashboard | null>(null);
  const [chartDataMap, setChartDataMap] = useState<Record<number, any[]>>({});
  const [loadingCharts, setLoadingCharts] = useState<Record<number, boolean>>({});
  const [chartErrors, setChartErrors] = useState<Record<number, string>>({});

  const CHART_COLORS = ["#6366f1", "#14b8a6", "#a855f7", "#f43f5e", "#0ea5e9", "#10b981", "#f59e0b"];

  // 1. Fetch user dashboards
  const fetchDashboards = async () => {
    setLoadingList(true);
    try {
      const data = await api.get<Dashboard[]>("/dashboards");
      setDashboards(data);
    } catch (err: any) {
      console.error("Error loading dashboards:", err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchDashboards();
  }, []);

  // 2. Load chart data when active dashboard changes
  useEffect(() => {
    if (!activeDashboard) {
      setChartDataMap({});
      setLoadingCharts({});
      setChartErrors({});
      return;
    }

    const loadAllChartsData = async () => {
      activeDashboard.charts.forEach(async (chart) => {
        const datasetId = chart.configurations?.dataset_id;
        if (!datasetId) {
          setChartErrors(prev => ({ ...prev, [chart.id]: "Dataset association is missing." }));
          return;
        }

        setLoadingCharts(prev => ({ ...prev, [chart.id]: true }));
        setChartErrors(prev => ({ ...prev, [chart.id]: "" }));
        
        try {
          const payload = {
            x_axis: chart.x_axis,
            y_axis: chart.y_axis,
            chart_type: chart.chart_type,
            filters: chart.filters
          };
          const data = await api.post<any[]>(`/datasets/${datasetId}/query`, payload);
          setChartDataMap(prev => ({ ...prev, [chart.id]: data }));
        } catch (err: any) {
          console.error(`Error loading data for chart ${chart.id}:`, err);
          setChartErrors(prev => ({ ...prev, [chart.id]: err.message || "Failed to load live visualization metrics." }));
        } finally {
          setLoadingCharts(prev => ({ ...prev, [chart.id]: false }));
        }
      });
    };

    loadAllChartsData();
  }, [activeDashboard]);

  // Handle deletion
  const handleDeleteDashboard = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this dashboard? This cannot be undone.")) return;

    try {
      await api.delete(`/dashboards/${id}`);
      if (activeDashboard?.id === id) {
        setActiveDashboard(null);
      }
      fetchDashboards();
    } catch (err: any) {
      alert("Failed to delete dashboard: " + err.message);
    }
  };

  // Recharts renderer wrapper
  const renderDashboardChart = (chart: ChartConfig) => {
    const data = chartDataMap[chart.id];
    const isLoading = loadingCharts[chart.id];
    const errorMsg = chartErrors[chart.id];
    const themeIndex = chart.configurations?.theme_index ?? 0;
    const color = CHART_COLORS[themeIndex % CHART_COLORS.length];

    if (isLoading) {
      return (
        <div className="h-60 w-full flex flex-col items-center justify-center text-xs text-primary animate-pulse gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span>Aggregating dataset parameters...</span>
        </div>
      );
    }

    if (errorMsg) {
      return (
        <div className="h-60 w-full flex flex-col items-center justify-center p-4 text-center text-destructive text-xs gap-2">
          <AlertCircle className="h-7 w-7 text-destructive" />
          <p className="font-semibold">Query Error</p>
          <p>{errorMsg}</p>
        </div>
      );
    }

    if (!data || data.length === 0) {
      return (
        <div className="h-60 w-full flex items-center justify-center text-xs text-muted-foreground">
          No records returned.
        </div>
      );
    }

    const xCol = chart.x_axis;
    const yCol = chart.y_axis;

    const CustomTooltip = ({ active, payload }: any) => {
      if (active && payload && payload.length) {
        return (
          <div className="p-3 bg-[#080718]/90 border border-border/80 rounded-xl text-[11px] font-mono shadow-xl text-white backdrop-blur-md">
            <p className="font-semibold text-primary mb-0.5">{`${xCol}: ${payload[0].payload[xCol]}`}</p>
            <p className="text-accent font-bold">{`${yCol}: ${payload[0].value?.toLocaleString()}`}</p>
          </div>
        );
      }
      return null;
    };

    const axisStyle = {
      fontSize: 9,
      fill: "rgba(148, 163, 184, 0.55)",
      fontFamily: "var(--font-geist-sans)"
    };

    switch (chart.chart_type) {
      case "line":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="rgba(99, 102, 241, 0.05)" />
              <XAxis dataKey={xCol} axisLine={false} tickLine={false} tick={axisStyle} />
              <YAxis axisLine={false} tickLine={false} tick={axisStyle} />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: "rgba(99, 102, 241, 0.15)" }} />
              <Line type="monotone" dataKey={yCol} stroke={color} strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        );
      case "area":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id={`glow_${chart.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.25}/>
                  <stop offset="95%" stopColor={color} stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="rgba(99, 102, 241, 0.05)" />
              <XAxis dataKey={xCol} axisLine={false} tickLine={false} tick={axisStyle} />
              <YAxis axisLine={false} tickLine={false} tick={axisStyle} />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: "rgba(99, 102, 241, 0.15)" }} />
              <Area type="monotone" dataKey={yCol} stroke={color} fillOpacity={1} fill={`url(#glow_${chart.id})`} strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        );
      case "bar":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="rgba(99, 102, 241, 0.05)" />
              <XAxis dataKey={xCol} axisLine={false} tickLine={false} tick={axisStyle} />
              <YAxis axisLine={false} tickLine={false} tick={axisStyle} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(99, 102, 241, 0.02)" }} />
              <Bar dataKey={yCol} fill={color} radius={[5, 5, 0, 0]} maxBarSize={45} />
            </BarChart>
          </ResponsiveContainer>
        );
      case "scatter":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid stroke="rgba(99, 102, 241, 0.04)" />
              <XAxis type="number" dataKey={xCol} name={xCol} axisLine={false} tickLine={false} tick={axisStyle} />
              <YAxis type="number" dataKey={yCol} name={yCol} axisLine={false} tickLine={false} tick={axisStyle} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
              <Scatter data={data} fill={color} />
            </ScatterChart>
          </ResponsiveContainer>
        );
      case "pie":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={85}
                paddingAngle={4}
                dataKey={yCol}
                nameKey={xCol}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        );
      case "histogram":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="rgba(99, 102, 241, 0.05)" />
              <XAxis dataKey={xCol} axisLine={false} tickLine={false} tick={axisStyle} />
              <YAxis axisLine={false} tickLine={false} tick={axisStyle} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(99, 102, 241, 0.02)" }} />
              <Bar dataKey="count" fill={color} radius={[5, 5, 0, 0]} maxBarSize={45} />
            </BarChart>
          </ResponsiveContainer>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Saved Dashboards</h1>
        <p className="text-sm text-muted-foreground">
          Access, review, and display saved analytical workspaces from your profile library.
        </p>
      </div>

      {!activeDashboard ? (
        // LISTING VIEW
        loadingList ? (
          <div className="p-16 text-center text-muted-foreground animate-pulse text-xs">
            Loading workspaces from vaults...
          </div>
        ) : dashboards.length === 0 ? (
          <div className="glass-panel rounded-xl p-12 text-center flex flex-col items-center gap-4">
            <LayoutDashboard className="h-10 w-10 text-muted-foreground/45" />
            <div>
              <p className="font-bold text-base">No Saved Dashboards</p>
              <p className="text-xs text-muted-foreground max-w-sm mt-1">
                You haven't compiled any custom dashboards yet. Build charts inside the builder to save them.
              </p>
            </div>
            <button
              onClick={() => router.push("/builder")}
              className="px-4 py-2 rounded-lg bg-primary hover:bg-primary/95 text-white font-bold text-xs shadow-md shadow-primary/10 cursor-pointer"
            >
              Open Builder
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dashboards.map((dash) => (
              <div
                key={dash.id}
                onClick={() => setActiveDashboard(dash)}
                className="glass-panel p-5 rounded-xl glass-card-hover cursor-pointer flex flex-col justify-between gap-4 group"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base text-foreground truncate max-w-[180px] group-hover:text-primary transition-colors">
                      {dash.name}
                    </h3>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 min-h-8">
                    {dash.description || "No description provided."}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-border/80 pt-4 mt-2 text-[10px] text-muted-foreground">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{new Date(dash.created_at).toLocaleDateString()}</span>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <span className="bg-primary/10 text-primary font-bold px-2 py-0.5 rounded">
                      {dash.charts.length} Charts
                    </span>
                    <button
                      onClick={(e) => handleDeleteDashboard(dash.id, e)}
                      className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                      title="Delete Dashboard"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        // ACTIVE DETAIL VIEW
        <div className="flex flex-col gap-6 animate-fadeIn">
          {/* Header */}
          <div className="glass-panel p-5 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setActiveDashboard(null)}
                className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-colors cursor-pointer text-muted-foreground"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div>
                <h2 className="font-extrabold text-xl text-foreground flex items-center gap-2">
                  <FileChartLine className="h-5.5 w-5.5 text-primary" /> {activeDashboard.name}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {activeDashboard.description || "No description loaded."}
                </p>
              </div>
            </div>
            
            <button
              onClick={(e) => {
                handleDeleteDashboard(activeDashboard.id, e);
              }}
              className="px-3.5 py-2 rounded-lg border border-destructive/20 bg-destructive/5 text-destructive hover:bg-destructive/10 hover:border-destructive/30 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" /> Delete Workspace
            </button>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeDashboard.charts.map((chart) => (
              <div 
                key={chart.id} 
                className="glass-panel p-5 rounded-xl flex flex-col gap-4"
              >
                <div>
                  <h3 className="font-bold text-sm text-foreground truncate">{chart.title}</h3>
                  <p className="text-[10px] text-muted-foreground font-semibold uppercase">
                    {chart.chart_type} &bull; X: {chart.x_axis} &bull; Y: {chart.y_axis}
                  </p>
                </div>

                <div className="h-60 w-full">
                  {renderDashboardChart(chart)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
