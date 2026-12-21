const DEV_SERVER = 'http://localhost:8000';

// VITE_SERVER_URL only when the client is hosted apart from the game server.
export const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || (import.meta.env.DEV ? DEV_SERVER : window.location.origin);
