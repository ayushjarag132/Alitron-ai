import time
from dotenv import load_dotenv
load_dotenv()
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
import requests
import sqlite3
import hashlib
import secrets
import re
import time


# ==========================================
# ALITRON AI APPLICATION
# ==========================================

app = FastAPI(
    title="ALITRON AI",
    description="Your intelligent AI assistant platform",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
   allow_origins=[
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "https://alitron-ai.netlify.app",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# DATABASE
# ==========================================

DATABASE_PATH = Path(__file__).resolve().parent.parent / "alitron.db"


def get_db():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    with get_db() as db:
                # Chat conversations
        db.execute("""
            CREATE TABLE IF NOT EXISTS chats (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL DEFAULT 'New Chat',
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)

        # Messages belonging to each conversation
        db.execute("""
            CREATE TABLE IF NOT EXISTS chat_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                chat_id INTEGER NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                FOREIGN KEY (chat_id) REFERENCES chats(id)
            )
        """)

        db.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at INTEGER NOT NULL
            )
        """)

        db.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                token_hash TEXT NOT NULL UNIQUE,
                expires_at INTEGER NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)


init_db()


# ==========================================
# PASSWORD SECURITY
# ==========================================

def hash_password(password: str) -> str:

    salt = secrets.token_bytes(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        310000
    )

    return salt.hex() + ":" + password_hash.hex()


def verify_password(password: str, stored_hash: str) -> bool:

    try:
        salt_hex, original_hash = stored_hash.split(":")

        salt = bytes.fromhex(salt_hex)

        new_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt,
            310000
        )

        return secrets.compare_digest(
            new_hash.hex(),
            original_hash
        )

    except (ValueError, TypeError):
        return False


# ==========================================
# AUTHENTICATION HELPERS
# ==========================================

def create_session(user_id: int):

    token = secrets.token_urlsafe(32)

    token_hash = hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()

    expires_at = int(time.time()) + (7 * 24 * 60 * 60)

    with get_db() as db:

        db.execute(
            """
            INSERT INTO sessions
            (user_id, token_hash, expires_at)
            VALUES (?, ?, ?)
            """,
            (user_id, token_hash, expires_at)
        )

    return token


def get_user_from_token(token: str):

    token_hash = hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()

    with get_db() as db:

        session = db.execute(
            """
            SELECT users.id, users.name, users.email
            FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token_hash = ?
            AND sessions.expires_at > ?
            """,
            (token_hash, int(time.time()))
        ).fetchone()

    return session


# ==========================================
# REQUEST MODELS
# ==========================================
class CreateChatRequest(BaseModel):
    token: str
    title: str = "New Chat"


class ChatListRequest(BaseModel):
    token: str


class SaveMessageRequest(BaseModel):
    token: str
    role: str
    content: str


class ChatMessagesRequest(BaseModel):
    token: str


class DeleteChatRequest(BaseModel):
    token: str

class ChatRequest(BaseModel):
    message: str


class SignupRequest(BaseModel):
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenRequest(BaseModel):
    token: str


# ==========================================
# HOME
# ==========================================

