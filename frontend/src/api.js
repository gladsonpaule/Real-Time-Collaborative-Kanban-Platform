import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export const api = axios.create({ baseURL: `${API_URL}/api` });

export async function listBoards() {
  const { data } = await api.get('/boards');
  return data;
}

export async function createBoard(title) {
  const { data } = await api.post('/boards', { title });
  return data;
}

export async function getFullBoard(boardId) {
  const { data } = await api.get(`/boards/${boardId}/full`);
  return data;
}
