/* Servidor simulado: SOLO para la versión de prueba (fuera de *.github.io). La app nunca lo carga en el link de ella.
   Imita las reglas de supabase-entrega1.sql y supabase-entrega2.sql con datos guardados en este navegador (clave fragolina_fake_srv),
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
  if (d) return e2(d);
  /* Datos de ejemplo del "otro" para poder ver su perfil */
  const season = globalThis.seasonId(now());
  return e2({ records: [{ season, game: 'catch', player: 'ari', score: 120 }, { season, game: 'memo', player: 'ari', score: 16 },
    { season, game: 'fly', player: 'giova', score: 9 }],
    prizes: [{ season: '2026-11', player: 'ari', amount: 1000 }, { season: '2026-11', player: 'giova', amount: 0 }],
    xp: [{ player: 'ari', match_id: 'seed-a', game: 'memo', score: 10, secs: 60, xp: 640 }, { player: 'giova', match_id: 'seed-g', game: 'fly', score: 10, secs: 30, xp: 210 }],
    profiles: { ari: { player: 'ari', character: 'mochita', highlights: ['memo', 'racha7', 'canje1'], ach_count: 16, updated_at: new Date(Date.now() - 36e5).toISOString() } },
    binds: [] });
}
/* ---------- Entrega 2: saldo, registro, migración, catálogos, pedidos, accesorios, vales antiguos ---------- */
/* Catálogos de PRUEBA: los nombres reales de los canjes nuevos solo están en el SQL (no en este archivo público). */
const OLD_A = [['a.besos','💋','Vale por besos',300],['a.foto','📸','Foto del pololo',500],['a.chocolate','🍫','Chocolate sorpresa',700],['a.peli','🎬','Noche de peli (vos elegís)',900],
  ['a.desayuno','☕','Desayuno en la cama',1200],['a.platos','🧽','Yo lavo los platos 1 semana',1500],['a.masaje','💆‍♀️','Masajito de 20 min',1800],['a.discusion','🏆','Vale por "gané la discusión"',2500],
  ['a.cena','🍣','Cena a elección',3000],['a.si','🙊','Un "sí" sin preguntas',4000],['a.ramo','💐','Ramo de flores',5000],['a.regalo','🎁','Regalo misterioso',8000],['a.peluche','🧸','Nuevo hijo (peluche nuevo)',15000]];
const NEW_A = [200,250,300,400,800,300], G = [200,1000,500,450,900,2500,1500,700,1000,600,5,1000,5000,3000,300,3000];
function catalog() {
  const c = OLD_A.map(([id, emoji, title, price], i) => ({ id, buyer: 'ari', emoji, title, price, per_unit: false, max_qty: 1, info: null, sort: 10 * (i + 1), active: true }));
  NEW_A.forEach((price, i) => c.push({ id: 'a.nuevo' + (i + 1), buyer: 'ari', emoji: '🎀', title: 'Canje nuevo de prueba ' + (i + 1), price, per_unit: false, max_qty: 1, info: null, sort: i + 1, active: true }));
  G.forEach((price, i) => c.push({ id: i === 10 ? 'g.mordidas' : i === 11 ? 'g.ventaja' : 'g.prueba' + (i + 1), buyer: 'giova', emoji: '🎟️',
    title: i === 10 ? 'Canje por unidad (prueba)' : 'Canje de prueba ' + (i + 1), price, per_unit: i === 10, max_qty: i === 10 ? 100 : 1,
    info: i === 11 || i === 8 ? 'Texto de información de prueba' : null, sort: 10 * (i + 1), active: true }));
  return c;
}
const ACC_M = { mono:150, flor:120, coronaf:300, lana:400, verano:500, tiara:1200, brillo:100, curita:80, lentes:250, monito:150, bufanda:200, perlas:600, halo:1000, capa:1500, alas:2000, santa:200, reno:300, bufroja:200 };
const ACC_X = { santa: 1, reno: 1, bufroja: 1, p_santa: 1, p_bufnav: 1 };
const ACC_P = ['p_gorra','p_gorrar','p_lana','p_lanap','p_capucha','p_sol','p_aviador','p_bandana','p_bufg','p_bufr','p_cadena','p_auri','p_aurig','p_santa','p_bufnav'];
const ADV = [20,5,30,15,50,5,25,20,40,5,30,60,5,100,30,20,40,5,50,5,60,15,80,200];
const ACH = { vaso1:10, meta1:20, racha7:100, agua30:300, nota1:10, nota25:100, fresa1:5, fresa500:100, fresa5k:500, lv5:50, lv10:200, lv15:500, jugar50:100,
  canje1:50, ruleta30:200, jackpot:50, colores:30, cumple:50, dorada:20, salta100:100, memo:100, vuela20:100, armario1:30, adviento:500, aniv:100 };
