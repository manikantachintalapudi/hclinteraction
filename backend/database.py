from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import datetime

# Use SQLite for local development, can be replaced with DATABASE_URL for Postgres/MySQL
SQLALCHEMY_DATABASE_URL = "sqlite:///./hcp_crm.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    specialty = Column(String)
    hospital = Column(String)
    email = Column(String, unique=True, index=True)

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"))
    date = Column(DateTime, default=datetime.datetime.utcnow)
    type = Column(String) # e.g., Face-to-Face, Virtual, Call
    topic = Column(String)
    summary = Column(Text)
    sentiment = Column(String) # Positive, Neutral, Negative
    key_takeaways = Column(Text)
    next_steps = Column(Text)

Base.metadata.create_all(bind=engine)
