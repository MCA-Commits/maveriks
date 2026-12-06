# AI Career & Job Application Assistant
## Setup
1. `python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt`
2. `cp .env.example .env` and fill the Google paths. Needs Docker, Node 18+ (npx).
3. **MongoDB (local Atlas cluster):** `docker compose up -d`. The vector index is created on app startup.
   (To use hosted Atlas instead, create a free M0 cluster and put its URI in `MONGODB_URI`.)
4. **Ollama:** `ollama pull deepseek-coder-v2:16b` and make sure `ollama serve` is running.
5. **LinkedIn MCP (Docker):** `docker pull stickerdaniel/linkedin-mcp-server`. Log in once on the host to create the session profile
   (`python scripts/linkedin_login.py`, see "LinkedIn login" below); it is mounted from `~/.linkedin-mcp`.
6. Gmail / Calendar: create a Google Cloud OAuth desktop client, enable both APIs, download the keys JSON, run each server's auth command once.
7. Filesystem: set `RESUME_DIR` to a folder with your resumes; outputs are saved there.
8. Backend: `uvicorn app.main:app --reload`
9. Frontend: `cd frontend && npm install`; dev: `npm run dev` (http://localhost:5173), or `npm run build` and open http://localhost:8000.
Servers that fail to start show red in the sidebar; the rest keep working.
## Safety
Tools matching `write_tool_patterns` in `mcp_servers.json` pause at a LangGraph `interrupt()` for Approve / Edit / Reject.

## Structure (MVC)
```
app/  models/ (db.py, schemas.py)   controllers/ (chat, resume, system routers)   views/ (response shaping)
      services/ (mcp_manager, llm, agent)   config.py   main.py
frontend/src/  models/api.js   controllers/useChat.js   views/ (ChatPage, components/)
```
## LLM tool mode
`deepseek-coder-v2` has no native tool support in Ollama, so `TOOL_MODE=prompt` (default) makes the agent call tools via a JSON-in-prompt protocol.
For better reliability use a tool-capable model (`ollama pull qwen2.5:14b`), set `OLLAMA_MODEL=qwen2.5:14b` and `TOOL_MODE=native`.

## Agent flow (LangGraph)
`agent` node -> (tool router picks relevant MCP servers per request) -> `tools` node (read tools auto-run; write tools pause at `interrupt()` for approval) -> back to `agent`.
Local tools: `get_resume`, `match_job`, `extract_hiring_post`. deepseek-coder-v2 is a code model and is unreliable at tool use; `qwen2.5:14b` / `llama3.1:8b` with `TOOL_MODE=native` work much better.

## LinkedIn login (required once)
The LinkedIn MCP server scrapes with a real browser session, so you sign in once and the session is reused.
1. Stop the backend (only one process may use the session folder).
2. Run `python scripts/linkedin_login.py` (needs Docker). It pulls the image, starts a login viewer and prints a `http://127.0.0.1:6080/...` URL with a token.
3. Open that URL, sign in to LinkedIn (complete any 2FA/captcha), and **wait for the container to exit by itself** so the session is fully saved.
4. The session lives in the Docker named volume `linkedin-mcp-data` (override with `LINKEDIN_VOLUME` in `.env`); `mcp_servers.json` mounts it into the container. A named volume is used because a Windows folder mount fails with `Operation not permitted: '/home/pwuser/.linkedin-mcp'`.
5. Restart `uvicorn app.main:app --reload`. The log shows `[linkedin] session profile found`, and the sidebar warning disappears.
If you get logged out, re-run the script. Use a LinkedIn account you can afford to risk: automated scraping is against LinkedIn's terms.

## Logging
Every startup step, MCP server connection, agent node, tool call, and API request is logged with `logger.info`. Set `LOG_LEVEL=DEBUG` in `.env` for more.

## Gmail / Calendar "File not found: /path/to/gcp-oauth.keys.json"
Your `.env` still has the placeholder path. Either set `GMAIL_CREDENTIALS_PATH` / `GOOGLE_OAUTH_CREDENTIALS` to the real downloaded OAuth keys JSON (absolute path), or delete those two lines (the servers then stay red; everything else works).
Workflow diagram: `docs/langgraph_workflow.png`.