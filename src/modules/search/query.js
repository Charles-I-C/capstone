export function vulnerableSearch(db, rawQuery) {
  const resultLimit = 20;
  const term = String(rawQuery ?? "");
  if (term.length > 60) throw new RangeError("Search term too long");
  const sql = "SELECT id, name, category, owner_team FROM assets WHERE name LIKE '%" +
    term + "%' LIMIT " + resultLimit;
  const rows = db.exec(sql);
  return rows.length ? rows[0].values : [];
}

export function patchedSearch(db, rawQuery) {
  const term = String(rawQuery ?? "").trim();
  if (term.length > 60) throw new RangeError("Search term too long");
  if (!term) return [];
  const rows = db.exec(
    "SELECT id, name, category, owner_team FROM assets WHERE name LIKE ? LIMIT 20",
    ["%" + term + "%"]
  );
  return rows.length ? rows[0].values : [];
}

// Blue edits this live export; the route and Blue check runner call the same function.
export function searchAssets(db, rawQuery) {
  return patchedSearch(db, rawQuery);
}
