from pydantic import BaseModel, Field, field_validator
from datetime import datetime, date
from typing import Optional, List
from decimal import Decimal
import enum


class DeliveryStatus(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    shipped = "shipped"
    out_for_delivery = "out_for_delivery"
    delivered = "delivered"


class OrderItemOut(BaseModel):
    id: int
    name: str
    quantity: int
    price: Decimal
    category: Optional[str]

    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: int
    customer_id: int
    status: str
    delivery_status: Optional[str] = None
    delivery_date: Optional[datetime]
    actual_delivery_date: Optional[datetime] = None
    estimated_delivery_date: Optional[datetime] = None
    delivery_note: Optional[str] = None
    delivery_date_updated_at: Optional[datetime] = None
    delivery_date_updated_by: Optional[int] = None
    delivered_by: Optional[int] = None
    delivered_by_name: Optional[str] = None
    total_amount: Decimal
    category: str
    description: Optional[str]
    created_at: datetime
    items: List[OrderItemOut] = []

    model_config = {"from_attributes": True}


class AdminOrderOut(OrderOut):
    customer_name: Optional[str] = None
    customer_email: Optional[str] = None


class DeliveryDateUpdate(BaseModel):
    estimated_delivery_date: date
    delivery_note: Optional[str] = Field(default=None, max_length=500)

    @field_validator("estimated_delivery_date")
    @classmethod
    def validate_not_in_past(cls, v: date) -> date:
        if v < date.today():
            raise ValueError("Estimated delivery date cannot be in the past")
        return v

    @field_validator("delivery_note")
    @classmethod
    def clean_note(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned if cleaned else None


class DeliveryStatusUpdate(BaseModel):
    delivery_status: DeliveryStatus


class DeliveryInfoOut(BaseModel):
    order_id: int
    status: str
    delivery_status: str
    order_date: datetime
    estimated_delivery_date: Optional[datetime] = None
    delivery_date: Optional[datetime] = None
    actual_delivery_date: Optional[datetime] = None
    delivery_note: Optional[str] = None
    delivery_date_updated_at: Optional[datetime] = None
    delivered_by: Optional[int] = None
    delivered_by_name: Optional[str] = None
