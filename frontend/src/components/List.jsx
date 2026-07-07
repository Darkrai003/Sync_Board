import { useState } from "react";
import Card from "./Card.jsx";

export default function List({ list, onDragStart, onDrop, onDeleteCard, onAddCard, onDeleteList }) {
  const [newCardTitle, setNewCardTitle] = useState("");
  const [adding, setAdding] = useState(false);

  const submitCard = (e) => {
    e.preventDefault();
    if (!newCardTitle.trim()) return;
    onAddCard(list._id, newCardTitle);
    setNewCardTitle("");
    setAdding(false);
  };

  return (
    <div
      className="list-column"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => onDrop(e, list._id, list.cards.length)}
    >
      <div className="list-header">
        <h3>{list.title}</h3>
        <button className="list-delete" onClick={() => onDeleteList(list._id)}>
          🗑
        </button>
      </div>

      <div className="cards-container">
        {list.cards.map((card, idx) => (
          <div
            key={card._id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.stopPropagation();
              onDrop(e, list._id, idx);
            }}
          >
            <Card card={card} listId={list._id} onDragStart={onDragStart} onDelete={onDeleteCard} />
          </div>
        ))}
      </div>

      {adding ? (
        <form className="add-card-form" onSubmit={submitCard}>
          <input
            autoFocus
            placeholder="Card title..."
            value={newCardTitle}
            onChange={(e) => setNewCardTitle(e.target.value)}
            onBlur={() => !newCardTitle && setAdding(false)}
          />
          <button type="submit">Add</button>
        </form>
      ) : (
        <button className="add-card-btn" onClick={() => setAdding(true)}>
          + Add card
        </button>
      )}
    </div>
  );
}
