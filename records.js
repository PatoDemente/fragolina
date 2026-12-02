/* Récords de los dos: reglas sin red, separadas para poder probarlas (tests/records.test.js).
   La base (función fragolina_submit) es la que decide de verdad si un puntaje es récord. */
(function(root){
  /* [id, ícono, nombre, unidad] */
  const REC_GAMES=[['catch','🍓','Atrapa frutillas',' 🍓'],['jump','☁️','Mochita salta',' m'],['memo','🃏','Memotest',' mov.'],['fly','🎈','Mochita vuela',' col.']];
  /* En Memotest se cuentan movimientos: gana el número más bajo. En los demás, el más alto. */
  const LOWER_WINS={memo:true};
  function recBetter(game,a,b){if(a==null)return false;if(b==null)return true;return LOWER_WINS[game]?a<b:a>b;}
  /* Récords guardados en el teléfono que vale la pena subir (los vacíos o imposibles no se mandan). */
  function localBests(S){const g=S.games||{},v={catch:(S.game||{}).best,jump:(g.jump||{}).best,memo:(g.memo||{}).best,fly:(g.fly||{}).best};
    return Object.keys(v).filter(k=>Number.isInteger(v[k])&&v[k]>=(k==='memo'?8:1)).map(k=>[k,v[k]]);}
  /* Sube cada récord local con rpc(nombre, args). Si uno falla, sigue con los demás. Devuelve cuántos se subieron. */
  async function pushBests(rpc,S){let ok=0;for(const[game,score]of localBests(S)){try{const r=await rpc('fragolina_submit',{p_game:game,p_score:score});if(r&&!r.error)ok++;}catch(e){}}return ok;}
  /* Quién va ganando en un juego: 'giova', 'ari', 'tie' o null si nadie jugó. */
  function recWinner(game,rows){const by={};rows.filter(r=>r.game===game).forEach(r=>by[r.player]=r.score);
    const g=by.giova,a=by.ari;if(g==null&&a==null)return null;if(recBetter(game,g,a))return'giova';if(recBetter(game,a,g))return'ari';return'tie';}
  const api={REC_GAMES,recBetter,localBests,pushBests,recWinner};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else Object.assign(root,api);
})(this);
