from sqlalchemy import Column, Integer, String, Text, LargeBinary, TIMESTAMP
from database import Base
from sqlalchemy.sql import func

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())


class UploadDB(Base):
    __tablename__ = "uploads_db"

    id = Column(Integer, primary_key=True, index=True)
    option_value = Column(String(255))
    problem_detail = Column(Text)
    file_name = Column(String(255))
    file_data = Column(LargeBinary)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
