// Tracks which usernames are present in which board rooms (in-memory, fine for a single-instance dev/demo deployment)
const boardPresence = new Map(); // boardId -> Set of usernames

const addPresence = (boardId, username) => {
  if (!boardPresence.has(boardId)) boardPresence.set(boardId, new Set());
  boardPresence.get(boardId).add(username);
  return Array.from(boardPresence.get(boardId));
};

const removePresence = (boardId, username) => {
  if (!boardPresence.has(boardId)) return [];
  boardPresence.get(boardId).delete(username);
  return Array.from(boardPresence.get(boardId));
};

export const registerBoardSocket = (io) => {
  io.on("connection", (socket) => {
    let joinedBoardId = null;
    let joinedUsername = null;

    socket.on("board:join", ({ boardId, username }) => {
      joinedBoardId = boardId;
      joinedUsername = username;
      socket.join(`board:${boardId}`);
      const present = addPresence(boardId, username);
      io.to(`board:${boardId}`).emit("board:presence", { users: present });
    });

    socket.on("board:leave", ({ boardId, username }) => {
      socket.leave(`board:${boardId}`);
      const present = removePresence(boardId, username);
      io.to(`board:${boardId}`).emit("board:presence", { users: present });
    });

    socket.on("disconnect", () => {
      if (joinedBoardId && joinedUsername) {
        const present = removePresence(joinedBoardId, joinedUsername);
        io.to(`board:${joinedBoardId}`).emit("board:presence", { users: present });
      }
    });
  });
};
