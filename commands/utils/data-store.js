// commands/utils/data-store.js
import fs from "fs/promises";
import path from "path";

const FILE = path.resolve(process.cwd(), "data", "results.json");

let cache = null;
let dirty = false;
let autosaveInterval = null;

/**
 * Charge les résultats depuis le disque (une seule fois).
 * Retourne la référence du tableau en mémoire.
 */
export async function loadResults() {
  if (cache !== null) return cache;
  try {
    const txt = await fs.readFile(FILE, "utf-8");
    cache = JSON.parse(txt || "[]");
  } catch {
    cache = [];
  }
  return cache;
}

/**
 * Retourne la référence du tableau en mémoire (après loadResults).
 */
export async function getResultsRef() {
  if (cache === null) await loadResults();
  return cache;
}

/**
 * Sauvegarde immédiate et atomique sur disque.
 */
export async function saveResults() {
  if (cache === null) cache = [];
  const tmp = FILE + ".tmp";
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(tmp, JSON.stringify(cache, null, 2), "utf-8");
  await fs.rename(tmp, FILE);
  dirty = false;
}

/**
 * Démarre un autosave optionnel (interval en ms). Retourne une fonction stop.
 */
export function startAutoSave(intervalMs = 5000) {
  if (autosaveInterval) return () => clearInterval(autosaveInterval);
  autosaveInterval = setInterval(async () => {
    if (dirty) {
      try {
        await saveResults();
      } catch (e) {
        console.error("Autosave failed:", e);
      }
    }
  }, intervalMs);
  return () => {
    clearInterval(autosaveInterval);
    autosaveInterval = null;
  };
}

/**
 * Marque le cache comme modifié (doit être appelé après modification du tableau).
 */
export function markDirty() {
  dirty = true;
}

/**
 * Force le vidage complet (utilisé par /reset).
 */
export async function clearResultsAndSave() {
  cache = [];
  dirty = false;
  await saveResults();
}

/**
 * Optionnel : arrêt propre de l'autosave (à appeler au shutdown).
 */
export function stopAutoSave() {
  if (autosaveInterval) {
    clearInterval(autosaveInterval);
    autosaveInterval = null;
  }
}
