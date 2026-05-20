# Payments Transaction Analytics Dashboard + ETL Pipeline

An enterprise-grade, full-stack fintech analytics platform modeled after internal tools used by companies like Visa and Mastercard for transaction intelligence and fraud monitoring.

## 🚀 Features
- **Frontend Dashboard**: Next.js 15 (App Router) + Tailwind CSS + shadcn/ui. Features a dark enterprise theme with glassmorphism, Recharts for KPIs/Trends, and Framer Motion micro-animations.
- **FastAPI Backend**: Robust Python REST API with JWT Auth, rate limiting, and Redis caching.
- **PostgreSQL Database**: Relational schema optimized for massive scale, including SQLAlchemy ORM and Alembic migrations.
- **ETL Pipeline**: Automated background data ingestion and transformation using Pandas and APScheduler. Generates synthetic payment transaction data (100k+ rows).
- **Power BI Integration**: Highly optimized SQL views (Heatmaps, Customer Lifetime Value, Merchant Risk) ready for DAX.

## 📁 Architecture
```
fintech_analytics/
├── frontend/           # Next.js 15, Tailwind, Recharts
├── backend/            # FastAPI, SQLAlchemy, Alembic
│   ├── app/            # API Endpoints & Models
│   ├── etl/            # Pandas ETL Pipeline
│   ├── scripts/        # Synthetic Data Generator
│   └── analytics/      # PowerBI SQL Views
├── docker-compose.yml  # Container Orchestration
└── .env                # Environment Configurations
```

## 🛠️ Quick Start

The entire environment is containerized using Docker Compose.

1. **Clone & Environment Setup**:
Ensure you are in the project root directory where `docker-compose.yml` is located.
The `.env` file is already provided with default values.

2. **Run the Infrastructure**:
```bash
docker-compose up --build
```
This single command spins up:
- **PostgreSQL 16** (Port 5432)
- **Redis** (Port 6379)
- **pgAdmin** (Port 5050 - Login: admin@fintech.local / admin_password)
- **FastAPI Backend** (Port 8000)
- **Next.js Frontend** (Port 3000)

3. **Generate Synthetic Data & Run ETL**:
Run this command once to generate data and populate the database:
```bash
docker-compose exec backend python -m scripts.generate_data
docker-compose exec backend python -m etl.pipeline
```

## 📊 Accessing the Platform

- **Dashboard UI**: `http://localhost:3000`
- **Backend API Docs (Swagger)**: `http://localhost:8000/docs`
- **Database Management**: `http://localhost:5050`

## 🧠 Business Value & Use Cases
This project demonstrates production-ready skills for Data Engineering, Business Intelligence, and Full-Stack Development roles.
- Detect **Fraud Velocity** anomalies in real-time.
- Analyze **Customer Lifetime Value (CLV)** using optimized SQL Views.
- Rank Merchants dynamically based on **Risk Scores**.
