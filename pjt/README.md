# AI-Driven Secure Blockchain Network for Threat Detection and Data Privacy

This project is a **placement-ready full-stack demo** that showcases:

- **AI-driven threat detection** on transaction metadata (Isolation Forest model)
- **Custom blockchain ledger** for tamper-evident logging
- **Data privacy** using symmetric encryption of sensitive payloads
- **Modern, professional dashboard UI** for interviews and demos

The tech stack intentionally spans **multiple languages and layers**:

- **Frontend**: HTML, CSS, JavaScript (single-page dashboard)
- **Backend / AI / Blockchain**: Python (FastAPI, scikit-learn, simple blockchain)
- **Security / Crypto**: `cryptography` for payload encryption

---

## Folder Structure

- `backend/`
  - `main.py` — FastAPI app exposing REST APIs
  - `blockchain.py` — simple proof-of-work blockchain implementation
  - `threat_detection.py` — Isolation Forest-based anomaly detector
  - `privacy.py` — symmetric encryption helpers
  - `requirements.txt` — Python dependencies
- `frontend/`
  - `index.html` — single-page dashboard UI
  - `styles.css` — modern, responsive styling
  - `app.js` — calls backend APIs and visualizes data

---

## How to Run (Backend)

1. **Install Python 3.10+** if not already installed.
2. Open a terminal in the `backend` folder:

   ```bash
   cd backend
   python -m venv .venv
   .venv\Scripts\activate  # on Windows
   pip install -r requirements.txt
   uvicorn main:app --reload
   ```

3. The backend will start on `http://localhost:8000`.

   - Health check: `http://localhost:8000/api/health`
   - Blocks: `http://localhost:8000/api/blocks`

---

## How to Run (Frontend)

The frontend is framework-free and can be opened directly in the browser.

1. In your file explorer, open the `frontend` folder.
2. Open `index.html` in a modern browser (Chrome/Edge).
3. Make sure the backend (`uvicorn`) is running on `http://localhost:8000`.
4. Use the **Transactions** tab to submit sample secure transactions and see:

   - AI anomaly score and threat classification
   - New blocks being mined and appended to the chain
   - Encrypted payloads and threat timeline

If you prefer to serve the frontend with a local server, from the `frontend` folder you can run (if Python is installed):

```bash
cd frontend
python -m http.server 5173
```

Then open `http://localhost:5173` in your browser.

---

## Explaining This Project in Interviews

You can describe this as:

> “I built a full-stack **AI-driven secure blockchain network** where every transaction passes through an **anomaly detection model** before it is committed to a **custom blockchain ledger**. Sensitive payloads are **encrypted** using modern cryptography, while metadata is analyzed in real time to surface security threats. The frontend dashboard visualizes chain integrity, threat scores, and encrypted payloads for security teams.”

Key talking points:

- **AI**: Isolation Forest model to detect anomalies based on amount, latency, and risk score.
- **Blockchain**: Python blockchain with proof-of-work style mining and integrity checks.
- **Privacy**: Symmetric encryption ensures that sensitive data is unreadable even if the ledger is leaked.
- **Full-stack**: Custom REST APIs + modern dashboard UI with clean, professional design.

