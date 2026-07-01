import os
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status, Query
from sqlalchemy.orm import Session

from backend.database.connection import get_db
from backend.models.models import Dataset, User
from backend.models.schemas import DatasetResponse, DatasetPreviewResponse, QueryRequest, RecommendationResponse
from backend.services.auth import get_current_user
from backend.config import settings
from backend.services.data_profiler import (
    load_dataset,
    clean_dataframe,
    analyze_columns,
    get_paginated_preview,
    aggregate_data,
    calculate_correlations,
    detect_outliers
)
from backend.ml.recommendation import get_recommendations

router = APIRouter(prefix="/datasets", tags=["Datasets"])

@router.post("/upload", response_model=DatasetResponse, status_code=status.HTTP_201_CREATED)
async def upload_dataset(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Validate file extension
    filename = file.filename
    _, ext = os.path.splitext(filename.lower())
    if ext not in [".csv", ".xlsx", ".xls", ".json"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload CSV, Excel, or JSON."
        )

    # 2. Secure and save file
    user_dir = os.path.join(settings.UPLOAD_DIR, str(current_user.id))
    os.makedirs(user_dir, exist_ok=True)
    
    # Avoid collision using a timestamped or unique file name
    import time
    timestamp = int(time.time())
    safe_filename = f"{timestamp}_{filename}"
    file_path = os.path.join(user_dir, safe_filename)
    
    with open(file_path, "wb") as buffer:
        content = await file.read()
        buffer.write(content)

    # 3. Parse and profile dataset
    try:
        df = load_dataset(file_path)
        df = clean_dataframe(df)
        
        row_count = len(df)
        col_count = len(df.columns)
        
        columns_meta = analyze_columns(df)
        
    except Exception as e:
        # Cleanup uploaded file if parsing fails
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Failed to parse and profile the dataset: {str(e)}"
        )

    # 4. Save metadata to DB
    db_dataset = Dataset(
        user_id=current_user.id,
        filename=filename,
        file_path=file_path,
        row_count=row_count,
        col_count=col_count,
        columns_metadata=json.dumps(columns_meta)
    )
    db.add(db_dataset)
    db.commit()
    db.refresh(db_dataset)
    
    # Attach parsed JSON back for response validation schema
    db_dataset.columns_metadata = columns_meta
    return db_dataset

@router.get("/", response_model=List[DatasetResponse])
def list_datasets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    datasets = db.query(Dataset).filter(Dataset.user_id == current_user.id).all()
    # Unpack JSON columns_metadata for schema validation
    for d in datasets:
        d.columns_metadata = json.loads(d.columns_metadata)
    return datasets

@router.get("/{dataset_id}", response_model=DatasetResponse)
def get_dataset(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id, 
        Dataset.user_id == current_user.id
    ).first()
    
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    dataset.columns_metadata = json.loads(dataset.columns_metadata)
    return dataset

@router.delete("/{dataset_id}")
def delete_dataset(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id, 
        Dataset.user_id == current_user.id
    ).first()
    
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    # Delete file from disk
    if os.path.exists(dataset.file_path):
        try:
            os.remove(dataset.file_path)
        except Exception:
            pass
            
    db.delete(dataset)
    db.commit()
    return {"message": "Dataset successfully deleted"}

@router.get("/{dataset_id}/preview", response_model=DatasetPreviewResponse)
def preview_dataset(
    dataset_id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    sort_col: Optional[str] = None,
    sort_desc: bool = False,
    search_query: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id, 
        Dataset.user_id == current_user.id
    ).first()
    
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    if not os.path.exists(dataset.file_path):
        raise HTTPException(status_code=404, detail="Dataset file missing on server")
        
    try:
        df = load_dataset(dataset.file_path)
        df = clean_dataframe(df)
        rows, total_count = get_paginated_preview(
            df, page, page_size, sort_col, sort_desc, search_query
        )
        return {
            "total_count": total_count,
            "rows": rows,
            "page": page,
            "page_size": page_size
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error loading preview: {str(e)}"
        )

@router.get("/{dataset_id}/recommend", response_model=RecommendationResponse)
def recommend_dataset_charts(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id, 
        Dataset.user_id == current_user.id
    ).first()
    
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    if not os.path.exists(dataset.file_path):
        raise HTTPException(status_code=404, detail="Dataset file missing on server")
        
    try:
        df = load_dataset(dataset.file_path)
        df = clean_dataframe(df)
        columns_meta = json.loads(dataset.columns_metadata)
        
        # Call recommendation logic
        rec_data = get_recommendations(df, columns_meta)
        return rec_data
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error generating recommendations: {str(e)}"
        )

@router.post("/{dataset_id}/query")
def query_dataset_data(
    dataset_id: int,
    query_req: QueryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id, 
        Dataset.user_id == current_user.id
    ).first()
    
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    if not os.path.exists(dataset.file_path):
        raise HTTPException(status_code=404, detail="Dataset file missing on server")
        
    # Validate selected columns exist
    columns_meta = json.loads(dataset.columns_metadata)
    col_names = [c["name"] for c in columns_meta]
    if query_req.x_axis not in col_names:
        raise HTTPException(
            status_code=400,
            detail=f"X-axis column '{query_req.x_axis}' does not exist in dataset"
        )
    if query_req.y_axis not in col_names:
        raise HTTPException(
            status_code=400,
            detail=f"Y-axis column '{query_req.y_axis}' does not exist in dataset"
        )
        
    try:
        df = load_dataset(dataset.file_path)
        df = clean_dataframe(df)
        
        # Convert filters Pydantic structure to dictionary
        filters_list = [f.dict() for f in query_req.filters] if query_req.filters else None
        
        # Aggregate
        aggregated_data = aggregate_data(
            df, 
            query_req.x_axis, 
            query_req.y_axis, 
            query_req.chart_type, 
            filters_list
        )
        return aggregated_data
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error aggregating visualization data: {str(e)}"
        )
        
@router.get("/{dataset_id}/stats")
def get_dataset_stats(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id, 
        Dataset.user_id == current_user.id
    ).first()
    
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    try:
        df = load_dataset(dataset.file_path)
        df = clean_dataframe(df)
        
        correlations = calculate_correlations(df)
        outliers = detect_outliers(df)
        
        return {
            "correlations": correlations,
            "outliers": outliers
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error generating statistics: {str(e)}"
        )
