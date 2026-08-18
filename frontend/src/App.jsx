import React, { useEffect, useState } from 'react';
import Board from './components/Board.jsx';
import { listBoards, createBoard } from './api.js';
import { socket } from './socket.js';

export default function App() {
  const [boards, setBoards] = useState([]);
  const [activeBoardId, setActiveBoardId] = useState(null);
  const [presenceCount, setPresenceCount] = useState(1);
  const [connError, setConnError] = useState(false);

  useEffect(() => {
    listBoards()
      .then((data) => {
        setBoards(data);
        if (data.length > 0) setActiveBoardId(data[0]._id);
      })
      .catch(() => setConnError(true));
  }, []);

  useEffect(() => {
    function onPresence({ count }) {
      setPresenceCount(count);
    }
    function onConnectError() {
      setConnError(true);
    }
    function onConnect() {
      setConnError(false);
    }
    socket.on('presence:update', onPresence);
    socket.on('connect_error', onConnectError);
    socket.on('connect', onConnect);
    return () => {
      socket.off('presence:update', onPresence);
      socket.off('connect_error', onConnectError);
      socket.off('connect', onConnect);
    };
  }, []);

  async function handleCreateBoard() {
    const title = prompt('Board name:', 'New Board');
    if (!title) return;
    const board = await createBoard(title);
    setBoards((prev) => [...prev, board]);
    setActiveBoardId(board._id);
  }

  const activeBoard = boards.find((b) => b._id === activeBoardId);

  return (
    <div className="flex h-screen bg-canvas">
      <aside className="w-56 shrink-0 border-r border-line bg-surface flex flex-col">
        <div className="px-4 py-4 border-b border-line">
          <p className="font-display font-semibold text-sm">Boards</p>
        </div>
        <nav className="flex-1 overflow-y-auto scroll-thin p-2 space-y-1">
          {boards.map((b) => (
            <button
              key={b._id}
              onClick={() => setActiveBoardId(b._id)}
              className={`w-full truncate rounded-md px-3 py-2 text-left text-sm transition-colors ${
                b._id === activeBoardId
                  ? 'bg-brand-light text-brand-dark font-medium'
                  : 'text-ink/60 hover:bg-canvas'
              }`}
            >
              {b.title}
            </button>
          ))}
        </nav>
        <div className="p-2 border-t border-line">
          <button
            onClick={handleCreateBoard}
            className="w-full rounded-md px-3 py-2 text-left text-sm text-brand hover:bg-brand-light font-medium"
          >
            + New board
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        {connError && (
          <div className="bg-amber-light text-amber-600 text-xs px-4 py-2 text-center">
            Can't reach the server. Is the backend running on the configured VITE_API_URL?
          </div>
        )}
        {activeBoard ? (
          <Board boardId={activeBoard._id} boardTitle={activeBoard.title} presenceCount={presenceCount} />
        ) : (
          <div className="flex h-full items-center justify-center text-ink/40 text-sm">
            {boards.length === 0 ? 'Create your first board to get started.' : 'Select a board.'}
          </div>
        )}
      </main>
    </div>
  );
}
