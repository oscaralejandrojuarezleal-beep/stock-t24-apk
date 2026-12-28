// REPORTES SEMANALES: Derrame, paletas CHEP y FEFO en un solo menú, como en la clásica. Cada uno sigue siendo su pantalla; arriba se cambia de uno a otro.
const SEMN=[['derrame','Derrame'],['chep','CHEP'],['fefosem','FEFO']],semL=()=>SEMN.filter(([k])=>MEN[k]&&(typeof prvSi!=='function'||prvSi(k))),semP=()=>(semL()[0]||[])[0];
semL().forEach(([k],i)=>{if(i)MEN[k].oc=1});
if(semL().length>1)Object.assign(MEN[semP()],{n:'Reportes semanales',al:'derrame paletas chep fefo semanal informe ejecutivo'});
function semB(){let b=$('#semb');const L=semL();if(L.length<2||!L.some(([k])=>k===vista)){if(b)b.remove();return}
 if(!b){b=document.createElement('div');b.id='semb';b.setAttribute('role','group');b.setAttribute('aria-label','Reportes semanales');$('#m').before(b)}
 b.innerHTML=L.map(([k,t])=>`<button type="button" data-sb="${k}" aria-pressed="${k===vista}" class="${k===vista?'on':''}">${t}</button>`).join('');$$('[data-sb]',b).forEach(x=>x.onclick=()=>{if(x.dataset.sb!==vista)ir(x.dataset.sb)})}
document.head.insertAdjacentHTML('beforeend',`<style>#semb{display:flex;gap:6px;margin-top:16px;padding:5px;border:1px solid var(--r);border-radius:16px;background:var(--x0b1c17);max-width:560px}#semb button{flex:1;min-height:50px;border:0;border-radius:12px;background:none;color:var(--t);font:650 16px Inter,sans-serif;cursor:pointer}#semb .on{background:linear-gradient(135deg,var(--m),var(--m2));color:var(--x02231b)}@media print{#semb{display:none}}</style>`);
