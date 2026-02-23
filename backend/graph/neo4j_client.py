from neo4j import GraphDatabase
from typing import List, Dict, Any, Optional
import os
import logging

logger = logging.getLogger(__name__)

NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "Password")

class Neo4jClient:
    def __init__(self):
        self.driver = None

    def connect(self):
        try:
            self.driver = GraphDatabase.driver(
                NEO4J_URI,
                auth=(NEO4J_USER, NEO4J_PASSWORD),
                max_connection_pool_size=50
            )
            self.driver.verify_connectivity()
            logger.info("Neo4j connected successfully")
        except Exception as e:
            logger.warning(f"Neo4j connection failed: {e}. Running in demo mode.")
            self.driver = None

    def ping(self) -> bool:
        if not self.driver:
            return False
        try:
            self.driver.verify_connectivity()
            return True
        except:
            return False

    def close(self):
        if self.driver:
            self.driver.close()

    def create_schema(self):
        if not self.driver:
            return
        with self.driver.session() as session:
            constraints = [
                "CREATE CONSTRAINT entity_name IF NOT EXISTS FOR (e:Entity) REQUIRE e.name IS UNIQUE",
                "CREATE CONSTRAINT person_name IF NOT EXISTS FOR (p:Person) REQUIRE p.name IS UNIQUE",
                "CREATE CONSTRAINT org_name IF NOT EXISTS FOR (o:Organization) REQUIRE o.name IS UNIQUE",
                "CREATE CONSTRAINT concept_name IF NOT EXISTS FOR (c:Concept) REQUIRE c.name IS UNIQUE",
                "CREATE CONSTRAINT topic_name IF NOT EXISTS FOR (t:Topic) REQUIRE t.name IS UNIQUE",
            ]
            for constraint in constraints:
                try:
                    session.run(constraint)
                except Exception as e:
                    logger.debug(f"Constraint may already exist: {e}")

    def merge_entity(self, name: str, entity_type: str, properties: Dict = {}):
        if not self.driver:
            return
        label = self._normalize_label(entity_type)
        with self.driver.session() as session:
            query = f"""
            MERGE (e:{label} {{name: $name}})
            SET e += $props
            SET e.type = $type
            SET e.updatedAt = timestamp()
            RETURN e
            """
            session.run(query, name=name, props=properties, type=entity_type)

    def merge_relationship(self, source: str, target: str, rel_type: str, properties: Dict = {}):
        if not self.driver:
            return
        rel_type_clean = rel_type.upper().replace(" ", "_").replace("-", "_")
        with self.driver.session() as session:
            query = f"""
            MATCH (a {{name: $source}})
            MATCH (b {{name: $target}})
            MERGE (a)-[r:{rel_type_clean}]->(b)
            SET r += $props
            SET r.createdAt = timestamp()
            RETURN r
            """
            try:
                session.run(query, source=source, target=target, props=properties)
            except Exception as e:
                logger.error(f"Relationship merge error: {e}")

    def execute_cypher(self, query: str, params: Dict = {}) -> List[Dict]:
        if not self.driver:
            return []
        try:
            with self.driver.session() as session:
                result = session.run(query, **params)
                return [dict(record) for record in result]
        except Exception as e:
            logger.error(f"Cypher execution error: {e}")
            raise

    def get_graph_data(self) -> Dict:
        if not self.driver:
            return {"nodes": [], "edges": []}
        with self.driver.session() as session:
            result = session.run("""
            MATCH (n)
            OPTIONAL MATCH (n)-[r]->(m)
            RETURN n, r, m
            LIMIT 200
            """)
            nodes = {}
            edges = []
            for record in result:
                n = record["n"]
                if n:
                    node_id = str(n.element_id)
                    if node_id not in nodes:
                        nodes[node_id] = {
                            "id": node_id,
                            "name": n.get("name", "Unknown"),
                            "type": list(n.labels)[0] if n.labels else "Entity",
                            "properties": dict(n)
                        }
                m = record["m"]
                r = record["r"]
                if m and r:
                    m_id = str(m.element_id)
                    if m_id not in nodes:
                        nodes[m_id] = {
                            "id": m_id,
                            "name": m.get("name", "Unknown"),
                            "type": list(m.labels)[0] if m.labels else "Entity",
                            "properties": dict(m)
                        }
                    edges.append({
                        "id": str(r.element_id),
                        "source": str(n.element_id),
                        "target": m_id,
                        "type": r.type,
                        "properties": dict(r)
                    })
            return {"nodes": list(nodes.values()), "edges": edges}

    def get_stats(self) -> Dict:
        if not self.driver:
            return {"nodes": 0, "relationships": 0, "labels": []}
        with self.driver.session() as session:
            node_count = session.run("MATCH (n) RETURN count(n) as count").single()["count"]
            rel_count = session.run("MATCH ()-[r]->() RETURN count(r) as count").single()["count"]
            labels = session.run("CALL db.labels() YIELD label RETURN collect(label) as labels").single()["labels"]
            return {"nodes": node_count, "relationships": rel_count, "labels": labels}

    def clear_graph(self):
        if not self.driver:
            return
        with self.driver.session() as session:
            session.run("MATCH (n) DETACH DELETE n")

    def _normalize_label(self, entity_type: str) -> str:
        mapping = {
            "person": "Person",
            "organization": "Organization",
            "org": "Organization",
            "concept": "Concept",
            "topic": "Topic",
            "entity": "Entity",
        }
        return mapping.get(entity_type.lower(), "Entity")

neo4j_client = Neo4jClient()
