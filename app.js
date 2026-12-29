/* nunca rodar dentro da página de outra pessoa (proteção contra cliques enganosos) */
if(window.top!==window.self){document.documentElement.hidden=true;throw new Error("embed")}
{
const AREAS=[
 {k:'trabalho',n:'Trabalho & renda',c:'#c2416b'},
 {k:'estudos',n:'Estudos',c:'#2f9aa8'},
 {k:'criar',n:'Criatividade & lazer',c:'#e08a2e'},
 {k:'pessoas',n:'Pessoas & família',c:'#c9a227'},
 {k:'casa',n:'Casa & corpo',c:'#6a9a4f'},
 {k:'papeis',n:'Papéis & contas',c:'#7a6bb0'}];
/* categorias da primeira versão: contas antigas continuam com elas */
const OLD_AREAS=[{k:'musica',n:'Música & canto',c:'#b8365f'},{k:'pintura',n:'Pintura & arte',c:'#d07a22'},{k:'aulas',n:'Aulas',c:'#25808c'},{k:'divulga',n:'Divulgação & clientes',c:'#b08d1c'}];
const SIZES={rapida:'até 5 min',pequena:'pequena',media:'média',grande:'grande'};
const ENERGY=[['baixa','Pouca energia'],['media','Mais ou menos'],['boa','Com energia']];
const SLEEPQ=[['bem','Dormi bem'],['mais','Mais ou menos'],['mal','Dormi mal']];
const MOOD=[['calma','Tranquilidade'],['alguma','Um pouco de ansiedade'],['muita','Muita ansiedade']];
const SB_URL='https://login.omeudia.app';
// a sessão continua com o nome antigo, para ninguém precisar entrar de novo depois da troca de endereço
const SB_STORE='sb-fkdlscqbkguiltywokew-auth-token';
const SB_KEY='sb_publishable_ESqFJF_rno521CWxfzhK3A_McYYYTPx';
const CONSENT_V='2026-12-27';
/* app nativo (Android / iPhone, via Capacitor) */
const CAP=window.Capacitor,NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform()),PLAT=NATIVE?CAP.getPlatform():'web',NP=NATIVE?CAP.Plugins:{};
const WEB='https://omeudia.app/',SCHEME='io.github.lpolicarpoo.meudia';
let NPERM='prompt',lnT=0;
let KEY='meudia-anon',NAME='',ME=null;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dayKey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseDay=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const fmtDay=k=>parseDay(k).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const PAL=['#3f8fd2','#d0567f','#b07d3a','#5aa88a','#9a5cc6','#d96a4a','#4f6fa8','#7d9a3a'];
const allAreas=()=>AREAS.concat(S.areas||[]);
const area=k=>allAreas().find(a=>a.k===k)||{k:'',n:'Sem categoria',c:'#9a9cb0'};
const areaOpts=sel=>allAreas().map(a=>`<option value="${esc(a.k)}" ${a.k===sel?'selected':''}>${esc(a.n)}</option>`).join('')+`<option value="__new">Outro… (criar categoria)</option>`;
function addArea(name){
  name=String(name||'').trim().replace(/\s+/g,' ').slice(0,30);if(!name)return null;
  const ex=allAreas().find(a=>a.n.toLowerCase()===name.toLowerCase());if(ex)return ex.k;
  S.areas=S.areas||[];const k='c'+uid();S.areas.push({k,n:name,c:PAL[S.areas.length%PAL.length]});return k;
}

function fresh(){
  return {v:2,at:0,tasks:[],areas:[],
   care:['Tomar o remédio no horário','Beber um copo de água','Comer algo de verdade','Sair no sol 10 min','Mexer o corpo um pouco'],
   days:{},wins:[],routines:[],rem:{anchorOn:false,anchor:'10:00',worryOn:false,worry:'18:00'},sleep:{wake:'07:00',bed:'23:00',wind:45,notify:false,morning:false},sleepLog:{},worries:[]};
}
/* Tudo o que vem de fora (conta, cópia colada, aparelho) passa por aqui antes de ser usado:
   só entram os campos conhecidos, no formato certo. */
