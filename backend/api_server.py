"""
api_server.py
REST API Layer for BluToR — exposes stored Tor correlation data.
"""

import os
import traceback
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
import mysql.connector
from pydantic import BaseModel
import requests  # <-- add this

load_dotenv()

# --- Logging ---
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("blutor-api")

# --- DB Config ---
DB_CONFIG = {
    'host': 'localhost',
    'user': 'torflow',
    'password': 'TorSecurePass2025!',  # Matches your new password hash
    'database': 'torflow_sentinel',    # Now has full privileges
    'port': 3306
}

# --- Allowed origins (add your frontend host here) ---
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://34.100.199.3:5173",
]
TORFLOW_HOST = os.getenv("TORFLOW_HOST", "http://127.0.0.1")
TORFLOW_PORT = int(os.getenv("TORFLOW_PORT", "3000"))
TORFLOW_BASE = f"{TORFLOW_HOST}:{TORFLOW_PORT}"

app = FastAPI(title="BluToR API", version="1.0")

# --- CORS middleware ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def _cors_headers(request: Request) -> Dict[str, str]:
    origin = request.headers.get("origin")
    if origin in ALLOWED_ORIGINS:
        return {"Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true"}
    return {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Credentials": "false"}

# --- Global exception handler ---
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled exception: %s", exc)
    traceback.print_exc()

    return JSONResponse(
        status_code=500,
        content={"error": "internal_server_error", "detail": str(exc)},
        headers=_cors_headers(request),
    )

# --- Models ---
class SessionModel(BaseModel):
    session_id: int
    suspect_ip: str
    target_ip: str
    packet_size: int
    latency_seconds: float
    confidence_score: int
    total_packets_matched: int
    match_time: datetime

class StatsModel(BaseModel):
    total_packets: int
    total_sessions: int
    active_suspects: int

# --- Database Helper ---
def get_db_connection():
    return mysql.connector.connect(**DB_CONFIG)

# --- Startup Check ---
@app.on_event("startup")
def startup_event():
    try:
        conn = get_db_connection()
        conn.close()
        logger.info("Database connection OK")
    except Exception as e:
        logger.warning("DB startup check failed: %s", e)
        traceback.print_exc()

# --- Routes ---
@app.get("/", tags=["health"])
def health_check():
    return {"status": "online", "system": "BluToR v1.0"}

@app.get("/api/stats", response_model=StatsModel, tags=["stats"])
def get_stats():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT COALESCE(MAX(packet_id),0) AS total FROM packet_logs")
        total_pkts = cursor.fetchone()["total"]

        cursor.execute("SELECT COUNT(*) AS total FROM correlated_sessions")
        total_sess = cursor.fetchone()["total"]

        cursor.execute("SELECT COUNT(DISTINCT suspect_ip) AS total FROM correlated_sessions")
        active_susp = cursor.fetchone()["total"]

        return {
            "total_packets": total_pkts,
            "total_sessions": total_sess,
            "active_suspects": active_susp,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if cursor: cursor.close()
        if conn: conn.close()

@app.get("/api/sessions", response_model=List[SessionModel], tags=["sessions"])
def get_sessions(limit: int = 50):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        sql = """
            SELECT 
                session_id, suspect_ip, target_ip, packet_size,
                latency_seconds, confidence_score, total_packets_matched,
                match_time
            FROM correlated_sessions
            ORDER BY match_time DESC
            LIMIT %s
        """
        cursor.execute(sql, (limit,))
        rows = cursor.fetchall() or []

        # convert datetime → string for JSON
        for row in rows:
            if isinstance(row.get("match_time"), datetime):
                row["match_time"] = row["match_time"].isoformat()

        return rows

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if cursor: cursor.close()
        if conn: conn.close()

# --- TorFlow proxy endpoints ---

@app.get("/api/torflow/network")
async def torflow_network(request: Request):
    """
    Proxy to TorFlow's /network endpoint (Node app on port 3000).
    """
    try:
        resp = requests.get(f"{TORFLOW_BASE}/network", timeout=10)
        resp.raise_for_status()

        # Try to return JSON if possible
        try:
            data = resp.json()
        except ValueError:
            data = {"raw": resp.text}

        return JSONResponse(
            content=data,
            headers=_cors_headers(request),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"TorFlow network failed: {e}")


@app.get("/api/torflow/routers")
async def torflow_routers(request: Request):
    """
    Proxy to TorFlow's /routers endpoint.
    """
    try:
        resp = requests.get(f"{TORFLOW_BASE}/routers", timeout=10)
        resp.raise_for_status()

        try:
            data = resp.json()
        except ValueError:
            data = {"raw": resp.text}

        return JSONResponse(
            content=data,
            headers=_cors_headers(request),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"TorFlow routers failed: {e}")
