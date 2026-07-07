import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const [boards, setBoards] = useState([]);
  const [newBoardName, setNewBoardName] = useState("");
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();

  const loadBoards = () => {
    api.get("/boards").then((res) => setBoards(res.data.boards));
  };

  useEffect(() => {
    loadBoards();
    setLoading(false);
  }, []);

  const createBoard = async (e) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    await api.post("/boards", { name: newBoardName });
    setNewBoardName("");
    loadBoards();
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>SyncBoard</h1>
        <div className="header-right">
          <span>Hi, {user?.username}</span>
          <button className="ghost-btn" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <form className="new-board-form" onSubmit={createBoard}>
        <input
          placeholder="New board name..."
          value={newBoardName}
          onChange={(e) => setNewBoardName(e.target.value)}
        />
        <button type="submit">+ Create Board</button>
      </form>

      {loading ? (
        <p>Loading boards...</p>
      ) : (
        <div className="board-grid">
          {boards.length === 0 && <p className="empty-state">No boards yet — create your first one above.</p>}
          {boards.map((b) => (
            <Link to={`/board/${b._id}`} key={b._id} className="board-card">
              <h3>{b.name}</h3>
              <span>{b.members.length} member(s)</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
