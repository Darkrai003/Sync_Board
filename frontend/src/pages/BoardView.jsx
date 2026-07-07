import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api";
import { socket } from "../socket";
import { useAuth } from "../context/AuthContext.jsx";
import List from "../components/List.jsx";

export default function BoardView() {
  const { id } = useParams();
  const { user } = useAuth();
  const [board, setBoard] = useState(null);
  const [presence, setPresence] = useState([]);
  const [newListTitle, setNewListTitle] = useState("");
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviteMsg, setInviteMsg] = useState("");
  const dragData = useRef(null);

  const loadBoard = useCallback(() => {
    api.get(`/boards/${id}`).then((res) => setBoard(res.data.board));
  }, [id]);

  useEffect(() => {
    loadBoard();

    socket.emit("board:join", { boardId: id, username: user.username });

    const handleUpdate = () => loadBoard();
    const handlePresence = ({ users }) => setPresence(users);

    socket.on("board:updated", handleUpdate);
    socket.on("board:presence", handlePresence);

    return () => {
      socket.emit("board:leave", { boardId: id, username: user.username });
      socket.off("board:updated", handleUpdate);
      socket.off("board:presence", handlePresence);
    };
  }, [id, loadBoard, user.username]);

  const addList = async (e) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    await api.post(`/boards/${id}/lists`, { title: newListTitle });
    setNewListTitle("");
    loadBoard();
  };

  const deleteList = async (listId) => {
    await api.delete(`/boards/${id}/lists/${listId}`);
    loadBoard();
  };

  const addCard = async (listId, title) => {
    await api.post(`/boards/${id}/lists/${listId}/cards`, { title });
    loadBoard();
  };

  const deleteCard = async (listId, cardId) => {
    await api.delete(`/boards/${id}/lists/${listId}/cards/${cardId}`);
    loadBoard();
  };

  const onDragStart = (e, cardId, listId) => {
    dragData.current = { cardId, fromListId: listId };
  };

  const onDrop = async (e, toListId, toIndex) => {
    e.preventDefault();
    if (!dragData.current) return;
    const { cardId, fromListId } = dragData.current;
    dragData.current = null;
    await api.post(`/boards/${id}/move`, { cardId, fromListId, toListId, toIndex });
    loadBoard();
  };

  const sendInvite = async (e) => {
    e.preventDefault();
    setInviteMsg("");
    try {
      await api.post(`/boards/${id}/invite`, { username: inviteUsername });
      setInviteMsg(`${inviteUsername} added!`);
      setInviteUsername("");
      loadBoard();
    } catch (err) {
      setInviteMsg(err.response?.data?.message || "Could not add member");
    }
  };

  if (!board) return <div className="center-screen">Loading board...</div>;

  return (
    <div className="board-view">
      <header className="board-header">
        <Link to="/" className="back-link">
          ← Boards
        </Link>
        <h1>{board.name}</h1>
        <div className="presence-row">
          {presence.map((u) => (
            <span key={u} className="presence-dot" title={u}>
              {u[0].toUpperCase()}
            </span>
          ))}
        </div>
      </header>

      <div className="board-toolbar">
        <form onSubmit={addList} className="inline-form">
          <input
            placeholder="New list title..."
            value={newListTitle}
            onChange={(e) => setNewListTitle(e.target.value)}
          />
          <button type="submit">+ List</button>
        </form>

        <form onSubmit={sendInvite} className="inline-form">
          <input
            placeholder="Invite by username..."
            value={inviteUsername}
            onChange={(e) => setInviteUsername(e.target.value)}
          />
          <button type="submit">Invite</button>
        </form>
        {inviteMsg && <span className="invite-msg">{inviteMsg}</span>}
      </div>

      <div className="lists-row">
        {board.lists.map((list) => (
          <List
            key={list._id}
            list={list}
            onDragStart={onDragStart}
            onDrop={onDrop}
            onAddCard={addCard}
            onDeleteCard={deleteCard}
            onDeleteList={deleteList}
          />
        ))}
      </div>

      <aside className="activity-log">
        <h4>Activity</h4>
        <ul>
          {board.activity.map((a, i) => (
            <li key={i}>{a.message}</li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
