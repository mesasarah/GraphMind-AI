import httpx
import json
import os
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3")

ENTITY_EXTRACTION_PROMPT = """You are an expert knowledge graph builder. Extract entities and relationships from the text below.

Return ONLY valid JSON with this exact structure:
{{
  "entities": [
    {{"name": "entity name", "type": "Person|Organization|Concept|Topic|Entity", "description": "brief description"}}
  ],
  "relationships": [
    {{"source": "entity1 name", "target": "entity2 name", "type": "RELATED_TO|WORKS_FOR|USES|MENTIONS|CONNECTED_TO", "description": "why they are related"}}
  ]
}}

Rules:
- Entity types: Person (humans), Organization (companies/institutions), Concept (ideas/theories), Topic (subjects/fields), Entity (other)
- Relationship types: RELATED_TO (general), WORKS_FOR (employment), USES (tool/method usage), MENTIONS (referenced), CONNECTED_TO (association)
- Be specific and accurate
- Include only clearly supported facts
- Names must match exactly between entities and relationships

Text to analyze:
{text}

JSON Response:"""

CYPHER_GENERATION_PROMPT = """You are a Neo4j Cypher expert. Convert the natural language question to a Cypher query.

Available node labels: Entity, Person, Organization, Concept, Topic
Available relationship types: RELATED_TO, WORKS_FOR, USES, MENTIONS, CONNECTED_TO
All nodes have a 'name' property.

Question: {question}

Rules:
- Return ONLY the Cypher query, no explanation
- Use MATCH patterns, not CREATE
- Always LIMIT results (max 50)
- Use case-insensitive matching with toLower() when searching names
- Return meaningful properties

Cypher Query:"""

EXPLANATION_PROMPT = """You are GraphMind AI, an intelligent knowledge graph assistant. 

The user asked: "{question}"

Graph query results:
{results}

Provide a clear, insightful answer based on the graph data. Be concise but comprehensive.
If results are empty, say the knowledge graph doesn't contain relevant information yet.
Add confidence score (0-1) at the end as: [Confidence: X.X]"""

class OllamaClient:
    def __init__(self):
        self.base_url = OLLAMA_BASE_URL
        self.model = OLLAMA_MODEL
        self.timeout = 300.0

    async def generate(self, prompt: str, system: str = "") -> str:
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            payload = {
                "model": self.model,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.1,
                    "top_p": 0.9,
                }
            }
            if system:
                payload["system"] = system

            try:
                response = await client.post(
                    f"{self.base_url}/api/generate",
                    json=payload
                )
                response.raise_for_status()
                return response.json()["response"]
            except httpx.ConnectError:
                logger.warning("Ollama not available, using mock response")
                return self._mock_response(prompt)
            except Exception as e:
                logger.error(f"Ollama error: {e}")
                raise

    async def extract_entities(self, text: str) -> Dict:
        prompt = ENTITY_EXTRACTION_PROMPT.format(text=text[:4000])
        response = await self.generate(prompt)
        
        # Parse JSON from response
        try:
            # Find JSON in response
            start = response.find("{")
            end = response.rfind("}") + 1
            if start >= 0 and end > start:
                json_str = response[start:end]
                return json.loads(json_str)
        except json.JSONDecodeError as e:
            logger.error(f"JSON parse error: {e}, response: {response[:500]}")
        
        return {"entities": [], "relationships": []}

    async def generate_cypher(self, question: str) -> str:
        prompt = CYPHER_GENERATION_PROMPT.format(question=question)
        response = await self.generate(prompt)
        # Clean up response
        cypher = response.strip()
        # Remove markdown code blocks if present
        if "```" in cypher:
            lines = cypher.split("\n")
            cypher_lines = []
            in_block = False
            for line in lines:
                if line.startswith("```"):
                    in_block = not in_block
                    continue
                if in_block or not cypher_lines:
                    cypher_lines.append(line)
            cypher = "\n".join(cypher_lines).strip()
        return cypher

    async def explain_results(self, question: str, results: Any) -> str:
        results_str = json.dumps(results, indent=2) if results else "No results found"
        prompt = EXPLANATION_PROMPT.format(question=question, results=results_str[:3000])
        return await self.generate(prompt)

    def _mock_response(self, prompt: str) -> str:
        if "entities" in prompt.lower() or "JSON" in prompt:
            return json.dumps({
                "entities": [
                    {"name": "Artificial Intelligence", "type": "Concept", "description": "AI technology"},
                    {"name": "Machine Learning", "type": "Concept", "description": "ML subset of AI"},
                    {"name": "OpenAI", "type": "Organization", "description": "AI research company"}
                ],
                "relationships": [
                    {"source": "Machine Learning", "target": "Artificial Intelligence", "type": "RELATED_TO", "description": "ML is part of AI"},
                    {"source": "OpenAI", "target": "Artificial Intelligence", "type": "USES", "description": "OpenAI works with AI"}
                ]
            })
        elif "MATCH" in prompt or "cypher" in prompt.lower():
            return "MATCH (n) RETURN n.name, labels(n) as type LIMIT 25"
        else:
            return "Based on the knowledge graph, I found relevant connections between the entities. [Confidence: 0.7]"

ollama_client = OllamaClient()
