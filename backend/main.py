from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func
import database as db
from agent import app_agent
from langchain_core.messages import HumanMessage, AIMessage
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="AI-First HCP CRM API")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Models ---

class ChatMessage(BaseModel):
    text: str
    history: List[Dict[str, str]] = []

class InteractionCreate(BaseModel):
    hcp_id: int
    topic: str
    summary: str
    sentiment: str
    key_takeaways: str
    next_steps: str
    type: str = "Face-to-Face"

# --- DB Dependency ---
def get_db():
    session = db.SessionLocal()
    try:
        yield session
    finally:
        session.close()

# --- Endpoints ---

@app.post("/chat")
async def chat_with_agent(message: ChatMessage):
    """
    Endpoint to interact with the LangGraph agent via chat.
    """
    # Convert history to LangChain messages
    messages = []
    for m in message.history:
        if m["role"] == "user":
            messages.append(HumanMessage(content=m["content"]))
        else:
            messages.append(AIMessage(content=m["content"]))
    
    messages.append(HumanMessage(content=message.text))
    
    try:
        result = app_agent.invoke({"messages": messages, "hcp_context": {}})
        last_msg = result["messages"][-1]
        return {"response": last_msg.content, "tool_calls": getattr(last_msg, "tool_calls", [])}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/hcps")
def get_hcps(sqlalchemy_db: Session = Depends(get_db)):
    return sqlalchemy_db.query(db.HCP).all()

@app.post("/interactions")
def create_interaction(interaction: InteractionCreate, sqlalchemy_db: Session = Depends(get_db)):
    new_interaction = db.Interaction(**interaction.dict())
    sqlalchemy_db.add(new_interaction)
    sqlalchemy_db.commit()
    sqlalchemy_db.refresh(new_interaction)
    return new_interaction

@app.get("/interactions")
def get_interactions(sqlalchemy_db: Session = Depends(get_db)):
    return sqlalchemy_db.query(db.Interaction).all()

# New endpoint: interaction stats per HCP (for chart)
@app.get("/stats")
def get_stats(sqlalchemy_db: Session = Depends(get_db)):
    """Return a list of HCP names with their interaction counts for charting."""
    results = (
        sqlalchemy_db.query(db.HCP.name, func.count(db.Interaction.id))
        .outerjoin(db.Interaction, db.HCP.id == db.Interaction.hcp_id)
        .group_by(db.HCP.name)
        .all()
    )
    return [{"hcp": name, "count": cnt} for name, cnt in results]

# --- Seed Data ---
@app.on_event("startup")
def seed_data():
    session = db.SessionLocal()
    if session.query(db.HCP).count() == 0:
        hcp1 = db.HCP(name="Dr. Sarah Chen", specialty="Oncology", hospital="Metro General", email="sarah.chen@example.com")
        hcp2 = db.HCP(name="Dr. James Wilson", specialty="Cardiology", hospital="Heart Institute", email="j.wilson@example.com")
        session.add(hcp1)
        session.add(hcp2)
        session.commit()
    session.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
