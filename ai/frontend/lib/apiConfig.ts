/**
 * Single source of truth for the FastAPI backend base URL.
 * README / start_servers use port 8001; fall back to 8001 (not 8000).
 */
export function getApiBase(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE ||
    "http://localhost:8001"
  ).replace(/\/$/, "");
}
