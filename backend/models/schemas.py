from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime

# Auth Schemas
class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=6)

class UserResponse(BaseModel):
    id: int
    username: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    username: str

# Dataset Schemas
class DatasetResponse(BaseModel):
    id: int
    filename: str
    row_count: int
    col_count: int
    columns_metadata: List[Dict[str, Any]]  # List of parsed metadata dicts
    created_at: datetime

    class Config:
        from_attributes = True

class DatasetPreviewResponse(BaseModel):
    total_count: int
    rows: List[Dict[str, Any]]
    page: int
    page_size: int

# Query Schemas
class FilterSchema(BaseModel):
    column: str
    operator: str  # eq, ne, gt, lt, contains
    value: Any

class QueryRequest(BaseModel):
    x_axis: str
    y_axis: str
    chart_type: str
    filters: Optional[List[FilterSchema]] = None

# Recommendation Schema
class RecommendationResponse(BaseModel):
    recommendations: List[Dict[str, Any]]
    insights: List[Dict[str, Any]]

# Chart Schemas
class ChartCreate(BaseModel):
    title: str
    chart_type: str
    x_axis: str
    y_axis: str
    filters: Optional[List[FilterSchema]] = None
    configurations: Optional[Dict[str, Any]] = None

class ChartResponse(BaseModel):
    id: int
    dashboard_id: int
    title: str
    chart_type: str
    x_axis: str
    y_axis: str
    filters: Optional[List[FilterSchema]] = None
    configurations: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Dashboard Schemas
class DashboardCreate(BaseModel):
    name: str
    description: Optional[str] = None
    layout: List[Dict[str, Any]]  # Responsive grid layout JSON
    charts: List[ChartCreate]

class DashboardResponse(BaseModel):
    id: int
    user_id: int
    name: str
    description: Optional[str] = None
    layout: List[Dict[str, Any]]
    charts: List[ChartResponse]
    created_at: datetime

    class Config:
        from_attributes = True
