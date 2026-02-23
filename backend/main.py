from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from api.routes import router
from graph.neo4j_client import neo4j_client
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting GraphMind AI...")
    neo4j_client.connect()
    neo4j_client.create_schema()
    yield
    neo4j_client.close()
    logger.info("GraphMind AI shutdown complete.")

app = FastAPI(
    title="GraphMind AI",
    description="Knowledge Graph AI powered by Neo4j and LLM",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")

@app.get("/health")
async def health():
    neo4j_ok = neo4j_client.ping()
    return {
        "status": "healthy",
        "neo4j": "connected" if neo4j_ok else "disconnected",
        "version": "1.0.0"
    }
