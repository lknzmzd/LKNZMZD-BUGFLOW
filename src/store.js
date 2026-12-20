const memory = new Map();
let db;
async function open() {
  if (db) return db;
  try {
    db = await new Promise((ok, fail) => {
      const req = indexedDB.open("bugflow-1", 1);
      req.onupgradeneeded = () =>
        req.result.createObjectStore("reports", { keyPath: "id" });
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
  } catch {}
  return db;
}
export async function transact(action, value) {
  const conn = await open();
  if (!conn) {
    if (action === "put") memory.set(value.id, structuredClone(value));
    if (action === "delete") memory.delete(value);
    if (action === "count") return memory.size;
    if (action === "getAll") return [...memory.values()];
    return "memory";
  }
  return new Promise((ok, fail) => {
    const tx = conn.transaction(
      "reports",
      ["getAll", "count"].includes(action) ? "readonly" : "readwrite",
    );
    const store = tx.objectStore("reports");
    const req = ["getAll", "count"].includes(action)
      ? store[action]()
      : store[action](value);
    tx.oncomplete = () => ok(req.result);
    tx.onabort = () => fail(tx.error);
  });
}
