export function baselineOperationsSummary(db) {
  const tickets = db.exec("SELECT COUNT(*) FROM tickets");
  const assets = db.exec("SELECT COUNT(*) FROM assets");
  return {
    syntheticTicketCount: tickets[0].values[0][0],
    syntheticAssetCount: assets[0].values[0][0],
    scope: "synthetic-fake-data"
  };
}

export function patchedOperationsSummary(db, actor) {
  if (!actor || actor.role !== "instructor") return null;
  const tickets = db.exec("SELECT COUNT(*) FROM tickets");
  const assets = db.exec("SELECT COUNT(*) FROM assets");
  return {
    syntheticTicketCount: tickets[0].values[0][0],
    syntheticAssetCount: assets[0].values[0][0],
    scope: "synthetic-fake-data"
  };
}

// Blue's live source-edit target. The route and Blue checks both call this export.
export function operationsSummary(db, actor) {
  return patchedOperationsSummary(db, actor);
}
