import type { AuthSession } from '../types';
import api, { TOKEN_PATH } from './api';

export async function login(username: string, password: string): Promise<AuthSession> {
  const { data } = await api.post<AuthSession>(TOKEN_PATH, { username, password });
  return data;
}
