# Real-time Collaborative Kanban Board

A Trello-style board where columns and cards sync live across every connected
client via WebSockets.

- **Frontend:** React (Vite), Tailwind CSS, `@dnd-kit` for drag-and-drop, `socket.io-client`
- **Backend:** Node.js, Express
- **Real-time:** Socket.io
- **Database:** MongoDB (via Mongoose)

## How it works

- **Data model** — `Board → Column → Card`, each `Column`/`Card` stored as its
  own document with a `boardId`/`columnId` and a numeric `order`.
- **Ordering** — drag-and-drop reordering uses **fractional indexing**
  (`backend/utils/order.js`): moving an item only ever writes to that *one*
  document (its `order` becomes the midpoint between its new neighbors), so
  reordering never needs to rewrite every sibling and never races other
  clients' concurrent writes.
- **Real-time sync** — all mutations (create/rename/delete/move columns and
  cards) go over Socket.io, not REST. The server applies the change to
  MongoDB, then broadcasts the result to every socket in that board's room
  (`board:<id>`). Every client — including the one that made the change —
  reconciles its local state from that broadcast, so all screens converge on
  the same DB-backed truth.
- **Optimistic UI** — the frontend updates local state immediately, then
  confirms via the broadcast that comes back over the socket, so dragging
  feels instant even though the write is happening on the server.

## Project layout

```
kanban-board/
  backend/
    config/db.js          MongoDB connection
    models/                Board, Column, Card (Mongoose schemas)
    services/boardService.js   All create/update/delete/move logic (one source of truth)
    sockets/index.js       Socket.io event handlers -> boardService -> broadcast
    routes/boards.js       REST: list boards, create board, fetch full board (columns+cards)
    utils/order.js          Fractional-index helper
    server.js               Express + Socket.io entry point
    seed.js                  Creates a demo board with columns/cards
  frontend/
    src/
      components/
        Board.jsx           DndContext, drag logic, socket listeners
        Column.jsx           Sortable column + droppable card list
        Card.jsx              Sortable card
        AddColumnForm.jsx
        CardModal.jsx         Edit title/description/labels
      socket.js               Shared socket.io-client instance
      api.js                  REST calls (axios)
      App.jsx                 Board picker/creator, presence indicator
```

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # edit MONGODB_URI if needed
npm run seed               # optional: creates a demo board with sample cards
npm run dev                 # or `npm start`
```

Requires a running MongoDB instance reachable at `MONGODB_URI` (defaults to
`mongodb://127.0.0.1:27017/kanban`). Any MongoDB you have locally, in Docker,
or a free Atlas cluster will work — just point `.env` at it.

```bash
# quick local Mongo via Docker, if you don't have one installed:
docker run -d -p 27017:27017 --name kanban-mongo mongo:7
```

Server starts on `http://localhost:4000`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # points at the backend above by default
npm run dev
```

Opens on `http://localhost:5173`. Open it in two browser windows/tabs side
by side — moving a card or adding a column in one updates the other
instantly.

## What was actually verified in the sandbox that built this

I don't have a MongoDB server or a browser available in this environment, so
I could not run a live end-to-end demo here. What I *did* verify directly:

- Every backend file passes `node --check` (no syntax errors).
- All backend modules `require()` and wire together (Express routes +
  Socket.io handlers) without reference/import errors.
- The fractional-ordering function (`orderBetween`) was unit-tested directly
  — append, prepend, and between-two-siblings cases all return correct
  midpoint values.
- The frontend builds cleanly with `vite build` (124 modules, no JSX/import
  errors, Tailwind config resolves).

What that means for you: the code is structurally sound and internally
consistent, but you should still run it locally end-to-end as a first step
(and check your terminal/browser console) before treating it as fully
verified — I'd rather tell you that than claim I clicked through a live
multi-client demo I have no way to actually run here.

## Extending it

- **Auth / multiple users with names** — attach a user identity to the
  socket handshake and show avatars instead of just a connection count.
- **Comments/activity log per card** — add a `Comment` model referencing `cardId`.
- **Optimistic-update rollback** — if a socket ack comes back `{ ok: false }`,
  the current code doesn't revert the optimistic change; for production
  you'd want to re-fetch or revert on failure.