const isO=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
function clean(x){
  const f=fresh(),o=isO(x)?x:{},D=/^\d{4}-\d\d-\d\d$/,T=/^([01]\d|2[0-3]):[0-5]\d$/;
  const s=(v,n=200)=>typeof v==='string'?v.slice(0,n):'',day=v=>D.test(v)?v:undefined,tm=(v,d)=>T.test(v)?v:d;
  const id=v=>/^[\w-]{1,40}$/.test(v)?v:uid(),key=v=>/^[\w-]{0,40}$/.test(v)?v:'',one=(v,l)=>l.includes(v)?v:undefined;
  const L=(v,n)=>(Array.isArray(v)?v:[]).filter(isO).slice(-n),txts=(v,n)=>(Array.isArray(v)?v:[]).filter(t=>typeof t==='string').slice(0,n).map(t=>t.slice(0,200));
  const seen=new Set(),uniq=a=>a.filter(i=>!seen.has(i.id)&&seen.add(i.id));
  const r={v:+o.v||1,at:+o.at||0};
  let anc=false;
  r.tasks=uniq(L(o.tasks,5000).map(t=>{const n={id:id(t.id),t:s(t.t)||'(sem nome)',area:key(t.area),size:one(t.size,Object.keys(SIZES))||'pequena',money:!!t.money,step:s(t.step),
      status:one(t.status,['inbox','today','done'])||'inbox',slot:one(t.slot,['anchor','maybe'])||null,day:day(t.day),doneDay:day(t.doneDay),created:day(t.created),carried:!!t.carried||undefined,ex:!!t.ex||undefined,rid:t.rid?key(t.rid):undefined};
    if(n.status==='done'&&!n.doneDay)n.doneDay=dayKey();
    if(n.status==='today'&&n.slot==='anchor'){if(anc)n.slot='maybe';anc=true}
    return n}));
  r.areas=L(o.areas,60).filter(a=>key(a.k)&&s(a.n)).map(a=>({k:a.k,n:s(a.n,30),c:/^#[0-9a-f]{6}$/i.test(a.c)?a.c:'#9a9cb0'}));
  r.care=Array.isArray(o.care)?txts(o.care,10):f.care;
  r.days={};if(isO(o.days))for(const k of Object.keys(o.days)){const d=o.days[k];if(!D.test(k)||!isO(d))continue;
    r.days[k]={care:txts(d.care,20),energy:one(d.energy,ENERGY.map(e=>e[0])),mood:one(d.mood,MOOD.map(e=>e[0])),sleepq:one(d.sleepq,SLEEPQ.map(e=>e[0])),checked:!!d.checked||undefined,good:s(d.good,500)||undefined,
      ritual:Array.isArray(d.ritual)?d.ritual.filter(i=>Number.isInteger(i)&&i>=0&&i<20):undefined}}
  r.wins=uniq(L(o.wins,3000).filter(w=>D.test(w.day)).map(w=>({id:id(w.id),t:s(w.t,220),day:w.day})));
  r.routines=uniq(L(o.routines,200).map(q=>({id:id(q.id),t:s(q.t),f:one(q.f,['dia','semana','mes'])||'semana',days:(Array.isArray(q.days)?q.days:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<7),dom:Math.max(1,Math.min(31,+q.dom||1)),area:key(q.area),money:!!q.money,last:day(q.last)||''})));
  const m=isO(o.rem)?o.rem:{},p=isO(o.sleep)?o.sleep:{};
  r.rem={anchorOn:!!m.anchorOn,anchor:tm(m.anchor,'10:00'),worryOn:!!m.worryOn,worry:tm(m.worry,'18:00')};
  r.sleep={wake:tm(p.wake,'07:00'),bed:tm(p.bed,'23:00'),wind:Math.max(0,Math.min(180,Number.isFinite(+p.wind)&&p.wind!==undefined?+p.wind:45)),notify:!!p.notify,morning:!!p.morning,sleepOn:p.sleepOn===false?false:undefined};
  r.sleepLog={};if(isO(o.sleepLog))for(const k of Object.keys(o.sleepLog))if(D.test(k)&&T.test(o.sleepLog[k]))r.sleepLog[k]=o.sleepLog[k];
  r.worries=uniq(L(o.worries,500).map(w=>({id:id(w.id),t:s(w.t),day:day(w.day)||dayKey(),done:!!w.done})));
  return JSON.parse(JSON.stringify(r));
}
/* texto estável, para comparar sem depender da ordem dos campos */
const canon=v=>Array.isArray(v)?'['+v.map(canon).join()+']':isO(v)?'{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+canon(v[k])).join()+'}':JSON.stringify(v)??'null';
const same=(a,b)=>canon({...a,at:0})===canon({...b,at:0});
/* junta o que mudou aqui (l) com o que mudou em outro aparelho (r), a partir da última versão em comum (b) */
function merge3(b,l,r){
  const idOf=i=>isO(i)?i.id||i.k:'='+i,isL=a=>Array.isArray(a)&&a.length>0&&a.every(i=>idOf(i));
  const pick=(B,L,R)=>L===undefined?(B===undefined||canon(B)!==canon(R)?R:undefined):R===undefined?(B===undefined||canon(B)!==canon(L)?L:undefined):merge3(B,L,R);
  if((isL(l)||isL(r))&&Array.isArray(l)&&Array.isArray(r)){
    const M=a=>new Map((Array.isArray(a)?a:[]).map(i=>[idOf(i),i])),B=M(b),L=M(l),R=M(r);
    return [...new Set([...R.keys(),...L.keys()])].map(k=>pick(B.get(k),L.get(k),R.get(k))).filter(i=>i!==undefined)}
  if(isO(l)&&isO(r)){const o={},B=isO(b)?b:{};for(const k of new Set([...Object.keys(r),...Object.keys(l)])){const v=pick(B[k],l[k],r[k]);if(v!==undefined)o[k]=v}return o}
  return canon(l)!==canon(b)?l:r;
}
let S=fresh();
let gate=false;
let tab='hoje',filter='all',undoSnap=null,toastTimer=0;

function today(){const k=dayKey();if(!S.days[k])S.days[k]={care:[]};return S.days[k]}
function rollover(){
  const k=dayKey();let moved=false;
  if((S.v||1)<2){S.v=2;moved=true;S.areas=S.areas||[];
    if(S.at)for(const a of OLD_AREAS.slice().reverse())if(!S.areas.some(x=>x.k===a.k))S.areas.unshift(a)}
  for(const t of S.tasks){if(t.status==='today'&&t.day!==k){t.status='inbox';t.slot=null;t.carried=true;moved=true}}
  const cut=new Date();cut.setDate(cut.getDate()-90);const ck=dayKey(cut);
  S.tasks=S.tasks.filter(t=>!(t.status==='done'&&t.doneDay<ck));
  S.wins=S.wins.filter(w=>w.day>=ck);
  for(const d in S.days)if(d<ck)delete S.days[d];
  for(const d in (S.sleepLog||{}))if(d<ck)delete S.sleepLog[d];
  S.worries=(S.worries||[]).filter(w=>!(w.done&&w.day<ck));
  return genRoutines()||moved;
}
/* ---------- coisas que se repetem ---------- */
const WD=['dom','seg','ter','qua','qui','sex','sáb'];
function due(r,d){if(r.f==='dia')return true;if(r.f==='semana')return (r.days||[]).includes(d.getDay());
  const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();return d.getDate()===Math.min(+r.dom||1,last)}
function genRoutines(){
  S.routines=S.routines||[];const k=dayKey(),d=new Date();let ch=false;
  for(const r of S.routines){if(!due(r,d)||r.last===k)continue;r.last=k;ch=true;
    if(!S.tasks.some(t=>t.rid===r.id&&t.status!=='done'))S.tasks.push({id:'r-'+r.id+'-'+k.replace(/-/g,''),t:r.t,area:r.area,size:'pequena',money:!!r.money,step:'',status:'inbox',created:k,rid:r.id})}
  return ch;
}
const rdesc=r=>r.f==='dia'?'todo dia':r.f==='semana'?((r.days||[]).length===7?'todo dia':(r.days||[]).slice().sort().map(i=>WD[i]).join(', ')):'todo mês, dia '+r.dom;
let rDays=[new Date().getDay()];
function renderRoutines(){
  const rs=S.routines||[];
  $('#routines').innerHTML=`<details ${rs.length?'':'open'}><summary>Coisas que se repetem (${rs.length})</summary>
    <p class="hint">Contas, aulas, regar as plantas, tomar o remédio da semana… Cadastre uma vez: no dia certo ela aparece sozinha aqui na caixa. Sua memória não precisa carregar isso.</p>
    ${rs.length?`<div class="list" style="margin-bottom:12px">${rs.map(r=>`<div class="worry"><div><i class="dot" style="background:${area(r.area).c}"></i><b>${esc(r.t)}</b>${r.money?' <span class="tag money">R$</span>':''}</div><div class="row" style="justify-content:space-between"><span class="small">${esc(rdesc(r))}</span><button class="link" data-a="rmroutine" data-v="${esc(r.id)}">Remover</button></div></div>`).join('')}</div>`:''}
    <div class="add">
      <input type="text" id="rt" maxlength="200" placeholder="ex.: pagar o aluguel, levar o lixo pra fora">
      <div class="row"><select id="rf"><option value="dia">Todo dia</option><option value="semana" selected>Em alguns dias da semana</option><option value="mes">Uma vez por mês</option></select>
        <select id="ra">${allAreas().map(a=>`<option value="${esc(a.k)}">${esc(a.n)}</option>`).join('')}</select></div>
      <div class="days7" id="rdw">${WD.map((n,i)=>`<button type="button" data-a="rday" data-v="${i}" aria-pressed="${rDays.includes(i)}" aria-label="${n}">${n[0].toUpperCase()}</button>`).join('')}</div>
      <div id="rdmw" hidden><label class="small" for="rdm">Em que dia do mês?</label><input type="text" inputmode="numeric" id="rdm" value="10" style="max-width:120px"></div>
      <div class="row"><label class="toggle"><input type="checkbox" id="rm"> Gera renda</label><button class="ghost" type="button" data-a="addroutine">Adicionar</button></div>
    </div></details>`;
  const rf=$('#rf');rf.onchange=()=>{$('#rdw').hidden=rf.value!=='semana';$('#rdmw').hidden=rf.value!=='mes'};
}

/* ---------- falar (ditado) ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,recBtn=null;
let natRec=null;
function natFinish(){if(!natRec)return;const {el,btn,last}=natRec;natRec=null;const t=String(last||'').trim();
  if(t){const v=el.value.replace(/\s+$/,'');el.value=(v?v+'\n':'')+t.charAt(0).toUpperCase()+t.slice(1)}
  btn.setAttribute('aria-pressed','false');btn.textContent='Falar'}
async function dictateNative(id,btn){
  const SP=NP.SpeechRecognition,el=$('#'+id);if(!el)return;
  if(natRec){try{await SP.stop()}catch(e){}natFinish();return}
  try{const p=await SP.requestPermissions();if(p.speechRecognition!=='granted')return toast('Sem acesso ao microfone. Libere nos Ajustes do celular, ou use o microfone do teclado.')}catch(e){return toast('O ditado não está disponível neste aparelho. Use o microfone do teclado.')}
  natRec={el,btn,last:''};btn.setAttribute('aria-pressed','true');btn.textContent='Ouvindo… toque para parar';
  try{await SP.removeAllListeners()}catch(e){}
  SP.addListener('partialResults',d=>{if(natRec)natRec.last=(d.matches||[])[0]||natRec.last});
  SP.addListener('listeningState',d=>{if(d&&d.status==='stopped')natFinish()});
  SP.start({language:'pt-BR',maxResults:1,partialResults:true,popup:false}).then(r=>{if(natRec&&r&&r.matches&&r.matches[0])natRec.last=r.matches[0]}).catch(()=>natFinish());
}
function dictate(id,btn){
  if(NATIVE&&NP.SpeechRecognition)return dictateNative(id,btn);
  if(rec){rec.stop();return}
  const el=$('#'+id);if(!SR||!el)return;
  rec=new SR();rec.lang='pt-BR';rec.continuous=true;rec.interimResults=false;recBtn=btn;
  btn.setAttribute('aria-pressed','true');btn.textContent='Ouvindo… toque para parar';
  rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal){const t=e.results[i][0].transcript.trim();if(t){const v=el.value.replace(/\s+$/,'');el.value=(v?v+'\n':'')+t.charAt(0).toUpperCase()+t.slice(1)}}};
  rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed')toast('Sem acesso ao microfone. Libere nas configurações do navegador, ou use o microfone do teclado.');};
  rec.onend=()=>{rec=null;if(recBtn){recBtn.setAttribute('aria-pressed','false');recBtn.textContent='Falar'}};
  try{rec.start()}catch(e){rec=null;btn.setAttribute('aria-pressed','false');btn.textContent='Falar'}
}
function micInit(){const ok=!!(SR||(NATIVE&&NP.SpeechRecognition));document.querySelectorAll('[data-a=mic]').forEach(b=>b.hidden=!ok)}

/* ---------- hora da preocupação ---------- */
let worryOpen=false;
function rem(){S.rem=Object.assign({anchorOn:false,anchor:'10:00',worryOn:false,worry:'18:00'},S.rem||{});
  S.worries=(S.worries||[]).map(w=>w.id?w:{id:uid(),t:w.t,day:w.day,done:false});return S.rem}
function worryCard(){
  const r=rem(),ws=S.worries.filter(w=>!w.done);const n=nowMin(),wt=hm(r.worry);
  const inTime=r.worryOn&&n>=wt&&n<wt+30;
  if(!ws.length&&!inTime)return '';
  const open=worryOpen||inTime;
  let h=`<div class="card"><h2>${open?'Hora da preocupação':'Preocupações guardadas'}</h2>`;
  if(!open)h+=`<p class="hint">${ws.length===1?'Uma preocupação está guardada':ws.length+' preocupações estão guardadas'} para ${r.worryOn?'as '+esc(r.worry):'a sua hora da preocupação'}. Até lá, elas não precisam de você. Se voltarem à cabeça, diga para si: "anotado, vejo depois".</p>
    <div class="row"><button class="ghost" data-a="worryopen">Olhar agora</button>${r.worryOn?'':'<button class="link" data-a="worrysetup">Marcar um horário fixo</button>'}</div>`;
  else h+=`<p class="hint">Uns 15 minutos, uma por vez. Para cada uma, pergunte: <b>isso está acontecendo agora ou é um "e se"?</b> <b>Dá pra fazer alguma coisa?</b> Se der, vira tarefa. Se não der, você já pensou nisso hoje e pode soltar.</p>
    ${ws.length?`<div class="list">${ws.map(w=>`<div class="worry"><div>${esc(w.t)}</div><div class="row"><button class="ghost" data-a="worrytask" data-v="${esc(w.id)}">Dá pra agir: vira tarefa</button><button class="link" data-a="worrylet" data-v="${esc(w.id)}">Soltar</button></div></div>`).join('')}</div>`:'<p class="hint">Nada guardado. Que bom.</p>'}
    <div class="row" style="margin-top:10px"><button class="link" data-a="worryclose">Terminar por hoje</button></div>`;
  return h+`</div>`;
}
function remHTML(){
  const r=rem(),sp=sleep();const on=sp.notify&&notifOK()&&notifPerm()==='granted';
  return `<h3 style="font-size:19px;margin:6px 0">Lembretes</h3>
   <p class="small">${on?'Notificações ligadas neste aparelho.':notifOK()?'Notificações desligadas neste aparelho.':isIOS&&!standalone()?'No iPhone, adicione o app à Tela de Início (Compartilhar → Adicionar à Tela de Início) para receber lembretes.':'Este navegador não aceita notificações.'}
   ${notifOK()?(on?' <button class="link" data-a="pushoff">Desligar</button>':' <button class="link" data-a="pushon">Ativar</button>'):''}</p>
   <div class="row"><label class="toggle"><input type="checkbox" id="ranc" ${r.anchorOn?'checked':''}> Lembrar da âncora às</label><input type="time" id="rancT" value="${esc(r.anchor)}" style="max-width:150px"></div>
   <div class="row"><label class="toggle"><input type="checkbox" id="rwor" ${r.worryOn?'checked':''}> Hora da preocupação às</label><input type="time" id="rworT" value="${esc(r.worry)}" style="max-width:150px"></div>
   <p class="small">A hora da preocupação é uma técnica da terapia para ansiedade: em vez de lutar contra a preocupação o dia todo, você a adia para um horário fixo de 15 minutos. Evite o horário de deitar.</p>`;
}
function bindRem(){
  const f=()=>{const r=rem();r.anchorOn=$('#ranc').checked;r.anchor=$('#rancT').value||r.anchor;r.worryOn=$('#rwor').checked;r.worry=$('#rworT').value||r.worry;save();syncPlan();
    if((r.anchorOn||r.worryOn)&&!sleep().notify&&notifOK())toast('Para receber o aviso no celular, toque em "Ativar" logo acima.')};
  ['#ranc','#rancT','#rwor','#rworT'].forEach(s=>{const e=$(s);if(e)e.onchange=f});
}

function cap(){const d=today();if(d.mood==='muita'||d.energy==='baixa'||d.sleepq==='mal')return 1;if(d.energy==='boa')return 3;return 2}
const todays=()=>S.tasks.filter(t=>t.status==='today');

/* ---------- salvar (Supabase) ---------- */
const sb=window.supabase?supabase.createClient(SB_URL,SB_KEY,{auth:NATIVE?{storageKey:SB_STORE,flowType:'pkce',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true}:{storageKey:SB_STORE}}):null;
let writing=false,again=false,pushT=0;
const sync=t=>{$('#sync').textContent=t};
function save(skipRemote){
  S.at=Date.now();
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  planLocal();
  if(!skipRemote&&ME){clearTimeout(pushT);sync('Salvando…');pushT=setTimeout(push,700)}
}
/* REV e BASE: a última versão que este aparelho e a conta tinham em comum */
let REV=0,BASE=null;
function mark(rev,state){REV=rev;BASE=state=JSON.parse(JSON.stringify(state));   /* cópia: BASE nunca pode ser o mesmo objeto que S */
  try{localStorage.setItem(KEY+'-base',JSON.stringify({rev,state}))}catch(e){}}
const dirty=()=>!BASE||!same(BASE,S);
async function push(){
  if(!ME||!sb)return;if(writing){again=true;return}
  writing=true;const me=ME,snapS=JSON.parse(JSON.stringify(S));let res,clash=false;
  try{
    if(REV){res=await sb.from('user_state').update({state:snapS}).eq('user_id',me).eq('rev',REV).select('rev').maybeSingle();clash=!res.error&&!res.data}
    else{res=await sb.from('user_state').insert({user_id:me,state:snapS}).select('rev').maybeSingle();clash=!!res.error&&res.error.code==='23505'}
  }catch(e){res={error:e}}
  writing=false;
  if(ME!==me)return;
  if(clash){again=false;return pull()}
  if(res.error){
    if(res.error.code==='23514'){sync('Sua conta está cheia. Apague tarefas antigas para continuar salvando.');return}
    sync('Sem conexão — guardado neste aparelho, tento de novo');clearTimeout(pushT);pushT=setTimeout(push,8000);return}
  mark(res.data.rev,snapS);sync('Salvo na sua conta');
  if(again){again=false;if(dirty())await push()}
}
async function pull(){
  if(!ME||!sb||writing)return;
  const me=ME,rev0=REV;let data,error;
  try{({data,error}=await sb.from('user_state').select('state,rev').eq('user_id',me).maybeSingle())}catch(e){error=e}
  if(ME!==me||writing||REV!==rev0)return;   /* um salvamento passou na frente: esta leitura já está velha */
  if(error){sync('Sem conexão — usando o que está neste aparelho');if(dirty()){clearTimeout(pushT);pushT=setTimeout(push,8000)}return}
  if(!data){REV=0;BASE=null;return push()}
  if(data.rev!==REV||!BASE){
    const r=clean(data.state);
    if(!BASE){if(r.at>=(S.at||0))S=r}          /* primeira vez neste aparelho: vale a mais nova */
    else S=same(BASE,S)?r:clean(merge3(BASE,S,r));
    mark(data.rev,r);undoSnap=null;rollover();save(true);render();
  }
  if(dirty()){clearTimeout(pushT);await push()}else sync('Salvo na sua conta');
}
// anota que o app foi aberto hoje (só o dia); o servidor ignora quem ainda não concordou com a política
let usedOn='';
function useDay(){const d=new Date().toDateString();if(!sb||!ME||usedOn===d)return;usedOn=d;sb.rpc('register_use').then(({error})=>{if(error)usedOn=''},()=>{usedOn=''})}
function startApp(user){
  if(ME===user.id)return;
  ME=user.id;KEY='meudia-'+ME;usedOn='';
  const m=user.user_metadata||{};
  NAME=String(m.display_name||m.full_name||m.name||(user.email||'').split('@')[0]||'').trim().split(/\s+/)[0].slice(0,24);
  let L=null;try{L=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  S=L&&L.tasks?clean(L):fresh();if(!L)S.at=0;
  REV=0;BASE=null;undoSnap=null;try{const b=JSON.parse(localStorage.getItem(KEY+'-base'));if(b&&b.rev){REV=b.rev;BASE=clean(b.state)}}catch(e){}
  rollover();
  $('#auth').hidden=true;$('#app').hidden=false;$('#outbtn').hidden=false;$('#setbtn').hidden=false;
  $('#whoami').textContent='Conta: '+(user.email||'');
  sleep();
  rem();
  if(!m.consent_at||String(m.consent_version||'')<CONSENT_V)setTimeout(()=>{gate=true;open(`<h2>Antes de continuar</h2>
    <p class="hint">O Meu Dia guarda informações sobre seu bem-estar, como energia, ansiedade e sono. Pela lei (LGPD), esses são dados sensíveis de saúde, e só usamos com a sua autorização.${m.consent_at?' Atualizamos nossa política: agora existe o "Fale com a gente", para contar um problema, sugerir melhorias ou pedir ajuda. A gestão do app vê o seu e-mail, a data do cadastro, os dias de uso e as mensagens que você enviar por lá. O que você escreve nas tarefas e o que sente continuam só seus.':''}</p>
    <ul class="tips"><li>Seus dados servem só para o app funcionar para você.</li><li>Nada de anúncios, venda de dados ou rastreadores.</li><li>Você pode copiar ou excluir tudo quando quiser.</li></ul>
    <p class="small"><a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> · <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a></p>
    <div class="row" style="margin-top:12px"><button class="btn" data-a="consentyes">Concordo e quero continuar</button><button class="link" data-a="consentno">Não concordo (sair)</button></div>`)},50);
  const qt=new URLSearchParams(location.search).get('tab');
  setTab(['hoje','caixa','foco','sono','feitos'].includes(qt)?qt:'hoje');useDay();pull().then(pullPlan).then(()=>{heartWatch();heartCheck()});
}
function forget(k){try{localStorage.removeItem(k);localStorage.removeItem(k+'-base')}catch(e){}}
function showAuth(){
  ME=null;clearTimeout(pushT);S=fresh();REV=0;BASE=null;undoSnap=null;KEY='meudia-anon';for(const v of ['hoje','sono'])$('#v-'+v).innerHTML='';for(const v of ['inbox','days','focusbox','routines'])$('#'+v).innerHTML='';
  $('#app').hidden=true;$('#auth').hidden=false;$('#outbtn').hidden=true;$('#setbtn').hidden=true;sync('');
  $('#hello').textContent='Meu Dia';
  $('#today-line').textContent='Um jeito gentil de organizar o dia para quem tem TDAH ou ansiedade: uma âncora por dia, uma coisa de cada vez, sem cobrança.';
}

/* ---------- login ---------- */
let mode='in',recovering=false;
const HERE=NATIVE?SCHEME+'://auth':location.origin+location.pathname;
const PT={'Invalid login credentials':'E-mail ou senha incorretos.','User already registered':'Esse e-mail já tem conta. Toque em "Entrar".','Email not confirmed':'Falta confirmar seu e-mail: abra a mensagem que enviamos e toque no link.','email rate limit exceeded':'Muitos e-mails enviados agora há pouco. Espere uma hora e tente de novo, ou entre com o Google.','Error sending confirmation email':'Não consegui enviar o e-mail de confirmação. Tente de novo daqui a pouco, ou entre com o Google.','Unable to validate email address: invalid format':'Esse e-mail não parece válido.'};
function amsg(t,err){const m=$('#authmsg');m.textContent=t||'';m.className='msg'+(err?' err':'')}
function trErr(e){const t=e&&e.message||'';if(PT[t])return PT[t];if(/at least \d+/i.test(t))return 'A senha precisa ter pelo menos 8 caracteres.';if(/rate limit|too many|seconds/i.test(t))return 'Muitas tentativas seguidas. Espere um minutinho e tente de novo.';if(/code verifier/i.test(t))return 'Abra o link do e-mail no mesmo celular em que você pediu. Se precisar, peça outro em "Esqueci minha senha".';if(/provider is not enabled/i.test(t))return 'Esse jeito de entrar ainda não foi ativado. Use e-mail e senha por enquanto.';return 'Algo deu errado: '+t}
// confere se o domínio do e-mail existe; na dúvida (sem internet, demora) deixa seguir
async function domainOk(email){try{const r=await fetch(SB_URL+'/functions/v1/email-domain',{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({domain:email.split('@').pop()}),signal:AbortSignal.timeout(5000)});return !r.ok||(await r.json()).ok!==false}catch(e){return true}}
const linkErr=t=>/invalid|expired/i.test(t)?'Esse link não vale mais. Se você pediu mais de um e-mail, abra o link do mais recente. Se já confirmou, é só entrar.':'O link não funcionou ('+t+'). Tente de novo.';
function setMode(m){mode=m;recovering=false;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m));
  $('#namebox').hidden=m!=='up';$('#consentbox').hidden=m!=='up';$('#emailbox').hidden=false;$('#passbox').hidden=m==='forgot';
  $('#ap').autocomplete=m==='up'?'new-password':'current-password';
  $('#authh').textContent={in:'Que bom te ver',up:'Criar sua conta',forgot:'Recuperar a senha'}[m];
  $('#authp').textContent={in:'Entre para ver seu dia. Seus dados ficam guardados só na sua conta.',up:'É grátis. Leva menos de um minuto, e depois o app te guia.',forgot:'Digite seu e-mail. Vamos mandar um link para você criar uma senha nova.'}[m];
  $('#authbtn').textContent={in:'Entrar',up:'Criar conta',forgot:'Enviar link'}[m];
  $('#forgot').hidden=m!=='in';amsg('')}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('#authf').onsubmit=async e=>{e.preventDefault();if(!sb)return amsg('Não consegui carregar o sistema de login. Verifique a internet e recarregue a página.',true);
  const email=$('#ae').value.trim(),pass=$('#ap').value,btn=$('#authbtn');
  if(recovering){if(pass.length<8)return amsg('A senha precisa ter pelo menos 8 caracteres.',true);
    btn.disabled=true;const {error}=await sb.auth.updateUser({password:pass});btn.disabled=false;
    if(error)return amsg(trErr(error),true);recovering=false;const {data}=await sb.auth.getSession();if(data.session)startApp(data.session.user);return}
  if(!/^\S+@\S+\.\S+$/.test(email))return amsg('Digite um e-mail válido.',true);
  if(mode==='in'&&!pass)return amsg('Digite sua senha.',true);
  if(mode==='up'&&pass.length<8)return amsg('A senha precisa ter pelo menos 8 caracteres.',true);
  btn.disabled=true;amsg('Um instante…');
  try{
    if(mode==='in'){const {error}=await sb.auth.signInWithPassword({email,password:pass});if(error)throw error;amsg('')}
    else if(mode==='up'){
      const name=$('#an').value.trim();
      if(!$('#acon').checked){btn.disabled=false;return amsg('Para criar a conta, leia e aceite a Política de Privacidade.',true)}
      if(!await domainOk(email)){btn.disabled=false;$('#ae').focus();return amsg('"'+email.split('@').pop()+'" não existe ou não recebe e-mails, então a confirmação não chegaria. Confira se digitou certo.',true)}
      const {data,error}=await sb.auth.signUp({email,password:pass,options:{emailRedirectTo:HERE,data:{display_name:name,consent_at:new Date().toISOString(),consent_version:CONSENT_V}}});
      if(error)throw error;
      if(!data.session)amsg('Quase lá! Enviamos um e-mail para '+email+'. Toque no link para confirmar e depois é só entrar. Se não chegar, olhe o spam. Se pedir mais de uma vez, só o último link vale. Se você já tinha conta, toque em "Entrar".');}
    else{const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:HERE});if(error)throw error;
      amsg('Se esse e-mail tiver conta, o link chega em instantes. Confira também o spam.')}
  }catch(err){amsg(trErr(err),true)}
  btn.disabled=false};
