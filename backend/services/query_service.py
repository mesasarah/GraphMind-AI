import logging
import re
from typing import Dict, Any, List
from llm.ollama_client import ollama_client
from graph.neo4j_client import neo4j_client

logger = logging.getLogger(__name__)

# In-memory conversation store
conversations: Dict[str, List[Dict]] = {}

FALLBACK_QUERIES = [
    "MATCH (n) RETURN n.name as name, labels(n) as type LIMIT 20",
    "MATCH (n)-[r]->(m) RETURN n.name as source, type(r) as relationship, m.name as target LIMIT 20",
]

class QueryService:
    async def process_query(self, question: str, conversation_id: str = "default") -> Dict[str, Any]:
        # Get conversation history
        history = conversations.get(conversation_id, [])
        
        # Build context-aware question
        context_question = self._build_contextual_question(question, history)
        
        # Generate Cypher query
        cypher = await ollama_client.generate_cypher(context_question)
        logger.info(f"Generated Cypher: {cypher}")
        
        # Execute query
        results = []
        cypher_error = None
        try:
            results = neo4j_client.execute_cypher(cypher)
        except Exception as e:
            cypher_error = str(e)
            logger.warning(f"Cypher failed: {e}, trying fallback")
            try:
                # Fallback to simple query
                results = neo4j_client.execute_cypher(FALLBACK_QUERIES[0])
            except:
                results = []
        
        # Generate explanation
        explanation = await ollama_client.explain_results(question, results)
        
        # Extract confidence score
        confidence = self._extract_confidence(explanation)
        
        # Update conversation history
        history.append({"role": "user", "content": question})
        history.append({"role": "assistant", "content": explanation})
        conversations[conversation_id] = history[-20:]  # Keep last 20 messages
        
        return {
            "question": question,
            "cypher": cypher,
            "results": results,
            "explanation": explanation,
            "confidence": confidence,
            "cypher_error": cypher_error,
            "result_count": len(results)
        }

    def _build_contextual_question(self, question: str, history: List[Dict]) -> str:
        if not history:
            return question
        
        # Include last 2 exchanges for context
        recent = history[-4:]
        context_parts = []
        for msg in recent:
            role = "User" if msg["role"] == "user" else "Assistant"
            context_parts.append(f"{role}: {msg['content'][:200]}")
        
        context = "\n".join(context_parts)
        return f"Previous conversation:\n{context}\n\nCurrent question: {question}"

    def _extract_confidence(self, text: str) -> float:
        match = re.search(r'\[Confidence:\s*([\d.]+)\]', text)
        if match:
            try:
                return float(match.group(1))
            except:
                pass
        return 0.75