function e2(d) { for (const k of ['wallet','ledger','migrations','orders','legacy','inventory','matches']) d[k] = d[k] || (k === 'wallet' || k === 'matches' ? {} : []); return d; }
const tz = p => (p === 'giova' ? 'Europe/Rome' : 'America/Argentina/Buenos_Aires');
const today = p => new Intl.DateTimeFormat('en-CA', { timeZone: tz(p), year: 'numeric', month: '2-digit', day: '2-digit' }).format(now());
const plusDay = s => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const other = p => (p === 'giova' ? 'ari' : 'giova');
function credit(db, p, op, kind, amt, meta) {
  db.wallet[p] = db.wallet[p] || { player: p, balance: 0, migrated_at: null };
  if (db.ledger.some(l => l.player === p && l.op_id === op)) return false;
  db.ledger.push({ player: p, op_id: op, kind, amount: amt, meta: meta || {}, at: new Date().toISOString() });
  db.wallet[p].balance += amt; return true;
}
function debit(db, p, op, kind, amt, meta) {
  const w = db.wallet[p]; if (!w) throw Error('Primero confirmá tus frutillas.');
  if (db.ledger.some(l => l.player === p && l.op_id === op)) return false;
  if (w.balance < amt) throw Error('Saldo insuficiente.');
  db.ledger.push({ player: p, op_id: op, kind, amount: -amt, meta: meta || {}, at: new Date().toISOString() }); w.balance -= amt; return true;
}
const migrated = (db, p) => { if (!db.wallet[p] || !db.wallet[p].migrated_at) throw Error('Primero confirmá tus frutillas.'); };
const bal = (db, p) => db.wallet[p].balance;
const E2 = {
  fragolina_wallet_status(a, me, db) {
    const w = db.wallet[me] || {};
    return { balance: w.balance || 0, migrated: !!w.migrated_at, reserved: db.orders.filter(o => o.buyer === me && ['solicitado','aceptado','realizado'].includes(o.status)).reduce((n, o) => n + o.total, 0),
      prepared: (db.migrations.filter(m => m.player === me && m.status === 'preparada').pop() || {}).id || null };
  },
  fragolina_migrate_prepare(a, me, db) {
    if (db.migrations.some(m => m.player === me && m.status === 'confirmada')) throw Error('Tus frutillas ya están confirmadas.');
    const s = a.p_snapshot;
    if (!uuidOk(a.p_id) || !s || !Number.isInteger(s.balance) || s.balance < 0 || s.balance > 1e7 || !Array.isArray(s.markers || []) ||
      (s.markers || []).some(x => !/^[a-z]+:[A-Za-z0-9:_.-]{1,70}$/.test(x)) || (s.vales || []).some(v => !/^[0-9a-f]{64}$/.test(v.h)) ||
      (s.inventory || []).some(i => !ACC_M[i] && !ACC_P.includes(i)) || (s.matches || []).some(m => !uuidOk(m.m) || !['catch','jump','memo','fly'].includes(m.g) || !Number.isInteger(m.f)))
      throw Error('Datos no válidos.');
    let m = db.migrations.find(x => x.id === a.p_id);
    if (m && m.player !== me) throw Error('Sin permiso.');
    if (!m) db.migrations.push(m = { id: a.p_id, player: me, status: 'preparada' });
    if (m.status === 'preparada') Object.assign(m, { snapshot: s, opening: s.balance });
    return { id: a.p_id, balance: s.balance, markers: (s.markers || []).length, vales: (s.vales || []).length, inventory: (s.inventory || []).length };
  },
  fragolina_migrate_confirm(a, me, db) {
    const m = db.migrations.find(x => x.id === a.p_id && x.player === me); if (!m) throw Error('Migración inexistente.');
    db.wallet[me] = db.wallet[me] || { player: me, balance: 0, migrated_at: null };
    if (m.status === 'confirmada') return { balance: bal(db, me), again: true };
    if (m.status !== 'preparada') throw Error('Migración no válida.');
    const s = m.snapshot;
    (s.markers || []).forEach(x => credit(db, me, x, 'marca', 0, { migracion: m.id }));
    credit(db, me, 'opening:' + m.id, 'saldo inicial', m.opening);
    db.prizes.filter(p => p.player === me && p.amount > 0).forEach(p => credit(db, me, 'prize:' + p.season, 'premio mensual', p.amount));
    (s.vales || []).forEach(v => { const o = db.legacy.find(l => l.player === me && l.code_hash === v.h);
      if (o) o.used_at = o.used_at || v.u || null; else db.legacy.push({ player: me, code_hash: v.h, emoji: v.e, title: v.t, price: v.c, bought_at: v.d, used_at: v.u || null }); });
    (s.inventory || []).forEach(i => { if (!db.inventory.some(x => x.player === me && x.item_id === i)) db.inventory.push({ player: me, item_id: i, source: 'migracion' }); });
    (s.matches || []).forEach(x => { db.matches[me + ':' + x.m] = db.matches[me + ':' + x.m] ?? x.f; });
    m.status = 'confirmada'; db.wallet[me].migrated_at = new Date().toISOString();
    return { balance: bal(db, me), again: false };
  },
  fragolina_earn(a, me, db) {
    migrated(db, me);
    const op = a.p_op || '', k = op.split(':')[0], amt = a.p_amount, t = today(me); let ok = false;
    if ((k === 'water' || k === 'spin') && /^(water|spin):\d{4}-\d{2}-\d{2}$/.test(op)) ok = op.slice(k.length + 1) <= plusDay(t) && (k === 'water' ? [40, 290] : [5, 10, 20, 30, 50, 100]).includes(amt);
    else if (k === 'ach' && /^ach:[a-z0-9_]{1,24}$/.test(op)) ok = ACH[op.slice(4)] === amt;
    else if (k === 'adv' && /^adv:\d{4}:12:\d{2}$/.test(op)) { const [, y, , dd] = op.split(':'); ok = +dd >= 1 && +dd <= 24 && `${y}-12-${dd}` <= plusDay(t) && ADV[+dd - 1] === amt; }
    else if (k === 'anniv' && /^anniv:[ac]:\d{4}$/.test(op)) { const [, w, y] = op.split(':'); ok = t >= `${y}-02-13` && t <= `${y}-02-19` && amt === (w === 'a' ? 365 : 180); }
    if (!ok) throw Error('Ganancia no válida.');
    credit(db, me, op, k, amt); return bal(db, me);
  },
  fragolina_match_fres(a, me, db) {
    migrated(db, me);
    if (!uuidOk(a.p_match) || !['catch','jump','memo','fly'].includes(a.p_game) || !Number.isInteger(a.p_total) || a.p_total < 0 || a.p_total > 1e6) throw Error('Partida no válida.');
    const k = me + ':' + a.p_match, prev = db.matches[k] || 0;
    if (a.p_total > prev) { credit(db, me, 'fres:' + a.p_match + ':' + a.p_total, 'partida', a.p_total - prev); db.matches[k] = a.p_total; }
    else db.matches[k] = prev;
    return bal(db, me);
  },
  fragolina_prize_credit(a, me, db) { migrated(db, me); db.prizes.filter(p => p.player === me && p.amount > 0).forEach(p => credit(db, me, 'prize:' + p.season, 'premio mensual', p.amount)); return bal(db, me); },
  fragolina_buy_acc(a, me, db) {
    migrated(db, me);
    if (!/^acc:[0-9a-f-]{36}$/.test(a.p_op || '')) throw Error('Datos no válidos.');
    const prev = db.ledger.find(l => l.player === me && l.op_id === a.p_op);
    if (prev) { if ((prev.meta || {}).item !== a.p_item) throw Error('Esa compra ya existe con otros datos.'); return bal(db, me); }
    const mine = me === 'giova' ? null : ACC_M[a.p_item];   /* los de Panchito siguen desactivados */
    if (!mine) throw Error('Ese accesorio no está disponible.');
    if (ACC_X[a.p_item] && today(me).slice(5, 7) !== '12') throw Error('Se compra solo en diciembre.');
    if (db.inventory.some(x => x.player === me && x.item_id === a.p_item)) throw Error('Ya lo tenés.');
    debit(db, me, a.p_op, 'accesorio', mine, { item: a.p_item }); db.inventory.push({ player: me, item_id: a.p_item, source: a.p_op });
    return bal(db, me);
  },
  fragolina_order_request(a, me, db) {
    migrated(db, me);
    if (!uuidOk(a.p_id)) throw Error('Datos no válidos.');
    const o0 = db.orders.find(o => o.id === a.p_id); if (o0) { if (o0.buyer !== me) throw Error('Sin permiso.'); if (o0.item_id !== a.p_item || o0.qty !== (a.p_qty || 1)) throw Error('Ese pedido ya existe con otros datos.'); return o0; }
    const it = catalog().find(c => c.id === a.p_item), q = a.p_qty || 1;
    if (!it || it.buyer !== me) throw Error('Ese canje no está en tu catálogo.');
    if ((!it.per_unit && q !== 1) || q < 1 || q > it.max_qty) throw Error('Cantidad no válida.');
    const total = it.price * q; debit(db, me, 'order:' + a.p_id, 'canje', total, { item: it.id, qty: q });
    const o = { id: a.p_id, buyer: me, seller: other(me), item_id: it.id, qty: q, unit_price: it.price, total, bonus: Math.floor(total / 4), title: it.title, emoji: it.emoji, info: it.info,
      status: 'solicitado', cancel_by: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    db.orders.push(o); return o;
  },
  fragolina_order_act(a, me, db) {
    const o = db.orders.find(x => x.id === a.p_id); const ac = a.p_action;
    if (!o || ![o.buyer, o.seller].includes(me)) throw Error('Pedido inexistente.');
    if ((['cancel','cancel_request'].includes(ac) && o.status === 'cancelado') || (ac === 'reject' && o.status === 'rechazado') ||
      (ac === 'accept' && ['aceptado','realizado','completado'].includes(o.status)) || (ac === 'done' && ['realizado','completado'].includes(o.status)) ||
      (ac === 'received' && o.status === 'completado')) return o;
    if (['completado','rechazado','cancelado'].includes(o.status)) throw Error('Este pedido ya está cerrado (' + o.status + ').');
    let nxt = null;
    if (ac === 'cancel' && me === o.buyer && o.status === 'solicitado') nxt = 'cancelado';
    else if (ac === 'reject' && me === o.seller && o.status === 'solicitado') nxt = 'rechazado';
    else if (ac === 'accept' && me === o.seller && o.status === 'solicitado') nxt = 'aceptado';
    else if (ac === 'done' && me === o.seller && o.status === 'aceptado') nxt = 'realizado';
    else if (ac === 'received' && me === o.buyer && o.status === 'realizado') nxt = 'completado';
    else if (ac === 'cancel_request' && ['aceptado','realizado'].includes(o.status)) { if (!o.cancel_by || o.cancel_by === me) { o.cancel_by = me; return o; } nxt = 'cancelado'; }
    else if (ac === 'cancel_withdraw' && o.cancel_by === me) { o.cancel_by = null; return o; }
    else throw Error('Acción no permitida.');
    o.status = nxt; o.updated_at = new Date().toISOString();
    if (nxt === 'cancelado' || nxt === 'rechazado') credit(db, o.buyer, 'refund:' + o.id, 'devolución', o.total);
    if (nxt === 'completado' && o.bonus > 0) credit(db, o.seller, 'bonus:' + o.id, 'bonificación', o.bonus);
    return o;
  },
  fragolina_legacy_use(a, me, db) {
    const v = db.legacy.find(l => l.player === me && l.code_hash === a.p_hash); if (!v) throw Error('Vale inexistente.');
    v.used_at = v.used_at || Date.now(); return v.used_at;
  },
};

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
const TABLES = { fragolina_records: d => d.records, fragolina_prizes: d => d.prizes, fragolina_profiles: d => Object.values(d.profiles),
  fragolina_catalog: () => catalog(), fragolina_orders: (d, me) => d.orders.filter(o => [o.buyer, o.seller].includes(me)),
  fragolina_wallet: d => Object.values(d.wallet), fragolina_inventory: d => d.inventory, fragolina_legacy_vales: (d, me) => d.legacy.filter(l => l.player === me),
  fragolina_ledger: (d, me) => d.ledger.filter(l => l.player === me) };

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
      const me = role(), f = RPC[name] || E2[name];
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
        let rows = (TABLES[table] || (() => []))(load(), me);
        q.filters.forEach(([c, v]) => { rows = rows.filter(r => r[c] === v); });
        return later({ data: JSON.parse(JSON.stringify(rows)), error: null });
      };
      const api = { select() { return api; }, eq(c, v) { q.filters.push([c, v]); return api; }, then(ok, ko) { return run().then(ok, ko); } };
      return api;
    },
  };
}
