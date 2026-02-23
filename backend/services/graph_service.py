import logging
from typing import Dict, Any, List
from llm.ollama_client import ollama_client
from graph.neo4j_client import neo4j_client

logger = logging.getLogger(__name__)

class GraphService:
    async def build_graph(self, document_id: str = None, text: str = "") -> Dict[str, Any]:
        logger.info(f"Building graph for document: {document_id}")
        
        # Split text into chunks for large documents
        chunks = self._chunk_text(text, chunk_size=3000)
        total_entities = 0
        total_relationships = 0
        
        for i, chunk in enumerate(chunks):
            logger.info(f"Processing chunk {i+1}/{len(chunks)}")
            extraction = await ollama_client.extract_entities(chunk)
            
            entities = extraction.get("entities", [])
            relationships = extraction.get("relationships", [])
            
            # Store entities
            for entity in entities:
                name = entity.get("name", "").strip()
                if name:
                    props = {
                        "description": entity.get("description", ""),
                        "source": document_id or "manual",
                        "confidence": entity.get("confidence", 0.8)
                    }
                    neo4j_client.merge_entity(name, entity.get("type", "Entity"), props)
                    total_entities += 1
            
            # Store relationships
            for rel in relationships:
                source = rel.get("source", "").strip()
                target = rel.get("target", "").strip()
                rel_type = rel.get("type", "RELATED_TO")
                if source and target:
                    props = {"description": rel.get("description", ""), "source": document_id or "manual"}
                    neo4j_client.merge_relationship(source, target, rel_type, props)
                    total_relationships += 1
        
        return {
            "entities_created": total_entities,
            "relationships_created": total_relationships,
            "chunks_processed": len(chunks)
        }

    def _chunk_text(self, text: str, chunk_size: int = 3000) -> List[str]:
        if len(text) <= chunk_size:
            return [text]
        
        chunks = []
        words = text.split()
        current_chunk = []
        current_len = 0
        
        for word in words:
            current_chunk.append(word)
            current_len += len(word) + 1
            if current_len >= chunk_size:
                chunks.append(" ".join(current_chunk))
                current_chunk = []
                current_len = 0
        
        if current_chunk:
            chunks.append(" ".join(current_chunk))
        
        return chunks
