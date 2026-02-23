from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from models.schemas import QueryRequest, BuildGraphRequest, GraphResponse
from services.document_service import DocumentService
from services.graph_service import GraphService
from services.query_service import QueryService
from graph.neo4j_client import neo4j_client
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

document_service = DocumentService()
graph_service = GraphService()
query_service = QueryService()

@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    try:
        content = await file.read()
        result = await document_service.process_file(file.filename, content)
        return {"success": True, "message": f"Processed {file.filename}", "data": result}
    except Exception as e:
        logger.error(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/build-graph")
async def build_graph(request: BuildGraphRequest):
    try:
        result = await graph_service.build_graph(request.document_id, request.text)
        return {"success": True, "message": "Graph built successfully", "data": result}
    except Exception as e:
        logger.error(f"Build graph error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/query")
async def query_graph(request: QueryRequest):
    try:
        result = await query_service.process_query(request.query, request.conversation_id)
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Query error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/graph-data")
async def get_graph_data():
    try:
        data = neo4j_client.get_graph_data()
        stats = neo4j_client.get_stats()
        return {"success": True, "data": data, "stats": stats}
    except Exception as e:
        logger.error(f"Graph data error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/stats")
async def get_stats():
    try:
        stats = neo4j_client.get_stats()
        return {"success": True, "data": stats}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/graph")
async def clear_graph():
    try:
        neo4j_client.clear_graph()
        return {"success": True, "message": "Graph cleared"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
