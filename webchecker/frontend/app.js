const API_BASE = 'http://localhost:8001';
const CHECK_INTERVAL_MS = 5 * 60 * 1000;

const addBtn = document.getElementById('addBtn');
const checkBtn = document.getElementById('checkBtn');
const urlInput = document.getElementById('urlInput');
const statusMessage = document.getElementById('statusMessage');
const nextCheckTimer = document.getElementById('nextCheckTimer');
const websitesTableBody = document.getElementById('websitesTableBody');
const statTotal = document.getElementById('statTotal');
const statUp = document.getElementById('statUp');
const statDown = document.getElementById('statDown');

let isChecking = false;
let checkIntervalId = null;
let countdownIntervalId = null;
let nextCheckAt = null;

function setMessage(message, cssClass = '') {
    statusMessage.textContent = message;
    statusMessage.className = `status-banner ${cssClass}`.trim();
}

function updateStats(total, up, down) {
    statTotal.textContent = String(total);
    statUp.textContent = String(up);
    statDown.textContent = String(down);
}

function updateStatsFromRows() {
    const total = websitesTableBody.querySelectorAll('tr').length;
    const up = websitesTableBody.querySelectorAll('.status-badge.success').length;
    const down = websitesTableBody.querySelectorAll('.status-badge.error').length;
    updateStats(total, up, down);
}

function setStatusCell(statusCell, statusText, tone, details = null) {
    statusCell.textContent = '';
    statusCell.className = 'status-cell';

    const badge = document.createElement('span');
    badge.className = `status-badge ${tone}`;
    badge.textContent = statusText;
    statusCell.appendChild(badge);

    if (details) {
        const detailsBtn = document.createElement('button');
        detailsBtn.className = 'details-btn';
        detailsBtn.textContent = 'View';
        detailsBtn.title = 'View error details';
        detailsBtn.onclick = (e) => {
            e.stopPropagation();
            alert(details);
        };
        statusCell.appendChild(detailsBtn);
    }
}

function formatRemainingTime(ms) {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function updateCountdownDisplay() {
    if (!nextCheckAt) {
        nextCheckTimer.textContent = 'Next auto-check in --:--';
        return;
    }

    const remainingMs = Math.max(0, nextCheckAt - Date.now());
    nextCheckTimer.textContent = `Next auto-check in ${formatRemainingTime(remainingMs)}`;
}

function startCountdown() {
    if (countdownIntervalId) {
        clearInterval(countdownIntervalId);
    }

    updateCountdownDisplay();
    countdownIntervalId = setInterval(updateCountdownDisplay, 1000);
}

function renderWebsitesTable(websites) {
    websitesTableBody.innerHTML = '';

    websites.forEach((url) => {
        const row = document.createElement('tr');
        row.setAttribute('data-url', url);

        const urlCell = document.createElement('td');
        urlCell.className = 'url-cell';
        urlCell.textContent = url;

        const statusCell = document.createElement('td');
        setStatusCell(statusCell, 'Not checked yet', 'checking');

        const actionCell = document.createElement('td');
        actionCell.className = 'action-cell';

        const deleteButton = document.createElement('button');
        deleteButton.className = 'delete-btn';
        deleteButton.setAttribute('data-url', url);
        deleteButton.setAttribute('title', 'Remove website');
        deleteButton.setAttribute('aria-label', `Remove ${url}`);
        deleteButton.textContent = '×';

        actionCell.appendChild(deleteButton);
        row.appendChild(urlCell);
        row.appendChild(statusCell);
        row.appendChild(actionCell);
        websitesTableBody.appendChild(row);
    });

    updateStatsFromRows();
}

async function loadWebsites() {
    try {
        const response = await fetch(`${API_BASE}/api/list`);
        const data = await response.json();

        renderWebsitesTable(data.websites || []);
        setMessage('Websites loaded.', 'success');
        updateStats((data.websites || []).length, 0, 0);
    } catch (error) {
        setMessage(`Error loading websites: ${error.message}`, 'error');
    }
}

function updateStatuses(results) {
    results.forEach((item) => {
        const row = websitesTableBody.querySelector(`tr[data-url="${CSS.escape(item.url)}"]`);
        if (!row) return;

        const statusCell = row.children[1];
        const tone = item.status.startsWith('✓') ? 'success' : 'error';
        setStatusCell(statusCell, item.status, tone, item.details || null);
    });

    const total = results.length;
    const up = results.filter((item) => item.status.startsWith('✓')).length;
    const down = total - up;
    updateStats(total, up, down);
}

async function checkAllWebsites() {
    if (isChecking) return;

    isChecking = true;
    checkBtn.disabled = true;
    setMessage('Checking websites...', 'checking');

    try {
        const response = await fetch(`${API_BASE}/api/check`);
        const data = await response.json();

        if (!response.ok) {
            setMessage(data.message || 'Check failed.', 'error');
            return;
        }

        updateStatuses(data.results || []);
        setMessage('Check complete.', 'success');
    } catch (error) {
        setMessage(`Error: ${error.message}`, 'error');
    } finally {
        isChecking = false;
        checkBtn.disabled = false;
    }
}

async function removeWebsite(url) {
    setMessage('Removing website...', 'checking');

    try {
        const response = await fetch(`${API_BASE}/api/remove?url=${encodeURIComponent(url)}`, {
            method: 'DELETE',
        });
        const data = await response.json();

        if (!response.ok) {
            setMessage(data.message || 'Could not remove website.', 'error');
            return;
        }

        const row = websitesTableBody.querySelector(`tr[data-url="${CSS.escape(url)}"]`);
        if (row) row.remove();
        updateStatsFromRows();
        setMessage(data.message || 'Website removed.', 'success');
    } catch (error) {
        setMessage(`Error: ${error.message}`, 'error');
    }
}

async function addWebsite(url) {
    setMessage('Adding website...', 'checking');

    try {
        const response = await fetch(`${API_BASE}/api/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url }),
        });
        const data = await response.json();

        if (!response.ok) {
            setMessage(data.message || 'Could not add website.', 'error');
            return;
        }

        await loadWebsites();
        setMessage(data.message || 'Website added.', 'success');
        urlInput.value = '';
    } catch (error) {
        setMessage(`Error: ${error.message}`, 'error');
    }
}

function startScheduler() {
    if (checkIntervalId) {
        clearInterval(checkIntervalId);
    }

    nextCheckAt = Date.now() + CHECK_INTERVAL_MS;
    startCountdown();

    checkIntervalId = setInterval(async () => {
        await checkAllWebsites();
        nextCheckAt = Date.now() + CHECK_INTERVAL_MS;
        updateCountdownDisplay();
    }, CHECK_INTERVAL_MS);
}

addBtn.addEventListener('click', async () => {
    const url = urlInput.value.trim();
    if (!url) {
        setMessage('Please enter a URL', 'error');
        return;
    }
    await addWebsite(url);
});

checkBtn.addEventListener('click', async () => {
    await checkAllWebsites();
    nextCheckAt = Date.now() + CHECK_INTERVAL_MS;
    updateCountdownDisplay();
});

websitesTableBody.addEventListener('click', async (event) => {
    const button = event.target.closest('.delete-btn');
    if (!button) return;

    const url = button.getAttribute('data-url');
    if (!url) return;

    await removeWebsite(url);
});

window.addEventListener('load', async () => {
    await loadWebsites();
    await checkAllWebsites();
    startScheduler();
});
