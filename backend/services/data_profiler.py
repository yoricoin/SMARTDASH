import os
import json
import pandas as pd
import numpy as np
from typing import Dict, Any, List, Tuple

def load_dataset(file_path: str) -> pd.DataFrame:
    """
    Loads a dataset from the local file system. Supports CSV, XLSX, and JSON.
    """
    _, ext = os.path.splitext(file_path.lower())
    if ext == '.csv':
        # Try reading with utf-8 first, fall back to latin-1
        try:
            return pd.read_csv(file_path)
        except Exception:
            return pd.read_csv(file_path, encoding='latin-1')
    elif ext in ['.xlsx', '.xls']:
        return pd.read_excel(file_path)
    elif ext == '.json':
        try:
            return pd.read_json(file_path)
        except Exception:
            # Try reading line-delimited json
            return pd.read_json(file_path, lines=True)
    else:
        raise ValueError(f"Unsupported file extension: {ext}")

def detect_column_type(series: pd.Series, col_name: str) -> str:
    """
    Intelligently classifies a pandas Series into:
    'datetime', 'id', 'boolean', 'numeric', 'categorical', 'text'
    """
    col_name_lower = col_name.lower()
    
    # 1. Check if column is already a datetime type
    if pd.api.types.is_datetime64_any_dtype(series):
        return 'datetime'
    
    # Check if column name suggests date/time and values can be parsed as dates
    if any(k in col_name_lower for k in ['date', 'time', 'created', 'updated', 'year', 'month', 'day']):
        try:
            # Sample a few non-null elements to check if they look like dates
            sample = series.dropna().head(10)
            if not sample.empty:
                pd.to_datetime(sample, errors='raise')
                return 'datetime'
        except (ValueError, TypeError):
            pass

    # 2. Check for Boolean (only two distinct values, or matches standard bool indicators)
    non_null_values = series.dropna()
    unique_vals = non_null_values.unique()
    
    if len(unique_vals) <= 2:
        # Check if they are boolean-like
        bool_likes = {True, False, 0, 1, '0', '1', 'true', 'false', 'yes', 'no', 'y', 'n', 't', 'f'}
        unique_vals_set = {str(v).lower() for v in unique_vals}
        if unique_vals_set.issubset(bool_likes):
            return 'boolean'

    # 3. Check for Numeric
    if pd.api.types.is_numeric_dtype(series) and not pd.api.types.is_bool_dtype(series):
        # Check if it functions as an ID (integers, highly unique, sequential or high cardinality)
        if pd.api.types.is_integer_dtype(series):
            # Check for ID keywords in name
            if any(k in col_name_lower for k in ['id', 'code', 'pk', 'key', 'index']):
                return 'id'
            # If values are unique and sequential
            if len(unique_vals) == len(series) and series.is_monotonic_increasing:
                return 'id'
        return 'numeric'

    # 4. Check if object/string can be cast to datetime
    if series.dtype == 'object':
        # Try parsing sample to datetime
        sample = series.dropna().head(5)
        if not sample.empty:
            try:
                # If it's mostly numbers, don't parse as date (e.g. zipcodes)
                if not all(isinstance(v, (int, float)) or str(v).isdigit() for v in sample):
                    pd.to_datetime(sample, errors='raise')
                    return 'datetime'
            except (ValueError, TypeError):
                pass

    # 5. Check for Categorical
    # If the number of unique values is small compared to length
    unique_ratio = len(unique_vals) / len(series) if len(series) > 0 else 0
    if len(unique_vals) < 50 and (unique_ratio < 0.15 or len(unique_vals) <= 15):
        return 'categorical'
        
    # Check for general text / descriptive fields
    if series.dtype == 'object' or pd.api.types.is_string_dtype(series):
        return 'text'

    return 'categorical'  # Default fallback

def clean_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    """
    Cleans column names and parses standard values.
    """
    # Standardize column names (strip whitespace)
    df.columns = [str(col).strip() for col in df.columns]
    return df

