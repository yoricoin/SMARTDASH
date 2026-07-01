import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database.connection import get_db
from backend.models.models import Dashboard, Chart, User
from backend.models.schemas import DashboardCreate, DashboardResponse
from backend.services.auth import get_current_user

router = APIRouter(prefix="/dashboards", tags=["Dashboards"])

def serialize_filters_and_configs(charts_list):
    """ Helper to parse JSON string columns into dicts/lists for schema serialization """
    for c in charts_list:
        if isinstance(c.filters, str) and c.filters:
            c.filters = json.loads(c.filters)
        else:
            c.filters = c.filters or []
            
        if isinstance(c.configurations, str) and c.configurations:
            c.configurations = json.loads(c.configurations)
        else:
            c.configurations = c.configurations or {}
    return charts_list

@router.post("/", response_model=DashboardResponse, status_code=status.HTTP_201_CREATED)
def create_dashboard(
    dash_in: DashboardCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Create Dashboard
    db_dash = Dashboard(
        user_id=current_user.id,
        name=dash_in.name,
        description=dash_in.description,
        layout=json.dumps(dash_in.layout)
    )
    db.add(db_dash)
    db.commit()
    db.refresh(db_dash)

    # 2. Create nested Charts
    db_charts = []
    for chart_in in dash_in.charts:
        filters_json = json.dumps([f.dict() for f in chart_in.filters]) if chart_in.filters else "[]"
        configs_json = json.dumps(chart_in.configurations) if chart_in.configurations else "{}"
        
        db_chart = Chart(
            dashboard_id=db_dash.id,
            title=chart_in.title,
            chart_type=chart_in.chart_type,
            x_axis=chart_in.x_axis,
            y_axis=chart_in.y_axis,
            filters=filters_json,
            configurations=configs_json
        )
        db.add(db_chart)
        db_charts.append(db_chart)
        
    db.commit()
    
    # Reload dashboard layout and serialize charts
    db_dash.layout = dash_in.layout
    db_dash.charts = serialize_filters_and_configs(db_charts)
    return db_dash

@router.get("/", response_model=List[DashboardResponse])
def list_dashboards(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dashboards = db.query(Dashboard).filter(Dashboard.user_id == current_user.id).all()
    for d in dashboards:
        d.layout = json.loads(d.layout)
        d.charts = serialize_filters_and_configs(d.charts)
    return dashboards

@router.get("/{dash_id}", response_model=DashboardResponse)
def get_dashboard(
    dash_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dash = db.query(Dashboard).filter(
        Dashboard.id == dash_id,
        Dashboard.user_id == current_user.id
    ).first()
    
    if not dash:
        raise HTTPException(status_code=404, detail="Dashboard not found")
        
    dash.layout = json.loads(dash.layout)
    dash.charts = serialize_filters_and_configs(dash.charts)
    return dash

@router.put("/{dash_id}", response_model=DashboardResponse)
def update_dashboard(
    dash_id: int,
    dash_in: DashboardCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dash = db.query(Dashboard).filter(
        Dashboard.id == dash_id,
        Dashboard.user_id == current_user.id
    ).first()
    
    if not dash:
        raise HTTPException(status_code=404, detail="Dashboard not found")
        
    # Update properties
    dash.name = dash_in.name
    dash.description = dash_in.description
    dash.layout = json.dumps(dash_in.layout)
    
    # Re-create charts (Delete old, write new)
    db.query(Chart).filter(Chart.dashboard_id == dash_id).delete()
    
    db_charts = []
    for chart_in in dash_in.charts:
        filters_json = json.dumps([f.dict() for f in chart_in.filters]) if chart_in.filters else "[]"
        configs_json = json.dumps(chart_in.configurations) if chart_in.configurations else "{}"
        
        db_chart = Chart(
            dashboard_id=dash.id,
            title=chart_in.title,
            chart_type=chart_in.chart_type,
            x_axis=chart_in.x_axis,
            y_axis=chart_in.y_axis,
            filters=filters_json,
            configurations=configs_json
        )
        db.add(db_chart)
        db_charts.append(db_chart)
        
    db.commit()
    db.refresh(dash)
    
    dash.layout = dash_in.layout
    dash.charts = serialize_filters_and_configs(db_charts)
    return dash

@router.delete("/{dash_id}")
def delete_dashboard(
    dash_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dash = db.query(Dashboard).filter(
        Dashboard.id == dash_id,
        Dashboard.user_id == current_user.id
    ).first()
    
    if not dash:
        raise HTTPException(status_code=404, detail="Dashboard not found")
        
    db.delete(dash)
    db.commit()
    return {"message": "Dashboard successfully deleted"}
