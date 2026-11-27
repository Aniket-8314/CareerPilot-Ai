from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import JobInteraction, User, UserMemory
from app.schemas import JobInteractionOut, UserMemoryOut, UserMemoryUpdate

router = APIRouter(prefix="/api/memory", tags=["Persistent Memory"])


def _ensure_memory(db: Session, user_id: int) -> UserMemory:
    mem = db.query(UserMemory).filter(UserMemory.user_id == user_id).first()
    if not mem:
        mem = UserMemory(user_id=user_id)
        db.add(mem)
        db.commit()
        db.refresh(mem)
    return mem


@router.get("", response_model=UserMemoryOut)
def get_memory(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mem = _ensure_memory(db, current_user.id)
    return UserMemoryOut.model_validate(mem)


@router.put("", response_model=UserMemoryOut)
def update_memory(
    payload: UserMemoryUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mem = _ensure_memory(db, current_user.id)
    data = payload.model_dump(exclude_unset=True)
    for field, val in data.items():
        setattr(mem, field, val)
    db.commit()
    db.refresh(mem)
    return UserMemoryOut.model_validate(mem)


@router.get("/interactions", response_model=list[JobInteractionOut])
def list_interactions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(JobInteraction)
        .options(joinedload(JobInteraction.job))
        .filter(JobInteraction.user_id == current_user.id)
        .order_by(JobInteraction.created_at.desc())
        .all()
    )
    return [JobInteractionOut.model_validate(r) for r in rows]