async function google(){if(!sb)return;try{const r=await fetch(SB_URL+'/auth/v1/settings',{headers:{apikey:SB_KEY}});const j=await r.json();if(j.external&&j.external.google===false)return amsg('O login com Google ainda está sendo ativado. Por enquanto, crie sua conta com e-mail e senha.',true)}catch(e){}
  if(NATIVE){const {data,error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:SCHEME+'://auth',skipBrowserRedirect:true}});if(error)return amsg(trErr(error),true);
    return NP.Browser?NP.Browser.open({url:data.url}):(location.href=data.url)}
  const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:HERE}});if(error)amsg(trErr(error),true)}
async function apple(){
  const SIA=NP.SignInWithApple;if(!sb||!SIA)return;
  try{const r=await fetch(SB_URL+'/auth/v1/settings',{headers:{apikey:SB_KEY}});const j=await r.json();if(j.external&&j.external.apple===false)return amsg('O login com Apple ainda está sendo ativado. Por enquanto, use e-mail e senha.',true)}catch(e){}
  const raw=[...crypto.getRandomValues(new Uint8Array(24))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(b=>b.toString(16).padStart(2,'0')).join('');
  let res;try{res=await SIA.authorize({clientId:SCHEME,redirectURI:'https://fkdlscqbkguiltywokew.supabase.co/auth/v1/callback',scopes:'email name',nonce:hash})}catch(e){return}
  const r=res&&res.response,tok=r&&r.identityToken;if(!tok)return amsg('Não consegui entrar com a Apple. Tente de novo.',true);
  amsg('Um instante…');
  const {data,error}=await sb.auth.signInWithIdToken({provider:'apple',token:tok,nonce:raw});
  if(error)return amsg(trErr(error),true);amsg('');
  if(r.givenName&&data.user&&!(data.user.user_metadata||{}).display_name){NAME=r.givenName;sb.auth.updateUser({data:{display_name:r.givenName}})}
}

/* ---------- desfazer ---------- */
function snap(){undoSnap=JSON.stringify(S)}
function toast(msg,canUndo){
  $('#toastt').textContent=msg;$('#undo').hidden=!canUndo;$('#toast').hidden=false;document.body.classList.add('has-toast');
  clearTimeout(toastTimer);toastTimer=setTimeout(hideToast,canUndo?6000:4000);
}
function hideToast(){$('#toast').hidden=true;document.body.classList.remove('has-toast')
}
$('#undo').onclick=()=>{if(undoSnap){S=JSON.parse(undoSnap);undoSnap=null;save();render()}hideToast()};

/* ---------- tarefas ---------- */
function taskRow(t,ctx){
  const a=area(t.area);
  const big=t.size==='grande'&&!t.step;
  const acts=ctx==='today'
    ?`<button data-a="focus" data-id="${t.id}" aria-label="Focar: ${esc(t.t)}">Focar</button><button data-a="back" data-id="${t.id}" aria-label="Devolver pra caixa: ${esc(t.t)}">Pra caixa</button><button data-a="edit" data-id="${t.id}" aria-label="Editar: ${esc(t.t)}">Editar</button>`
    :`<button data-a="totoday" data-id="${t.id}" aria-label="Levar pra hoje: ${esc(t.t)}">Pra hoje</button><button data-a="edit" data-id="${t.id}" aria-label="${big?'Quebrar':'Editar'}: ${esc(t.t)}">${big?'Quebrar':'Editar'}</button>`;
  return `<div class="task">
    <button class="chk" data-a="done" data-id="${t.id}" aria-label="Marcar como feita: ${esc(t.t)}"><span></span></button>
    <div><div class="tt">${esc(t.t)}</div>
      <div class="meta"><span><i class="dot" style="background:${a.c}"></i>${esc(a.n)}</span>
        <span class="tag">${SIZES[t.size]||'pequena'}</span>
        ${t.money?'<span class="tag money">R$ gera renda</span>':''}
        ${t.carried&&ctx!=='today'?'<span class="tag">veio de outro dia — tudo bem</span>':''}
        ${t.rid?'<span class="tag">se repete</span>':''}${t.ex?'<span class="tag">exemplo</span>':''}</div></div>
    <div class="acts">${acts}</div>
    ${t.step?`<div class="step">Primeiro passo: <b>${esc(t.step)}</b></div>`:big?`<div class="step">Tarefa grande assusta. Toque em <b>Quebrar</b> e escolha só o primeiro passo.</div>`:''}
  </div>`;
}
function toToday(id,asAnchor){
  const t=S.tasks.find(x=>x.id===id);if(!t)return false;
  const list=todays();const k=dayKey();
  if(asAnchor||!list.some(x=>x.slot==='anchor')){
    const old=list.find(x=>x.slot==='anchor');if(old&&asAnchor)old.slot='maybe';
    t.status='today';t.slot='anchor';t.day=k;t.carried=false;return true}
  if(list.filter(x=>x.slot==='maybe').length>=cap()){
    toast('O dia de hoje já está cheio o bastante. Ela continua guardada na caixa.');return false}
  t.status='today';t.slot='maybe';t.day=k;t.carried=false;return true;
}

/* ---------- HOJE ---------- */
function renderHoje(){
  const d=today();const list=todays();
  const anchor=list.find(t=>t.slot==='anchor');const maybes=list.filter(t=>t.slot!=='anchor');
  const doneToday=S.tasks.filter(t=>t.status==='done'&&t.doneDay===dayKey()).length+S.wins.filter(w=>w.day===dayKey()).length;
  const hc=heartCard(),on=heartCfg().on;
  let h=on?hc:'';          /* aviso no topo; convite no fim */
  const sp=sleep(),nr=rel(nowMin()),bedR=rel(hm(sp.bed));
  if(!sleptTonight()&&nr>=Math.max(0,bedR-sp.wind)&&nr<bedR+240)
    h+=`<div class="card night"><h2>${nr<bedR?'Hora de desacelerar':'Já passou da hora combinada de deitar'}</h2>
      <p class="hint">${nr<bedR?`Você combinou deitar às ${esc(sp.bed)}. O que ficou de hoje pode esperar na caixa.`:'Sem bronca. O que não foi feito hoje continua guardado. Seu corpo precisa mais de descanso do que de mais uma tarefa.'}</p>
      <div class="row"><button class="btn" data-a="sleepnow">Vou dormir agora</button><button class="link" data-a="tab" data-v="sono">Ritual de desacelerar</button></div></div>`;
  if(!d.checked){
    h+=`<div class="card"><h2>Como você acordou hoje?</h2>
      <p class="hint">Não existe resposta certa. É só pra o dia caber em você — e não você caber no dia.</p>
      <h3>Energia</h3><div class="choices">${ENERGY.map(([k,n])=>`<button data-a="energy" data-v="${k}" aria-pressed="${d.energy===k}">${n}</button>`).join('')}</div>
      <h3>Sono</h3><div class="choices">${SLEEPQ.map(([k,n])=>`<button data-a="sleepq" data-v="${k}" aria-pressed="${d.sleepq===k}">${n}</button>`).join('')}</div>
      ${d.sleepq==='mal'?`<p class="hint">Noite ruim deixa o cérebro mais reativo e com menos freio. Não é falta de força de vontade: hoje o combinado vai ser mais leve.</p>`:''}
      <h3>Ansiedade</h3><div class="choices">${MOOD.map(([k,n])=>`<button data-a="mood" data-v="${k}" aria-pressed="${d.mood===k}">${n}</button>`).join('')}</div>
      ${d.mood==='muita'?`<p class="hint">Antes de qualquer tarefa, que tal 1 minuto respirando? <button class="link" data-a="breathe">Respirar agora</button></p>`:''}
      <button class="btn" data-a="checkin">Começar meu dia</button></div>`;
  }
  h+=worryCard();
  h+=`<div class="card"><h2>Cuidar de mim primeiro</h2><p class="hint">Isso não é tarefa, é base. Marque o que já fez — o que não deu, tudo bem.</p>
    <div class="care">${S.care.map((c,i)=>`<button data-a="care" data-v="${i}" aria-pressed="${d.care.includes(c)}">${esc(c)}</button>`).join('')}</div></div>`;
  h+=`<div class="card anchor"><h2>Âncora do dia</h2><p class="hint">Uma só coisa. Se ela acontecer, o dia já valeu.</p>`;
  h+=anchor?`<div class="list">${taskRow(anchor,'today')}</div>`
    :`<div class="slot"><span>Ainda vazia. Dica: algo pequeno que destrave o seu dia, ou aquilo que está pesando há dias.</span><button class="btn" data-a="pick" data-v="anchor">Escolher da caixa</button></div>`;
  h+=`</div><div class="card"><h2>Se der</h2><p class="hint">${cap()===1?'Hoje o combinado é leve: no máximo 1 extra. Descansar também é produtivo.':`Até ${cap()} coisas extras, só se sobrar energia. Não fazer também está certo.`}</p><div class="list">`;
  h+=maybes.map(t=>taskRow(t,'today')).join('');
  if(maybes.length<cap())h+=`<div class="slot"><span>Espaço livre</span><button class="ghost" data-a="pick" data-v="maybe">Escolher da caixa</button></div>`;
  h+=`</div></div>`;
  h+=`<div class="card"><h2>Fechar o dia</h2><p class="hint">${doneToday?`Hoje já tem coisa feita na sua lista "O que eu fiz". Isso é real.`:'Mesmo que pareça que nada saiu, você está aqui olhando pro seu dia. Isso conta.'} À noite, feche o dia: o que ficou volta pra caixa, sem culpa.</p>
    <button class="ghost" data-a="closeday">Fechar o dia</button></div>`;
  if(!on)h+=hc;
  $('#v-hoje').innerHTML=h;
}

/* ---------- SONO ---------- */
const hm=t=>{const[a,b]=String(t||'0:0').split(':').map(Number);return (a||0)*60+(b||0)};
const mh=m=>pad(Math.floor(((m%1440)+1440)%1440/60))+':'+pad(((m%1440)+1440)%1440%60);
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const rel=m=>(m-720+1440)%1440;
const nightKey=()=>dayKey(new Date(Date.now()-12*3600e3));
function sleep(){S.sleep=Object.assign({wake:'07:00',bed:'23:00',wind:45,notify:false,morning:false},S.sleep||{});S.sleepLog=S.sleepLog||{};S.worries=S.worries||[];return S.sleep}
const sleptTonight=()=>!!(S.sleepLog&&S.sleepLog[nightKey()]);
const TZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'America/Sao_Paulo'}catch(e){return 'America/Sao_Paulo'}})();
const RITUAL=['Diminuir as luzes da casa','Celular carregando longe da cama','Despejar as preocupações (abaixo)','Banho morno ou lavar o rosto','Respirar devagar por 2 minutos','Ler ou ouvir algo calmo, sem tela'];
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const pushOK=()=>!NATIVE&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const notifOK=()=>NATIVE?!!NP.LocalNotifications:pushOK();
const notifPerm=()=>NATIVE?NPERM:('Notification' in window?Notification.permission:'denied');
let planBusy=false,planAgain=false;
async function syncPlan(){
  if(!ME||!sb)return;if(planBusy){planAgain=true;return}planBusy=true;try{await syncPlanNow()}finally{planBusy=false;if(planAgain){planAgain=false;syncPlan()}}
}
async function syncPlanNow(){const sp=sleep();const n=nightKey();
  await sb.from('sleep_plan').upsert({user_id:ME,wake_min:hm(sp.wake),bed_min:hm(sp.bed),winddown_min:sp.wind,tz:TZ,notify:!!sp.notify,morning:!!sp.morning,
    slept_night:S.sleepLog[n]?n:null,sleep_on:sp.sleepOn!==false,anchor_on:!!rem().anchorOn,anchor_min:hm(S.rem.anchor),worry_on:!!S.rem.worryOn,worry_min:hm(S.rem.worry),
    updated_at:new Date().toISOString()});
}
const VAPID='BKbX2NGNuJ4i3PTQHRADaCdIk0CofSj2yjz_QA5jQ821kQ0bQrxpl3r1tysRFG9WCl6iS82O_tMehfNj3PZN0Zo';
function b64u(s){const p='='.repeat((4-s.length%4)%4);const b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))}
async function enablePush(quiet){
  if(!pushOK())throw new Error(isIOS&&!standalone()?'ios':'unsupported');
  const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
  const perm=quiet?Notification.permission:await Notification.requestPermission();
  if(perm!=='granted')throw new Error('denied');
  const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID)});
  const j=sub.toJSON();
  const {error}=await sb.rpc('register_push',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth});
  if(error)throw error;
}
async function dropPush(){
  if(NATIVE){await cancelLocal();return}
  try{if(!pushOK())return;const reg=await navigator.serviceWorker.getRegistration();const sub=reg&&await reg.pushManager.getSubscription();
    if(sub){if(sb&&ME)await sb.from('push_subscriptions').delete().eq('endpoint',sub.endpoint);await sub.unsubscribe()}}catch(e){}
}
async function pullPlan(){
  if(!ME||!sb)return;
  const {data}=await sb.from('sleep_plan').select('wake_min,bed_min,winddown_min,notify,morning,sleep_on,anchor_on,anchor_min,worry_on,worry_min').eq('user_id',ME).maybeSingle();
  const sp=sleep();
  if(data){sp.wake=mh(data.wake_min);sp.bed=mh(data.bed_min);sp.wind=data.winddown_min;sp.notify=data.notify;sp.morning=data.morning;sp.sleepOn=data.sleep_on;const r=rem();r.anchorOn=data.anchor_on;r.anchor=mh(data.anchor_min);r.worryOn=data.worry_on;r.worry=mh(data.worry_min);save(true)}
  if(NATIVE)planLocal();else if(sp.notify&&pushOK()&&Notification.permission==='granted')enablePush(true).catch(()=>{});
  render();
}
function renderSono(){
  const sp=sleep();const n=nightKey();const slept=S.sleepLog[n];
  const w=hm(sp.wake),b=hm(sp.bed);const dur=((w-b)+1440)%1440;
  const ritual=(S.days[n]&&S.days[n].ritual)||[];
  let h=`<div class="card night"><h2>${slept?'Boa noite':'Hoje à noite'}</h2>
    <p class="hint">${slept?`Registrado: foi deitar às ${esc(slept)}. Desligue a tela e deixe o resto pra amanhã.`:`Combinado: desacelerar às ${mh(b-sp.wind)} e deitar às ${esc(sp.bed)}. Quando for deitar, toque no botão: os lembretes param por hoje.`}</p>
    ${slept?`<button class="link" data-a="unsleep">Ainda não fui, desfazer</button>`:`<button class="btn" data-a="sleepnow">Vou dormir agora</button>`}</div>`;
  h+=`<div class="card"><h2>Meu plano de sono</h2>
    <p class="hint">Comece pelo horário de acordar: ele é a âncora do relógio do corpo. Tente mantê-lo até nos fins de semana (no máximo 1 hora de diferença).</p>
    <div class="times"><div><label for="sw">Acordar</label><input type="time" id="sw" value="${esc(sp.wake)}"></div>
      <div><label for="sb">Deitar</label><input type="time" id="sb" value="${esc(sp.bed)}"></div></div>
    <label for="swd" style="display:block;font-weight:700;font-size:15px;margin:12px 0 4px">Começar a desacelerar</label>
    <select id="swd">${[[0,'Sem tempo de desacelerar'],[30,'30 min antes'],[45,'45 min antes'],[60,'1 hora antes'],[90,'1h30 antes']].map(([v,t])=>`<option value="${v}" ${+sp.wind===v?'selected':''}>${t}</option>`).join('')}</select>
    <ul class="facts">
      <li>Tempo na cama: <b>${Math.floor(dur/60)}h${dur%60?pad(dur%60):''}</b>. ${dur<420?'Está apertado: a maioria dos adultos precisa de 7 a 9 horas. Com TDAH e ansiedade, dormir pouco pesa ainda mais no foco e no humor.':dur>600?'É bastante tempo na cama. Se estiver acordando muito à noite, um pouco menos de cama pode até ajudar.':'Dentro do que a maioria dos adultos precisa (7 a 9 horas).'}</li>
      <li>Último café, chá preto ou energético até <b>${mh(b-480)}</b>. A cafeína fica horas no corpo, mesmo quando você não sente.</li>
      <li>Logo depois de acordar: <b>10 a 20 min de luz do dia</b>, de preferência na rua ou na janela. Isso ajusta o relógio interno, que em quem tem TDAH costuma "atrasar".</li>
      <li>Remédios com horário? Converse com seu médico sobre o melhor horário. Alguns atrapalham o sono se tomados tarde.</li>
    </ul>
    <button class="btn" data-a="saveplan">Salvar plano</button></div>`;
  h+=`<div class="card"><h2>Lembretes no celular</h2>`;
  if(!notifOK()&&isIOS&&!standalone())h+=`<p class="hint">No iPhone, os lembretes só funcionam com o app instalado: no Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>. Abra o Meu Dia pelo ícone novo e volte aqui.</p>`;
  else if(!notifOK())h+=`<p class="hint">Este navegador não aceita notificações. Tente pelo Chrome, Edge ou Firefox, ou no celular com o app adicionado à tela de início.</p>`;
  else{
    const on=sp.notify&&notifPerm()==='granted';
    h+=`<p class="hint">${on?'Notificações ligadas neste aparelho.':'Notificações desligadas.'} Nos lembretes de sono, você recebe no máximo três por noite: na hora de desacelerar, na hora de deitar e, se ainda não tiver tocado em "Vou dormir", um último lembrete gentil 30 minutos depois. Nada de alarme insistente: isso só aumentaria a ansiedade.</p>
      <label class="toggle"><input type="checkbox" id="ssleep" ${sp.sleepOn!==false?'checked':''}> Lembretes de desacelerar e de deitar</label>
      <label class="toggle"><input type="checkbox" id="smorn" ${sp.morning?'checked':''}> Também me lembrar de pegar luz do sol ao acordar</label>
      <div class="row" style="margin-top:8px">${on?`<button class="ghost" data-a="testpush">Enviar um teste</button><button class="link" data-a="pushoff">Desligar lembretes</button>`:`<button class="btn" data-a="pushon">Ativar lembretes</button>`}</div>
      ${notifPerm()==='denied'?`<p class="small">${NATIVE?'As notificações estão bloqueadas para o Meu Dia. Libere nos Ajustes do celular (Meu Dia → Notificações) e tente de novo.':'As notificações estão bloqueadas para este site. Libere nas configurações do navegador e tente de novo.'}</p>`:''}`;
  }
  h+=`</div>`;
  h+=`<div class="card"><h2>Ritual de desacelerar</h2><p class="hint">O cérebro com TDAH não tem um "botão de desligar": ele precisa de uma rampa. Faça o que der, na ordem que quiser.</p>
    <div class="care">${RITUAL.map((r,i)=>`<button data-a="ritual" data-v="${i}" aria-pressed="${ritual.includes(i)}">${r}</button>`).join('')}</div>
    <p class="hint" style="margin-top:12px"><button class="link" data-a="breathe">Respirar comigo agora</button></p></div>`;
  h+=`<div class="card"><h2>Despejar as preocupações</h2>
    <p class="hint">Na ansiedade, a cabeça fica repetindo o que não pode esquecer. Escrever tira esse peso da memória e ajuda a adormecer mais rápido. Uma coisa por linha.</p>
    <textarea id="wor" placeholder="ex.: mandar o orçamento pra escola&#10;medo de não dar conta da semana"></textarea>
    <div class="row" style="margin-top:8px"><button class="btn" data-a="wortask">Virar tarefas para amanhã</button><button class="ghost" data-a="worlet">Guardar pra hora da preocupação</button><button class="mic" type="button" data-a="mic" data-v="wor" aria-pressed="false" hidden>Falar</button></div>
    <p class="small">"Virar tarefas" manda pra caixa de pendências. "Guardar pra hora da preocupação" é pro que não depende de você agora: fica guardado e você olha num horário combinado, não na cama.</p></div>`;
  h+=`<div class="card"><details><summary>Deitei e não consigo dormir</summary>
    <ul class="tips">
      <li><b>Não olhe o relógio.</b> Fazer conta de quantas horas faltam acorda o cérebro.</li>
      <li><b>Respire mais devagar para soltar do que para puxar</b> (puxe em 4, solte em 6). Isso aciona o freio natural do corpo.</li>
      <li><b>Passeie pelo corpo:</b> dos pés à cabeça, solte cada parte. Se a mente fugir, volte sem bronca.</li>
      <li><b>Mais de uns 20 minutos sem sono e com agitação?</b> Levante, vá para outro lugar com luz fraca e faça algo chato e calmo. Volte quando o sono vier. A cama é para dormir, não para brigar com o sono.</li>
      <li><b>Uma noite ruim não estraga nada.</b> Amanhã você acorda no horário de sempre e o dia vai ser mais leve.</li>
    </ul></details></div>`;
  const ks=[];for(let i=6;i>=0;i--){const d=new Date(Date.now()-12*3600e3);d.setDate(d.getDate()-i);ks.push(dayKey(d))}
  h+=`<div class="card"><h2>Últimas noites</h2><p class="hint">Sem nota e sem meta. Medir o sono demais vira mais uma ansiedade. Isto é só pra você perceber padrões com carinho.</p>
    <div class="nights">${ks.map(k=>`<div>${parseDay(k).toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')}<b>${S.sleepLog[k]?esc(S.sleepLog[k]):'—'}</b></div>`).join('')}</div></div>`;
  $('#v-sono').innerHTML=h;
  const sm=$('#smorn');if(sm)sm.onchange=()=>{sp.morning=sm.checked;save();syncPlan()};
  const ss=$('#ssleep');if(ss)ss.onchange=()=>{sp.sleepOn=ss.checked;save();syncPlan()};
  micInit();
}

/* ---------- CAIXA ---------- */
function renderCaixa(){
  const cur=$('#adda').dataset.v;
  $('#adda').innerHTML=areaOpts(allAreas().some(a=>a.k===cur)?cur:AREAS[0].k);
  $('#adda').dataset.v=$('#adda').value;$('#newarea').hidden=true;
  renderRoutines();micInit();
  const inbox=S.tasks.filter(t=>t.status==='inbox');
  $('#samplebar').innerHTML=S.tasks.some(t=>t.ex)?`<div class="sample"><span>As tarefas marcadas "exemplo" estão aqui só para mostrar como funciona.</span><button class="link" data-a="clearex">Apagar exemplos</button></div>`:'';
  const fs=[['all','Tudo'],['money','R$ Gera renda'],['rapida','Rápidas (até 5 min)'],...allAreas().map(a=>[a.k,a.n])];
  $('#filters').innerHTML=fs.map(([k,n])=>`<button data-a="filter" data-v="${k}" aria-pressed="${filter===k}">${esc(n)}</button>`).join('');
  const shown=inbox.filter(t=>filter==='all'||(filter==='money'?t.money:filter==='rapida'?t.size==='rapida':t.area===filter))
    .sort((a,b)=>(b.carried?1:0)-(a.carried?1:0));
  $('#inbox').innerHTML=shown.length?shown.map(t=>taskRow(t,'inbox')).join('')
    :`<p class="empty">${inbox.length?'Nada nesse filtro.':'A caixa está vazia. Que leveza.'}</p>`;
}

/* ---------- FOCO ---------- */
let fId=null,fDur=15*60,fLeft=15*60,fRun=false,fTick=0,fEnd=0,fDone=false;
function renderFoco(){
  const list=todays();
  if(!fId||!S.tasks.some(t=>t.id===fId&&t.status!=='done'))fId=(list.find(t=>t.slot==='anchor')||list[0]||{}).id||null;
  const t=S.tasks.find(x=>x.id===fId);
  const box=$('#focusbox');
  if(!t){box.innerHTML=`<h2>Uma coisa de cada vez</h2><p class="hint">Escolha uma âncora em "Hoje" e volte aqui para focar só nela.</p><button class="btn" data-a="tab" data-v="hoje">Ir para Hoje</button>`;return}
  const R=110,C=2*Math.PI*R,p=fLeft/fDur;
  if(fDone){
    box.innerHTML=`<h2>Como foi?</h2><p class="now">${esc(t.t)}</p><p class="hint">Qualquer resposta está certa.</p>
     <div class="center"><button class="btn" data-a="fdone">Terminei</button><button class="ghost" data-a="fprog">Avancei um pouco</button><button class="ghost" data-a="fstuck">Travei</button></div>`;return}
  box.innerHTML=`<p class="small">Agora é só isso:</p><p class="now">${esc(t.t)}</p>
    ${t.step?`<p class="hint">Comece por: <b>${esc(t.step)}</b></p>`:''}
    ${list.length>1?`<select id="fsel" aria-label="Trocar tarefa" style="max-width:420px;margin:6px auto">${list.map(x=>`<option value="${x.id}" ${x.id===fId?'selected':''}>${esc(x.t)}</option>`).join('')}</select>`:''}
    <div class="ring"><svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="${R}" fill="none" stroke="var(--card2)" stroke-width="14"/>
     <circle id="arc" cx="120" cy="120" r="${R}" fill="none" stroke="var(--ultra)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-p)}"/></svg>
     <div class="time" id="ftime">${Math.floor(fLeft/60)}:${pad(fLeft%60)}</div></div>
    <div class="durs">${[5,15,25].map(m=>`<button data-a="fdur" data-v="${m}" aria-pressed="${fDur===m*60}">${m} min</button>`).join('')}</div>
    <div class="center"><button class="btn" data-a="fgo">${fRun?'Pausar':fLeft<fDur?'Continuar':'Começar'}</button>
     ${fRun||fLeft<fDur?'<button class="ghost" data-a="fstop">Parar por aqui</button>':''}</div>
    <p class="hint" style="margin-top:14px">Não sabe por onde começar? Use 5 minutos. Começar é a parte mais difícil — e pode parar quando quiser.</p>`;
  const sel=$('#fsel');if(sel)sel.onchange=()=>{fId=sel.value;resetTimer();renderFoco()};
}
function resetTimer(){clearInterval(fTick);fRun=false;fLeft=fDur;fDone=false}
function tick(){
  fLeft=Math.max(0,Math.round((fEnd-Date.now())/1000));
  const el=$('#ftime'),arc=$('#arc');
  if(el){el.textContent=Math.floor(fLeft/60)+':'+pad(fLeft%60);const C=2*Math.PI*110;arc.setAttribute('stroke-dashoffset',C*(1-fLeft/fDur))}
  if(fLeft<=0){clearInterval(fTick);fRun=false;fDone=true;renderFoco()}
}

/* ---------- FEITOS ---------- */
function renderFeitos(){
  const keys=new Set();
  S.tasks.forEach(t=>{if(t.status==='done')keys.add(t.doneDay)});S.wins.forEach(w=>keys.add(w.day));
  for(const k in S.days)if(S.days[k].good)keys.add(k);
  const ks=[...keys].sort().reverse().slice(0,21);
  $('#days').innerHTML=ks.length?ks.map(k=>{
    const items=[...S.tasks.filter(t=>t.status==='done'&&t.doneDay===k).map(t=>esc(t.t)),
      ...S.wins.filter(w=>w.day===k).map(w=>esc(w.t)),
      ...((S.days[k]&&S.days[k].care)||[]).map(c=>esc(c)+' <span class="small">(cuidado)</span>')];
    const g=S.days[k]&&S.days[k].good;
    return `<div class="card day"><h3>${k===dayKey()?'Hoje':esc(fmtDay(k))}</h3>${items.length?`<ul>${items.map(i=>`<li>${i}</li>`).join('')}</ul>`:''}${g?`<div class="good">Algo bom: ${esc(g)}</div>`:''}</div>`}).join('')
   :`<p class="empty">Aqui vai aparecer tudo o que você fizer. Sem números, sem metas — só a prova de que você está seguindo.</p>`;
  $('#carelist').value=S.care.join('\n');
  $('#remset').innerHTML=remHTML()+heartHTML();bindRem();bindHeart();
  const my=S.areas||[];
  $('#myareas').innerHTML=my.length?`<p class="small">Suas categorias:</p><div class="list">${my.map(a=>`<div class="row" style="justify-content:space-between"><span><i class="dot" style="background:${a.c}"></i>${esc(a.n)}</span><button class="link" data-a="rmarea" data-v="${esc(a.k)}">Remover</button></div>`).join('')}</div>`:'';
}

/* ---------- janelas ---------- */
function open(html,o){$('#sheet').innerHTML=html;$('#ov').hidden=false;const sh=$('#sheet');sh.scrollTop=0;
  const touch=matchMedia('(pointer:coarse)').matches;const f=(o&&o.calm)||touch?null:sh.querySelector('input,textarea,select');
  if(f)f.focus();else{sh.tabIndex=-1;sh.focus({preventScroll:true})}}
function close(){$('#ov').hidden=true;$('#sheet').innerHTML=''}
const TK={problema:'Algo não funciona',melhoria:'Sugestão ou ouvidoria',duvida:'Dúvida ou ajuda',excluir:'Pedido de exclusão de conta'};
const TS={aberto:'Recebido',respondido:'Respondido',resolvido:'Resolvido'};
async function openContact(){
  if(!sb||!ME)return toast('Entre na sua conta para falar com a gente.');
  open(`<h2>Fale com a gente</h2><p class="hint">Conte um problema, sugira uma melhoria ou tire uma dúvida. Quem lê é a gestão do Meu Dia, e a resposta aparece aqui. Não precisa escrever dados de saúde.</p>
    <label class="small" for="tkind">Sobre o quê?</label><select id="tkind">${Object.entries(TK).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>
    <label class="small" for="tmsg">Sua mensagem</label><textarea id="tmsg" maxlength="2000"></textarea>
    <p class="small" id="tdel" hidden>Para excluir a conta na hora, use "Excluir minha conta" em Ajustes. Use este pedido se não estiver conseguindo.</p>
    <div class="row" style="margin-top:8px"><button class="btn" data-a="sendticket">Enviar</button><button class="ghost" data-a="close">Fechar</button></div>
    <div id="tlist"><p class="small">Carregando suas mensagens…</p></div>`);
  $('#tkind').onchange=e=>{$('#tdel').hidden=e.target.value!=='excluir'};
  const {data,error}=await sb.rpc('my_tickets');const box=$('#tlist');if(!box)return;
  if(error)return box.innerHTML='<p class="small">Não consegui carregar suas mensagens agora.</p>';
  box.innerHTML=data.length?'<h3 style="margin-top:18px">Suas mensagens</h3>'+data.map(t=>`<div class="card" style="margin:8px 0;padding:12px 14px"><p class="small"><b>${esc(TK[t.kind]||t.kind)}</b> · ${new Date(t.created_at).toLocaleDateString('pt-BR')} · ${esc(TS[t.status]||t.status)}</p><p style="white-space:pre-wrap;margin:6px 0">${esc(t.message)}</p>${t.reply?`<p class="small" style="white-space:pre-wrap;border-left:3px solid currentColor;padding-left:10px;margin:8px 0 0"><b>Resposta:</b> ${esc(t.reply)}</p>`:''}</div>`).join(''):'';
}
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov'&&!gate)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#ov').hidden&&!gate)close()});

