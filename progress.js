/* Experiencia, niveles, rangos y pendientes: reglas sin red, separadas para poder probarlas (tests/progress.test.js).
   La base (fragolina_xp en supabase-entrega1.sql) calcula la experiencia con la MISMA fórmula: si cambia acá, cambia allá. */
(function(root){
  /* Experiencia de una partida terminada. score: frutillas (Atrapa), metros (Salta), movimientos (Memotest), columnas (Vuela).
     secs: tiempo activo (sin pausas ni segundo plano).
     shortcut: tabla provisional, se calibra con partidas reales (panel 🧪 → "Copiar calibración") antes de publicar. */
  function matchXp(game,score,secs){score=Math.max(0,Math.floor(score||0));secs=Math.max(0,Math.floor(secs||0));
    switch(game){
      case 'catch':return secs<15?0:5+Math.floor(secs/6)+Math.floor(score/10);
      case 'jump': return score<10?0:5+Math.floor(secs/6)+Math.floor(score/20);
      case 'memo': return score<8?0:10+Math.floor(Math.min(secs,180)/6)+Math.max(0,30-(score-8));
      case 'fly':  return score<3?0:5+Math.floor(secs/6)+2*score;}
    return 0;}
  /* Pasar del nivel L al L+1 cuesta 100 + 25·(L−1). Sin nivel máximo. */
  const stepXp=L=>100+25*(L-1);
  function levelOf(xp){xp=Math.max(0,Math.floor(xp||0));let L=1,base=0;while(xp>=base+stepXp(L)){base+=stepXp(L);L++;}
    return{level:L,into:xp-base,step:stepXp(L)};}
  /* Un rango cada 5 niveles. shortcut: nombres provisionales hasta que Giovanni y Ari los elijan. */
  const RANKS=['Rango I','Rango II','Rango III','Rango IV','Rango V','Rango VI'];
  const rankOf=level=>RANKS[Math.min(RANKS.length-1,Math.floor((Math.max(1,level)-1)/5))];
  /* Pendientes que se pueden enviar: solo los de la cuenta con sesión, y solo si este celular está vinculado a esa misma cuenta.
     Los de otra cuenta nunca se mandan con esta sesión: esperan a su dueño. */
  function sendable(outbox,role,owner){return(role&&owner===role)?(outbox||[]).filter(e=>e&&e.st==='pend'&&e.owner===role):[];}
  /* Experiencia de las partidas que todavía no llegaron a la base (para mostrar "+N por sincronizar"). */
  function pendingXp(outbox,owner){return(outbox||[]).filter(e=>e&&e.kind==='xp'&&e.st==='pend'&&e.owner===owner)
    .reduce((n,e)=>n+matchXp(e.data.game,e.data.score,e.data.secs),0);}
  const api={matchXp,stepXp,levelOf,RANKS,rankOf,sendable,pendingXp};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else Object.assign(root,api);
})(this);