@app.get("/")
def home():

    return {
        "message": "Welcome to ALITRON AI!",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health_check():

    return {
        "status": "healthy"
    }


# ==========================================
# SIGNUP
# ==========================================

@app.post("/api/auth/signup")
def signup(request: SignupRequest):

    name = request.name.strip()
    email = request.email.strip().lower()
    password = request.password

    if len(name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid name."
        )

    if not re.match(
        r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        email
    ):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    if len(password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters."
        )

    password_hash = hash_password(password)

    try:

        with get_db() as db:

            db.execute(
                """
                INSERT INTO users
                (name, email, password_hash, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (
                    name,
                    email,
                    password_hash,
                    int(time.time())
                )
            )

    except sqlite3.IntegrityError:

        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    return {
        "message": "Account created successfully. You can now log in."
    }


# ==========================================
# LOGIN
# ==========================================

@app.post("/api/auth/login")
def login(request: LoginRequest):

    email = request.email.strip().lower()

    with get_db() as db:

        user = db.execute(
            """
            SELECT id, name, email, password_hash
            FROM users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

    if not user or not verify_password(
        request.password,
        user["password_hash"]
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    token = create_session(user["id"])

    return {
        "message": "Login successful.",
        "token": token,
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"]
        }
    }


# ==========================================
# CHECK LOGIN
# ==========================================

@app.post("/api/auth/me")
def current_user(request: TokenRequest):

    user = get_user_from_token(request.token)

    if not user:

        raise HTTPException(
            status_code=401,
            detail="Session expired or invalid. Please log in again."
        )

    return {
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"]
        }
    }


# ==========================================
# LOGOUT
# ==========================================

@app.post("/api/auth/logout")
def logout(request: TokenRequest):

    token_hash = hashlib.sha256(
        request.token.encode("utf-8")
    ).hexdigest()

    with get_db() as db:

        db.execute(
            """
            DELETE FROM sessions
            WHERE token_hash = ?
            """,
            (token_hash,)
        )

    return {
        "message": "Logged out successfully."
    }


# ==========================================
# AI CHAT — EXISTING OLLAMA CONNECTION
# ==========================================
# ==========================================
# AI CHAT — OLLAMA CONNECTION
# ==========================================
@app.post("/api/chat")
def chat(request: ChatRequest):

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key is not configured."
        )

    model = "gemini-3.8-flash"

    url = (
        f"https://generativelanguage.googleapis.com/"
        f"v1beta/models/{model}:generateContent"
    )

    for attempt in range(3):

        try:
            response = requests.post(
                url,
                headers={
                    "x-goog-api-key": api_key,
                    "Content-Type": "application/json"
                },
                json={
                    "system_instruction": {
                        "parts": [{
                            "text": (
                                "You are ALITRON AI, an intelligent AI assistant "
                                "created by Ayush Jarag. "
                                "Your identity is ALITRON AI, not Gemini. "
                                "You are powered by Google's Gemini technology. "
                                "When users ask who created you, clearly say: "
                                "I was created by Ayush Jarag as part of the "
                                "ALITRON AI project. "
                                "Always introduce yourself as ALITRON AI."
                            )
                        }]
                    },
                    "contents": [{
                        "parts": [{
                            "text": request.message
                        }]
                    }]
                },
                timeout=(15, 180)
            )

            # Capture Google's actual error
                        # Capture Google's actual error
            if response.status_code in [429, 500, 502, 503, 504]:

                print(
                    f"Gemini attempt {attempt + 1} failed: "
                    f"HTTP {response.status_code}"
                )

                print("========== GEMINI ERROR START ==========")
                print(response.text)
                print("========== GEMINI ERROR END ==========")

                if attempt < 2:
                    time.sleep(3 * (2 ** attempt))
                    continue

                raise HTTPException(
                    status_code=503,
                    detail="Gemini service is temporarily unavailable."
                )

                response.raise_for_status()

            result = response.json()

            reply = (
                result["candidates"][0]
                ["content"]["parts"][0]["text"]
            )

            return {
                "message": request.message,
                "reply": reply,
                "model": model
            }

        except HTTPException:
            raise

        except requests.HTTPError as error:

            print(
                "Gemini HTTP error:",
                error.response.text[:1500]
            )

            raise HTTPException(
                status_code=502,
                detail=f"Gemini API error: HTTP "
                       f"{error.response.status_code}"
            )

        except requests.exceptions.Timeout:

            print("Gemini request timed out.")
            raise HTTPException(
                status_code=504,
                detail="Gemini took too long to respond. Please try again."
            )

        except requests.exceptions.RequestException as error:

            print("Gemini connection error:", str(error))
            raise HTTPException(
                status_code=502,
                detail="Unable to connect to Gemini. Please try again."
            )

        except Exception as error:

            print("Gemini error:", str(error))
            raise HTTPException(
                status_code=500,
                detail="An unexpected AI processing error occurred."
            )
    # =========================================
# CHAT HISTORY — DATABASE STORAGE
# ==========================================