function openEdit(id){
  const t=S.tasks.find(x=>x.id===id);if(!t)return;
  open(`<h2>Editar tarefa</h2><form id="ef">
    <label for="et">O que é</label><input type="text" id="et" value="${esc(t.t)}">
    <label for="es">Primeiro passo (bem pequeno, de 5 minutos)</label><input type="text" id="es" value="${esc(t.step)}" placeholder="ex.: abrir o arquivo / pegar o pincel / mandar 1 mensagem">
    <label for="ea">Área</label><select id="ea">${areaOpts(t.area)}</select>
    <input type="text" id="ean" maxlength="30" placeholder="Nome da nova categoria" hidden style="margin-top:8px">
    <label for="ez">Tamanho</label><select id="ez">${Object.entries(SIZES).map(([k,n])=>`<option value="${k}" ${k===t.size?'selected':''}>${n}</option>`).join('')}</select>
    <label class="toggle"><input type="checkbox" id="em" ${t.money?'checked':''}> Gera renda</label>
    <div class="row" style="margin-top:14px;justify-content:space-between"><button class="btn" type="submit">Salvar</button>
     <span class="row"><button class="ghost" type="button" data-a="close">Cancelar</button><button class="link" type="button" data-a="del" data-id="${t.id}">Apagar</button></span></div></form>`);
  $('#ef').onsubmit=e=>{e.preventDefault();snap();
    t.t=$('#et').value.trim()||t.t;t.step=$('#es').value.trim();t.area=$('#ea').value==='__new'?(addArea($('#ean').value)||t.area):$('#ea').value;t.size=$('#ez').value;t.money=$('#em').checked;t.ex=false;
    save();close();render()};
  $('#ea').onchange=()=>{const n=$('#ea').value==='__new';$('#ean').hidden=!n;if(n)$('#ean').focus()};
}
function openPick(slot){
  const inbox=S.tasks.filter(t=>t.status==='inbox').sort((a,b)=>(b.money?1:0)-(a.money?1:0));
  open(`<h2>${slot==='anchor'?'Escolher a âncora':'Escolher um extra'}</h2>
   <p class="hint">${slot==='anchor'?'Pergunte: qual dessas, se eu fizer, vai me deixar mais leve hoje?':'Prefira algo rápido. Se nada chamar, tudo bem deixar vazio.'}</p>
   <div class="list">${inbox.length?inbox.map(t=>`<div class="task" style="grid-template-columns:minmax(0,1fr) auto;padding-left:14px"><div><div class="tt">${esc(t.t)}</div><div class="meta"><span><i class="dot" style="background:${area(t.area).c}"></i>${esc(area(t.area).n)}</span>${t.money?'<span class="tag money">R$</span>':''}<span class="tag">${SIZES[t.size]}</span></div></div><div class="acts"><button data-a="choose" data-id="${t.id}" data-v="${slot}">Escolher</button></div></div>`).join('')
     :'<p class="empty">A caixa está vazia. Escreva algo novo abaixo.</p>'}</div>
   <form id="pf" class="row" style="margin-top:12px"><input type="text" id="pt" placeholder="Ou escreva uma nova" style="flex:1 1 200px"><button class="ghost" type="submit">Usar esta</button></form>
   <div class="row" style="margin-top:10px"><button class="link" data-a="close">Fechar</button></div>`);
  $('#pf').onsubmit=e=>{e.preventDefault();const v=$('#pt').value.trim();if(!v)return;
    const t={id:uid(),t:v,area:'casa',size:'pequena',money:false,step:'',status:'inbox',created:dayKey()};S.tasks.push(t);
    toToday(t.id,slot==='anchor');save();close();render()};
}
function openBreathe(){
  open(`<h2>Vamos devagar</h2><p class="hint">Siga a bola: inspire enquanto ela cresce (4s), solte o ar enquanto ela diminui (6s). Faça umas 5 vezes.</p>
   <div class="breath" id="bt">Inspire</div>
   <h3 style="font-size:19px">Depois, escolha uma:</h3>
   <ul class="tips">
    <li><b>Diminua a tarefa</b> até ela ficar boba de tão pequena. "Abrir o caderno" já é uma tarefa.</li>
    <li><b>5 coisas que você vê</b>, 4 que pode tocar, 3 que ouve, 2 cheiros, 1 gosto.</li>
    <li><b>Água, janela, corpo</b>: beba um copo de água, olhe pra fora, alongue os ombros.</li>
    <li><b>Mande pra amanhã</b>. Adiar com consciência é cuidado, não fracasso.</li>
    <li><b>Fale com alguém</b> de confiança, ou com quem cuida do seu tratamento.</li></ul>
   <form id="bwf" class="row" style="margin:8px 0"><input type="text" id="bw" maxlength="200" placeholder="Uma preocupação na cabeça? Guarde aqui" style="flex:1 1 220px"><button class="ghost" type="submit">Guardar pra depois</button></form>
   <p class="small">Se a angústia ficar forte demais, o CVV atende 24h e de graça: <a class="tel" href="tel:188">ligar 188</a> (Brasil).</p>
   <div class="row" style="margin-top:10px"><button class="btn" data-a="close">Estou um pouco melhor</button></div>`,{calm:true});
  clearTimeout(window._bt);let inn=true;const step=()=>{const b=$('#bt');if(!b)return;b.textContent=inn?'Inspire':'Solte';window._bt=setTimeout(()=>{inn=!inn;step()},inn?4000:6000)};step();
  const bwf=$('#bwf');if(bwf)bwf.onsubmit=e=>{e.preventDefault();const v=$('#bw').value.trim();if(!v)return;rem();S.worries.push({id:uid(),t:v.slice(0,200),day:dayKey(),done:false});$('#bw').value='';save();toast('Guardada pra hora da preocupação. Agora você pode soltar.')};
}
function openClose(){
  const left=todays();
  open(`<h2>Fechar o dia</h2>
   <p class="hint">${left.length?`${left.length===1?'Uma coisa ficou':'Algumas coisas ficaram'} pra depois. Ela${left.length>1?'s voltam':' volta'} pra caixa e ficam esperando, sem pressa e sem culpa.`:'Tudo o que estava no dia foi cuidado. Que bom.'}</p>
   <label for="gd">Uma coisa boa de hoje (pode ser pequenininha)</label>
   <input type="text" id="gd" value="${esc(today().good||'')}" placeholder="ex.: o café da tarde, uma conversa boa, o pôr do sol">
   <div class="row" style="margin-top:14px"><button class="btn" data-a="doclose">Fechar e descansar</button><button class="ghost" data-a="close">Agora não</button></div>`);
}

