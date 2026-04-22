import json
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    location = Column(String, nullable=True)  # US state abbreviation
    _interests = Column("interests", Text, default="[]")
    grade = Column(Integer, nullable=True)  # 9-12
    onboarding_complete = Column(Boolean, default=False)

    saved_opportunities = relationship("SavedOpportunity", back_populates="user")

    @property
    def interests(self):
        try:
            return json.loads(self._interests) if self._interests else []
        except Exception:
            return []

    @interests.setter
    def interests(self, value):
        self._interests = json.dumps(value) if value is not None else "[]"


class Opportunity(Base):
    __tablename__ = "opportunities"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    organization = Column(String, nullable=False)
    category = Column(String, nullable=False)  # research/internship/program/competition/scholarship
    is_paid = Column(Boolean, default=False)
    is_remote = Column(Boolean, default=False)
    _states = Column("states", Text, default="[]")  # empty = national
    url = Column(String, nullable=True)
    deadline = Column(String, nullable=True)
    age_min = Column(Integer, nullable=True)
    age_max = Column(Integer, nullable=True)
    _fields = Column("fields", Text, default="[]")
    created_at = Column(DateTime, default=datetime.utcnow)

    saved_by = relationship("SavedOpportunity", back_populates="opportunity")

    @property
    def states(self):
        try:
            return json.loads(self._states) if self._states else []
        except Exception:
            return []

    @states.setter
    def states(self, value):
        self._states = json.dumps(value) if value is not None else "[]"

    @property
    def fields(self):
        try:
            return json.loads(self._fields) if self._fields else []
        except Exception:
            return []

    @fields.setter
    def fields(self, value):
        self._fields = json.dumps(value) if value is not None else "[]"


class SavedOpportunity(Base):
    __tablename__ = "saved_opportunities"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    opportunity_id = Column(Integer, ForeignKey("opportunities.id"), nullable=False)
    saved_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="saved_opportunities")
    opportunity = relationship("Opportunity", back_populates="saved_by")
