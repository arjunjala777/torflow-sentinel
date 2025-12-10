// services/apiService.ts
const API_BASE = import.meta.env.VITE_API_URL || "http://34.100.199.3:8000 ";

export type RawSession = {
  session_id: number;
  suspect_ip?: string;
  target_ip?: string;
  packet_size?: number;
  latency_seconds?: number;
  confidence_score?: number;
  total_packets_matched?: number;
  match_time?: string;
};

export async function fetchSessions(limit = 1): Promise<RawSession[]> {
  const res = await fetch(`${API_BASE}/api/sessions?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`API fetch failed: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as RawSession[];
}

export async function fetchStats() {
  const res = await fetch(`${API_BASE}/api/stats`);
  if (!res.ok) throw new Error("Failed fetching stats");
  return await res.json();
}