/* ---------- ações ---------- */
const A={
  hearton:()=>openHeart(),
  hearthide:()=>{heartSave({...heartCfg(),hide:true});renderHoje();toast('Tudo bem. Se mudar de ideia, está no botão Ajustes, lá em cima.')},
  heartyes:async()=>{let av={};try{av=await HP.available()}catch(e){}
    if(!av.available){close();return toast(PLAT==='ios'?'Este aparelho não tem o app Saúde.':'Instale ou atualize o Health Connect na Play Store e tente de novo.')}
    try{await HP.authorize()}catch(e){close();return toast('Sem autorização para ler os batimentos. Você pode liberar nos Ajustes do celular.')}
    heartSave({on:true,at:new Date().toISOString(),bg:!!av.background,alert:true});
    if(av.background&&NPERM!=='granted')try{const p=await NP.LocalNotifications.requestPermissions();NPERM=p.display==='granted'?'granted':'denied'}catch(e){}
    heartWatch();close();await heartCheck();render();if(heart.state==='high')scrollTo(0,0);toast('Ligado. O app vai aprender o seu ritmo normal.')},
  heartoff:()=>{heartForget();heartSave({hide:true});render();toast('Desligado. O app não lê mais os batimentos.')},
  heartbreathe:()=>{A.heartok(null,null,null,true);openBreathe()},
  heartok:(v,id,el,quiet)=>{heartSave({...heartCfg(),until:Date.now()+3*3600e3});if(HP)HP.snooze({hours:3}).catch(()=>{});renderHoje();if(!quiet)toast('Que bom. Não vou falar disso de novo nas próximas horas.')},
  tab:v=>setTab(v),
  breathe:()=>openBreathe(),
  google:()=>google(),
  apple:()=>apple(),
  forgot:()=>setMode('forgot'),
  settings:()=>{setTab('feitos');const d=$('#settings');d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});d.querySelector('summary').focus({preventScroll:true})},
  logout:async()=>{clearTimeout(pushT);const k=KEY;
    if(ME&&dirty())await push();const left=ME&&dirty();
    await dropPush();heartForget();if(sb)await sb.auth.signOut({scope:'local'});
    if(!left)forget(k);showAuth();setMode('in');
    if(left)amsg('Você saiu sem internet. As últimas mudanças ficaram guardadas neste aparelho e vão para a conta quando você entrar de novo.')},
  wipe:()=>open(`<h2>Apagar meus dados?</h2><p class="hint">Todas as tarefas, cuidados e anotações desta conta serão apagados para sempre. Não dá para desfazer.</p><div class="row"><button class="btn" data-a="wipeyes">Sim, apagar tudo</button><button class="ghost" data-a="close">Cancelar</button></div>`),
  mic:(v,id,el)=>dictate(v,el),
  rday:v=>{const i=+v;rDays=rDays.includes(i)?rDays.filter(x=>x!==i):[...rDays,i];document.querySelectorAll('#rdw [data-a=rday]').forEach(b=>b.setAttribute('aria-pressed',rDays.includes(+b.dataset.v)))},
  addroutine:()=>{const t=$('#rt').value.trim();if(!t){$('#rt').focus();return toast('Escreva o que se repete.')}
    const f=$('#rf').value;if(f==='semana'&&!rDays.length)return toast('Escolha pelo menos um dia da semana.');
    const dom=Math.max(1,Math.min(31,parseInt($('#rdm').value,10)||1));
    snap();S.routines=S.routines||[];S.routines.push({id:uid(),t:t.slice(0,200),f,days:rDays.slice(),dom,area:$('#ra').value,money:$('#rm').checked,last:''});
    genRoutines();save();renderCaixa();toast(due(S.routines[S.routines.length-1],new Date())?'Combinado. Como é hoje, já apareceu na caixa.':'Combinado. Vai aparecer sozinha no dia certo.',true)},
  rmroutine:v=>{snap();S.routines=(S.routines||[]).filter(r=>r.id!==v);save();renderCaixa();toast('Removida. As tarefas que já estavam na caixa continuam lá.',true)},
  worryopen:()=>{worryOpen=true;renderHoje()},
  worryclose:()=>{worryOpen=false;renderHoje();toast('Por hoje chega. O que ficou pode esperar.')},
  worrysetup:()=>{setTab('feitos');const d=document.querySelector('#v-feitos details');if(d)d.open=true;const e=$('#rwor');if(e)e.scrollIntoView({block:'center'})},
  worrytask:v=>{snap();const w=S.worries.find(x=>x.id===v);if(!w)return;w.done=true;S.tasks.push({id:uid(),t:w.t,area:'',size:'pequena',money:false,step:'',status:'inbox',created:dayKey()});save();renderHoje();toast('Virou tarefa na caixa. Agora tem um plano.',true)},
  worrylet:v=>{snap();const w=S.worries.find(x=>x.id===v);if(!w)return;w.done=true;save();renderHoje();toast('Solto. Você já deu atenção a isso hoje.',true)},
  delacc:()=>{gate=false;open(`<h2>Excluir minha conta?</h2><p class="hint">Seu login, suas tarefas, check-ins, plano de sono e lembretes serão apagados para sempre, na hora. Não dá para desfazer. Se quiser guardar algo, use antes "Copiar meus dados".</p>
    <label class="small" for="delwhy">Se quiser, conte por que está saindo (opcional, sem dados pessoais). Isso ajuda a melhorar o app.</label><textarea id="delwhy" maxlength="500"></textarea>
    <div class="row"><button class="btn" style="background:#c2416b;color:#fff" data-a="delaccyes">Sim, excluir tudo</button><button class="ghost" data-a="close">Cancelar</button></div>`)},
  delaccyes:async()=>{const b=document.querySelector('[data-a=delaccyes]');if(b)b.disabled=true;
    const why=($('#delwhy')||{}).value||'';await dropPush();const {error}=await sb.rpc('delete_my_account',why.trim()?{p_reason:why.trim().slice(0,500)}:{});
    if(error){if(b)b.disabled=false;return toast('Não consegui excluir agora. Verifique a internet e tente de novo.')}
    forget(KEY);heartForget();clearTimeout(pushT);ME=null;
    close();await sb.auth.signOut();showAuth();setMode('in');amsg('Sua conta e todos os seus dados foram excluídos. Cuide-se.')},
  consentyes:async()=>{const {error}=await sb.auth.updateUser({data:{consent_at:new Date().toISOString(),consent_version:CONSENT_V}});
    if(error)return toast('Não consegui salvar. Tente de novo.');gate=false;close();usedOn='';useDay()},
  consentno:async()=>{gate=false;close();await A.logout()},
  wipeyes:async()=>{const keep=S.care;undoSnap=null;S=fresh();S.tasks=[];S.care=keep;save();close();render();toast('Pronto. Começo novo.')},
  contact:()=>openContact(),
  sendticket:async()=>{const k=$('#tkind').value,m=$('#tmsg').value.trim(),b=document.querySelector('[data-a=sendticket]');
    if(m.length<3)return toast('Escreva um pouco mais, por favor.');if(b)b.disabled=true;
    const {error}=await sb.rpc('send_ticket',{p_kind:k,p_message:m.slice(0,2000),p_platform:PLAT});
    if(error){if(b)b.disabled=false;return toast(error.code==='54000'?'Você já mandou muitas mensagens hoje. Tente amanhã.':'Não consegui enviar. Verifique a internet e tente de novo.')}
    toast('Recebido. Obrigado por contar! A resposta aparece aqui no "Fale com a gente".',true);openContact()},
  close:()=>close(),
  energy:v=>{today().energy=v;save();renderHoje()},
  mood:v=>{today().mood=v;save();renderHoje()},
  sleepnow:()=>{const n=nightKey();S.sleepLog[n]=mh(nowMin());save();syncPlan();render();toast('Boa noite'+(NAME?', '+NAME:'')+'. Os lembretes de hoje pararam. Amanhã a gente continua.',true)},
  unsleep:()=>{delete S.sleepLog[nightKey()];save();syncPlan();render()},
  saveplan:()=>{const sp=sleep();sp.wake=$('#sw').value||sp.wake;sp.bed=$('#sb').value||sp.bed;sp.wind=+$('#swd').value;save();syncPlan();heartWatch();renderSono();toast('Plano de sono salvo.')},
  ritual:v=>{const n=nightKey();S.days[n]=S.days[n]||{care:[]};const r=S.days[n].ritual=S.days[n].ritual||[];const i=+v;S.days[n].ritual=r.includes(i)?r.filter(x=>x!==i):[...r,i];save();renderSono()},
  wortask:()=>{const l=$('#wor').value.split('\n').map(x=>x.trim()).filter(Boolean);if(!l.length)return;snap();for(const t of l)S.tasks.push({id:uid(),t:t.slice(0,200),area:'',size:'pequena',money:false,step:'',status:'inbox',created:dayKey()});save();renderSono();toast('Foi pra caixa. Amanhã você decide o que fazer com isso.',true)},
  worlet:()=>{const l=$('#wor').value.split('\n').map(x=>x.trim()).filter(Boolean);if(!l.length)return;rem();for(const t of l)S.worries.push({id:uid(),t:t.slice(0,200),day:dayKey(),done:false});S.worries=S.worries.slice(-150);save();renderSono();toast('Guardado pra hora da preocupação. Agora pode soltar: não precisa resolver isso na cama.')},
  pushon:async()=>{try{
      if(NATIVE){const p=await NP.LocalNotifications.requestPermissions();NPERM=p.display==='granted'?'granted':'denied';if(NPERM!=='granted')throw new Error('denied')}
      else await enablePush();
      sleep().notify=true;save();await syncPlan();render();toast('Lembretes ligados. Vou mandar um teste.');A.testpush()}
    catch(e){const m=e&&e.message;toast(m==='denied'?(NATIVE?'Sem permissão para notificar. Libere nos Ajustes do celular.':'Sem permissão para notificar. Libere nas configurações do navegador.'):m==='ios'?'No iPhone, adicione o app à tela de início primeiro.':'Não consegui ativar neste aparelho.')}},
  pushoff:async()=>{sleep().notify=false;save();await syncPlan();await dropPush();render();toast('Lembretes desligados.')},
  testpush:async()=>{if(NATIVE){try{await NP.LocalNotifications.schedule({notifications:[{id:TEST_ID,title:'Lembretes ligados',body:'Tudo certo! É assim que o Meu Dia vai te lembrar de desacelerar e dormir no horário.',schedule:{at:new Date(Date.now()+3000)},smallIcon:'ic_stat_moon',iconColor:'#2d3c9c',extra:{tab:'sono'}}]});toast('Teste a caminho: deve aparecer em uns 3 segundos.')}catch(e){toast('Não consegui agendar o teste.')}return}
    try{const {data}=await sb.auth.getSession();const r=await fetch(SB_URL+'/functions/v1/sleep-reminders',{method:'POST',headers:{Authorization:'Bearer '+data.session.access_token,apikey:SB_KEY}});const j=await r.json();
    toast(j.sent?'Teste enviado. Deve aparecer em instantes.':'Nenhum aparelho recebeu. Tente desligar e ativar de novo.')}catch(e){toast('Não consegui enviar o teste agora.')}},
  sleepq:v=>{today().sleepq=v;save();renderHoje()},
  checkin:()=>{const d=today();d.energy=d.energy||'media';d.mood=d.mood||'calma';d.checked=true;save();renderHoje();
    toast(cap()===1?'Combinado: hoje é um dia leve. Uma âncora e, se der, mais uma coisinha.':'Bom começo. Agora escolha sua âncora.')},
  care:v=>{const d=today(),c=S.care[v];d.care=d.care.includes(c)?d.care.filter(x=>x!==c):[...d.care,c];save();renderHoje()},
  pick:v=>openPick(v),
  choose:(v,id)=>{snap();if(toToday(id,v==='anchor')){save();close();render()}},
  totoday:(v,id)=>{snap();if(toToday(id)){save();render();toast('Foi pra Hoje.',true)}},
  back:(v,id)=>{snap();const t=S.tasks.find(x=>x.id===id);t.status='inbox';t.slot=null;save();render();toast('Voltou pra caixa. Ela espera por você.',true)},
  done:(v,id)=>{snap();const t=S.tasks.find(x=>x.id===id);t.status='done';t.doneDay=dayKey();t.slot=null;
    save();render();toast(['Feito. Respira e aproveita isso.','Pronto! Isso foi você.','Mais uma pincelada no dia.'][Math.floor(Math.random()*3)],true)},
  edit:(v,id)=>openEdit(id),
  del:(v,id)=>{snap();S.tasks=S.tasks.filter(t=>t.id!==id);save();close();render();toast('Tarefa apagada.',true)},
  focus:(v,id)=>{fId=id;resetTimer();setTab('foco')},
  filter:v=>{filter=v;renderCaixa()},
  mkarea:()=>{const k=addArea($('#nan').value);if(!k){$('#nan').focus();return toast('Escreva o nome da categoria.')}
    $('#nan').value='';$('#adda').dataset.v=k;save();renderCaixa();$('#addt').focus();toast('Categoria criada.')},
  rmarea:(v)=>{snap();S.areas=(S.areas||[]).filter(a=>a.k!==v);save();render();toast('Categoria removida. As tarefas dela ficaram "sem categoria".',true)},
  clearex:()=>{snap();S.tasks=S.tasks.filter(t=>!t.ex);save();render();toast('Exemplos apagados. Agora é tudo seu.',true)},
  fdur:v=>{fDur=v*60;resetTimer();renderFoco()},
  fgo:()=>{if(fRun){clearInterval(fTick);fRun=false}else{fEnd=Date.now()+fLeft*1000;fRun=true;fTick=setInterval(tick,500)}renderFoco()},
  fstop:()=>{clearInterval(fTick);fRun=false;fDone=true;renderFoco()},
  fdone:()=>{resetTimer();A.done(null,fId);renderFoco()},
  fprog:()=>{const t=S.tasks.find(x=>x.id===fId);S.wins.push({id:uid(),t:'Avancei em: '+t.t,day:dayKey()});resetTimer();save();renderFoco();toast('Avançar conta. Fica registrado em "O que eu fiz".')},
  fstuck:()=>{resetTimer();renderFoco();const t=S.tasks.find(x=>x.id===fId);openBreathe();if(t&&!t.step)toast('Depois de respirar, tente escrever um primeiro passo menor em Editar.')},
  closeday:()=>openClose(),
  doclose:()=>{snap();today().good=$('#gd').value.trim();for(const t of todays()){t.status='inbox';t.slot=null;t.carried=true}save();close();render();toast('Dia fechado. Boa noite'+(NAME?', '+NAME:'')+'. Amanhã a gente recomeça.',true)},
  savecare:()=>{const l=$('#carelist').value.split('\n').map(s=>s.trim()).filter(Boolean);if(l.length){S.care=l.slice(0,10);save();render();toast('Cuidados salvos.')}},
  copybk:async()=>{try{await navigator.clipboard.writeText(JSON.stringify(S));toast('Copiado. Cole num bloco de notas para guardar.')}catch(e){$('#backup').value=JSON.stringify(S);$('#backup').select();toast('Selecionei o texto: copie e guarde.')}},
  restore:()=>{try{const n=JSON.parse($('#backup').value);if(!isO(n)||!Array.isArray(n.tasks))throw 0;snap();S=clean(n);rollover();save();render();toast('Dados restaurados.',true)}catch(e){toast('Esse texto não parece uma cópia válida.')}},
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a]){e.preventDefault();A[b.dataset.a](b.dataset.v,b.dataset.id,b)}
  const tb=e.target.closest('[data-tab]');if(tb)setTab(tb.dataset.tab);
});
$('#addf').onsubmit=e=>{e.preventDefault();
  const lines=$('#addt').value.split('\n').map(s=>s.trim()).filter(Boolean);if(!lines.length)return;
  if($('#adda').value==='__new'){const k=addArea($('#nan').value);if(!k){$('#nan').focus();return toast('Dê um nome para a nova categoria, ou escolha outra.')}$('#adda').dataset.v=k;$('#nan').value='';}
  snap();const a=$('#adda').dataset.v,m=$('#addm').checked;$('#adda').dataset.v=a;
  for(const l of lines)S.tasks.push({id:uid(),t:l.slice(0,200),area:a,size:'pequena',money:m,step:'',status:'inbox',created:dayKey()});
  $('#addt').value='';$('#addm').checked=false;save();renderCaixa();
  toast(lines.length>1?`${lines.length} coisas saíram da cabeça e foram pra caixa.`:'Guardado. Pode esquecer, a caixa lembra.',true)};
