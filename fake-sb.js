/* Servidor simulado: SOLO para la versión de prueba (fuera de *.github.io). La app nunca lo carga en el link de ella.
   Imita las reglas de supabase-entrega1.sql con datos guardados en este navegador (clave fragolina_fake_srv),
   así las pruebas nunca tocan las cuentas ni los datos reales. Imita, no demuestra: los permisos reales se prueban con el SQL.
   Cuentas de prueba: cualquier correo que contenga "giova" o "ari" (cualquier contraseña). Otro correo = cuenta sin rol. */
const DB = 'fragolina_fake_srv', AUTH = 'fragolina_fake_auth';
const now = () => (globalThis.NOW ? globalThis.NOW() : new Date());
const flag = k => localStorage.getItem('fragolina_fake_' + k) === '1';
const NET = { message: 'TypeError: Failed to fetch', code: '' };
const err = m => ({ data: null, error: { message: m, code: 'P0001' } });
const uuidOk = v => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v);
function load() {
  let d = null; try { d = JSON.parse(localStorage.getItem(DB)); } catch (e) {}
  if (d) return d;
  /* Datos de ejemplo del "otro" para poder ver su perfil */
  const season = globalThis.seasonId(now());
  return { records: [{ season, game: 'catch', player: 'ari', score: 120 }, { season, game: 'memo', player: 'ari', score: 16 },
    { season, game: 'fly', player: 'giova', score: 9 }],
    prizes: [{ season: '2026-11', player: 'ari', amount: 1000 }, { season: '2026-11', player: 'giova', amount: 0 }],
    xp: [{ player: 'ari', match_id: 'seed-a', game: 'memo', score: 10, secs: 60, xp: 640 }, { player: 'giova', match_id: 'seed-g', game: 'fly', score: 10, secs: 30, xp: 210 }],
    profiles: { ari: { player: 'ari', character: 'mochita', highlights: ['memo', 'racha7', 'canje1'], ach_count: 16, updated_at: new Date(Date.now() - 36e5).toISOString() } },
    binds: [] };
}
const store = d => localStorage.setItem(DB, JSON.stringify(d));
const role = () => { const r = localStorage.getItem(AUTH); return r === 'giova' || r === 'ari' ? r : r ? 'none' : null; };

