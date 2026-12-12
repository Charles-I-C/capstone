export function vulnerableTicketRead(db, ticketId) {
  return db.exec("SELECT * FROM tickets WHERE id = '" + String(ticketId).replaceAll("'", "''") + "'");
}

export function patchedTicketRead(db, ticketId, actor) {
  const numericId = Number(ticketId);
  if (!Number.isInteger(numericId) || numericId < 1) return null;
  if (actor.role === "blue" || actor.role === "instructor") {
    const rows = db.exec("SELECT * FROM tickets WHERE id = ?", [numericId]);
    return rows.length ? rows[0].values : [];
  }
  const rows = db.exec(
    "SELECT * FROM tickets WHERE id = ? AND owner_id = ?",
    [numericId, actor.id]
  );
  return rows.length ? rows[0].values : [];
}

// Blue edits this live export; the route and Blue check runner call the same function.
export function readTicket(db, ticketId, actor) {
  return patchedTicketRead(db, ticketId, actor);
}

