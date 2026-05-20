from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum

class RoleEnum(str, Enum):
    admin = "admin"
    analyst = "analyst"
    executive = "executive"

class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str
    role: Optional[RoleEnum] = RoleEnum.analyst

class UserResponse(UserBase):
    id: int
    role: RoleEnum
    is_active: bool

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TransactionBase(BaseModel):
    id: str
    customer_id: str
    merchant_id: str
    amount: float
    currency: str
    timestamp: datetime
    status: str
    is_fraud: bool

class TransactionResponse(TransactionBase):
    class Config:
        from_attributes = True

class PaginatedTransactions(BaseModel):
    total: int
    page: int
    size: int
    data: List[TransactionResponse]

class KPISummary(BaseModel):
    total_volume: float
    total_transactions: int
    fraud_rate: float
    active_customers: int
