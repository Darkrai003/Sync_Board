import express from "express";
import Board from "../models/Board.js";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();
router.use(protect);

const emitToBoard = (req, boardId, event, payload) => {
  const io = req.app.get("io");
  io.to(`board:${boardId}`).emit(event, payload);
};

const logActivity = (board, username, message) => {
  board.activity.unshift({ message, username });
  board.activity = board.activity.slice(0, 30);
};

const assertMember = (board, userId) => {
  const isMember =
    board.owner.toString() === userId ||
    board.members.some((m) => m.toString() === userId);
  return isMember;
};

// Create board
router.post("/", async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: "Board name required" });
    const board = await Board.create({
      name,
      owner: req.userId,
      members: [req.userId],
      lists: [
        { title: "To Do", cards: [] },
        { title: "In Progress", cards: [] },
        { title: "Done", cards: [] },
      ],
    });
    res.status(201).json({ board });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Get all boards for logged-in user
router.get("/", async (req, res) => {
  const boards = await Board.find({ members: req.userId })
    .select("name owner members createdAt")
    .sort({ updatedAt: -1 });
  res.json({ boards });
});

// Get single board
router.get("/:id", async (req, res) => {
  const board = await Board.findById(req.params.id).populate("members", "username email");
  if (!board) return res.status(404).json({ message: "Board not found" });
  if (!assertMember(board, req.userId)) {
    return res.status(403).json({ message: "Not a member of this board" });
  }
  res.json({ board });
});

// Invite a member by username
router.post("/:id/invite", async (req, res) => {
  const { username } = req.body;
  const board = await Board.findById(req.params.id);
  if (!board) return res.status(404).json({ message: "Board not found" });
  if (board.owner.toString() !== req.userId) {
    return res.status(403).json({ message: "Only the owner can invite members" });
  }
  const user = await User.findOne({ username });
  if (!user) return res.status(404).json({ message: "No user with that username" });
  if (board.members.some((m) => m.toString() === user._id.toString())) {
    return res.status(409).json({ message: "User already a member" });
  }
  board.members.push(user._id);
  logActivity(board, "system", `${user.username} was added to the board`);
  await board.save();
  emitToBoard(req, board._id, "board:updated", { boardId: board._id });
  res.json({ message: "Member added" });
});

// Add a list
router.post("/:id/lists", async (req, res) => {
  const { title } = req.body;
  const board = await Board.findById(req.params.id);
  if (!board) return res.status(404).json({ message: "Board not found" });
  if (!assertMember(board, req.userId)) return res.status(403).json({ message: "Forbidden" });

  board.lists.push({ title, cards: [] });
  logActivity(board, req.username || "someone", `added list "${title}"`);
  await board.save();
  emitToBoard(req, board._id, "board:updated", { boardId: board._id });
  res.status(201).json({ board });
});

// Delete a list
router.delete("/:id/lists/:listId", async (req, res) => {
  const board = await Board.findById(req.params.id);
  if (!board) return res.status(404).json({ message: "Board not found" });
  if (!assertMember(board, req.userId)) return res.status(403).json({ message: "Forbidden" });

  board.lists = board.lists.filter((l) => l._id !== req.params.listId);
  await board.save();
  emitToBoard(req, board._id, "board:updated", { boardId: board._id });
  res.json({ board });
});

// Add a card to a list
router.post("/:id/lists/:listId/cards", async (req, res) => {
  const { title, description } = req.body;
  const board = await Board.findById(req.params.id);
  if (!board) return res.status(404).json({ message: "Board not found" });
  if (!assertMember(board, req.userId)) return res.status(403).json({ message: "Forbidden" });

  const list = board.lists.find((l) => l._id === req.params.listId);
  if (!list) return res.status(404).json({ message: "List not found" });

  list.cards.push({ title, description: description || "", createdBy: req.userId });
  logActivity(board, "someone", `added card "${title}"`);
  await board.save();
  emitToBoard(req, board._id, "board:updated", { boardId: board._id });
  res.status(201).json({ board });
});

// Edit a card
router.patch("/:id/cards/:cardId", async (req, res) => {
  const { title, description } = req.body;
  const board = await Board.findById(req.params.id);
  if (!board) return res.status(404).json({ message: "Board not found" });
  if (!assertMember(board, req.userId)) return res.status(403).json({ message: "Forbidden" });

  let found = false;
  for (const list of board.lists) {
    const card = list.cards.find((c) => c._id === req.params.cardId);
    if (card) {
      if (title !== undefined) card.title = title;
      if (description !== undefined) card.description = description;
      found = true;
      break;
    }
  }
  if (!found) return res.status(404).json({ message: "Card not found" });

  await board.save();
  emitToBoard(req, board._id, "board:updated", { boardId: board._id });
  res.json({ board });
});

// Delete a card
router.delete("/:id/lists/:listId/cards/:cardId", async (req, res) => {
  const board = await Board.findById(req.params.id);
  if (!board) return res.status(404).json({ message: "Board not found" });
  if (!assertMember(board, req.userId)) return res.status(403).json({ message: "Forbidden" });

  const list = board.lists.find((l) => l._id === req.params.listId);
  if (!list) return res.status(404).json({ message: "List not found" });
  list.cards = list.cards.filter((c) => c._id !== req.params.cardId);

  await board.save();
  emitToBoard(req, board._id, "board:updated", { boardId: board._id });
  res.json({ board });
});

// Move a card between lists (drag and drop)
router.post("/:id/move", async (req, res) => {
  const { cardId, fromListId, toListId, toIndex } = req.body;
  const board = await Board.findById(req.params.id);
  if (!board) return res.status(404).json({ message: "Board not found" });
  if (!assertMember(board, req.userId)) return res.status(403).json({ message: "Forbidden" });

  const fromList = board.lists.find((l) => l._id === fromListId);
  const toList = board.lists.find((l) => l._id === toListId);
  if (!fromList || !toList) return res.status(404).json({ message: "List not found" });

  const cardIndex = fromList.cards.findIndex((c) => c._id === cardId);
  if (cardIndex === -1) return res.status(404).json({ message: "Card not found" });

  const [card] = fromList.cards.splice(cardIndex, 1);
  const safeIndex = Math.max(0, Math.min(toIndex, toList.cards.length));
  toList.cards.splice(safeIndex, 0, card);

  if (fromListId !== toListId) {
    logActivity(board, "someone", `moved "${card.title}" to "${toList.title}"`);
  }

  await board.save();
  emitToBoard(req, board._id, "board:updated", { boardId: board._id });
  res.json({ board });
});

export default router;
