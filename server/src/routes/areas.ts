import { Router } from "express";
import { db } from "../db.js";

export const areasRouter = Router();

areasRouter.get("/", (_req, res) => {
  const areas = db.prepare("SELECT * FROM areas ORDER BY sort_order ASC").all();
  res.json(areas);
});

areasRouter.put("/:id", (req, res) => {
  const { id } = req.params;
  const { name, icon, color, sort_order, area_type } = req.body;
  const current = db.prepare("SELECT * FROM areas WHERE id = ?").get(id) as any;
  if (!current) {
    return res.status(404).json({ error: "Área no encontrada" });
  }

  const updatedName = name !== undefined ? name : current.name;
  const updatedIcon = icon !== undefined ? icon : current.icon;
  const updatedColor = color !== undefined ? color : current.color;
  const updatedSortOrder = sort_order !== undefined ? sort_order : current.sort_order;
  const updatedAreaType = area_type !== undefined ? area_type : current.area_type;

  db.prepare(
    "UPDATE areas SET name = ?, icon = ?, color = ?, sort_order = ?, area_type = ? WHERE id = ?"
  ).run(updatedName, updatedIcon, updatedColor, updatedSortOrder, updatedAreaType, id);

  const updated = db.prepare("SELECT * FROM areas WHERE id = ?").get(id);
  res.json(updated);
});

