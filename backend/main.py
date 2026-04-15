from fastapi import FastAPI, Request
from pydantic import BaseModel
from qdrant_client import QdrantClient
from langchain_huggingface import HuggingFaceEmbeddings

app = FastAPI()

qdrant_client = QdrantClient(path="./qdrant_db")
embeddings_model = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
COLLECTION_NAME = "civic_healthcare_context"

@app.post("/search-codebase")
async def search_codebase(request: Request):
    data = await request.json()
    try:
        tool_call = data['message']['toolCalls'][0]
        search_query = tool_call['function']['arguments']['query']
        call_id = tool_call['id']
    except KeyError:
        return {"error": "Invalid payload"}

    # Embed query and search local Qdrant
    query_vector = embeddings_model.embed_query(search_query)
    search_results = qdrant_client.search(
        collection_name=COLLECTION_NAME, query_vector=query_vector, limit=2 
    )

    # Format context for Vapi
    context_string = "".join([f"Source: {h.payload['source']}\nInfo: {h.payload['text']}\n\n" for h in search_results])
    if not context_string:
        context_string = "No relevant information found."

    return {"results": [{"toolCallId": call_id, "result": context_string}]}