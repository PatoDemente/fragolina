/* Récords de los dos: reglas sin red, separadas para poder probarlas (tests/records.test.js).
   La base (fragolina_submit / fragolina_claim) es la que decide de verdad récords y premios. */
(function(root){
  /* [id, ícono, nombre, unidad] */
  const REC_GAMES=[['catch','🍓','Atrapa frutillas',' 🍓'],['jump','☁️','Mochita salta',' m'],['memo','🃏','Memotest',' mov.'],['fly','🎈','Mochita vuela',' col.']];
  /* En Memotest se cuentan movimientos: gana el número más bajo. En los demás, el más alto. */
  const LOWER_WINS={memo:true};
  const MONTHS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  /* Un puntaje vacío o imposible (ej. Memotest en 0) cuenta como "sin marca". */
  function validScore(game,v){return Number.isInteger(v)&&v>=(game==='memo'?8:1);}
  function recBetter(game,a,b){if(!validScore(game,a))return false;if(!validScore(game,b))return true;return LOWER_WINS[game]?a<b:a>b;}
  /* Temporada "AAAA-MM" con la hora de Argentina, igual que fragolina_season() en la base. */
  function seasonId(d){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit'}).formatToParts(d);
    return p.find(x=>x.type==='year').value+'-'+p.find(x=>x.type==='month').value;}
  function seasonName(id){const[y,m]=id.split('-');return MONTHS[+m-1]+' '+y;}
  /* Mejores puntajes de la temporada guardados en el teléfono: {id, best:{catch,jump,memo,fly}}.
     Si cambió el mes, arranca vacía. La primera vez (diciembre 2026) toma los récords de siempre. */
  function seasonState(S,cur){const s=S.season||{};if(s.id===cur)return s;
    if(!s.id&&cur==='2026-12'){const g=S.games||{};return{id:cur,best:{catch:(S.game||{}).best,jump:(g.jump||{}).best,memo:(g.memo||{}).best,fly:(g.fly||{}).best}};}
    return{id:cur,best:{}};}
  function seasonAdd(season,game,score){if(recBetter(game,score,season.best[game]))season.best[game]=score;return season;}
  /* Puntajes que vale la pena subir (los vacíos o imposibles no se mandan). */
  function localBests(best){return Object.keys(best||{}).filter(k=>validScore(k,best[k])).map(k=>[k,best[k]]);}
  /* Sube los puntajes de la temporada que la base todavía no confirmó, diciendo de qué mes son.
     season.sent[juego] = último puntaje que la base recibió. Si uno falla, sigue con los demás.
     Si la base contesta que ese mes ya cerró, la marca queda "fuera de la copa" (late) y no se vuelve a mandar.
     Devuelve {ok, todo, late:[[juego, puntaje]]}. */
  async function pushBests(rpc,season){const sent=season.sent||(season.sent={}),late=[];let ok=0,todo=0;
    for(const[game,score]of localBests(season.best)){if(sent[game]===score)continue;todo++;
      try{const r=await rpc('fragolina_submit',{p_game:game,p_score:score,p_season:season.id});
        if(r&&!r.error){ok++;sent[game]=score;}
        else if(r&&r.error&&/temporada cerrada/i.test(r.error.message||'')){late.push([game,score]);sent[game]=score;}}catch(e){}}
    return{ok,todo,late};}
  /* Cambio de mes: la temporada nueva arranca vacía y nunca recibe marcas del mes anterior.
     Las marcas del mes anterior que la base no confirmó quedan aparte, como "fuera de la copa".
     rows (opcional) = récords que la app vio de la base: solo sirven para no marcar como "fuera" algo que ya estaba subido. */
  function seasonRoll(S,cur,me,rows){const old=S.season||{},season=seasonState(S,cur);let late=null;
    if(old.id&&old.id!==cur){const sent=old.sent||{},b={};
      localBests(old.best).forEach(([g,v])=>{if(sent[g]===v)return;
        const r=(rows||[]).find(x=>x.season===old.id&&x.game===g&&x.player===me);if(r&&!recBetter(g,v,Number(r.score)))return;
        b[g]=v;});
      if(Object.keys(b).length)late={season:old.id,best:b};}
    return{season,late};}
  /* Quién va ganando en un juego: 'giova', 'ari', 'tie' o null si nadie jugó. */
  function recWinner(game,rows){const by={};rows.filter(r=>r.game===game).forEach(r=>by[r.player]=r.score);
    const g=by.giova,a=by.ari;if(g==null&&a==null)return null;if(recBetter(game,g,a))return'giova';if(recBetter(game,a,g))return'ari';return'tie';}
  /* Resultado de una temporada: juegos ganados por cada uno y quién ganó ('giova', 'ari' o 'tie'). */
  function seasonResult(rows){const n={giova:0,ari:0};REC_GAMES.forEach(([g])=>{const w=recWinner(g,rows);if(w==='giova'||w==='ari')n[w]++;});
    return{giova:n.giova,ari:n.ari,winner:n.giova>n.ari?'giova':n.ari>n.giova?'ari':'tie'};}
  const api={REC_GAMES,recBetter,seasonId,seasonName,seasonState,seasonRoll,seasonAdd,localBests,pushBests,recWinner,seasonResult};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else Object.assign(root,api);
})(this);
