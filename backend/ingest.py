import os
from langchain_community.document_loaders import TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from qdrant_client import QdrantClient
from qdrant_client.http import models

# Initialize local Qdrant
client = QdrantClient(path="./qdrant_db")
collection_name = "civic_healthcare_context"

# Initialize local CPU embeddings
embeddings_model = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

try:
    client.get_collection(collection_name)
    print("Collection exists.")
except Exception:
    client.create_collection(
        collection_name=collection_name,
        vectors_config=models.VectorParams(size=384, distance=models.Distance.COSINE),
    )
    print("Created new collection.")

# Load the plain text file
print("Reading health_policy.txt...")
loader = TextLoader("health_policy.txt", encoding="utf-8")
documents = loader.load()

# Split the text
text_splitter = RecursiveCharacterTextSplitter(chunk_size=300, chunk_overlap=50)
chunks = text_splitter.split_documents(documents)
chunk_texts = [chunk.page_content for chunk in chunks]

print(f"Embedding {len(chunks)} chunks locally...")
embeddings = embeddings_model.embed_documents(chunk_texts)

# Upload to Qdrant
points = [
    models.PointStruct(
        id=i, vector=embedding, payload={"text": chunk.page_content, "source": "PM-JAY Official Guidelines"}
    ) for i, (chunk, embedding) in enumerate(zip(chunks, embeddings))
]

client.upsert(collection_name=collection_name, points=points)
print("Success! Database is built.")