# SmartDash AI - Intelligent Data Analytics Dashboard

SmartDash AI is a premium, modern data visualization web application designed to solve the complexity of data profiling and dashboard creation. By automating column classification, validating chart compatibilities, and providing intelligent AI-guided recommendations, **this project solves the data visualization problem, allowing users to build interactive charts and dashboards in an easy, intuitive, and less complex way without requiring coding or database expertise.**

---

## 🚀 Key Features

1. **Dataset Vault**: Drag & drop csv, xlsx, or json files. Profiles row/column volumes, missing percentages, and detected data types.
2. **Interactive Preview Inspector**: Paginated rows viewing with real-time column sorting and text search.
3. **Automatic Column Type Classifier**: Detects temporal fields, numerical inputs, boolean metrics, IDs, and categories.
4. **AI Recommendation & Trend Engine**: Suggests optimal chart types, checks correlations, highlights outliers (IQR Z-score thresholding), and computes trend slopes using Linear Regression.
5. **Dashboard visual builder**: Stack multiple charts (Line, Bar, Area, Pie, Scatter, Histogram) with neon color gradients and customizable query filters.
6. **Authorization Controls**: JWT auth token sessions for securing signup, login, and storing personal dashboard layouts.
7. **Responsive default Dark Theme**: Premium styling variables with smooth CSS animations.

---

## 🛠️ Technology Stack

- **Frontend**: Next.js (App Router, React, TypeScript), Tailwind CSS, Recharts, Lucide React, Framer Motion.
- **Backend**: FastAPI (Python 3.12), Uvicorn, Pandas, NumPy, Scikit-learn, Passlib, PyJWT.
- **Database**: SQLite (SQLAlchemy ORM).
- **Orchestration**: Docker & Docker Compose.

---

## 📂 Project Structure

```
SMART_DASHBOARD/
├── backend/
│   ├── api/             # FastAPI routers (auth, datasets, dashboards)
│   ├── database/        # SQLite SQLAlchemy engine and connection hooks
│   ├── data_samples/    # Testing seed datasets (ecommerce_sales.csv, user_demographics.json)
│   ├── ml/              # AI heuristics, linear trends, and stats recommendations
│   ├── models/          # SQLAlchemy tables and validation Pydantic schemas
│   ├── services/        # Pandas profiling, file cleaning, and JWT auth utilities
│   ├── Dockerfile       # Container instructions for FastAPI
│   └── requirements.txt # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── app/         # Next.js router pages (Landing, Login, Register, Upload, Builder, Saved, Settings)
│   │   ├── components/  # Shared layouts (Sidebar, Route shells)
│   │   ├── context/     # Auth Context and Theme Context providers
│   │   └── services/    # Fetch API communications client
│   ├── Dockerfile       # Container instructions for Next.js
│   └── package.json     # Node dependencies
├── docker-compose.yml   # Multi-service build and network composer
└── README.md            # Platform guides
```

---

## 💻 Running the Project Locally

### 1. Backend Server Setup
From the workspace root directory:
```bash
# Go to backend folder
cd backend

# Create virtual environment (Windows)
py -m venv venv

# Activate virtual environment
.\venv\Scripts\activate

# Install package dependencies
pip install -r requirements.txt

# Run backend development server
python main.py
```
The FastAPI swagger documentation will be accessible at: `http://localhost:8000/docs`  
Health check endpoint: `http://localhost:8000/api/v1/health`

### 2. Next.js Frontend Setup
From the workspace root directory:
```bash
# Go to frontend folder
cd frontend

# Install npm dependencies
npm install

# Run frontend development server
npm run dev
```
Open your browser and navigate to: `http://localhost:3000`

---

## 🐳 Running with Docker Compose

If you have Docker installed, you can build and spin up both services with a single command:
```bash
docker-compose up --build
```
- **Frontend App**: `http://localhost:3000`
- **Backend Server**: `http://localhost:8000`

---

## 📊 Sample Datasets Included

We have created two data files in the `backend/data_samples` folder:
1. `ecommerce_sales.csv`: Features dates, categories, prices, units, and percentage discount values.
2. `user_demographics.json`: Features user demographics records for verifying JSON uploads.
