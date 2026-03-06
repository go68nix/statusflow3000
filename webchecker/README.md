# StatusFlow3000 — Website Uptime Checker

A real-time website monitoring dashboard . Check multiple websites for uptime and status, with auto-checking every 5 minutes and live countdown timer.

## Features

✨ **Dynamic Dashboard**
- Live status updates with color-coded badges
- Real-time stats (Total, Up, Down)
- Auto-refresh every 5 minutes with countdown timer
- Responsive design with retro-neon aesthetic

🔧 **Tech Stack**
- **Backend**: FastAPI + uvicorn (Python 3.11+)
- **Frontend**: Vanilla HTML5, CSS3, JavaScript
- **Data**: JSON file persistence
- **Monitoring**: 8-second timeout per request

## Quick Start

### 1. Clone the repository
```bash
git clone https://github.com/go68nix/statusflow3000.git
cd statusflow3000
```

### 2. Create virtual environment
```bash
python3 -m venv venv
source venv/bin/activate  
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the server
```bash
python main.py
```

The server will start on `http://localhost:8001`

### 5. Open the frontend
Open your browser and navigate to:
```
file:///path/to/frontend/frontend.html
```

Or serve it locally:
```bash
cd frontend
python -m http.server 8000
# Then visit http://localhost:8000/frontend.html
```

## Usage

1. **Add Website**: Enter a URL (e.g., `https://example.com`) and click "Add Website"
2. **Manual Check**: Click "Check All" to run an immediate check
3. **Auto-Check**: Website status updates automatically every 5 minutes
4. **Remove**: Click the × button to remove a website from monitoring
5. **View Details**: On error statuses, click "View" to see detailed error information

## Default Monitored Sites

- https://google.com
- https://github.com
- https://stackoverflow.com
- https://python.org

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/add` | Add a website to monitor |
| DELETE | `/api/remove` | Remove a website |
| GET | `/api/list` | Get all monitored websites |
| GET | `/api/check` | Check all websites and return status |

### Example Requests

```bash
# Add a website
curl -X POST http://localhost:8001/api/add \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com"}'

# Check all sites
curl http://localhost:8001/api/check

# Remove a website
curl -X DELETE "http://localhost:8001/api/remove?url=https://example.com"

# List all websites
curl http://localhost:8001/api/list
```

## Configuration

Edit values in `main.py`:
- `REQUEST_TIMEOUT_SECONDS`: How long to wait for each request (default: 8 seconds)
- `CHECK_INTERVAL_MS`: Auto-check interval in app.js (default: 300,000ms = 5 minutes)
- `DEFAULT_WEBSITES`: Initial list of websites to monitor

## File Structure

```
statusflow3000/
├── main.py                 # FastAPI backend server
├── requirements.txt        # Python dependencies
├── websites.json          # Persisted website list (auto-created)
├── frontend/
│   ├── frontend.html      # Main HTML structure
│   ├── style.css          # All styling (retro-neon theme)
│   ├── app.js             # Frontend logic and API calls
│   └── logo.png           # Website logo/favicon
└── README.md              # This file
```

## Deployment

### Local Only
Just follow the Quick Start above for local testing.

### Docker (Optional)
Create a `Dockerfile`:
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "main.py"]
```

Build and run:
```bash
docker build -t statusflow3000 .
docker run -p 8001:8001 statusflow3000
```

### Cloud Deployment (Heroku, Railway, etc.)
These platforms support Python apps. Ensure:
1. `requirements.txt` is present
2. Port is configurable via environment variables
3. `Procfile` is created for Heroku:
```
web: python main.py
```

## Troubleshooting

**Port already in use?**
```bash
lsof -i :8001 -sTCP:LISTEN -t | xargs kill -9
```

**API requests failing?**
- Ensure backend is running on port 8001
- Check browser console for CORS errors
- Verify frontend `API_BASE` matches backend URL in `app.js`

**Websites not persisting?**
- Check file permissions in the project directory
- Ensure `websites.json` can be created

## License

MIT — Feel free to use and modify!

## Contributing

Pull requests welcome! Ideas for improvements:
- Concurrent website checking (faster checks)
- WebSocket real-time updates
- Database backend (SQLite/PostgreSQL)
- Notification system (email/Slack alerts)
- Historical uptime graphs
