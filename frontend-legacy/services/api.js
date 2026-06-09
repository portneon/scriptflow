// @ts-nocheck
export async function fetchMe() {
    const res = await fetch('/api/me');
    if (!res.ok)
        throw new Error('Failed to fetch session information.');
    return await res.json();
}
export async function fetchProjects() {
    const res = await fetch('/api/projects');
    if (!res.ok)
        throw new Error('Failed to load screenplays from database.');
    return await res.json();
}
export async function saveProject(project) {
    const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project)
    });
    if (!res.ok)
        throw new Error('Failed to sync script with backend database.');
    return await res.json();
}
export async function registerUser(username, password) {
    const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok)
        throw new Error(data.error || 'Registration failed.');
    return data;
}
export async function loginUser(username, password) {
    const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok)
        throw new Error(data.error || 'Authentication failed.');
    return data;
}
export async function logoutUser() {
    const res = await fetch('/api/logout', { method: 'POST' });
    if (!res.ok)
        throw new Error('Failed to clear server session.');
    return await res.json();
}
export async function savePayment(payload) {
    const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!res.ok)
        throw new Error('Payment simulator server connection error.');
    return await res.json();
}
export async function fetchTransactions() {
    const res = await fetch('/api/transactions');
    if (!res.ok)
        throw new Error('Failed to fetch transactions from database.');
    return await res.json();
}
export async function localizeScreenplay(apiKey, country, fountainText) {
    const response = await fetch('/api/ai/localize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, country, fountainText })
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || 'Failed to process screenplay via backend Gemini helper.');
    }
    return data.text;
}
