import pandas as pd
from sqlalchemy.orm import Session
from datetime import datetime
import os
import logging
import random
from sqlalchemy import text
from app.database import SessionLocal, engine
from app import models

logger = logging.getLogger(__name__)

RAW_FILE_PATH = os.path.join(os.path.dirname(__file__), '../../data/raw/synthetic_transactions.csv')

def run_etl():
    """Runs the ETL pipeline to ingest synthetic CSV data."""
    logger.info("Starting ETL Pipeline...")
    
    if not os.path.exists(RAW_FILE_PATH):
        logger.error(f"Raw data file not found at {RAW_FILE_PATH}. Run generation script first.")
        return
        
    db: Session = SessionLocal()
    try:
        # Create an ETL log entry
        etl_log = models.ETLLog(job_name="synthetic_ingestion", status="RUNNING")
        db.add(etl_log)
        db.commit()
        db.refresh(etl_log)
        
        # EXTRACT
        logger.info("Extracting data...")
        df = pd.read_csv(RAW_FILE_PATH)
        total_rows = len(df)
        
        # TRANSFORM
        logger.info("Transforming data...")
        # Standardize missing values
        df.fillna("UNKNOWN", inplace=True)
        # Type casting
        df['timestamp'] = pd.to_datetime(df['timestamp'])
        
        # Split into distinct tables/entities
        # Calculate risk scores for merchants dynamically
        m_stats = df.groupby('merchant_id').agg(
            total_tx=('is_fraud', 'count'),
            fraud_tx=('is_fraud', 'sum')
        )
        m_stats['risk_score'] = (m_stats['fraud_tx'] / m_stats['total_tx']).fillna(0.0)
        
        # Merchants
        merchants_df = df[['merchant_id', 'merchant_name', 'category']].drop_duplicates()
        merchants_data = [
            models.Merchant(
                id=row.merchant_id, 
                name=row.merchant_name, 
                category=row.category, 
                risk_score=float(m_stats.loc[row.merchant_id, 'risk_score'])
            )
            for _, row in merchants_df.iterrows()
        ]
        
        # Customers
        customers_df = df[['customer_id']].drop_duplicates()
        customers_data = [
            models.Customer(id=row.customer_id, name=f"Customer {row.customer_id[:4]}", email=f"{row.customer_id[:8]}@example.com", segment="Standard")
            for _, row in customers_df.iterrows()
        ]
        
        # Transactions
        transactions_data = [
            models.Transaction(
                id=row.transaction_id,
                customer_id=row.customer_id,
                merchant_id=row.merchant_id,
                amount=row.amount,
                currency=row.currency,
                timestamp=row.timestamp,
                status=row.status,
                is_fraud=bool(row.is_fraud)
            )
            for _, row in df.iterrows()
        ]
        
        # LOAD
        logger.info("Clearing existing tables in dependency order...")
        db.query(models.FraudAlert).delete()
        db.query(models.Transaction).delete()
        db.query(models.Merchant).delete()
        db.query(models.Customer).delete()
        db.commit()

        logger.info("Loading Merchants...")
        db.bulk_save_objects(merchants_data)
        db.commit()
        
        logger.info("Loading Customers...")
        db.bulk_save_objects(customers_data)
        db.commit()
        
        logger.info("Loading Transactions...")
        # Batch insert for memory efficiency
        batch_size = 10000
        for i in range(0, len(transactions_data), batch_size):
            db.bulk_save_objects(transactions_data[i:i+batch_size])
            db.commit()
            
        logger.info("ETL Load Complete.")

        # Seed Fraud Alerts
        logger.info("Generating and loading Fraud Alerts...")
        fraud_txs = [t for t in transactions_data if t.is_fraud]
        fraud_alerts = []
        for t in fraud_txs:
            if t.amount > 5000:
                reason = "Large Transaction Threshold Exceeded"
                severity = "HIGH"
            elif t.amount > 2000:
                reason = "Out-of-pattern Transaction Value"
                severity = "HIGH"
            else:
                reason = random.choice([
                    "Anomalous Transaction Velocity Check",
                    "Suspicious Merchant Category Code (MCC)",
                    "Mismatched Card Billing Postal Code"
                ])
                severity = random.choice(["MEDIUM", "LOW"])

            fraud_alerts.append(
                models.FraudAlert(
                    transaction_id=t.id,
                    reason=reason,
                    severity=severity,
                    created_at=t.timestamp,
                    resolved=False
                )
            )
        
        # Batch insert fraud alerts
        for i in range(0, len(fraud_alerts), batch_size):
            db.bulk_save_objects(fraud_alerts[i:i+batch_size])
            db.commit()
        logger.info(f"Loaded {len(fraud_alerts)} Fraud Alerts.")
        
        # Synchronize database views
        try:
            logger.info("Synchronizing database views...")
            sql_file_path = os.path.join(os.path.dirname(__file__), '../analytics/powerbi_views.sql')
            if os.path.exists(sql_file_path):
                with open(sql_file_path, 'r') as f:
                    sql_script = f.read()
                db.execute(text(sql_script))
                db.commit()
                logger.info("Database views synchronized successfully.")
            else:
                logger.warning(f"SQL views script not found at {sql_file_path}")
        except Exception as view_err:
            logger.error(f"Failed to synchronize database views: {view_err}")

        etl_log.status = "SUCCESS"
        etl_log.rows_processed = total_rows
        etl_log.completed_at = datetime.utcnow()
        db.commit()
        
    except Exception as e:
        logger.error(f"ETL failed: {e}")
        db.rollback()
        # Update log on failure if possible
        if 'etl_log' in locals():
            etl_log.status = "FAILED"
            etl_log.error_message = str(e)
            etl_log.completed_at = datetime.utcnow()
            db.commit()
    finally:
        db.close()

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    models.Base.metadata.create_all(bind=engine)
    run_etl()

