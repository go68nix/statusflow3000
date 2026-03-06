import json
import logging
from pathlib import Path
from urllib.parse import urlparse

import requests
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("webchecker")

DATA_FILE = Path(__file__).with_name("websites.json")
REQUEST_TIMEOUT_SECONDS = 8
DEFAULT_WEBSITES = [
    "https://google.com",
    "https://github.com",
    "https://stackoverflow.com",
    "https://python.org",
]


class AddWebsitePayload(BaseModel):
    url: str


def normalize_url(url: str) -> str:
    raw = url.strip()
    parsed = urlparse(raw)

    if not parsed.scheme:
        raise ValueError("Missing scheme (http/https)")
    if parsed.scheme not in ["http", "https"]:
        raise ValueError("Invalid scheme")
    if not parsed.netloc:
        raise ValueError("Missing host/domain")

    normalized = f"{parsed.scheme.lower()}://{parsed.netloc.lower()}{parsed.path or ''}"
    if normalized.endswith("/") and parsed.path in ["", "/"]:
        normalized = normalized[:-1]
    if parsed.query:
        normalized += f"?{parsed.query}"
    if parsed.fragment:
        normalized += f"#{parsed.fragment}"
    return normalized


def load_websites() -> list[str]:
    if not DATA_FILE.exists():
        return DEFAULT_WEBSITES.copy()

    try:
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        if isinstance(data, list):
            return [str(item) for item in data]
    except Exception as exc:
        logger.warning("Could not read websites file: %s", exc)

    return DEFAULT_WEBSITES.copy()


def save_websites() -> None:
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(list_website, indent=2), encoding="utf-8")


list_website = load_websites()


def add(url: str):
    try:
        normalized = normalize_url(url)
        if normalized in list_website:
            return False, "URL already exists"
        list_website.append(normalized)
        save_websites()
        return True, "Added successfully"
    except ValueError as exc:
        return False, str(exc)
    except Exception as exc:
        logger.exception("Unexpected add error")
        return False, f"Parse error: {exc}"


def remove(url: str):
    try:
        normalized = normalize_url(url)
    except ValueError:
        normalized = url.strip()

    if normalized in list_website:
        list_website.remove(normalized)
        save_websites()
        return True, "Removed successfully"

    return False, "URL not found"


def check_all_sites() -> list[dict]:
    results = []
    for website in list_website:
        logger.info("Checking %s", website)
        try:
            response = requests.get(website, timeout=REQUEST_TIMEOUT_SECONDS)
            if response.status_code == 200:
                status = "✓ Working"
                details = None
            else:
                status = f"✗ Down ({response.status_code})"
                details = None
        except requests.Timeout:
            status = "✗ Timeout"
            details = "Request exceeded timeout limit"
        except requests.ConnectionError as exc:
            status = "✗ Connection Failed"
            details = str(exc)
        except requests.RequestException as exc:
            status = "✗ Error"
            details = str(exc)
        
        result = {"url": website, "status": status}
        if details:
            result["details"] = details
        results.append(result)
    return results


@app.post("/api/add")
def add_endpoint(payload: AddWebsitePayload):
    success, message = add(payload.url)
    status_code = 200 if success else 400
    return JSONResponse(
        status_code=status_code,
        content={"status": "ok" if success else "error", "message": message},
    )


@app.delete("/api/remove")
def remove_endpoint(url: str):
    success, message = remove(url)
    status_code = 200 if success else 404
    return JSONResponse(
        status_code=status_code,
        content={"status": "ok" if success else "error", "message": message},
    )


@app.get("/api/list")
def list_websites():
    return {"websites": list_website}


@app.get("/api/check")
def check_endpoint():
    try:
        return {"status": "ok", "results": check_all_sites()}
    except Exception as exc:
        logger.exception("Check failed")
        return JSONResponse(status_code=500, content={"status": "error", "message": str(exc)})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
