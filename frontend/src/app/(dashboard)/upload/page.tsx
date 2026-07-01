"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/services/api";
import { 
  Upload, 
  FileText, 
  Trash2, 
  BarChart3, 
  Search, 
  AlertCircle, 
  CheckCircle,
  Database,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Table,
  Info
} from "lucide-react";

interface Dataset {
  id: number;
  filename: str;
  row_count: number;
  col_count: number;
  columns_metadata: any[];
  created_at: string;
}

interface PreviewData {
  total_count: number;
  rows: any[];
  page: number;
  page_size: number;
}

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Datasets state
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loadingDatasets, setLoadingDatasets] = useState(true);
  
  // Upload state
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");

  // Inspect dataset state
  const [inspectingDataset, setInspectingDataset] = useState<Dataset | null>(null);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  
  // Pagination & Sorting & Searching parameters
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDesc, setSortDesc] = useState(false);

  // Fetch datasets
  const fetchDatasets = async () => {
    try {
      setLoadingDatasets(true);
      const data = await api.get<Dataset[]>("/datasets");
      setDatasets(data);
    } catch (err: any) {
      console.error("Error loading datasets:", err);
    } finally {
      setLoadingDatasets(false);
    }
  };

  useEffect(() => {
    fetchDatasets();
  }, []);

  // Fetch preview data when inspection or params change
  useEffect(() => {
    if (!inspectingDataset) return;

    const fetchPreview = async () => {
      setLoadingPreview(true);
      try {
        const params: any = { page, page_size: pageSize };
        if (searchQuery) params.search_query = searchQuery;
        if (sortCol) {
          params.sort_col = sortCol;
          params.sort_desc = sortDesc;
        }
        const data = await api.get<PreviewData>(`/datasets/${inspectingDataset.id}/preview`, { params });
        setPreviewData(data);
      } catch (err: any) {
        console.error("Error loading preview:", err);
      } finally {
        setLoadingPreview(false);
      }
    };

    const timer = setTimeout(() => {
      fetchPreview();
    }, 300); // Debounce typing search

    return () => clearTimeout(timer);
  }, [inspectingDataset, page, searchQuery, sortCol, sortDesc]);

  // Drag and Drop Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      uploadFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file: File) => {
    // Basic frontend validations
    const ext = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    if (![".csv", ".xlsx", ".xls", ".json"].includes(ext)) {
      setUploadError("Invalid file type. Please upload a CSV, Excel (.xlsx), or JSON file.");
      return;
    }

    setUploadError("");
    setUploadSuccess("");
    setUploading(true);
    setUploadProgress(10); // Start progress bar animation

    const formData = new FormData();
    formData.append("file", file);

    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 85) {
          clearInterval(progressInterval);
          return 85;
        }
        return prev + 15;
      });
    }, 200);

    try {
      const res = await api.post<Dataset>("/datasets/upload", formData);
      setUploadProgress(100);
      setUploadSuccess(`Successfully uploaded and parsed "${file.name}"!`);
      clearInterval(progressInterval);
      
      // Update local listing
      fetchDatasets();
      
      // Auto open preview panel
      setInspectingDataset(res);
      setPage(1);
      setSortCol(null);
      setSearchQuery("");
      
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: any) {
      clearInterval(progressInterval);
      setUploadError(err.message || "Failed to upload file. Make sure columns are properly aligned.");
    } finally {
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 500);
    }
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this dataset? This will clear its configs and charts.")) return;

    try {
      await api.delete(`/datasets/${id}`);
      if (inspectingDataset?.id === id) {
        setInspectingDataset(null);
        setPreviewData(null);
      }
      fetchDatasets();
    } catch (err: any) {
      alert("Failed to delete dataset: " + err.message);
    }
  };

  const handleSort = (colName: string) => {
    if (sortCol === colName) {
      setSortDesc(!sortDesc);
    } else {
      setSortCol(colName);
      setSortDesc(false);
    }
    setPage(1);
  };

  const getColTypeColor = (type: string) => {
    switch (type) {
      case "datetime": return "bg-purple-500/10 text-purple-400 border border-purple-500/20";
      case "numeric": return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
      case "categorical": return "bg-blue-500/10 text-blue-400 border border-blue-500/20";
      case "boolean": return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
      case "id": return "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20";
      default: return "bg-sky-500/10 text-sky-400 border border-sky-500/20";
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Title block */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Dataset Hub</h1>
        <p className="text-sm text-muted-foreground">
          Upload and review datasets to build custom visualizations and AI recommendations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Upload Column */}
        <div className="flex flex-col gap-6">
          <div 
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl cursor-pointer text-center transition-all ${
              dragActive 
                ? "border-primary bg-primary/5 scale-[1.01]" 
                : "border-border bg-card hover:bg-secondary/40"
            }`}
          >
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".csv,.xlsx,.xls,.json"
              className="hidden"
            />
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4 pulse-glow">
              <Upload className="h-6 w-6" />
            </div>
            <p className="font-bold text-sm text-foreground mb-1">
              Drag & Drop file here
            </p>
            <p className="text-xs text-muted-foreground mb-3 max-w-[200px]">
              Supports CSV, Excel (.xlsx), or JSON file formats
            </p>
            <span className="px-3 py-1.5 rounded-lg bg-secondary text-[11px] font-semibold hover:bg-secondary/80 transition-colors">
              Browse Files
            </span>
          </div>

          {/* Upload Progress Bar */}
          {uploading && (
            <div className="p-4 rounded-xl border border-border bg-card flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-primary">Uploading and profiling...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-primary to-accent h-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Upload Notifications */}
          {uploadError && (
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="font-medium">{uploadError}</p>
            </div>
          )}
          {uploadSuccess && (
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
              <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="font-medium">{uploadSuccess}</p>
            </div>
          )}
        </div>

        {/* Datasets Listing Column */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="glass-panel rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" /> Your Uploaded Datasets
              </h2>
              <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full">
                {datasets.length} Active
              </span>
            </div>

            {loadingDatasets ? (
              <div className="p-12 text-center text-muted-foreground text-xs animate-pulse">
                Loading datasets from secure vault...
              </div>
            ) : datasets.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center gap-2">
                <FileText className="h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm font-semibold text-muted-foreground">No datasets uploaded yet</p>
                <p className="text-xs text-muted-foreground/60 max-w-[250px]">
                  Drag and drop a CSV or Excel sheet on the left to begin analyzing.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {datasets.map((dataset) => {
                  const isInspecting = inspectingDataset?.id === dataset.id;
                  return (
                    <div 
                      key={dataset.id}
                      onClick={() => {
                        setInspectingDataset(dataset);
                        setPage(1);
                        setSortCol(null);
                        setSearchQuery("");
                      }}
                      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 cursor-pointer transition-colors ${
                        isInspecting ? "bg-secondary/40" : "hover:bg-secondary/20"
                      }`}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="h-9 w-9 rounded-lg bg-secondary flex items-center justify-center shrink-0 text-muted-foreground border border-border">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="overflow-hidden">
                          <p className="font-semibold text-sm truncate max-w-[180px] sm:max-w-xs">{dataset.filename}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {dataset.row_count.toLocaleString()} rows &bull; {dataset.col_count} columns
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-3 sm:mt-0 self-end sm:self-auto">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/builder?dataset_id=${dataset.id}`);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary/95 text-white text-xs font-semibold shadow shadow-primary/20 cursor-pointer"
                        >
                          <BarChart3 className="h-3.5 w-3.5" /> Visualize
                        </button>
                        <button
                          onClick={(e) => handleDelete(dataset.id, e)}
                          className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors border border-transparent hover:border-destructive/10 cursor-pointer"
                          title="Delete Dataset"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dataset Preview & Inspector Panel */}
      {inspectingDataset && (
        <div className="glass-panel rounded-xl overflow-hidden mt-6 animate-fadeIn">
          {/* Metadata profiles */}
          <div className="p-6 border-b border-border bg-secondary/15 flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="font-extrabold text-lg flex items-center gap-2">
                  <Table className="h-5 w-5 text-primary" /> Profile inspector: {inspectingDataset.filename}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Review detected columns types, properties, and sorting behaviors below.
                </p>
              </div>
              <button 
                onClick={() => router.push(`/builder?dataset_id=${inspectingDataset.id}`)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-primary to-accent hover:from-primary/95 text-white text-xs font-bold shadow pulse-glow cursor-pointer"
              >
                <TrendingUp className="h-4 w-4" /> Get AI Insights & Build Charts
              </button>
            </div>

            {/* Column Tags Row */}
            <div className="flex flex-wrap gap-2 mt-2">
              {inspectingDataset.columns_metadata?.map((col) => (
                <div 
                  key={col.name} 
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${getColTypeColor(col.type)}`}
                  title={`Pandas type: ${col.pandas_dtype}\nMissing: ${col.missing_count} (${(col.missing_pct*100).toFixed(1)}%)\nUnique: ${col.unique_count}`}
                >
                  <span className="font-semibold text-foreground">{col.name}</span>
                  <span className="text-[10px] uppercase opacity-75 font-bold tracking-wider">{col.type}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Grid filter & Search toolbar */}
          <div className="p-4 border-b border-border flex flex-col sm:flex-row items-center justify-between gap-4 bg-secondary/5">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search values..."
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-card/60 text-xs focus:outline-none focus:ring-1 focus:ring-primary placeholder-muted-foreground text-foreground"
              />
            </div>
            
            <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
              <Info className="h-4 w-4 text-primary" />
              <span>Click column header to sort values. Limit is {previewData?.total_count.toLocaleString() || 0} rows.</span>
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto max-h-96">
            <table className="w-full border-collapse text-left text-xs text-foreground">
              <thead className="sticky top-0 bg-background border-b border-border font-bold">
                <tr>
                  {inspectingDataset.columns_metadata?.map((col) => {
                    const isSorted = sortCol === col.name;
                    return (
                      <th 
                        key={col.name} 
                        onClick={() => handleSort(col.name)}
                        className="p-3 font-semibold cursor-pointer hover:bg-secondary/40 transition-colors select-none whitespace-nowrap"
                      >
                        <div className="flex items-center gap-2">
                          <span>{col.name}</span>
                          <ArrowUpDown className={`h-3 w-3 ${isSorted ? "text-primary font-bold" : "text-muted-foreground/45"}`} />
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loadingPreview ? (
                  <tr>
                    <td colSpan={inspectingDataset.columns_metadata?.length} className="p-8 text-center text-muted-foreground animate-pulse">
                      Updating records view...
                    </td>
                  </tr>
                ) : !previewData || previewData.rows.length === 0 ? (
                  <tr>
                    <td colSpan={inspectingDataset.columns_metadata?.length} className="p-8 text-center text-muted-foreground font-semibold">
                      No matching records found.
                    </td>
                  </tr>
                ) : (
                  previewData.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-secondary/15 transition-colors">
                      {inspectingDataset.columns_metadata?.map((col) => (
                        <td key={col.name} className="p-3 font-mono truncate max-w-[150px]">
                          {row[col.name] !== null && row[col.name] !== undefined ? String(row[col.name]) : <span className="text-destructive font-semibold">NaN</span>}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {previewData && previewData.total_count > 0 && (
            <div className="p-4 border-t border-border flex items-center justify-between bg-secondary/5 text-xs">
              <span className="text-muted-foreground">
                Showing rows {((page - 1) * pageSize + 1).toLocaleString()} to {Math.min(page * pageSize, previewData.total_count).toLocaleString()} of {previewData.total_count.toLocaleString()}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-semibold px-2">Page {page}</span>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={page * pageSize >= previewData.total_count}
                  className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
