import api, { TOKEN_PATH } from './api';
import type { AuthSession } from '../types';

interface TokenResponse {
  token: string;
  user_email: string;
  user_display_name: string;
}

export async function login(username: string, password: string): Promise<AuthSession> {
  const { data } = await api.post<TokenResponse>(TOKEN_PATH, { username, password });
  return { token: data.token, email: data.user_email, displayName: data.user_display_name };
}
