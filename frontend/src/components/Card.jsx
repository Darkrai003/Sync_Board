export default function Card({ card, listId, onDragStart, onDelete }) {
  return (
    <div
      className="card-item"
      draggable
      onDragStart={(e) => onDragStart(e, card._id, listId)}
    >
      <div className="card-title">{card.title}</div>
      {card.description && <div className="card-desc">{card.description}</div>}
      <button className="card-delete" onClick={() => onDelete(listId, card._id)}>
        ×
      </button>
    </div>
  );
}
