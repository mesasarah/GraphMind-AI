from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class QueryRequest(BaseModel):
    query: str
    conversation_id: Optional[str] = "default"

class BuildGraphRequest(BaseModel):
    document_id: Optional[str] = None
    text: str

class GraphResponse(BaseModel):
    success: bool
    message: Optional[str] = None
    data: Optional[Dict[str, Any]] = None

class Entity(BaseModel):
    name: str
    type: str
    properties: Optional[Dict[str, Any]] = {}

class Relationship(BaseModel):
    source: str
    target: str
    type: str
    properties: Optional[Dict[str, Any]] = {}

class ExtractionResult(BaseModel):
    entities: List[Entity]
    relationships: List[Relationship]
    confidence: float = 0.8
