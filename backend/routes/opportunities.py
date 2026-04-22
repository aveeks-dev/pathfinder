from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel

from database import get_db
import models
import auth as auth_utils

router = APIRouter()


class OpportunityResponse(BaseModel):
    id: int
    title: str
    description: str
    organization: str
    category: str
    is_paid: bool
    is_remote: bool
    states: List[str]
    url: Optional[str]
    deadline: Optional[str]
    age_min: Optional[int]
    age_max: Optional[int]
    fields: List[str]
    is_saved: bool = False

    class Config:
        from_attributes = True


def opportunity_to_dict(opp: models.Opportunity, saved_ids: set) -> dict:
    return {
        "id": opp.id,
        "title": opp.title,
        "description": opp.description,
        "organization": opp.organization,
        "category": opp.category,
        "is_paid": opp.is_paid,
        "is_remote": opp.is_remote,
        "states": opp.states,
        "url": opp.url,
        "deadline": opp.deadline,
        "age_min": opp.age_min,
        "age_max": opp.age_max,
        "fields": opp.fields,
        "is_saved": opp.id in saved_ids,
    }


@router.get("", response_model=List[OpportunityResponse])
def list_opportunities(
    category: Optional[str] = Query(None),
    is_paid: Optional[bool] = Query(None),
    is_remote: Optional[bool] = Query(None),
    field: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(auth_utils.get_optional_user),
):
    query = db.query(models.Opportunity)

    if category:
        query = query.filter(models.Opportunity.category == category)
    if is_paid is not None:
        query = query.filter(models.Opportunity.is_paid == is_paid)
    if is_remote is not None:
        query = query.filter(models.Opportunity.is_remote == is_remote)

    opportunities = query.all()

    # Filter by field (JSON search)
    if field:
        opportunities = [o for o in opportunities if field.lower() in [f.lower() for f in o.fields]]

    # Filter by state (if states list is empty, it's national/available everywhere)
    if state:
        opportunities = [
            o for o in opportunities
            if len(o.states) == 0 or state.upper() in [s.upper() for s in o.states]
        ]

    # Text search
    if search:
        search_lower = search.lower()
        opportunities = [
            o for o in opportunities
            if search_lower in o.title.lower() or search_lower in o.description.lower()
        ]

    total = len(opportunities)
    opportunities = opportunities[skip: skip + limit]

    saved_ids = set()
    if current_user:
        saved = db.query(models.SavedOpportunity).filter(
            models.SavedOpportunity.user_id == current_user.id
        ).all()
        saved_ids = {s.opportunity_id for s in saved}

    return [opportunity_to_dict(o, saved_ids) for o in opportunities]


@router.get("/saved", response_model=List[OpportunityResponse])
def get_saved_opportunities(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    saved_records = db.query(models.SavedOpportunity).filter(
        models.SavedOpportunity.user_id == current_user.id
    ).all()
    saved_ids = {s.opportunity_id for s in saved_records}
    opportunities = [s.opportunity for s in saved_records]
    return [opportunity_to_dict(o, saved_ids) for o in opportunities]


@router.get("/{opportunity_id}", response_model=OpportunityResponse)
def get_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(auth_utils.get_optional_user),
):
    opp = db.query(models.Opportunity).filter(models.Opportunity.id == opportunity_id).first()
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")

    saved_ids = set()
    if current_user:
        saved = db.query(models.SavedOpportunity).filter(
            models.SavedOpportunity.user_id == current_user.id
        ).all()
        saved_ids = {s.opportunity_id for s in saved}

    return opportunity_to_dict(opp, saved_ids)


@router.post("/{opportunity_id}/save")
def toggle_save(
    opportunity_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    opp = db.query(models.Opportunity).filter(models.Opportunity.id == opportunity_id).first()
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")

    existing = db.query(models.SavedOpportunity).filter(
        models.SavedOpportunity.user_id == current_user.id,
        models.SavedOpportunity.opportunity_id == opportunity_id,
    ).first()

    if existing:
        db.delete(existing)
        db.commit()
        return {"saved": False, "message": "Opportunity removed from saved"}
    else:
        saved = models.SavedOpportunity(
            user_id=current_user.id,
            opportunity_id=opportunity_id,
        )
        db.add(saved)
        db.commit()
        return {"saved": True, "message": "Opportunity saved"}
