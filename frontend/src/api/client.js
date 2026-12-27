const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
// Keep the bearer token within this browser tab's session.
const SESSION_KEY = 'taskflow_session';

export function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function saveSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  let response;
  const authToken = token || getSession()?.token;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
  } catch {
    throw new Error('TaskFlow backend is unavailable. Please check the backend startup log and MongoDB connection.');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error('TaskFlow backend is unavailable. Please check the backend startup log and MongoDB connection.');
    }
    data = {};
  }

  if (!response.ok) {
    const error = new Error(typeof data.message === 'string' && data.message.trim()
      ? data.message
      : 'Something went wrong. Please try again.');
    error.status = response.status;
    error.details = data.errors;
    throw error;
  }
  return data;
}

export { API_BASE_URL };
