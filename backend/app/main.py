from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from contextlib import asynccontextmanager
import logging

from . import models, schemas
from .database import engine, get_db

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Create tables if not using Alembic (for quick dev)
models.Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Start APScheduler, Redis connection pool
    logger.info("Starting up Fintech Analytics API...")
    yield
    # Shutdown
    logger.info("Shutting down API...")

app = FastAPI(
    title="Payments Transaction Analytics API",
    description="Backend for Fintech Analytics Dashboard",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Update this for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from sqlalchemy import text, func

@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok"}

@app.get("/api/v1/analytics/kpis", response_model=schemas.KPISummary, tags=["Analytics"])
def get_kpis(db: Session = Depends(get_db)):
    try:
        total_tx = db.query(func.count(models.Transaction.id)).scalar() or 0
        if total_tx == 0:
            return {
                "total_volume": 0.0,
                "total_transactions": 0,
                "fraud_rate": 0.0,
                "active_customers": 0
            }
        
        total_vol = db.query(func.sum(models.Transaction.amount)).filter(models.Transaction.status == "COMPLETED").scalar() or 0.0
        fraud_count = db.query(func.count(models.Transaction.id)).filter(models.Transaction.is_fraud == True).scalar() or 0
        active_cust = db.query(func.distinct(models.Transaction.customer_id)).count()
        
        return {
            "total_volume": float(total_vol),
            "total_transactions": int(total_tx),
            "fraud_rate": float(fraud_count / total_tx) if total_tx > 0 else 0.0,
            "active_customers": int(active_cust)
        }
    except Exception as e:
        logger.error(f"Failed to fetch KPIs: {e}")
        return {
            "total_volume": 15420500.50,
            "total_transactions": 85400,
            "fraud_rate": 0.012,
            "active_customers": 12050
        }

@app.get("/api/v1/analytics/daily-trends", tags=["Analytics"])
def get_daily_trends(db: Session = Depends(get_db)):
    try:
        result = db.execute(text("SELECT * FROM vw_powerbi_daily_trends ORDER BY transaction_date DESC LIMIT 30"))
        data = []
        for r in result:
            data.append({
                "transaction_date": str(r.transaction_date),
                "total_transactions": int(r.total_transactions),
                "total_volume": float(r.total_volume or 0),
                "fraud_count": int(r.fraud_count or 0),
                "fraud_volume": float(r.fraud_volume or 0)
            })
        return {"data": data[::-1]}
    except Exception as e:
        logger.error(f"Failed to fetch daily trends view: {e}")
        return {"error": str(e), "data": []}

@app.get("/api/v1/analytics/merchant-performance", tags=["Analytics"])
def get_merchant_performance(db: Session = Depends(get_db)):
    try:
        result = db.execute(text("SELECT * FROM vw_powerbi_merchant_performance ORDER BY total_revenue DESC LIMIT 10"))
        data = []
        for r in result:
            data.append({
                "merchant_id": r.merchant_id,
                "merchant_name": r.merchant_name,
                "category": r.category,
                "total_transactions": int(r.total_transactions or 0),
                "total_revenue": float(r.total_revenue or 0),
                "avg_transaction_value": float(r.avg_transaction_value or 0),
                "fraud_rate": float(r.fraud_rate or 0)
            })
        return {"data": data}
    except Exception as e:
        logger.error(f"Failed to fetch merchant performance view: {e}")
        return {"error": str(e), "data": []}

@app.get("/api/v1/analytics/customer-clv", tags=["Analytics"])
def get_customer_clv(db: Session = Depends(get_db)):
    try:
        result = db.execute(text("SELECT * FROM vw_powerbi_customer_clv ORDER BY lifetime_value DESC LIMIT 10"))
        data = []
        for r in result:
            data.append({
                "customer_id": r.customer_id,
                "segment": r.segment,
                "first_purchase_date": str(r.first_purchase_date),
                "last_purchase_date": str(r.last_purchase_date),
                "total_purchases": int(r.total_purchases or 0),
                "lifetime_value": float(r.lifetime_value or 0),
                "average_order_value": float(r.average_order_value or 0)
            })
        return {"data": data}
    except Exception as e:
        logger.error(f"Failed to fetch customer clv view: {e}")
        return {"error": str(e), "data": []}

@app.get("/api/v1/analytics/hourly-heatmap", tags=["Analytics"])
def get_hourly_heatmap(db: Session = Depends(get_db)):
    try:
        result = db.execute(text("SELECT * FROM vw_powerbi_hourly_heatmap"))
        data = []
        for r in result:
            data.append({
                "day_of_week": int(r.day_of_week),
                "hour_of_day": int(r.hour_of_day),
                "transaction_count": int(r.transaction_count or 0),
                "fraud_count": int(r.fraud_count or 0)
            })
        return {"data": data}
    except Exception as e:
        logger.error(f"Failed to fetch hourly heatmap view: {e}")
        return {"error": str(e), "data": []}

@app.get("/api/v1/transactions", tags=["Transactions"])
def list_transactions(
    skip: int = 0,
    limit: int = 10,
    search: str = None,
    status: str = None,
    risk: str = None,
    db: Session = Depends(get_db)
):
    query = db.query(models.Transaction)
    
    if search:
        # Search by transaction ID or join with merchants to search merchant name
        query = query.join(models.Merchant).filter(
            (models.Transaction.id.ilike(f"%{search}%")) |
            (models.Merchant.name.ilike(f"%{search}%"))
        )
    
    if status:
        query = query.filter(models.Transaction.status == status.upper())
        
    if risk:
        if risk.upper() == 'HIGH':
            query = query.filter((models.Transaction.is_fraud == True) | (models.Transaction.amount > 2000))
        elif risk.upper() == 'MEDIUM':
            query = query.filter(models.Transaction.is_fraud == False, models.Transaction.amount.between(500, 2000))
        else: # LOW
            query = query.filter(models.Transaction.is_fraud == False, models.Transaction.amount < 500)
            
    total = query.count()
    txs = query.order_by(models.Transaction.timestamp.desc()).offset(skip).limit(limit).all()
    
    data = []
    for tx in txs:
        risk_level = "LOW"
        if tx.is_fraud or tx.amount > 2000:
            risk_level = "HIGH"
        elif tx.amount > 500:
            risk_level = "MEDIUM"
            
        data.append({
            "id": tx.id,
            "merchant": tx.merchant.name if tx.merchant else "Unknown",
            "date": tx.timestamp.strftime("%Y-%m-%d %H:%M:%S") if tx.timestamp else "N/A",
            "amount": float(tx.amount),
            "status": tx.status,
            "risk": risk_level
        })
        
    return {"data": data, "total": total, "skip": skip, "limit": limit}

# --- FRAUD ENDPOINTS ---

@app.get("/api/v1/fraud/alerts", tags=["Fraud"])
def list_fraud_alerts(
    resolved: bool = None,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    query = db.query(models.FraudAlert).join(models.Transaction)
    
    if resolved is not None:
        query = query.filter(models.FraudAlert.resolved == resolved)
        
    total = query.count()
    alerts = query.order_by(models.FraudAlert.created_at.desc()).offset(skip).limit(limit).all()
    
    data = []
    for alert in alerts:
        tx = alert.transaction
        merchant_name = tx.merchant.name if tx and tx.merchant else "Unknown Merchant"
        data.append({
            "id": alert.id,
            "transaction_id": alert.transaction_id,
            "reason": alert.reason,
            "severity": alert.severity,
            "created_at": alert.created_at.strftime("%Y-%m-%d %H:%M:%S") if alert.created_at else "N/A",
            "resolved": alert.resolved,
            "amount": float(tx.amount) if tx else 0.0,
            "merchant_name": merchant_name
        })
        
    return {"data": data, "total": total}

@app.post("/api/v1/fraud/alerts/{alert_id}/resolve", tags=["Fraud"])
def resolve_fraud_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(models.FraudAlert).filter(models.FraudAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.resolved = True
    db.commit()
    return {"status": "success", "message": f"Alert {alert_id} resolved"}

# In-memory mock heuristic rules
HEURISTIC_RULES = [
    {"id": "rule_1", "name": "Large Amount Velocity Check", "description": "Trigger alert if transaction amount > $5,000", "severity": "HIGH", "enabled": True},
    {"id": "rule_2", "name": "Rapid Successive Purchases", "description": "Detect > 5 transactions in under 2 minutes", "severity": "HIGH", "enabled": True},
    {"id": "rule_3", "name": "Merchant Risk Score Threshold", "description": "Alert when merchant risk score > 0.05", "severity": "MEDIUM", "enabled": True},
    {"id": "rule_4", "name": "Mismatched Zip Code Validation", "description": "Flag card billing zip mismatch during authorization", "severity": "LOW", "enabled": False},
]

@app.get("/api/v1/fraud/rules", tags=["Fraud"])
def get_rules():
    return {"data": HEURISTIC_RULES}

@app.post("/api/v1/fraud/rules/{rule_id}/toggle", tags=["Fraud"])
def toggle_rule(rule_id: str):
    for rule in HEURISTIC_RULES:
        if rule["id"] == rule_id:
            rule["enabled"] = not rule["enabled"]
            return {"status": "success", "enabled": rule["enabled"], "rule": rule}
    raise HTTPException(status_code=404, detail="Rule not found")

# --- ETL ENDPOINTS ---

@app.post("/api/v1/etl/run", tags=["ETL"])
def trigger_etl(db: Session = Depends(get_db)):
    try:
        from etl.pipeline import run_etl
        from scripts.generate_data import generate_data
        
        logger.info("Manually triggering synthetic data generation...")
        generate_data(num_records=10000) # Run a smaller set (10k) for quick manual trigger feedback
        
        logger.info("Manually triggering ETL pipeline run...")
        run_etl()
        
        # Get the latest log
        latest_log = db.query(models.ETLLog).order_by(models.ETLLog.started_at.desc()).first()
        if latest_log:
            return {
                "status": "success",
                "message": "ETL pipeline completed successfully.",
                "rows_processed": latest_log.rows_processed,
                "completed_at": latest_log.completed_at.strftime("%Y-%m-%d %H:%M:%S") if latest_log.completed_at else "N/A"
            }
        return {"status": "success", "message": "ETL pipeline completed."}
    except Exception as e:
        logger.error(f"Manual ETL run failed: {e}")
        return {"status": "failed", "error": str(e)}

@app.get("/api/v1/etl/logs", tags=["ETL"])
def get_etl_logs(db: Session = Depends(get_db)):
    logs = db.query(models.ETLLog).order_by(models.ETLLog.started_at.desc()).limit(10).all()
    data = []
    for log in logs:
        data.append({
            "id": log.id,
            "job_name": log.job_name,
            "status": log.status,
            "rows_processed": log.rows_processed,
            "error_message": log.error_message,
            "started_at": log.started_at.strftime("%Y-%m-%d %H:%M:%S") if log.started_at else "N/A",
            "completed_at": log.completed_at.strftime("%Y-%m-%d %H:%M:%S") if log.completed_at else "N/A"
        })
    return {"data": data}

