from typing import Any, Dict

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from blockchain import get_blockchain
from threat_detection import detector
from privacy import create_default_cipher, encrypt_payload, decrypt_payload


app = FastAPI(title="AI-Driven Secure Blockchain Network")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TransactionIn(BaseModel):
    sender: str
    receiver: str
    amount: float
    latency_ms: float = 50.0
    risk_score: float = 0.5
    payload: str


cipher, cipher_key = create_default_cipher()


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    blockchain = get_blockchain()
    return {
        "status": "ok",
        "chain_length": len(blockchain.chain),
        "chain_valid": blockchain.is_valid(),
    }


@app.get("/api/blocks")
def get_blocks() -> Dict[str, Any]:
    blockchain = get_blockchain()
    return {"blocks": blockchain.to_dict()}


@app.post("/api/transactions")
def create_transaction(tx: TransactionIn) -> Dict[str, Any]:
    blockchain = get_blockchain()

    encrypted_payload = encrypt_payload(cipher, tx.payload)

    features = {
        "amount": tx.amount,
        "latency_ms": tx.latency_ms,
        "risk_score": tx.risk_score,
    }
    threat_result = detector.score(features)

    block_data = {
        "sender": tx.sender,
        "receiver": tx.receiver,
        "amount": tx.amount,
        "encrypted_payload": encrypted_payload.hex(),
        "threat": threat_result,
    }

    new_block = blockchain.add_block(block_data)

    return {
        "block": {
            "index": new_block.index,
            "hash": new_block.hash,
            "previous_hash": new_block.previous_hash,
            "data": new_block.data,
        },
        "threat": threat_result,
    }


@app.post("/api/decrypt")
def decrypt(data: Dict[str, str]) -> Dict[str, Any]:
    token_hex = data.get("token", "")
    plaintext = decrypt_payload(cipher, bytes.fromhex(token_hex))
    return {"plaintext": plaintext}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)

