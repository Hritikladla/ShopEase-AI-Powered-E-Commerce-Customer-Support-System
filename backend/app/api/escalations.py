from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.escalation import Escalation, EscalationDecision
from app.models.ticket import Ticket, TicketStatus
from app.models.user import User
from app.schemas.escalation import EscalationOut, EscalationDecisionIn

router = APIRouter(prefix="/api/escalations", tags=["escalations"])


@router.get("", response_model=List[EscalationOut])
def list_escalations(db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    return db.query(Escalation).order_by(Escalation.created_at.desc()).all()


@router.get("/{escalation_id}", response_model=EscalationOut)
def get_escalation(escalation_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    esc = db.query(Escalation).filter(Escalation.id == escalation_id).first()
    if not esc:
        raise HTTPException(status_code=404, detail="Escalation not found")
    return esc


@router.post("/{escalation_id}/decide", response_model=EscalationOut)
def decide_escalation(
    escalation_id: int,
    payload: EscalationDecisionIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    valid_decisions = ("approved", "rejected", "need_info")
    if payload.decision not in valid_decisions:
        raise HTTPException(status_code=400, detail=f"Decision must be one of {valid_decisions}")

    esc = db.query(Escalation).filter(Escalation.id == escalation_id).first()
    if not esc:
        raise HTTPException(status_code=404, detail="Escalation not found")
    if esc.decision != "pending":
        raise HTTPException(status_code=400, detail="Escalation already decided")

    esc.decision = payload.decision
    esc.internal_note = payload.internal_note
    esc.decided_by = current_user.id
    esc.decided_at = datetime.utcnow()

    # If approved, process refund linked to this ticket
    if payload.decision == "approved":
        from app.models.refund import Refund, RefundStatus
        refund = db.query(Refund).filter(
            Refund.ticket_id == esc.ticket_id,
            Refund.status == RefundStatus.escalated,
        ).first()
        if refund:
            refund.status = RefundStatus.approved
            refund.reviewed_by = current_user.id
            refund.reviewed_at = datetime.utcnow()

        ticket = db.query(Ticket).filter(Ticket.id == esc.ticket_id).first()
        if ticket:
            ticket.status = TicketStatus.resolved

    elif payload.decision == "rejected":
        from app.models.refund import Refund, RefundStatus
        refund = db.query(Refund).filter(
            Refund.ticket_id == esc.ticket_id,
            Refund.status == RefundStatus.escalated,
        ).first()
        if refund:
            refund.status = RefundStatus.rejected
            refund.reviewed_by = current_user.id
            refund.reviewed_at = datetime.utcnow()
            refund.rejection_reason = payload.internal_note or "Rejected by admin"

    import logging
    logging.getLogger("audit").info(
        f"ESCALATION_{payload.decision.upper()} esc_id={escalation_id} by admin={current_user.id}"
    )

    db.commit()
    db.refresh(esc)
    return esc