/* Cada función: (args, me, db) → data, o lanza un Error con el mensaje de la base */
const RPC = {
  my_role: (a, me) => (me === 'none' ? null : me),
  fragolina_submit(a, me, db) {
    const lim = { catch: [0, 100000], jump: [0, 1000000], memo: [8, 999], fly: [0, 100000] }[a.p_game];
    if (a.p_season !== undefined && a.p_season !== globalThis.seasonId(now())) throw Error('Temporada cerrada.');
    if (!lim || !Number.isInteger(a.p_score) || a.p_score < lim[0] || a.p_score > lim[1]) throw Error('Puntaje no válido.');
    const season = globalThis.seasonId(now()), lower = a.p_game === 'memo';
    let r = db.records.find(x => x.season === season && x.game === a.p_game && x.player === me);
    if (!r) db.records.push(r = { season, game: a.p_game, player: me, score: a.p_score });
    else if (lower ? a.p_score < r.score : a.p_score > r.score) r.score = a.p_score;
    return r.score;
  },
  fragolina_claim: () => [],
  fragolina_bind(a, me, db) {
    const s = a.p_summary;
    if (!uuidOk(a.p_bind) || !uuidOk(a.p_device) || !s || typeof s !== 'object' || Array.isArray(s) || Object.keys(s).length > 20 ||
      Object.entries(s).some(([k, v]) => k.length > 24 || !Number.isInteger(v) || v < 0 || v > 999999999)) throw Error('Datos no válidos.');
    if (!db.binds.some(b => b.bind_id === a.p_bind)) db.binds.push({ bind_id: a.p_bind, player: me, device_id: a.p_device, summary: s, at: new Date().toISOString() });
    return true;
  },
  fragolina_xp(a, me, db) {
    const lim = { catch: 100000, jump: 1000000, memo: 999, fly: 100000 }[a.p_game];
    if (!uuidOk(a.p_match) || !lim || !Number.isInteger(a.p_score) || a.p_score < 0 || a.p_score > lim ||
      !Number.isInteger(a.p_secs) || a.p_secs < 0 || a.p_secs > 86400) throw Error('Partida no válida.');
    if (!db.xp.some(x => x.player === me && x.match_id === a.p_match))
      db.xp.push({ player: me, match_id: a.p_match, game: a.p_game, score: a.p_score, secs: a.p_secs, xp: globalThis.matchXp(a.p_game, a.p_score, a.p_secs) });
    return db.xp.filter(x => x.player === me).reduce((n, x) => n + x.xp, 0);
  },
  fragolina_xp_totals: (a, me, db) => ['giova', 'ari'].map(p => { const l = db.xp.filter(x => x.player === p); return { player: p, xp: l.reduce((n, x) => n + x.xp, 0), matches: l.length }; }),
  fragolina_set_profile(a, me, db) {
    const h = a.p_highlights;
    if (!['mochita', 'pololo'].includes(a.p_character) || !Array.isArray(h) || h.length > 6 || h.some(x => typeof x !== 'string' || !/^[a-z0-9_]{1,24}$/.test(x)) ||
      !Number.isInteger(a.p_ach_count) || a.p_ach_count < 0 || a.p_ach_count > 500) throw Error('Perfil no válido.');
    db.profiles[me] = { player: me, character: a.p_character, highlights: h, ach_count: a.p_ach_count, updated_at: new Date().toISOString() };
    return true;
  },
};
const TABLES = { fragolina_records: d => d.records, fragolina_prizes: d => d.prizes, fragolina_profiles: d => Object.values(d.profiles) };

const later = v => new Promise(r => setTimeout(() => r(v), 120));
export function createClient() {
  return {
    auth: {
      async getSession() { const r = role(); return { data: { session: r ? { user: { id: 'fake-' + r } } : null } }; },
      async signInWithPassword({ email, password }) {
        if (flag('off')) throw TypeError('Failed to fetch');
        if (!email || !password) return { error: { status: 400, message: 'Invalid login credentials' } };
        localStorage.setItem(AUTH, /giova/i.test(email) ? 'giova' : /ari/i.test(email) ? 'ari' : 'none'); return { error: null };
      },
      async signOut() { localStorage.removeItem(AUTH); return { error: null }; },
    },
    async rpc(name, args) {
      if (flag('off')) return later({ data: null, error: NET });
      const me = role(), f = RPC[name];
      if (!f) return later(err('Función inexistente: ' + name));
      if (name !== 'my_role' && (!me || me === 'none')) return later(err('Sin permiso.'));
      const db = load();
      try {
        const data = f(args || {}, me, db); store(db);
        /* "Respuesta perdida": la base hizo el cambio, pero la app no se entera */
        if (flag('lose')) { localStorage.removeItem('fragolina_fake_lose'); return later({ data: null, error: NET }); }
        return later({ data, error: null });
      } catch (e) { return later(err(e.message)); }
    },
    from(table) {
      const q = { filters: [] };
      const run = () => {
        if (flag('off')) return later({ data: null, error: NET });
        const me = role(); if (!me || me === 'none') return later({ data: [], error: null });
        let rows = (TABLES[table] || (() => []))(load());
        q.filters.forEach(([c, v]) => { rows = rows.filter(r => r[c] === v); });
        return later({ data: JSON.parse(JSON.stringify(rows)), error: null });
      };
      const api = { select() { return api; }, eq(c, v) { q.filters.push([c, v]); return api; }, then(ok, ko) { return run().then(ok, ko); } };
      return api;
    },
  };
}
