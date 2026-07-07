import mongoose from "mongoose";

const cardSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    createdBy: { type: String },
  },
  { timestamps: true }
);

const listSchema = new mongoose.Schema({
  _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
  title: { type: String, required: true },
  cards: { type: [cardSchema], default: [] },
});

const activitySchema = new mongoose.Schema(
  {
    message: { type: String, required: true },
    username: { type: String },
  },
  { timestamps: true }
);

const boardSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    lists: { type: [listSchema], default: [] },
    activity: { type: [activitySchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model("Board", boardSchema);
