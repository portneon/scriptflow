export interface User {
  username: string;
  role: string;
  isPremium: boolean;
}

export interface Character {
  id: string;
  name: string;
  role: string;
  bio: string;
  traits: string;
}

export interface LocationProfile {
  id: string;
  name: string;
  setting: string;
  time: string;
  notes: string;
}

export interface Project {
  id: string;
  title: string;
  fountainText: string;
  lastModified: string;
  cardSynopses: Record<string, string>;
  characters: Character[];
  locations: LocationProfile[];
}

export interface Transaction {
  id: string;
  paymentId: string;
  orderId: string;
  method: string;
  amount: number;
  status: string;
  createdAt: string;
}

export async function fetchMe(): Promise<User | null> {
  try {
    const res = await fetch('/api/me');
    if (!res.ok) {
      if (res.status === 401) return null;
      throw new Error('Failed to fetch session information.');
    }
    return await res.json();
  } catch (err) {
    console.error('fetchMe failed:', err);
    return null;
  }
}

export async function fetchProjects(): Promise<Project[]> {
  const res = await fetch('/api/projects');
  if (!res.ok) throw new Error('Failed to load screenplays from database.');
  return await res.json();
}

export async function saveProject(project: Project): Promise<any> {
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(project)
  });
  if (!res.ok) throw new Error('Failed to sync script with backend database.');
  return await res.json();
}

export async function registerUser(payload: {
  username: string;
  password: string;
  email?: string | null;
  phone?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  dob?: string | null;
}): Promise<any> {
  const res = await fetch('/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed.');
  return data;
}

export async function checkUsername(username: string): Promise<{ available: boolean }> {

  const res = await fetch(`/api/check-username?username=${encodeURIComponent(username)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to check username.');
  return data;
}

export async function checkEmail(email: string): Promise<{ available: boolean }> {
  const res = await fetch(`/api/check-email?email=${encodeURIComponent(email)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to check email.');
  return data;
}


export async function loginUser(username: string, password: string): Promise<any> {
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Authentication failed.');
  return data;
}

export async function logoutUser(): Promise<any> {
  const res = await fetch('/api/logout', { method: 'POST' });
  if (!res.ok) throw new Error('Failed to clear server session.');
  return await res.json();
}

export async function savePayment(payload: { paymentId: string; orderId: string; amount: number; status: string }): Promise<any> {
  const res = await fetch('/api/payments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Payment simulator server connection error.');
  return await res.json();
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const res = await fetch('/api/transactions');
  if (!res.ok) throw new Error('Failed to fetch transactions from database.');
  return await res.json();
}

export async function localizeScreenplay(apiKey: string, country: string, fountainText: string): Promise<string> {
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

export interface ProjectVersion {
  id: string;
  projectId: string;
  title: string;
  fountainText: string;
  versionName: string;
  created_at: string;
}

export async function fetchVersions(projectId: string): Promise<ProjectVersion[]> {
  const res = await fetch(`/api/versions?projectId=${projectId}`);
  if (!res.ok) throw new Error('Failed to load version history.');
  return await res.json();
}

export async function createVersion(projectId: string, versionName?: string): Promise<any> {
  const res = await fetch('/api/versions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, versionName })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create backup version.');
  return data;
}

export async function restoreVersion(projectId: string, versionId: string): Promise<any> {
  const res = await fetch('/api/versions/restore', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, versionId })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to restore selected version.');
  return data;
}
