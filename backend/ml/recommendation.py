import pandas as pd
import numpy as np
from typing import List, Dict, Any
from sklearn.linear_model import LinearRegression

def get_recommendations(df: pd.DataFrame, columns_metadata: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Analyzes columns and values to generate smart visualization recommendations,
    detect trends, spot anomalies, and compile high-level insights.
    """
    recommendations = []
    insights = []
    
    # Extract columns by type
    date_cols = [c["name"] for c in columns_metadata if c["type"] == "datetime"]
    numeric_cols = [c["name"] for c in columns_metadata if c["type"] == "numeric"]
    category_cols = [c["name"] for c in columns_metadata if c["type"] == "categorical"]
    boolean_cols = [c["name"] for c in columns_metadata if c["type"] == "boolean"]
    
    # 1. Visualization Recommendations
    
    # Recommendation A: Temporal trends if we have date + numeric columns
    if date_cols and numeric_cols:
        primary_date = date_cols[0]
        # Sort numeric columns by standard deviation or just recommend the first 2
        for num_col in numeric_cols[:2]:
            recommendations.append({
                "chart_type": "line",
                "x_axis": primary_date,
                "y_axis": num_col,
                "title": f"{num_col} Trend Over Time",
                "reason": f"Detected temporal field '{primary_date}' and numeric field '{num_col}'. A line chart is perfect for showing trends over time."
            })
            recommendations.append({
                "chart_type": "area",
                "x_axis": primary_date,
                "y_axis": num_col,
                "title": f"Cumulative {num_col} Over Time",
                "reason": f"An area chart highlights the volume and growth of '{num_col}' across dates."
            })
            
    # Recommendation B: Categorical breakdowns
    if category_cols and numeric_cols:
        for cat_col in category_cols[:2]:
            for num_col in numeric_cols[:1]:
                # If unique values are relatively small, pie chart is good. Otherwise bar chart.
                num_uniques = df[cat_col].nunique()
                if 2 <= num_uniques <= 6:
                    recommendations.append({
                        "chart_type": "pie",
                        "x_axis": cat_col,
                        "y_axis": num_col,
                        "title": f"Distribution of {num_col} by {cat_col}",
                        "reason": f"Field '{cat_col}' has {num_uniques} unique categories. A pie chart is excellent for visualizing parts-of-a-whole."
                    })
                recommendations.append({
                    "chart_type": "bar",
                    "x_axis": cat_col,
                    "y_axis": num_col,
                    "title": f"{num_col} by {cat_col}",
                    "reason": f"Allows comparing the magnitude of '{num_col}' across different '{cat_col}' categories."
                })
                
    # Recommendation C: Scatter plots for correlated variables
    if len(numeric_cols) >= 2:
        # Calculate correlations
        numeric_df = df[numeric_cols].dropna()
        if len(numeric_df) > 5:
            corr = numeric_df.corr(method="pearson")
            highly_correlated_pairs = []
            
            for i in range(len(numeric_cols)):
                for j in range(i + 1, len(numeric_cols)):
                    c1, c2 = numeric_cols[i], numeric_cols[j]
                    val = corr.loc[c1, c2]
                    if not pd.isna(val) and abs(val) > 0.4:
                        highly_correlated_pairs.append((c1, c2, val))
            
            # Sort by strength of correlation
            highly_correlated_pairs.sort(key=lambda x: abs(x[2]), reverse=True)
            for c1, c2, val in highly_correlated_pairs[:2]:
                direction = "positive" if val > 0 else "negative"
                recommendations.append({
                    "chart_type": "scatter",
                    "x_axis": c1,
                    "y_axis": c2,
                    "title": f"Relationship: {c1} vs {c2}",
                    "reason": f"Detected a strong {direction} correlation ({val:.2f}) between '{c1}' and '{c2}'. A scatter plot is recommended to observe this relationship."
                })
                
    # Recommendation D: Single numeric distribution (Histogram)
    if numeric_cols:
        for num_col in numeric_cols[:1]:
            recommendations.append({
                "chart_type": "histogram",
                "x_axis": num_col,
                "y_axis": num_col,
                "title": f"Distribution of {num_col}",
                "reason": f"A histogram visualizes the distribution and frequency of numerical data in '{num_col}'."
            })
            
    # Default fallback if no specific matches found
    if not recommendations and columns_metadata:
        # Just grab first two columns
        x = columns_metadata[0]["name"]
        y = columns_metadata[1]["name"] if len(columns_metadata) > 1 else x
        recommendations.append({
            "chart_type": "bar",
            "x_axis": x,
            "y_axis": y,
            "title": f"Overview of {x}",
            "reason": "Default overview visualization for the dataset."
        })

    # 2. Automated Insights & Trends
    
    # Insight A: Missing values warnings
    for col in columns_metadata:
        if col["missing_pct"] > 0.05:
            pct = col["missing_pct"] * 100
            insights.append({
                "type": "warning",
                "field": col["name"],
                "message": f"Column '{col['name']}' has {col['missing_count']} missing values ({pct:.1f}%). Consider cleaning or filtering prior to modeling."
            })
            
    # Insight B: Highest contributing categories
    for cat_col in category_cols[:2]:
        val_counts = df[cat_col].value_counts(dropna=True)
        if not val_counts.empty:
            top_val = val_counts.index[0]
            top_count = val_counts.iloc[0]
            pct = (top_count / len(df)) * 100
            insights.append({
                "type": "info",
                "field": cat_col,
                "message": f"'{top_val}' is the most common value in '{cat_col}', appearing in {top_count} rows ({pct:.1f}% of all data)."
            })
            
    # Insight C: Linear trends over dates
    if date_cols and numeric_cols:
        for num_col in numeric_cols[:2]:
            temp_df = df[[date_cols[0], num_col]].dropna()
            if len(temp_df) > 10:
                try:
                    # Convert date to numeric index for regression
                    temp_df["date_parsed"] = pd.to_datetime(temp_df[date_cols[0]], errors="coerce")
                    temp_df = temp_df.dropna()
                    if len(temp_df) > 10:
                        temp_df = temp_df.sort_values("date_parsed")
                        # ordinal format
                        X = temp_df["date_parsed"].apply(lambda d: d.toordinal()).values.reshape(-1, 1)
                        y = temp_df[num_col].values
                        
                        reg = LinearRegression().fit(X, y)
                        slope = reg.coef_[0]
                        r2 = reg.score(X, y)
                        
                        if r2 > 0.1:  # Simple threshold for descriptive trend strength
                            trend_dir = "increasing" if slope > 0 else "decreasing"
                            insights.append({
                                "type": "trend",
                                "field": num_col,
                                "message": f"'{num_col}' shows an overall {trend_dir} trend over time (R² score = {r2:.2f})."
                            })
                except Exception:
                    pass
                    
    # Insight D: Outliers alert
    for col in columns_metadata:
        if col["type"] == "numeric":
            series = df[col["name"]].dropna()
            if series.nunique() > 2:
                q1 = series.quantile(0.25)
                q3 = series.quantile(0.75)
                iqr = q3 - q1
                lower = q1 - 1.5 * iqr
                upper = q3 + 1.5 * iqr
                outliers = series[(series < lower) | (series > upper)]
                if len(outliers) > 0:
                    insights.append({
                        "type": "outlier",
                        "field": col["name"],
                        "message": f"Detected {len(outliers)} potential outliers in '{col['name']}'. Highest value is {series.max()}, lowest is {series.min()}."
                    })
                    
    return {
        "recommendations": recommendations,
        "insights": insights
    }
