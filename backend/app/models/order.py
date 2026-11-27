from sqlalchemy import Column, Integer, String, DateTime, Numeric, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    status = Column(String(50), default="delivered", nullable=False)
    delivery_date = Column(DateTime(timezone=True), nullable=True)
    estimated_delivery_date = Column(DateTime(timezone=True), nullable=True)
    delivery_note = Column(Text, nullable=True)
    delivery_date_updated_at = Column(DateTime(timezone=True), nullable=True)
    delivery_date_updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    delivered_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    delivery_status = Column(String(50), default="pending", nullable=False)
    actual_delivery_date = Column(DateTime(timezone=True), nullable=True)
    total_amount = Column(Numeric(12, 2), nullable=False)
    category = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    customer = relationship("User", foreign_keys=[customer_id], back_populates="orders")
    delivery_updater = relationship("User", foreign_keys=[delivery_date_updated_by])
    delivered_by_admin = relationship("User", foreign_keys=[delivered_by])
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    tickets = relationship("Ticket", back_populates="order")
    refunds = relationship("Refund", back_populates="order")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    quantity = Column(Integer, default=1)
    price = Column(Numeric(10, 2), nullable=False)
    category = Column(String(100), nullable=True)

    order = relationship("Order", back_populates="items")
