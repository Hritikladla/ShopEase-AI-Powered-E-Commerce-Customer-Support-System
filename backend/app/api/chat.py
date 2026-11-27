from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.ticket import Ticket
from app.models.message import Message, SenderType
from app.models.user import User
from app.ai.agent import run_agent
from pydantic import BaseModel

router = APIRouter(prefix="/api/chat", tags=["chat"])


class ChatIn(BaseModel):
    message: str


class ChatOut(BaseModel):
    response: str
    ticket_id: int


@router.post("/{ticket_id}", response_model=ChatOut)
def chat(
    ticket_id: int,
    payload: ChatIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if current_user.role != "admin" and ticket.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    user_message = payload.message.strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    # Save customer message
    customer_msg = Message(
        ticket_id=ticket_id,
        sender_type=SenderType.customer,
        sender_id=current_user.id,
        content=user_message,
    )
    db.add(customer_msg)
    db.commit()

    # Build conversation history from DB (most recent 20 messages for context window)
    history_records = (
        db.query(Message)
        .filter(Message.ticket_id == ticket_id)
        .order_by(Message.created_at.desc(), Message.id.desc())
        .limit(20)
        .all()
    )
    history_records.reverse()
    conversation_history = []
    for m in history_records[:-1]:  # Exclude the message we just added
        role = "user" if m.sender_type == SenderType.customer else "assistant"
        conversation_history.append({"role": role, "content": m.content})

    # Run agent
    ai_response = run_agent(
        db=db,
        ticket_id=ticket_id,
        customer_id=current_user.id if current_user.role == "customer" else ticket.customer_id,
        conversation_history=conversation_history,
        new_message=user_message,
    )

    # Save agent response
    agent_msg = Message(
        ticket_id=ticket_id,
        sender_type=SenderType.agent,
        content=ai_response,
    )
    db.add(agent_msg)
    db.commit()

    return ChatOut(response=ai_response, ticket_id=ticket_id)
