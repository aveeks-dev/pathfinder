from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import timedelta

from database import get_db
import models
import auth as auth_utils

router = APIRouter()


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str


class OnboardingRequest(BaseModel):
    location: str
    interests: List[str]
    grade: int


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    location: Optional[str]
    interests: List[str]
    grade: Optional[int]
    onboarding_complete: bool

    class Config:
        from_attributes = True


@router.post("/register", response_model=TokenResponse)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == req.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )
    hashed = auth_utils.get_password_hash(req.password)
    user = models.User(
        email=req.email,
        hashed_password=hashed,
        full_name=req.full_name,
        onboarding_complete=False,
    )
    user.interests = []
    db.add(user)
    db.commit()
    db.refresh(user)
    token = auth_utils.create_access_token(
        {"sub": user.email},
        expires_delta=timedelta(days=30),
    )
    return {"access_token": token, "token_type": "bearer"}


@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == req.email).first()
    if not user or not auth_utils.verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = auth_utils.create_access_token(
        {"sub": user.email},
        expires_delta=timedelta(days=30),
    )
    return {"access_token": token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: models.User = Depends(auth_utils.get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "location": current_user.location,
        "interests": current_user.interests,
        "grade": current_user.grade,
        "onboarding_complete": current_user.onboarding_complete,
    }


@router.put("/onboarding", response_model=UserResponse)
def complete_onboarding(
    req: OnboardingRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    if req.grade not in [9, 10, 11, 12]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Grade must be 9, 10, 11, or 12",
        )
    current_user.location = req.location
    current_user.interests = req.interests
    current_user.grade = req.grade
    current_user.onboarding_complete = True
    db.commit()
    db.refresh(current_user)
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "location": current_user.location,
        "interests": current_user.interests,
        "grade": current_user.grade,
        "onboarding_complete": current_user.onboarding_complete,
    }
