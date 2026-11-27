from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.refund import Refund, RefundStatus
from app.models.user import User
from app.schemas.refund import RefundOut, RefundReview

router = APIRouter(prefix="/api/refunds", tags=["refunds"])


@router.get("", response_model=List[RefundOut])
def list_refunds(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role == "admin":
        return db.query(Refund).order_by(Refund.created_at.desc()).all()
    return db.query(Refund).filter(Refund.requested_by == current_user.id).order_by(Refund.created_at.desc()).all()


@router.get("/{refund_id}", response_model=RefundOut)
def get_refund(refund_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    refund = db.query(Refund).filter(Refund.id == refund_id).first()
    if not refund:
        raise HTTPException(status_code=404, detail="Refund not found")
    if current_user.role != "admin" and refund.requested_by != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return refund


@router.post("/{refund_id}/review", response_model=RefundOut)
def review_refund(
    refund_id: int,
    payload: RefundReview,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    if payload.decision not in ("approved", "rejected"):
        raise HTTPException(status_code=400, detail="Decision must be 'approved' or 'rejected'")
    refund = db.query(Refund).filter(Refund.id == refund_id).first()
    if not refund:
        raise HTTPException(status_code=404, detail="Refund not found")
    if refund.status not in (RefundStatus.pending, RefundStatus.escalated):
        raise HTTPException(status_code=400, detail=f"Refund is already {refund.status}")
    if payload.decision == "rejected" and not payload.rejection_reason:
        raise HTTPException(status_code=400, detail="Rejection reason required")

    refund.status = RefundStatus.approved if payload.decision == "approved" else RefundStatus.rejected
    refund.reviewed_by = current_user.id
    refund.reviewed_at = datetime.utcnow()
    refund.rejection_reason = payload.rejection_reason

    # Audit log
    import logging
    logging.getLogger("audit").info(
        f"REFUND_{payload.decision.upper()} refund_id={refund_id} by admin={current_user.id}"
    )

    db.commit()
    db.refresh(refund)
    return refund