def analyze_columns(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """
    Generates detailed metadata for each column in the DataFrame.
    """
    metadata = []
    
    for col in df.columns:
        series = df[col]
        col_type = detect_column_type(series, col)
        
        missing_count = int(series.isna().sum())
        missing_pct = float(missing_count / len(df)) if len(df) > 0 else 0.0
        unique_count = int(series.nunique(dropna=True))
        
        # Base metadata
        col_meta = {
            "name": col,
            "type": col_type,
            "pandas_dtype": str(series.dtype),
            "missing_count": missing_count,
            "missing_pct": missing_pct,
            "unique_count": unique_count,
            "stats": {}
        }
        
        # Calculate stats based on type
        if col_type == 'numeric':
            numeric_series = pd.to_numeric(series, errors='coerce').dropna()
            if not numeric_series.empty:
                col_meta["stats"] = {
                    "min": float(numeric_series.min()),
                    "max": float(numeric_series.max()),
                    "mean": float(numeric_series.mean()),
                    "median": float(numeric_series.median()),
                    "std": float(numeric_series.std()),
                    "q1": float(numeric_series.quantile(0.25)),
                    "q3": float(numeric_series.quantile(0.75)),
                }
        elif col_type == 'categorical' or col_type == 'boolean':
            top_vals = series.value_counts(dropna=True).head(5)
            col_meta["stats"] = {
                "top_values": [{"value": str(k), "count": int(v)} for k, v in top_vals.items()]
            }
        elif col_type == 'datetime':
            parsed_dates = pd.to_datetime(series, errors='coerce').dropna()
            if not parsed_dates.empty:
                col_meta["stats"] = {
                    "min": parsed_dates.min().isoformat(),
                    "max": parsed_dates.max().isoformat(),
                }
        
        metadata.append(col_meta)
        
    return metadata

def calculate_correlations(df: pd.DataFrame) -> Dict[str, Dict[str, float]]:
    """
    Computes Pearson correlation for numeric columns.
    """
    # Select numeric columns
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    # Filter out columns that are IDs (which we classify separately, but let's be safe)
    # Let's keep columns with more than 1 unique value
    valid_cols = [c for c in numeric_cols if df[c].nunique() > 1]
    
    if len(valid_cols) < 2:
        return {}
        
    corr_matrix = df[valid_cols].corr(method='pearson')
    
    # Convert NaN to None for JSON compliance
    corr_dict = {}
    for col in corr_matrix.columns:
        corr_dict[col] = {}
        for row in corr_matrix.index:
            val = corr_matrix.loc[row, col]
            corr_dict[col][row] = float(val) if not pd.isna(val) else 0.0
            
    return corr_dict

def detect_outliers(df: pd.DataFrame) -> Dict[str, List[Dict[str, Any]]]:
    """
    Identifies outliers in numeric columns using the IQR (Interquartile Range) method.
    Returns indices and values of detected outliers, limited to first 10 per column.
    """
    outliers_data = {}
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    
    for col in numeric_cols:
        series = df[col].dropna()
        if series.nunique() <= 2:
            continue  # Skip binary/boolean values
            
        q1 = series.quantile(0.25)
        q3 = series.quantile(0.75)
        iqr = q3 - q1
        lower_bound = q1 - 1.5 * iqr
        upper_bound = q3 + 1.5 * iqr
        
        outliers = series[(series < lower_bound) | (series > upper_bound)]
        if not outliers.empty:
            outliers_data[col] = [
                {"row_index": int(idx), "value": float(val)}
                for idx, val in outliers.head(10).items()
            ]
            
    return outliers_data

def get_paginated_preview(df: pd.DataFrame, page: int = 1, page_size: int = 50, 
                          sort_col: str = None, sort_desc: bool = False, 
                          search_query: str = None) -> Tuple[List[Dict[str, Any]], int]:
    """
    Applies search, sort, and pagination on a DataFrame and returns the rows and total count.
    """
    temp_df = df.copy()
    
    # 1. Apply Search Query (search across all text/categorical columns)
    if search_query:
        query_str = str(search_query).lower()
        mask = np.column_stack([
            temp_df[col].astype(str).str.lower().str.contains(query_str, na=False, regex=False)
            for col in temp_df.columns
        ]).any(axis=1)
        temp_df = temp_df[mask]
        
    # 2. Apply Sort Column
    if sort_col and sort_col in temp_df.columns:
        temp_df = temp_df.sort_values(by=sort_col, ascending=not sort_desc)
        
    total_count = len(temp_df)
    
    # 3. Apply Pagination
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    
    # Replace NaN/NaT with None for JSON compliance
    paginated_df = temp_df.iloc[start_idx:end_idx].replace({np.nan: None, pd.NaT: None})
    
    # Return list of dicts
    return paginated_df.to_dict(orient="records"), total_count

def aggregate_data(df: pd.DataFrame, x_col: str, y_col: str, chart_type: str, filters: List[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
    """
    Aggregates dataset based on selected columns and filters for chart display.
    """
    temp_df = df.copy()
    
    # 1. Apply filters
    # filters structure: [{"column": "col_name", "operator": "eq|gt|lt|contains", "value": "val"}]
    if filters:
        for f in filters:
            col = f.get("column")
            op = f.get("operator")
            val = f.get("value")
            
            if col not in temp_df.columns or val is None:
                continue
                
            if op == "eq":
                temp_df = temp_df[temp_df[col].astype(str) == str(val)]
            elif op == "ne":
                temp_df = temp_df[temp_df[col].astype(str) != str(val)]
            elif op == "gt":
                try:
                    temp_df = temp_df[pd.to_numeric(temp_df[col]) > float(val)]
                except ValueError:
                    pass
            elif op == "lt":
                try:
                    temp_df = temp_df[pd.to_numeric(temp_df[col]) < float(val)]
                except ValueError:
                    pass
            elif op == "contains":
                temp_df = temp_df[temp_df[col].astype(str).str.lower().str.contains(str(val).lower(), na=False)]
                
    # 2. Handle simple data aggregation
    if chart_type == "histogram":
        # Histogram: bin the numeric column
        series = pd.to_numeric(temp_df[x_col], errors='coerce').dropna()
        if series.empty:
            return []
        counts, bins = np.histogram(series, bins=10)
        chart_data = []
        for i in range(len(counts)):
            bin_range = f"{bins[i]:.2f} - {bins[i+1]:.2f}"
            chart_data.append({x_col: bin_range, "count": int(counts[i])})
        return chart_data
        
    elif chart_type == "scatter":
        # Scatter: just select the X and Y coordinate pairs, limit to 500 rows for rendering performance
        df_coords = temp_df[[x_col, y_col]].dropna().head(500)
        df_coords = df_coords.replace({np.nan: None})
        return df_coords.to_dict(orient="records")
        
    else:
        # Bar, Line, Pie, Area
        # Group by x_col and aggregate Y (typically sum or mean, default to sum if Y is numeric)
        if pd.api.types.is_numeric_dtype(temp_df[y_col]):
            # If Y is numeric, aggregate with sum
            grouped = temp_df.groupby(x_col)[y_col].sum().reset_index()
        else:
            # If Y is categorical/other, count the frequencies
            grouped = temp_df.groupby(x_col).size().reset_index(name="count")
            y_col = "count"
            
        # Replace NaN with None
        grouped = grouped.replace({np.nan: None})
        
        # If there are too many grouped elements (e.g., > 100) and it's not a date, limit to top 20 or sort
        if len(grouped) > 20 and not pd.api.types.is_datetime64_any_dtype(temp_df[x_col]):
            # Top 20 by value
            grouped = grouped.sort_values(by=y_col, ascending=False).head(20)
            
        return grouped.to_dict(orient="records")
