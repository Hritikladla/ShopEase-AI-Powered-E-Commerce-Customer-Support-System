import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from decimal import Decimal
from datetime import datetime, timezone, timedelta, time
from pydantic import BaseModel
from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.order import Order, OrderItem
from app.models.user import User
from app.schemas.order import OrderOut, AdminOrderOut, DeliveryDateUpdate, DeliveryInfoOut, DeliveryStatusUpdate

audit_logger = logging.getLogger("audit")

router = APIRouter(prefix="/api/orders", tags=["orders"])
admin_router = APIRouter(prefix="/api/admin/orders", tags=["admin-orders"])


class OrderItemIn(BaseModel):
    name: str
    quantity: int = 1
    price: Decimal
    category: Optional[str] = None


class OrderCreate(BaseModel):
    description: str
    category: str
    total_amount: Decimal
    status: str = "delivered"
    items: List[OrderItemIn] = []


def _to_admin_order_out(order: Order) -> AdminOrderOut:
    data = OrderOut.model_validate(order).model_dump()
    data["customer_name"] = order.customer.name if order.customer else None
    data["customer_email"] = order.customer.email if order.customer else None
    data["delivery_status"] = order.delivery_status if order.delivery_status else "pending"
    data["actual_delivery_date"] = order.actual_delivery_date
    if order.delivered_by_admin:
        data["delivered_by_name"] = order.delivered_by_admin.name
    return AdminOrderOut(**data)


@router.post("", response_model=OrderOut, status_code=201)
def create_order(payload: OrderCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role == "admin":
        raise HTTPException(status_code=403, detail="Admins cannot place orders")
    now = datetime.now(timezone.utc)
    order = Order(
        customer_id=current_user.id,
        description=payload.description,
        category=payload.category,
        total_amount=payload.total_amount,
        status=payload.status,
        delivery_date=now - timedelta(days=1) if payload.status == "delivered" else None,
        delivery_status="delivered" if payload.status == "delivered" else "pending",
        actual_delivery_date=now - timedelta(days=1) if payload.status == "delivered" else None,
    )
    db.add(order)
    db.flush()
    for item in payload.items:
        db.add(OrderItem(
            order_id=order.id,
            name=item.name,
            quantity=item.quantity,
            price=item.price,
            category=item.category,
        ))
    db.commit()
    db.refresh(order)
    return db.query(Order).options(joinedload(Order.items)).filter(Order.id == order.id).first()


@router.get("", response_model=List[OrderOut])
def list_orders(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role == "admin":
        orders = db.query(Order).options(joinedload(Order.items)).order_by(Order.created_at.desc()).all()
    else:
        orders = (
            db.query(Order)
            .options(joinedload(Order.items))
            .filter(Order.customer_id == current_user.id)
            .order_by(Order.created_at.desc())
            .all()
        )
    return orders


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    order = db.query(Order).options(joinedload(Order.items)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if current_user.role != "admin" and order.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return order


@router.get("/{order_id}/delivery-information", response_model=DeliveryInfoOut)
def get_delivery_information(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if current_user.role != "admin" and order.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return DeliveryInfoOut(
        order_id=order.id,
        status=order.status,
        delivery_status=order.delivery_status if order.delivery_status else "pending",
        order_date=order.created_at,
        estimated_delivery_date=order.estimated_delivery_date,
        delivery_date=order.delivery_date,
        actual_delivery_date=order.actual_delivery_date,
        delivery_note=order.delivery_note,
        delivery_date_updated_at=order.delivery_date_updated_at,
        delivered_by=order.delivered_by,
        delivered_by_name=order.delivered_by_admin.name if order.delivered_by_admin else None,
    )


@admin_router.get("", response_model=List[AdminOrderOut])
def admin_list_orders(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    orders = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.customer))
        .order_by(Order.created_at.desc())
        .all()
    )
    return [_to_admin_order_out(o) for o in orders]


@admin_router.patch("/{order_id}/delivery-date", response_model=AdminOrderOut)
def admin_update_delivery_date(
    order_id: int,
    payload: DeliveryDateUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.customer))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    edd_dt = datetime.combine(payload.estimated_delivery_date, time.min, tzinfo=timezone.utc)
    order.estimated_delivery_date = edd_dt
    order.delivery_note = payload.delivery_note
    order.delivery_date_updated_at = datetime.now(timezone.utc)
    order.delivery_date_updated_by = admin.id

    db.commit()
    db.refresh(order)
    audit_logger.info(
        f"DELIVERY_DATE_UPDATED order={order.id} edd={payload.estimated_delivery_date.isoformat()} admin={admin.id}"
    )
    return _to_admin_order_out(order)


@admin_router.patch("/{order_id}/delivery-status", response_model=AdminOrderOut)
def admin_update_delivery_status(
    order_id: int,
    payload: DeliveryStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.customer), joinedload(Order.delivered_by_admin))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.delivery_status == "delivered":
        raise HTTPException(status_code=409, detail="Order already marked as delivered.")

    new_status = payload.delivery_status.value
    order.delivery_status = new_status
    if new_status == "delivered":
        now = datetime.now(timezone.utc)
        order.actual_delivery_date = now
        order.delivered_by = admin.id
        order.status = "delivered"
        order.delivery_date = now
    db.commit()
    db.refresh(order)
    audit_logger.info(
        f"DELIVERY_STATUS_UPDATED order={order.id} status={new_status} admin={admin.id}"
    )
    return _to_admin_order_out(order)


@admin_router.post("/{order_id}/mark-delivered", response_model=AdminOrderOut)
def admin_mark_delivered(
    order_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.customer), joinedload(Order.delivered_by_admin))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.delivery_status == "delivered":
        raise HTTPException(status_code=409, detail="Order already marked as delivered.")

    # Check for approved/escalated refund
    from app.models.refund import Refund
    active_refund = (
        db.query(Refund)
        .filter(Refund.order_id == order_id, Refund.status.in_(["approved", "escalated"]))
        .first()
    )
    if active_refund:
        raise HTTPException(
            status_code=403,
            detail="Cannot mark as delivered: order has an active refund."
        )

    now = datetime.now(timezone.utc)
    order.delivery_status = "delivered"
    order.actual_delivery_date = now
    order.delivered_by = admin.id
    order.status = "delivered"
    order.delivery_date = now

    db.commit()
    db.refresh(order)
    audit_logger.info(
        f"MARKED_DELIVERED order={order.id} admin={admin.id} at={now.isoformat()}"
    )
    return _to_admin_order_out(order)
