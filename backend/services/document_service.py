import io
import logging
from typing import Dict, Any
from services.graph_service import GraphService

logger = logging.getLogger(__name__)
graph_service = GraphService()

class DocumentService:
    async def process_file(self, filename: str, content: bytes) -> Dict[str, Any]:
        text = self._extract_text(filename, content)
        
        if not text.strip():
            raise ValueError("Could not extract text from file")
        
        # Build graph from extracted text
        result = await graph_service.build_graph(document_id=filename, text=text)
        
        return {
            "filename": filename,
            "text_length": len(text),
            "preview": text[:500],
            **result
        }

    def _extract_text(self, filename: str, content: bytes) -> str:
        ext = filename.lower().split(".")[-1] if "." in filename else "txt"
        
        if ext == "pdf":
            return self._extract_pdf(content)
        elif ext in ("txt", "md", "rst"):
            return content.decode("utf-8", errors="ignore")
        else:
            # Try as text
            return content.decode("utf-8", errors="ignore")

    def _extract_pdf(self, content: bytes) -> str:
        try:
            import pypdf
            reader = pypdf.PdfReader(io.BytesIO(content))
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            return text
        except ImportError:
            logger.warning("pypdf not installed, treating PDF as text")
            return content.decode("utf-8", errors="ignore")
        except Exception as e:
            logger.error(f"PDF extraction error: {e}")
            return ""
