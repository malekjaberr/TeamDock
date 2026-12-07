const BASE_URL = import.meta.env.VITE_API_URL;

export type HealthState = 'checking' | 'online' | 'offline';

export async function checkHealth(): Promise<HealthState> {
  try {
    const response = await fetch(`${BASE_URL}/health/ready`);
    return response.ok ? 'online' : 'offline';
  } catch {
    return 'offline';
  }
}