import sys
import os

# Add the root directory to path to resolve imports correctly
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    from backend.database.connection import engine, Base
    from backend.models.models import User, Dataset, Dashboard, Chart
    from backend.models.schemas import UserCreate, DatasetResponse
    from backend.services.auth import get_password_hash
    from backend.services.data_profiler import load_dataset
    from backend.ml.recommendation import get_recommendations
    
    print("SUCCESS: All backend modules and dependencies imported successfully!")
except Exception as e:
    print(f"ERROR: Import failed with: {str(e)}")
    sys.exit(1)
