# GraphMind AI 🧠⬡

A production-ready Knowledge Graph AI system powered by **Neo4j**, **Ollama Llama3**, and **FastAPI + React**.

## Architecture

```
graphmind/
├── backend/
│   ├── api/           # FastAPI routes
│   ├── services/      # Business logic
│   ├── llm/           # Ollama/LLM client
│   ├── graph/         # Neo4j client
│   ├── models/        # Pydantic schemas
│   └── main.py
├── frontend/
│   └── src/
│       ├── components/ # React components
│       ├── utils/      # API utilities
│       └── App.jsx
└── README.md
```

## Prerequisites

1. **Python 3.10+**
2. **Node.js 18+**
3. **Neo4j** (local or Docker)
4. **Ollama** with Llama3 model

## Quick Start

### 1. Install Neo4j

**Option A - Docker (recommended):**
```bash
docker run -d \
  --name neo4j \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/password \
  neo4j:5
```

**Option B - [Neo4j Desktop](https://neo4j.com/download/)**

### 2. Install Ollama + Llama3

```bash
# Install Ollama: https://ollama.ai
curl -fsSL https://ollama.ai/install.sh | sh

# Pull Llama3 model
ollama pull llama3
```

### 3. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your Neo4j credentials

# Run backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run frontend
npm run dev
```

### 5. Access the App

Open **http://localhost:5173** in your browser.

## Usage

1. **Upload Documents**: Drag & drop PDF/TXT files or paste text in the sidebar
2. **Build Graph**: The LLM automatically extracts entities and relationships
3. **Query**: Ask natural language questions in the chat interface
4. **Visualize**: Switch to the Graph tab to explore the knowledge network

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | System health check |
| `POST` | `/api/upload` | Upload and process a document |
| `POST` | `/api/build-graph` | Build graph from raw text |
| `POST` | `/api/query` | Natural language query |
| `GET` | `/api/graph-data` | Get all nodes and edges |
| `GET` | `/api/stats` | Graph statistics |
| `DELETE` | `/api/graph` | Clear the graph |

## Environment Variables

```env
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=password
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3
```

## Graph Schema

**Node Labels:**
- `Person` - Human individuals
- `Organization` - Companies, institutions
- `Concept` - Ideas, theories, technologies
- `Topic` - Subjects, fields of study
- `Entity` - General entities

**Relationship Types:**
- `RELATED_TO` - General connection
- `WORKS_FOR` - Employment relationship
- `USES` - Tool/method usage
- `MENTIONS` - Reference
- `CONNECTED_TO` - Association

## Docker (Optional)

```bash
# Full stack with Docker Compose
docker-compose up -d
```

## Troubleshooting

**Neo4j not connecting:** The app runs in "Demo Mode" - you can still test LLM extraction without Neo4j.

**Ollama errors:** Ensure `ollama serve` is running and `ollama pull llama3` completed.

**Slow responses:** Llama3 can take 10-60 seconds for extraction. Consider using `llama3:8b` for speed.
