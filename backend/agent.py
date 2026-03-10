import os
from typing import Annotated, TypedDict, List, Dict, Any
from langchain_groq import ChatGroq
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, ToolMessage
from langchain_core.tools import tool
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode
from sqlalchemy.orm import Session
from database import SessionLocal, HCP, Interaction
import json
import datetime

# --- Tools ---

@tool
def log_interaction(hcp_id: int, topic: str, summary: str, sentiment: str, key_takeaways: str, next_steps: str, interaction_type: str = "Face-to-Face"):
    """
    Logs a completed interaction with an HCP.
    Ensures all medical compliance details are captured including sentiment and next steps.
    """
    db: Session = SessionLocal()
    try:
        interaction = Interaction(
            hcp_id=hcp_id,
            topic=topic,
            summary=summary,
            sentiment=sentiment,
            key_takeaways=key_takeaways,
            next_steps=next_steps,
            type=interaction_type,
            date=datetime.datetime.utcnow()
        )
        db.add(interaction)
        db.commit()
        db.refresh(interaction)
        return {"status": "success", "interaction_id": interaction.id, "message": "Interaction logged successfully."}
    except Exception as e:
        return {"status": "error", "message": str(e)}
    finally:
        db.close()

@tool
def edit_interaction(interaction_id: int, updates: Dict[str, Any]):
    """
    Modifies an existing interaction log. 
    Use this to correct errors or add missing details to a previous log.
    """
    db: Session = SessionLocal()
    try:
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return {"status": "error", "message": "Interaction not found."}
        
        for key, value in updates.items():
            if hasattr(interaction, key):
                setattr(interaction, key, value)
        
        db.commit()
        return {"status": "success", "message": f"Interaction {interaction_id} updated."}
    except Exception as e:
        return {"status": "error", "message": str(e)}
    finally:
        db.close()

@tool
def hcp_lookup(name: str):
    """
    Searches for HCP details by name to get their ID, specialty, and hospital.
    Use this before logging an interaction if the ID is unknown.
    """
    db: Session = SessionLocal()
    try:
        hcp = db.query(HCP).filter(HCP.name.ilike(f"%{name}%")).first()
        if hcp:
            return {
                "id": hcp.id,
                "name": hcp.name,
                "specialty": hcp.specialty,
                "hospital": hcp.hospital
            }
        else:
            return {"status": "not_found", "message": "HCP not found in database."}
    finally:
        db.close()

@tool
def schedule_followup(interaction_id: int, followup_date: str, task_description: str):
    """
    Schedules a follow-up task for a logged interaction.
    Date should be in YYYY-MM-DD format.
    """
    # In a real system, this would write to a 'Tasks' or 'Calendar' table.
    # For this conceptual outline, we'll return a success status.
    return {
        "status": "scheduled",
        "interaction_id": interaction_id,
        "date": followup_date,
        "task": task_description,
        "message": "Follow-up scheduled in CRM calendar."
    }

@tool
def generate_interaction_summary(text: str):
    """
    Uses the LLM to extract structured entities and summarize raw notes from a field representative.
    Returns keys: topic, summary, sentiment, key_takeaways, next_steps.
    """
    # This tool is essentially a wrapper around a specific LLM prompt for extraction.
    # We will let the agent call its own reasoning or use this as a helper.
    return {"status": "ready_for_extraction", "prompt_hint": "Please provide the raw notes for extraction."}

tools = [log_interaction, edit_interaction, hcp_lookup, schedule_followup, generate_interaction_summary]

# --- Workflow Definition ---

class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], "The messages in the conversation"]
    hcp_context: Dict[str, Any]

def call_model(state: AgentState):
    llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0)
    llm_with_tools = llm.bind_tools(tools)
    system_prompt = (
        "You are an AI-First HCP CRM Assistant for medical field representatives. "
        "Your goal is to help them log interactions accurately and efficiently. "
        "You can search for HCPs, log new interactions, edit existing ones, and schedule follow-ups. "
        "When a rep provides meeting notes, extract the topic, summary, sentiment, key takeaways, and next steps, "
        "then use the log_interaction tool to save it. Always be professional and concise."
    )
    messages = [HumanMessage(content=system_prompt)] + state["messages"]
    response = llm_with_tools.invoke(messages)
    return {"messages": [response]}

def call_tools(state: AgentState):
    tool_node = ToolNode(tools)
    return tool_node.invoke(state)

def should_continue(state: AgentState):
    last_message = state["messages"][-1]
    if last_message.tool_calls:
        return "tools"
    return END

# Creating the Graph
workflow = StateGraph(AgentState)

workflow.add_node("agent", call_model)
workflow.add_node("tools", call_tools)

workflow.set_entry_point("agent")
workflow.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
workflow.add_edge("tools", "agent")

app_agent = workflow.compile()
