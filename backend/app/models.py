from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from .database import Base
import enum
from datetime import datetime

class RoleEnum(str, enum.Enum):
    admin = "admin"
    analyst = "analyst"
    executive = "executive"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(Enum(RoleEnum), default=RoleEnum.analyst)
    is_active = Column(Boolean, default=True)

class Customer(Base):
    __tablename__ = "customers"
    id = Column(String, primary_key=True, index=True)
    name = Column(String)
    email = Column(String)
    segment = Column(String) # e.g., 'High Value', 'Risk'
    created_at = Column(DateTime, default=datetime.utcnow)

    transactions = relationship("Transaction", back_populates="customer")

class Merchant(Base):
    __tablename__ = "merchants"
    id = Column(String, primary_key=True, index=True)
    name = Column(String, index=True)
    category = Column(String)
    risk_score = Column(Float, default=0.0)

    transactions = relationship("Transaction", back_populates="merchant")

class Transaction(Base):
    __tablename__ = "transactions"
    id = Column(String, primary_key=True, index=True)
    customer_id = Column(String, ForeignKey("customers.id"), index=True)
    merchant_id = Column(String, ForeignKey("merchants.id"), index=True)
    amount = Column(Float)
    currency = Column(String, default="USD")
    timestamp = Column(DateTime, index=True)
    status = Column(String, default="COMPLETED")
    is_fraud = Column(Boolean, default=False)
    
    customer = relationship("Customer", back_populates="transactions")
    merchant = relationship("Merchant", back_populates="transactions")
    fraud_alert = relationship("FraudAlert", back_populates="transaction", uselist=False)

class FraudAlert(Base):
    __tablename__ = "fraud_alerts"
    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String, ForeignKey("transactions.id"), unique=True)
    reason = Column(String)
    severity = Column(String) # 'HIGH', 'MEDIUM', 'LOW'
    created_at = Column(DateTime, default=datetime.utcnow)
    resolved = Column(Boolean, default=False)

    transaction = relationship("Transaction", back_populates="fraud_alert")

class ETLLog(Base):
    __tablename__ = "etl_logs"
    id = Column(Integer, primary_key=True, index=True)
    job_name = Column(String)
    status = Column(String) # 'SUCCESS', 'FAILED', 'RUNNING'
    rows_processed = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
