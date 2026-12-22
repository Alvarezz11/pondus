// Logros por niveles. Se calculan siempre con los datos reales; la tabla `logros` solo recuerda
// cuáles se han avisado ya, para no repetir el aviso.
export const FAMILIAS = [
  { id: 'racha', niveles: [[2, 'Motivación'], [4, 'Constancia'], [10, 'Disciplina'], [25, 'Dedicación'], [50, 'Obsesión']] },
  { id: 'entrenos', niveles: [25, 50, 100, 250, 500, 1000].map((n) => [n, null]) },
  { id: 'records', niveles: [10, 25, 50, 100, 250, 500].map((n) => [n, null]) },
  { id: 'fuerza', niveles: [40, 60, 80, 100, 150, 200].map((n) => [n, null]) },
  { id: 'mes', niveles: [8, 12, 16, 20, 24].map((n) => [n, null]) },
];

/** Mejor mes natural: máximo de días entrenados en un mes */
export function mejorMes(dates) {
  const m = new Map();
  for (const d of dates) m.set(d.slice(0, 7), (m.get(d.slice(0, 7)) || 0) + 1);
  return Math.max(0, ...m.values());
}

/** valores: { racha, entrenos, records, fuerza, mes } */
export function calcularLogros(valores) {
  return FAMILIAS.map((f) => {
    const valor = Number(valores[f.id]) || 0;
    const nivel = f.niveles.filter(([n]) => valor >= n).length;
    const sig = f.niveles[nivel] || null;
    return { id: f.id, valor, nivel, siguiente: sig ? sig[0] : null, niveles: f.niveles.map(([n, nombre]) => ({ n, nombre })) };
  });
}

/** Devuelve los logros recién conseguidos y los marca como avisados. La primera vez no avisa de nada. */
export function logrosNuevos(db, userId, logros, fecha) {
  return db.transaction(() => {
    const vistos = new Map(db.prepare('SELECT familia, nivel FROM logros WHERE user_id = ?').all(userId).map((r) => [r.familia, r.nivel]));
    const estreno = !vistos.has('_inicio');
    const guardar = db.prepare(`INSERT INTO logros (user_id, familia, nivel, fecha) VALUES (?, ?, ?, ?)
                                ON CONFLICT(user_id, familia) DO UPDATE SET nivel = excluded.nivel, fecha = excluded.fecha`);
    if (estreno) guardar.run(userId, '_inicio', 0, fecha);
    const nuevos = [];
    for (const l of logros) {
      if (l.nivel <= (vistos.get(l.id) || 0)) continue;
      guardar.run(userId, l.id, l.nivel, fecha);
      if (!estreno) nuevos.push({ id: l.id, ...l.niveles[l.nivel - 1] });
    }
    return nuevos;
  })();
}
