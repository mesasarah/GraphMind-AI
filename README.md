# GraphMind AI 🧠⬡

**GraphMind AI** is a production-ready **Knowledge Graph AI platform** that converts unstructured text and documents into an interactive knowledge graph.

It uses **Large Language Models (Llama3 via Ollama)** to extract entities and relationships from text, stores them in **Neo4j**, and allows users to **query the graph using natural language** through a clean web interface built with **React and FastAPI**.

---

# ✦ Features

### 🧠 AI-Powered Entity Extraction
Automatically identifies entities and relationships from documents using Llama3.

### ⬡ Knowledge Graph Construction
Stores extracted entities as nodes and relationships inside Neo4j.

### 💬 Natural Language Queries
Ask questions about your documents and retrieve graph-based insights.

### 📊 Graph Visualization
Explore connections between entities through an interactive graph view.

### 📄 Document Processing
Upload or paste text to automatically generate a knowledge graph.

### ⚡ Production-Ready Architecture
Modular backend services and scalable architecture.

---

# ✦ Tech Stack

| Layer | Technology |
|------|-------------|
| Frontend | React + Vite |
| Backend | FastAPI (Python) |
| AI Model | Llama3 via Ollama |
| Database | Neo4j |
| Data Validation | Pydantic |
| API | REST API |

---

# ✦ Architecture

```
graphmind/
├── backend/
│   ├── api/           # FastAPI routes
│   ├── services/      # Business logic
│   ├── llm/           # LLM client (Ollama)
│   ├── graph/         # Neo4j client
│   ├── models/        # Pydantic schemas
│   └── main.py
│
├── frontend/
│   └── src/
│       ├── components/ # React components
│       ├── utils/      # API utilities
│       └── App.jsx
│
└── README.md
```

---

# ✦ How It Works

1. Upload a document or paste text.
2. Llama3 extracts entities and relationships.
3. Extracted data is stored in Neo4j as nodes and edges.
4. Users can query the knowledge graph using natural language.
5. Results are visualized in an interactive graph interface.

---

# ✦ Prerequisites

Make sure you have the following installed:

- Python 3.10+
- Node.js 18+
- Neo4j
- Ollama
- Llama3 model

---

# ✦ Quick Start

## 1. Install Neo4j

### Option A – Docker

```bash
docker run -d \
  --name neo4j \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/password \
  neo4j:5
```

### Option B – Neo4j Desktop

Download and install Neo4j Desktop.

---

## 2. Install Ollama and Llama3

Install Ollama:

```bash
curl -fsSL https://ollama.ai/install.sh | sh
```

Pull the Llama3 model:

```bash
ollama pull llama3
```

---

## 3. Backend Setup

```bash
cd backend

python -m venv venv
source venv/bin/activate
# Windows:
# venv\Scripts\activate

pip install -r requirements.txt

cp .env.example .env
# Edit .env with Neo4j credentials

uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

---

## 4. Frontend Setup

```bash
cd frontend

npm install
npm run dev
```

---

## 5. Open the Application

Open in browser:

```
http://localhost:5173
```

---

# ✦ API Endpoints

| Method | Endpoint | Description |
|------|-------------|-------------|
| GET | /health | System health check |
| POST | /api/upload | Upload document |
| POST | /api/build-graph | Build graph from text |
| POST | /api/query | Natural language query |
| GET | /api/graph-data | Retrieve graph nodes & edges |
| GET | /api/stats | Graph statistics |
| DELETE | /api/graph | Clear graph |

---

# ✦ Environment Variables

Create a `.env` file inside `backend`:

```
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=password
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3
```

---

# ✦ Graph Schema

### Node Types

- Person
- Organization
- Concept
- Topic
- Entity

### Relationship Types

- RELATED_TO
- WORKS_FOR
- USES
- MENTIONS
- CONNECTED_TO

---

# ✦ Docker (Optional)

Run full stack with Docker:

```bash
docker-compose up -d
```

---

# ✦ Troubleshooting

**Neo4j connection issues**  
The system will run in demo mode and still allow LLM extraction.

**Ollama errors**  
Make sure Ollama server is running:

```bash
ollama serve
```

**Slow responses**  
Llama3 can take 10–60 seconds for extraction.  
For faster responses use:

```
llama3:8b
```

---

# ✦ Future Improvements

- Multi-document graph merging
- Graph embeddings for semantic search
- Real-time collaborative graph editing
- Advanced graph analytics

---

# ✦ License

MIT License