$('#adda').addEventListener('change',()=>{const n=$('#adda').value==='__new';$('#newarea').hidden=!n;if(n)$('#nan').focus();else $('#adda').dataset.v=$('#adda').value});
$('#nan').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();A.mkarea()}});
$('#addt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))$('#addf').requestSubmit()});
$('#winf').onsubmit=e=>{e.preventDefault();const v=$('#wint').value.trim();if(!v)return;S.wins.push({id:uid(),t:v.slice(0,200),day:dayKey()});$('#wint').value='';save();renderFeitos();toast('Anotado. Isso conta.')};

function setTab(v){tab=v;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===v));
  for(const s of ['hoje','caixa','foco','sono','feitos'])$('#v-'+s).hidden=s!==v;render();window.scrollTo({top:0})}
function render(){
  const h=new Date().getHours();
  $('#hello').textContent=(h<12?'Bom dia':h<18?'Boa tarde':'Boa noite')+(NAME?', '+NAME:'');
  const d=S.days[dayKey()];
  $('#today-line').textContent=fmtDay(dayKey()).replace(/^./,c=>c.toUpperCase())+'. '+(d&&d.checked
    ?(d.mood==='muita'?'Dia de ir com calma. Você não precisa dar conta de tudo.':d.energy==='baixa'?'Pouca energia: pouca coisa já está ótimo.':'Um passo de cada vez.')
    :'Um dia de cada vez. Hoje não precisa ser perfeito — só precisa ter um começo.');
  if(tab==='hoje')renderHoje();if(tab==='caixa')renderCaixa();if(tab==='foco')renderFoco();if(tab==='sono')renderSono();if(tab==='feitos')renderFeitos();
}
/* ---------- batimentos do relógio (só no app; nada disto vai para a conta) ---------- */
const HP=NATIVE?NP.Heart:null;let heart={state:'off'};
const hk=()=>'meudia-heart-'+ME;
function heartCfg(){try{return JSON.parse(localStorage.getItem(hk()))||{}}catch(e){return {}}}
function heartSave(c){try{localStorage.setItem(hk(),JSON.stringify(c))}catch(e){}}
function heartForget(){if(ME)try{localStorage.removeItem(hk())}catch(e){}heart={state:'off'};if(HP)HP.watch({on:false}).catch(()=>{})}
/* Só chama de "acelerado" com a pessoa parada: sem exercício, quase sem passos, 2 ou mais medidas
   em 15 min, todas bem acima do normal DELA. Mesma regra de HeartSnapshot.isHigh (HeartPlugin.swift). */