# CREATE NEW CHAT
@app.post("/api/chats/create")
def create_chat(request: CreateChatRequest):

    user = get_user_from_token(request.token)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Please log in again."
        )

    title = request.title.strip() or "New Chat"
    current_time = int(time.time())

    with get_db() as db:

        cursor = db.execute(
            """
            INSERT INTO chats
            (user_id, title, created_at, updated_at)
            VALUES (?, ?, ?, ?)
            """,
            (
                user["id"],
                title,
                current_time,
                current_time
            )
        )

        chat_id = cursor.lastrowid

    return {
        "message": "Chat created successfully.",
        "chat_id": chat_id,
        "title": title
    }


# GET USER'S CHAT LIST
@app.post("/api/chats/list")
def list_chats(request: ChatListRequest):

    user = get_user_from_token(request.token)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Please log in again."
        )

    with get_db() as db:

        chats = db.execute(
            """
            SELECT id, title, created_at, updated_at
            FROM chats
            WHERE user_id = ?
            ORDER BY updated_at DESC
            """,
            (user["id"],)
        ).fetchall()

    return {
        "chats": [
            dict(chat) for chat in chats
        ]
    }


# SAVE MESSAGE TO A CHAT
@app.post("/api/chats/{chat_id}/messages")
def save_chat_message(
    chat_id: int,
    request: SaveMessageRequest
):

    user = get_user_from_token(request.token)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Please log in again."
        )

    if request.role not in ["user", "assistant"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid message role."
        )

    content = request.content.strip()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    current_time = int(time.time())

    with get_db() as db:

        chat = db.execute(
            """
            SELECT id
            FROM chats
            WHERE id = ? AND user_id = ?
            """,
            (chat_id, user["id"])
        ).fetchone()

        if not chat:
            raise HTTPException(
                status_code=404,
                detail="Chat not found."
            )

        db.execute(
            """
            INSERT INTO chat_messages
            (chat_id, role, content, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (
                chat_id,
                request.role,
                content,
                current_time
            )
        )

        db.execute(
            """
            UPDATE chats
            SET updated_at = ?
            WHERE id = ?
            """,
            (current_time, chat_id)
        )

        # Set chat title from the first user message
        if request.role == "user":

            message_count = db.execute(
                """
                SELECT COUNT(*) AS total
                FROM chat_messages
                WHERE chat_id = ?
                """,
                (chat_id,)
            ).fetchone()["total"]

            if message_count == 1:

                title = content[:50]

                db.execute(
                    """
                    UPDATE chats
                    SET title = ?
                    WHERE id = ?
                    """,
                    (title, chat_id)
                )

    return {
        "message": "Message saved successfully."
    }


# GET MESSAGES FROM A CHAT
@app.post("/api/chats/{chat_id}/messages/list")
def get_chat_messages(
    chat_id: int,
    request: ChatMessagesRequest
):

    user = get_user_from_token(request.token)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Please log in again."
        )

    with get_db() as db:

        chat = db.execute(
            """
            SELECT id
            FROM chats
            WHERE id = ? AND user_id = ?
            """,
            (chat_id, user["id"])
        ).fetchone()

        if not chat:
            raise HTTPException(
                status_code=404,
                detail="Chat not found."
            )

        messages = db.execute(
            """
            SELECT id, role, content, created_at
            FROM chat_messages
            WHERE chat_id = ?
            ORDER BY id ASC
            """,
            (chat_id,)
        ).fetchall()

    return {
        "chat_id": chat_id,
        "messages": [
            dict(message) for message in messages
        ]
    }


# DELETE A CHAT
@app.post("/api/chats/{chat_id}/delete")
def delete_chat(
    chat_id: int,
    request: DeleteChatRequest
):

    user = get_user_from_token(request.token)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Please log in again."
        )

    with get_db() as db:

        chat = db.execute(
            """
            SELECT id
            FROM chats
            WHERE id = ? AND user_id = ?
            """,
            (chat_id, user["id"])
        ).fetchone()

        if not chat:
            raise HTTPException(
                status_code=404,
                detail="Chat not found."
            )

        # Delete messages first
        db.execute(
            """
            DELETE FROM chat_messages
            WHERE chat_id = ?
            """,
            (chat_id,)
        )

        # Then delete the conversation
        db.execute(
            """
            DELETE FROM chats
            WHERE id = ?
            """,
            (chat_id,)
            
        )

    return {
        "message": "Chat deleted successfully."
    }