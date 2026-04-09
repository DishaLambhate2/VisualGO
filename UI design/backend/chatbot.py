from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from gemini import ask_gemini
from typing import Optional

router = APIRouter()

class ChatRequest(BaseModel):
    question: str
    data_summary: Optional[str] = None # Information about the uploaded file

@router.post("/api/chat")
def chat(req: ChatRequest):
    try:
        # Pass the data_summary context to Gemini
        answer = ask_gemini(req.question, data_context=req.data_summary)
        return {"answer": answer}
    except Exception as e:
        print(f"Chat Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