function heartState(r){
  if(!r)return 'nodata';
  const calm=(r.beats||[]).filter(b=>!b.active);
  if(r.workout||r.steps>150)return 'moving';
  if(!(r.beats||[]).length)return 'nodata';
  if(!r.resting)return 'learning';
  if(calm.length<2)return 'few';
  return calm.every(b=>b.bpm>=Math.max(100,r.resting+30))?'high':'calm';
}
async function heartCheck(){
  if(!HP||!ME)return;const me=ME,c=heartCfg();if(!c.on){heart={state:'off'};return}
  let r=null;try{r=await HP.read()}catch(e){}
  if(ME!==me)return;const old=heart.state;heart={state:heartState(r)};
  if(heart.state!==old&&$('#ov').hidden&&(tab==='hoje'||tab==='feitos')&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||''))render();
}
function heartWatch(){if(!HP||!ME)return;const c=heartCfg(),sp=sleep();HP.watch({on:!!(c.on&&c.alert!==false),quietFrom:hm(sp.bed),quietTo:hm(sp.wake)}).catch(()=>{})}
function heartCard(){
  if(!HP)return '';const c=heartCfg();
  if(!c.on)return c.hide?'':`<div class="card"><h2>Usa relógio?</h2><p class="hint">O Meu Dia pode perceber quando seu coração está acelerado sem você estar em movimento, e sugerir uma pausa. É opcional.</p>
    <div class="row"><button class="ghost" data-a="hearton">Quero saber mais</button><button class="link" data-a="hearthide">Agora não</button></div></div>`;
  if(heart.state!=='high'||(c.until||0)>Date.now())return '';
  return `<div class="card"><h2>Seu coração está mais acelerado que o seu normal</h2>
    <p class="hint">E parece que você não está em movimento. Pode ser ansiedade, mas também café, calor, pouco sono, febre ou remédio, inclusive alguns para TDAH. Só você sabe como está por dentro.</p>
    <div class="row"><button class="btn" data-a="heartbreathe">Respirar 1 minuto</button><button class="ghost" data-a="heartok">Estou bem</button></div>
    <p class="small" style="margin-top:12px">Com dor no peito, falta de ar ou sensação de desmaio, não espere passar: ligue 192 (SAMU).</p></div>`;
}
const HEARTT={off:'',nodata:'Ainda não chegaram batimentos recentes. Confira se o relógio está no pulso e se o Meu Dia tem permissão no app de saúde do celular.',learning:'Conhecendo o seu ritmo. Leva alguns dias de uso do relógio.',few:'Recebendo batimentos. Esperando mais medidas.',moving:'Você está em movimento, então o coração acelerar é esperado.',calm:'Tudo dentro do seu normal.',high:'Um pouco acima do seu normal agora.'};
function heartHTML(){
  const c=heartCfg();
  return `<h3 style="font-size:19px;margin:18px 0 6px">Batimentos do relógio</h3>`+(!HP?`<p class="small">Funciona no aplicativo do Meu Dia para celular, com Apple Watch e outros relógios que gravam no app de saúde do aparelho. No site não é possível ler o relógio.</p>`
   :!c.on?`<p class="small">Percebe quando seu coração acelera sem você estar em movimento e sugere uma pausa. Desligado. <button class="link" data-a="hearton">Saber mais e ligar</button></p>`
   :`<p class="small">Ligado. ${HEARTT[heart.state]||''} <button class="link" data-a="heartoff">Desligar</button></p>
     ${c.bg?`<label class="toggle"><input type="checkbox" id="halert" ${c.alert!==false?'checked':''}> Avisar também com o app fechado</label>`:'<p class="small">Neste aparelho, o aviso aparece quando você abre o app.</p>'}`);
}
function bindHeart(){const e=$('#halert');if(e)e.onchange=()=>{heartSave({...heartCfg(),alert:e.checked});heartWatch()}}
function openHeart(){
  open(`<h2>Batimentos do relógio</h2>
   <p class="hint">Com a sua autorização, o app lê do ${PLAT==='ios'?'app Saúde do iPhone':'Health Connect do Android'} os batimentos, os passos e os exercícios dos últimos dias.</p>
   <ul class="tips"><li><b>Para quê:</b> perceber quando o coração está acelerado sem movimento e sugerir uma pausa.</li>
    <li><b>Fica no aparelho:</b> os batimentos não são enviados nem guardados na sua conta.</li>
    <li><b>Não é diagnóstico.</b> Coração acelerado nem sempre é ansiedade, e ansiedade nem sempre acelera o coração.</li>
    <li><b>Não é em tempo real.</b> O relógio mede de tempos em tempos, e o aviso pode atrasar ou não chegar. Não conte com ele para emergências.</li>
    <li><b>Sem números na tela</b>, de propósito: ficar conferindo batimentos costuma aumentar a ansiedade. Se isso te deixar mais em alerta, desligue sem culpa.</li></ul>
   <div class="row" style="margin-top:12px"><button class="btn" data-a="heartyes">Autorizo e quero ligar</button><button class="ghost" data-a="close">Agora não</button></div>`);
}
setInterval(()=>{if(!document.hidden)heartCheck()},120e3);

