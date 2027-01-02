# ALITRON AI

### Your Personal AI Assistant Platform

ALITRON AI is a full-stack AI assistant platform designed to provide an interactive conversational experience through a modern web interface.

Created by **Ayush Jarag**.

**Live Application:** https://alitron-ai.netlify.app/  
**Backend:** https://alitron-ai.onrender.com

---

## Features

- **AI Chat:** Conversational AI powered by Google's Gemini API.
- **User Authentication:** User registration and login.
- **Chat History:** Persistent conversation storage.
- **Chat Management:** Create, rename and delete conversations.
- **Personal Workspace:** Dedicated chat interface for users.
- **Account Management:** Account popup and logout functionality.
- **Responsive Interface:** Modern interface with dark theme styling.
- **Cloud Deployment:** Frontend and backend deployed independently.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Python, FastAPI |
| Database | SQLite |
| AI Integration | Google Gemini API |
| Authentication | Backend authentication and token-based requests |
| API Communication | REST API |
| Frontend Hosting | Netlify |
| Backend Hosting | Render |
| Version Control | Git and GitHub |

## Project Architecture

ALITRON AI follows a frontend-backend architecture.

1. The frontend provides the user interface.
2. The backend handles authentication and chat operations.
3. SQLite stores user and conversation data.
4. FastAPI provides REST API endpoints.
5. Gemini API processes AI chat requests.
6. The backend returns responses to the frontend.

ALITRON-GITHUB/
│
├── backend/
│   └── app/
│       ├── database/
│       ├── models/
│       ├── routes/
│       ├── services/
│       └── main.py
│
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   ├── pages/
│   ├── ALITRON_index_updated.html
│   ├── index.html
│   ├── login.html
│   └── signup.html
│
├── css/
│   └── style.css
│
├── database/
├── docs/
│   ├── architecture/
│   └── research/
│
├── js/
│   └── chat_fixed.js
│
├── .gitignore
├── chat.css
├── index.html
├── requirements.txt
├── README.md
└── style.css

*Note: This is a simplified overview of the project structure.*

## Local Installation

### 1. Clone the repository

```bash
git clone https://github.com/ayushjarag132/Alitron-ai.git
```

### 2. Open the project directory

```bash
cd Alitron-ai
```

### 3. Create a virtual environment

```bash
python -m venv .venv
```

### 4. Activate the environment (Windows)

```bash
.venv\Scripts\activate
```

### 5. Install dependencies

```bash
pip install -r requirements.txt
```

### 6. Configure environment variables

Create a `.env` file for local development and configure:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Never publish your actual API key or commit your `.env` file.

### 7. Start the backend

From the project root:

```bash
python -m uvicorn backend.app.main:app --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 8. Start the frontend

Open the frontend entry page using VS Code Live Server.

## Deployment

ALITRON AI uses separate cloud services:

| Service | Platform |
|---|---|
| Frontend | Netlify |
| Backend | Render |
| AI Provider | Google Gemini |
| Database | SQLite |

The backend requires the `GEMINI_API_KEY` environment variable to communicate with Google's AI service.

## Future Improvements

- Improved AI response reliability.
- Better handling of API rate limits.
- Streaming AI responses.
- Additional AI model providers.
- Improved conversation management.
- Further UI and performance improvements.

## Author

**Ayush Jarag**

Creator and Developer of ALITRON AI.

GitHub: https://github.com/ayushjarag132

---

*ALITRON AI — Building a smarter conversational experience.*