"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/services/api";
import { 
  BarChart3, 
  Sparkles, 
  Trash2, 
  Plus, 
  Save, 
  AlertTriangle, 
  Check, 
  X, 
  TrendingUp, 
  AlertCircle,
  FolderPlus,
  Play,
  RotateCcw,
  Sliders,
  ChevronDown
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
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

interface Dataset {
  id: number;
  filename: string;
  row_count: number;
  col_count: number;
  columns_metadata: any[];
}

interface AIRecommendation {
  chart_type: string;
  x_axis: string;
  y_axis: string;
  title: string;
  reason: string;
}

interface AIInsight {
  type: string;
  field: string;
  message: string;
}

interface Filter {
  column: string;
  operator: string;
  value: string;
}

interface VisualChart {
  id_temp: string;
  title: string;
  chart_type: string;
  x_axis: string;
  y_axis: string;
  filters: Filter[];
  data: any[];
  configurations: any;
}

export default function BuilderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlDatasetId = searchParams.get("dataset_id");

  // Selection states
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>("");
  const [currentDataset, setCurrentDataset] = useState<Dataset | null>(null);

  // Recommendations and stats
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [loadingAI, setLoadingAI] = useState(false);

  // Active chart editor form state
  const [chartTitle, setChartTitle] = useState("");
  const [chartType, setChartType] = useState("bar");
  const [xAxisCol, setXAxisCol] = useState("");
  const [yAxisCol, setYAxisCol] = useState("");
  
  // Filter form state
  const [filters, setFilters] = useState<Filter[]>([]);
  const [filterCol, setFilterCol] = useState("");
  const [filterOp, setFilterOp] = useState("eq");
  const [filterVal, setFilterVal] = useState("");

  // Validation state
  const [validationError, setValidationError] = useState("");
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [queryingData, setQueryingData] = useState(false);

  // Dashboard structure
  const [dashboardName, setDashboardName] = useState("");
  const [dashboardDesc, setDashboardDesc] = useState("");
  const [addedCharts, setAddedCharts] = useState<VisualChart[]>([]);
  const [savingDashboard, setSavingDashboard] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");

  // Themes / Colors for charts (curated premium palette)
  const CHART_COLORS = ["#6366f1", "#14b8a6", "#a855f7", "#f43f5e", "#0ea5e9", "#10b981", "#f59e0b"];

  // 1. Initial Load: Fetch list of datasets
  useEffect(() => {
    const fetchDatasetsList = async () => {
      try {
        const data = await api.get<Dataset[]>("/datasets");
        setDatasets(data);
        
        // If query param matches a dataset, select it
        if (urlDatasetId && data.some(d => String(d.id) === urlDatasetId)) {
          setSelectedDatasetId(urlDatasetId);
        } else if (data.length > 0) {
          setSelectedDatasetId(String(data[0].id));
        }
      } catch (err) {
        console.error("Failed to load datasets:", err);
      }
    };
    fetchDatasetsList();
  }, [urlDatasetId]);

  // 2. Fetch dataset metadata and trigger AI Recommendations
  useEffect(() => {
    if (!selectedDatasetId) {
      setCurrentDataset(null);
      setRecommendations([]);
      setInsights([]);
      return;
    }

    const loadDatasetDetails = async () => {
      setLoadingAI(true);
      try {
        const dataset = await api.get<Dataset>(`/datasets/${selectedDatasetId}`);
        setCurrentDataset(dataset);
        
        // Load AI suggestions
        const aiData = await api.get<any>(`/datasets/${selectedDatasetId}/recommend`);
        setRecommendations(aiData.recommendations || []);
        setInsights(aiData.insights || []);

        // Default the builder inputs if columns are present
        if (dataset.columns_metadata && dataset.columns_metadata.length > 0) {
          const cols = dataset.columns_metadata;
          const firstCat = cols.find(c => c.type === "categorical" || c.type === "datetime")?.name || cols[0].name;
          const firstNum = cols.find(c => c.type === "numeric")?.name || cols[0].name;
          
          setXAxisCol(firstCat);
          setYAxisCol(firstNum);
          setChartTitle(`${firstNum} by ${firstCat}`);
        }
      } catch (err) {
        console.error("Failed to load dataset details:", err);
      } finally {
        setLoadingAI(false);
      }
    };

    loadDatasetDetails();
    // Reset workspace when switching datasets
    setAddedCharts([]);
    setFilters([]);
    setPreviewData([]);
  }, [selectedDatasetId]);

  // 3. Validation Engine
  useEffect(() => {
    if (!currentDataset || !xAxisCol || !yAxisCol) {
      setValidationError("");
      return;
    }

    const cols = currentDataset.columns_metadata;
    const xType = cols.find(c => c.name === xAxisCol)?.type;
    const yType = cols.find(c => c.name === yAxisCol)?.type;

    let error = "";
    if (chartType === "line") {
      if (xType !== "datetime" && xType !== "numeric") {
        error = "Line charts require a date/time or ordered numeric X-axis for chronological representation.";
      }
      if (yType !== "numeric") {
        error = "Line charts require a numeric Y-axis to plot magnitude.";
      }
    } else if (chartType === "area") {
      if (xType !== "datetime" && xType !== "numeric") {
        error = "Area charts require a date/time or numeric X-axis to display volumetric changes.";
      }
      if (yType !== "numeric") {
        error = "Area charts require a numeric Y-axis.";
      }
    } else if (chartType === "pie") {
      if (xType !== "categorical" && xType !== "boolean" && xType !== "id") {
        error = "Pie charts require a categorical, boolean, or ID X-axis to group slices.";
      }
      if (yType !== "numeric") {
        error = "Pie charts require a numeric Y-axis to map proportions.";
      }
    } else if (chartType === "scatter") {
      if (xType !== "numeric" || yType !== "numeric") {
        error = "Scatter plots require both X-axis and Y-axis to be numerical fields.";
      }
    } else if (chartType === "bar") {
      if (yType !== "numeric") {
        error = "Bar charts require a numeric Y-axis to display magnitude.";
      }
    } else if (chartType === "histogram") {
      if (xType !== "numeric") {
        error = "Histograms require a numerical field for bin partition ranges.";
      }
    }

    setValidationError(error);
  }, [chartType, xAxisCol, yAxisCol, currentDataset]);

  // Apply filter locally
  const addFilter = () => {
    if (!filterCol || !filterVal) return;
    setFilters([...filters, { column: filterCol, operator: filterOp, value: filterVal }]);
    setFilterVal("");
  };

  const removeFilter = (index: number) => {
    setFilters(filters.filter((_, idx) => idx !== index));
  };

  // Run preview query
  const queryChartData = async () => {
    if (!selectedDatasetId || !xAxisCol || !yAxisCol || validationError) return;
    setQueryingData(true);
    try {
      const payload = {
        x_axis: xAxisCol,
        y_axis: yAxisCol,
        chart_type: chartType,
        filters: filters.map(f => ({ column: f.column, operator: f.operator, value: f.value }))
      };
      const res = await api.post<any[]>(`/datasets/${selectedDatasetId}/query`, payload);
      setPreviewData(res);
    } catch (err) {
      console.error("Error querying chart data:", err);
    } finally {
      setQueryingData(false);
    }
  };

  // Trigger query automatically when key parameters change
  useEffect(() => {
    if (!validationError && xAxisCol && yAxisCol) {
      queryChartData();
    }
  }, [xAxisCol, yAxisCol, chartType, filters, validationError]);

  // Apply AI Recommendation directly to current editor state
  const handleApplyRecommendation = (rec: AIRecommendation) => {
    setChartType(rec.chart_type);
    setXAxisCol(rec.x_axis);
    setYAxisCol(rec.y_axis);
    setChartTitle(rec.title);
  };

  // Add compiled chart to dashboard layout
  const addChartToDashboard = () => {
    if (!xAxisCol || !yAxisCol || validationError || previewData.length === 0) return;
    
    const newChart: VisualChart = {
      id_temp: `temp_${Date.now()}`,
      title: chartTitle || `${yAxisCol} by ${xAxisCol}`,
      chart_type: chartType,
      x_axis: xAxisCol,
      y_axis: yAxisCol,
      filters: [...filters],
      data: [...previewData],
      configurations: {
        theme_index: addedCharts.length % CHART_COLORS.length
      }
    };

    setAddedCharts([...addedCharts, newChart]);
    
    // Reset editor inputs for next chart
    setChartTitle("");
    setFilters([]);
  };

  const removeAddedChart = (id: string) => {
    setAddedCharts(addedCharts.filter(c => c.id_temp !== id));
  };

  // Save Dashboard to Database
  const saveDashboard = async () => {
    if (!dashboardName) {
      alert("Please provide a name for your dashboard.");
      return;
    }
    if (addedCharts.length === 0) {
      alert("Please add at least one chart to your dashboard layout.");
      return;
    }

    setSavingDashboard(true);
    setSaveSuccess("");

    try {
      // Build layout items: simple Grid coords
      const layout = addedCharts.map((c, index) => ({
        i: c.id_temp,
        x: (index % 2) * 6,
        y: Math.floor(index / 2) * 4,
        w: 6,
        h: 4
      }));

      const payload = {
        name: dashboardName,
        description: dashboardDesc,
        layout,
        charts: addedCharts.map(c => ({
          title: c.title,
          chart_type: c.chart_type,
          x_axis: c.x_axis,
          y_axis: c.y_axis,
          filters: c.filters,
          configurations: {
            ...c.configurations,
            dataset_id: selectedDatasetId
          }
        }))
      };

      await api.post("/dashboards", payload);
      setSaveSuccess("Dashboard successfully saved! Redirecting...");
      setTimeout(() => {
        router.push("/saved");
      }, 1500);
    } catch (err: any) {
      alert("Failed to save dashboard: " + err.message);
    } finally {
      setSavingDashboard(false);
    }
  };

  // Dynamic Recharts Renderer
  const renderChart = (type: string, data: any[], xCol: string, yCol: string, color = "#8b5cf6") => {
    if (!data || data.length === 0) {
      return (
        <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
          No preview records fetched.
        </div>
      );
    }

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
      fill: "rgba(148, 163, 184, 0.55)", // Slate 400
      fontFamily: "var(--font-geist-sans)"
    };

    switch (type) {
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
        const gradId = `areaGlow_${xCol}_${yCol}`.replace(/[^a-zA-Z0-9]/g, "");
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.25}/>
                  <stop offset="95%" stopColor={color} stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="rgba(99, 102, 241, 0.05)" />
              <XAxis dataKey={xCol} axisLine={false} tickLine={false} tick={axisStyle} />
              <YAxis axisLine={false} tickLine={false} tick={axisStyle} />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: "rgba(99, 102, 241, 0.15)" }} />
              <Area type="monotone" dataKey={yCol} stroke={color} fillOpacity={1} fill={`url(#${gradId})`} strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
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
    <div className="flex flex-col gap-6 w-full pb-12">
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Interactive Builder</h1>
          <p className="text-sm text-muted-foreground">
            Configure datasets, apply filter logic, consult AI recommendations, and stack custom charts.
          </p>
        </div>
        
        {/* Dataset selection */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Active Dataset:</span>
          <div className="relative">
            <select
              value={selectedDatasetId}
              onChange={(e) => setSelectedDatasetId(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 rounded-lg border border-border bg-card text-xs focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer text-foreground font-semibold"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>{d.filename}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
        {/* Left column: Builder Controls & Filters */}
        <div className="xl:col-span-1 flex flex-col gap-6">
          <div className="glass-panel rounded-xl p-5 flex flex-col gap-4">
            <h2 className="font-bold text-sm flex items-center gap-2 border-b border-border pb-3">
              <Sliders className="h-4 w-4 text-primary" /> Chart Settings
            </h2>

            {/* Title input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-muted-foreground">Chart Title</label>
              <input
                type="text"
                value={chartTitle}
                onChange={(e) => setChartTitle(e.target.value)}
                placeholder="e.g. Sales Performance"
                className="px-3 py-2 rounded-lg border border-border bg-secondary/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary placeholder-muted-foreground text-foreground"
              />
            </div>

            {/* Type selector */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-muted-foreground">Chart Type</label>
              <select
                value={chartType}
                onChange={(e) => setChartType(e.target.value)}
                className="px-3 py-2 rounded-lg border border-border bg-secondary/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground cursor-pointer"
              >
                <option value="bar">Bar Chart</option>
                <option value="line">Line Chart</option>
                <option value="area">Area Chart</option>
                <option value="pie">Pie Chart</option>
                <option value="scatter">Scatter Plot</option>
                <option value="histogram">Histogram</option>
              </select>
            </div>

            {/* X Axis */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-muted-foreground">X Axis Column</label>
              <select
                value={xAxisCol}
                onChange={(e) => setXAxisCol(e.target.value)}
                className="px-3 py-2 rounded-lg border border-border bg-secondary/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground cursor-pointer"
              >
                <option value="">Select column...</option>
                {currentDataset?.columns_metadata?.map((col) => (
                  <option key={col.name} value={col.name}>{col.name} ({col.type})</option>
                ))}
              </select>
            </div>

            {/* Y Axis (disabled for histogram) */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Y Axis Column {chartType === "histogram" && "(Counts frequency)"}
              </label>
              <select
                value={yAxisCol}
                onChange={(e) => setYAxisCol(e.target.value)}
                disabled={chartType === "histogram"}
                className="px-3 py-2 rounded-lg border border-border bg-secondary/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground cursor-pointer disabled:opacity-40"
              >
                <option value="">Select column...</option>
                {currentDataset?.columns_metadata?.map((col) => (
                  <option key={col.name} value={col.name}>{col.name} ({col.type})</option>
                ))}
              </select>
            </div>

            {/* Add Filters drawer */}
            <div className="border-t border-border pt-4 mt-2 flex flex-col gap-3">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide">Data Filter Panel</span>
              
              <div className="flex gap-2">
                <select
                  value={filterCol}
                  onChange={(e) => setFilterCol(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-secondary/50 text-[10px] text-foreground focus:outline-none cursor-pointer"
                >
                  <option value="">Select column...</option>
                  {currentDataset?.columns_metadata?.map((col) => (
                    <option key={col.name} value={col.name}>{col.name}</option>
                  ))}
                </select>

                <select
                  value={filterOp}
                  onChange={(e) => setFilterOp(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-border bg-secondary/50 text-[10px] text-foreground focus:outline-none cursor-pointer"
                >
                  <option value="eq">==</option>
                  <option value="ne">!=</option>
                  <option value="gt">&gt;</option>
                  <option value="lt">&lt;</option>
                  <option value="contains">contains</option>
                </select>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={filterVal}
                  onChange={(e) => setFilterVal(e.target.value)}
                  placeholder="Filter value..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-secondary/50 text-[10px] text-foreground placeholder-muted-foreground focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addFilter}
                  className="px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primary/95 text-white text-[10px] font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>

              {/* Active filters list */}
              {filters.length > 0 && (
                <div className="flex flex-col gap-1.5 mt-2 max-h-24 overflow-y-auto">
                  {filters.map((f, idx) => (
                    <div key={idx} className="flex items-center justify-between p-1.5 rounded bg-secondary/70 border border-border text-[9px] text-foreground font-mono">
                      <span>{f.column} {f.operator} "{f.value}"</span>
                      <button onClick={() => removeFilter(idx)} className="text-muted-foreground hover:text-destructive">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Validation alert */}
            {validationError && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-[10px] flex gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="font-semibold leading-normal">{validationError}</p>
              </div>
            )}

            {/* Add to dashboard trigger */}
            <button
              onClick={addChartToDashboard}
              disabled={!!validationError || !xAxisCol || !yAxisCol || previewData.length === 0}
              className="w-full mt-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow shadow-primary/20 cursor-pointer disabled:opacity-40 disabled:hover:bg-primary"
            >
              <Plus className="h-4 w-4" /> Add Chart to Layout
            </button>
          </div>
        </div>

        {/* Center column: Live Preview Canvas */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          <div className="glass-panel rounded-xl p-5 flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" /> Live Chart Preview
              </h2>
              {queryingData && (
                <span className="text-[10px] text-primary animate-pulse font-semibold">Updating rendering metrics...</span>
              )}
            </div>

            {/* Dynamic Rendering Frame */}
            <div className="h-80 w-full flex items-center justify-center">
              {validationError ? (
                <div className="text-center p-6 text-muted-foreground text-xs flex flex-col items-center gap-2">
                  <AlertTriangle className="h-8 w-8 text-amber-500" />
                  <p className="font-bold">Incompatible Column Selections</p>
                  <p className="max-w-xs">{validationError}</p>
                </div>
              ) : previewData.length === 0 ? (
                <div className="text-center p-6 text-muted-foreground text-xs flex flex-col items-center gap-2">
                  <Play className="h-8 w-8 text-primary" />
                  <p className="font-bold">Awaiting Inputs</p>
                  <p>Choose X-axis and Y-axis columns to preview interactive chart.</p>
                </div>
              ) : (
                renderChart(chartType, previewData, xAxisCol, yAxisCol)
              )}
            </div>

            <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-2">
              <span>Chart updates in real-time when inputs are changed.</span>
              <button 
                onClick={queryChartData}
                className="flex items-center gap-1 hover:text-foreground hover:underline"
              >
                <RotateCcw className="h-3 w-3" /> Force reload
              </button>
            </div>
          </div>
        </div>

        {/* Right column: AI recommendations & Data Profiler Insights */}
        <div className="xl:col-span-1 flex flex-col gap-6">
          <div className="glass-panel rounded-xl p-5 flex flex-col gap-4 max-h-[460px] overflow-y-auto">
            <h2 className="font-bold text-sm flex items-center gap-2 border-b border-border pb-3">
              <Sparkles className="h-4 w-4 text-accent" /> AI Visual Recommendations
            </h2>

            {loadingAI ? (
              <div className="py-12 text-center text-xs text-muted-foreground animate-pulse">
                Analyzing dataset columns and profiling correlations...
              </div>
            ) : recommendations.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">No suggestions found.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {recommendations.map((rec, idx) => (
                  <div 
                    key={idx}
                    onClick={() => handleApplyRecommendation(rec)}
                    className="p-3 rounded-lg border border-border/80 bg-secondary/20 hover:border-primary/40 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 group"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">{rec.title}</span>
                      <span className="bg-primary/10 text-primary text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase">{rec.chart_type}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-normal">{rec.reason}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Insights alerts */}
            {insights.length > 0 && (
              <div className="border-t border-border pt-4 mt-2 flex flex-col gap-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Mathematical Insights</span>
                {insights.map((ins, idx) => (
                  <div 
                    key={idx} 
                    className={`p-2.5 rounded-lg text-[10px] leading-relaxed flex gap-2 ${
                      ins.type === "warning" || ins.type === "outlier"
                        ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        : "bg-primary/10 text-primary border border-primary/20"
                    }`}
                  >
                    <TrendingUp className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{ins.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Added Charts Section (Compile Dashboard) */}
      {addedCharts.length > 0 && (
        <div className="glass-panel rounded-xl p-6 flex flex-col gap-6 mt-6 animate-fadeIn">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-border pb-4 gap-4">
            <div>
              <h2 className="font-extrabold text-xl flex items-center gap-2">
                <FolderPlus className="h-5.5 w-5.5 text-primary" /> Active Dashboard layout
              </h2>
              <p className="text-xs text-muted-foreground">
                Stack, configure, and save the following active visualization widgets.
              </p>
            </div>
            
            {/* Dashboard metadata inputs */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <input
                type="text"
                value={dashboardName}
                onChange={(e) => setDashboardName(e.target.value)}
                placeholder="Dashboard name..."
                required
                className="px-3 py-2 rounded-lg border border-border bg-card text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground w-full sm:w-48 placeholder-muted-foreground font-semibold"
              />
              <input
                type="text"
                value={dashboardDesc}
                onChange={(e) => setDashboardDesc(e.target.value)}
                placeholder="Short description..."
                className="px-3 py-2 rounded-lg border border-border bg-card text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground w-full sm:w-60 placeholder-muted-foreground"
              />
              <button
                onClick={saveDashboard}
                disabled={savingDashboard || !dashboardName}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-primary to-accent hover:from-primary/95 text-white text-xs font-bold flex items-center gap-1.5 shadow pulse-glow cursor-pointer disabled:opacity-40"
              >
                <Save className="h-4 w-4" /> {savingDashboard ? "Saving..." : "Save Dashboard"}
              </button>
            </div>
          </div>

          {/* Saved notification details */}
          {saveSuccess && (
            <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
              {saveSuccess}
            </div>
          )}

          {/* Grid stack representing the dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {addedCharts.map((chart) => (
              <div 
                key={chart.id_temp} 
                className="p-5 rounded-xl border border-border bg-card/40 flex flex-col gap-4 relative group"
              >
                {/* Remove button */}
                <button
                  onClick={() => removeAddedChart(chart.id_temp)}
                  className="absolute top-3 right-3 p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                  title="Remove Chart"
                >
                  <Trash2 className="h-4 w-4" />
                </button>

                <div>
                  <h3 className="font-bold text-sm text-foreground pr-8 truncate">{chart.title}</h3>
                  <p className="text-[10px] text-muted-foreground font-semibold">
                    {chart.chart_type.toUpperCase()} &bull; X: {chart.x_axis} &bull; Y: {chart.y_axis}
                  </p>
                </div>

                <div className="h-60 w-full">
                  {renderChart(
                    chart.chart_type, 
                    chart.data, 
                    chart.x_axis, 
                    chart.y_axis,
                    CHART_COLORS[chart.configurations.theme_index]
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