/* ---------- app nativo: lembretes no aparelho, login, voltar ---------- */
const TEST_ID=999;
const MSGS={
  winddown:sp=>['Hora de desacelerar',`Daqui a ${sp.wind} min é hora de deitar (${sp.bed}). Luz baixa, celular longe e, se a cabeça estiver cheia, despeje as preocupações no app.`],
  bed:['Hora de deitar','Você combinou consigo de dormir agora. O descanso de hoje é o foco e a calma de amanhã.'],
  nudge:['Ainda sem dormir?','Sem bronca, só um lembrete gentil. Se não está conseguindo largar o dia, abra o app: tem uma respiração e um lugar pra deixar as preocupações.'],
  morning:['Bom dia','Antes do celular: abra a janela ou pegue 10 minutos de sol. A luz da manhã ajusta o relógio do corpo e ajuda o sono de hoje à noite.'],
  anchorPick:['Escolher a âncora','Ainda não tem âncora hoje. Uma coisa só, pequena, já faz o dia valer.'],
  worry:['Hora da preocupação','Seus 15 minutos para olhar as preocupações guardadas. Depois disso, elas podem esperar até amanhã.']};
/* os próximos 7 dias de lembretes, calculados aqui mesmo: funcionam sem internet */
function localPlan(){
  const sp=sleep(),r=rem(),now=Date.now(),out=[];
  const at=(day,min)=>{const d=new Date(day);d.setMinutes(min);return d};
  for(let i=0;i<7;i++){
    const day=new Date();day.setHours(0,0,0,0);day.setDate(day.getDate()+i);const k=dayKey(day);
    if(sp.sleepOn!==false&&!S.sleepLog[k]){
      const b=hm(sp.bed),bedAt=at(day,b<720?b+1440:b);
      if(+sp.wind>0)out.push({id:100+i,at:new Date(+bedAt-sp.wind*6e4),m:MSGS.winddown(sp),tab:'sono'});
      out.push({id:200+i,at:bedAt,m:MSGS.bed,tab:'sono'});
      out.push({id:300+i,at:new Date(+bedAt+30*6e4),m:MSGS.nudge,tab:'sono'});
    }
    if(sp.morning)out.push({id:400+i,at:at(day,hm(sp.wake)),m:MSGS.morning,tab:'hoje'});
    if(r.anchorOn){
      if(i===0){const a=todays().find(t=>t.slot==='anchor'),k0=dayKey();
        const did=S.tasks.some(t=>t.status==='done'&&t.doneDay===k0)||S.wins.some(w=>w.day===k0);
        if(a)out.push({id:500,at:at(day,hm(r.anchor)),m:['Sua âncora de hoje',String(a.t).slice(0,120)+' — que tal só o primeiro passo, por 5 minutos?'],tab:'hoje'});
        else if(!did)out.push({id:500,at:at(day,hm(r.anchor)),m:MSGS.anchorPick,tab:'hoje'});}
      else out.push({id:500+i,at:at(day,hm(r.anchor)),m:MSGS.anchorPick,tab:'hoje'});
    }
    if(r.worryOn)out.push({id:600+i,at:at(day,hm(r.worry)),m:MSGS.worry,tab:'hoje'});
  }
  return out.filter(n=>+n.at>now+5000);
}
async function cancelLocal(){
  const LN=NP.LocalNotifications;if(!LN)return;
  try{const p=await LN.getPending();const ids=p.notifications.filter(n=>n.id!==TEST_ID).map(n=>({id:n.id}));if(ids.length)await LN.cancel({notifications:ids})}catch(e){}
}
async function scheduleLocal(){
  const LN=NP.LocalNotifications;if(!NATIVE||!LN)return;
  await cancelLocal();
  if(!ME||!sleep().notify||NPERM!=='granted')return;
  const ns=localPlan().map(n=>({id:n.id,title:n.m[0],body:n.m[1],schedule:{at:n.at,allowWhileIdle:true},extra:{tab:n.tab},smallIcon:'ic_stat_moon',iconColor:'#2d3c9c'}));
  try{if(ns.length)await LN.schedule({notifications:ns})}catch(e){}
}
function planLocal(){if(!NATIVE)return;clearTimeout(lnT);lnT=setTimeout(scheduleLocal,800)}
async function nativeInit(){
  if(!NATIVE)return;
  document.documentElement.classList.add('native');
  const {App,StatusBar,LocalNotifications:LN,Browser}=NP;
  /* a versão de teste (conta Apple gratuita) não tem "Continuar com Apple" */
  let appId='';try{appId=(await App.getInfo()).id}catch(e){}
  $('#applebtn').hidden=PLAT!=='ios'||!NP.SignInWithApple||appId.endsWith('.teste');
  try{if(StatusBar)StatusBar.setStyle({style:'DARK'})}catch(e){}
  try{if(LN){const p=await LN.checkPermissions();NPERM=p.display==='granted'?'granted':p.display==='denied'?'denied':'prompt';
    LN.addListener('localNotificationActionPerformed',a=>{const t=a&&a.notification&&a.notification.extra&&a.notification.extra.tab;if(t&&ME)setTab(t)})}}catch(e){}
  if(App){
    App.addListener('appUrlOpen',async({url})=>{
      if(!url||!url.startsWith(SCHEME+'://'))return;try{if(Browser)await Browser.close()}catch(e){}
      const u=new URL(url.replace(SCHEME+'://','https://app/'));const code=u.searchParams.get('code');
      const err=u.searchParams.get('error_description')||new URLSearchParams(u.hash.slice(1)).get('error_description');
      if(code){amsg('Um instante…');const {error}=await sb.auth.exchangeCodeForSession(code);amsg(error?trErr(error):'',!!error)}
      else if(err)amsg(/invalid|expired/i.test(err)?linkErr(err):'O login não funcionou ('+err+'). Tente de novo.',true)});
    App.addListener('backButton',()=>{if(!$('#ov').hidden){if(!gate)close();return}if(ME&&tab!=='hoje'){setTab('hoje');return}App.minimizeApp()});
    App.addListener('resume',()=>{if(!ME)return;if(rollover()){save();render()}pull();useDay();planLocal();heartCheck()});
  }
  /* links (privacidade, termos, sites) abrem no navegador do sistema, sem tirar a pessoa do app */
  document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');if(!/^https?:|\.html/.test(h))return;
    e.preventDefault();e.stopPropagation();const url=/^https?:/.test(h)?h:WEB+h;if(Browser)Browser.open({url});else window.open(url,'_blank')},true);
}
nativeInit();
if(!NATIVE&&'serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(document.hidden||!ME)return;if(rollover()){save();render()}pull();useDay()});
if(!sb){showAuth();amsg('Não consegui carregar o sistema de login. Verifique a internet e recarregue a página.',true)}
else{
  sb.auth.onAuthStateChange((ev,session)=>{
    if(ev==='PASSWORD_RECOVERY'){recovering=true;showAuth();$('#namebox').hidden=true;$('#emailbox').hidden=true;$('#passbox').hidden=false;$('#forgot').hidden=true;
      $('#authh').textContent='Crie uma senha nova';$('#authp').textContent='Escolha uma senha com pelo menos 8 caracteres.';$('#authbtn').textContent='Salvar senha';amsg('');$('#ap').autocomplete='new-password';return}
    if(recovering)return;
    if(session&&session.user)setTimeout(()=>startApp(session.user),0);else if(ev!=='INITIAL_SESSION'||!session)showAuth();
  });
  const err=new URLSearchParams(location.hash.slice(1)).get('error_description');if(err){showAuth();amsg(linkErr(err),true)}
}
}
