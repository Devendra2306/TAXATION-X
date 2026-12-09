from sqlalchemy import Column, ForeignKey, Integer, JSON, String

from ..database import Base


class Form16Import(Base):
    __tablename__ = "form16_imports"

    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    assessment_year = Column(String, nullable=False)
    fingerprint = Column(String(64), nullable=False)
    employers = Column(JSON, nullable=False)
