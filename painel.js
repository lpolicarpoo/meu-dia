// Painel de gestão. A página não guarda segredo nenhum: quem decide o acesso é o servidor (manager_stats, em supabase/gestao.sql).
const sb=supabase.createClient('https://login.omeudia.app','sb_publishable_ESqFJF_rno521CWxfzhK3A_McYYYTPx',{auth:{storageKey:'sb-fkdlscqbkguiltywokew-auth-token'}});
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
let D=null,range='days',asked='';
const dt=s=>{const [y,m,d]=s.split('-');return new Date(y,m-1,d)};
const short=s=>dt(s).toLocaleDateString('pt-BR',{day:'numeric',month:'short'}).replace(/ de |\./g,' ').trim();
const when=s=>range==='weeks'?'Semana de '+short(s):dt(s).toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'});
const n=(v,a,b)=>v+' '+(v===1?a:b);
function gate(h,p,login){$('#data').hidden=true;$('#gate').hidden=false;$('#gh').textContent=h;$('#gp').textContent=p;$('#glogin').hidden=!login}
function el(tag,at,txt){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(txt!=null)e.textContent=txt;return e}
function tile(label,v,sub){const d=document.createElement('div');d.className='tile';for(const [t,x] of [['span',label],['b',v],['small',sub]]){const e=document.createElement(t);e.textContent=x;d.append(e)}return d}

function plot(box,key,kind,words){
  const data=D[range],W=Math.max(box.clientWidth,260),H=190,L=30,B=24,T=12,w=(W-L)/data.length;
  const top=Math.max(...data.map(d=>d[key]),1),step=[1,2,5,10,20,50,100,200,500,1000,2000,5000].find(s=>top/s<=4)||10000,max=Math.ceil(top/step)*step;
  const x=i=>L+w*(i+.5),y=v=>T+(H-T-B)*(1-v/max),base=y(0);
  const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':words[2]});
  for(let v=0;v<=max;v+=step){svg.append(el('line',{class:'grid',x1:L,x2:W,y1:y(v),y2:y(v)}),el('text',{x:L-8,y:y(v)+4,'text-anchor':'end'},v))}
  const every=Math.ceil(data.length/(W/75));
  data.forEach((d,i)=>{if((data.length-1-i)%every===0)svg.append(el('text',{x:Math.min(x(i),W-18),y:H-4,'text-anchor':'middle'},short(d.d)))});
  if(kind==='bar'){const bw=Math.min(24,Math.max(2,w-2));
    data.forEach((d,i)=>{if(!d[key])return;const h=base-y(d[key]),r=Math.min(4,bw/2,h),a=x(i)-bw/2;
      svg.append(el('path',{class:'mark',d:`M${a} ${base}v${-(h-r)}q0 ${-r} ${r} ${-r}h${bw-2*r}q${r} 0 ${r} ${r}v${h-r}z`}))})}
  else{svg.append(el('path',{class:'curve',d:data.map((d,i)=>(i?'L':'M')+x(i)+' '+y(d[key])).join('')}));
    const e=data.length-1;svg.append(el('circle',{class:'mark',cx:x(e),cy:y(data[e][key]),r:4}))}
  const tip=document.createElement('div');tip.className='tip';tip.hidden=true;
  data.forEach((d,i)=>{const t=when(d.d)+': '+n(d[key],words[0],words[1]),h=el('rect',{class:'hit',x:x(i)-w/2,y:0,width:w,height:base,tabindex:i===data.length-1?0:-1,role:'img','aria-label':t});
    const on=()=>{tip.textContent=t;tip.hidden=false;const half=tip.offsetWidth/2;tip.style.left=Math.max(half,Math.min(W-half,x(i)))+'px'};
    h.addEventListener('pointerenter',on);h.addEventListener('pointerdown',on);h.addEventListener('focus',on);
    h.addEventListener('blur',()=>{tip.hidden=true});
    h.addEventListener('keydown',ev=>{const g={ArrowLeft:h.previousElementSibling,ArrowRight:h.nextElementSibling}[ev.key];if(g&&g.classList.contains('hit')){ev.preventDefault();g.focus()}});
    svg.append(h)});
  svg.addEventListener('pointerleave',()=>{tip.hidden=true});
  box.replaceChildren(svg,tip)}

function draw(){
  if(!D)return;$('#gate').hidden=true;$('#data').hidden=false;if(view!=='nums')return;
  const wk=range==='weeks';
  $('#tiles').replaceChildren(
    tile('Contas',D.accounts,n(D.new7,'nova','novas')+' em 7 dias'),
    tile('Usaram em 7 dias',D.active7,n(D.active1,'pessoa hoje','pessoas hoje')),
    tile('Usaram em 30 dias',D.active30,'pessoas diferentes'),
    tile('Voltaram',D.prev7?D.back7+' de '+D.prev7:'—',D.prev7?'usaram na semana anterior e nesta':'precisa de 2 semanas de registro'),
    tile('Sem confirmar',D.unconfirmed,'não confirmaram o e-mail'),
    tile('Com Google',D.google,'entram pela conta Google'));
  $('#since').textContent=(wk?'Pessoas diferentes por semana':'Pessoas diferentes por dia')+(D.since?', registrado desde '+short(D.since):'. O registro começa quando as pessoas aceitarem a nova política');
  $('#subnew').textContent=wk?'Cadastros por semana':'Cadastros por dia';
  plot($('#pactive'),'active','bar',['pessoa','pessoas','Pessoas que usaram']);
  plot($('#pnew'),'new','bar',['conta nova','contas novas','Contas novas']);
  plot($('#ptotal'),'total','line',['conta','contas','Total de contas']);
  $('#thd').textContent=wk?'Semana de':'Dia';
  $('#rows').replaceChildren(...[...D[range]].reverse().map(d=>{const tr=document.createElement('tr');for(const v of [short(d.d),d.active,d.new,d.total]){const c=document.createElement('td');c.textContent=v;tr.append(c)}return tr}))}

async function load(){
  const {data:{session}}=await sb.auth.getSession();
  if(!session){D=null;asked='';return gate('Área da gestão','Entre com a conta autorizada para ver os números.',true)}
  asked=session.user.id;
  const {data,error}=await sb.rpc('manager_stats');
  if(error){D=null;return error.code==='42501'?gate('Esta conta não tem acesso','Você entrou como '+(session.user.email||'')+'. Se tiver a conta autorizada, entre com ela. Isso também troca a conta aberta no Meu Dia neste navegador.',true):gate('Não consegui carregar','Verifique a internet e recarregue a página.',false)}
  D=data;draw();loadMore()}

// Cadastros, chamados e exclusões (o servidor confere o acesso em cada pedido: supabase/master.sql)
let U=[],TKS=[],DELS=[],view='nums';
const KIND={problema:'Problema',melhoria:'Sugestão / ouvidoria',duvida:'Dúvida',excluir:'Pedido de exclusão'};
const STAT={aberto:'Aberto',respondido:'Respondido',resolvido:'Resolvido'};
const PLAT={web:'site',ios:'iPhone',android:'Android'};
const fdate=s=>s?new Date(s.length===10?s+'T12:00':s).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit'}):'—';
const td=(tr,txt,sub)=>{const c=document.createElement('td');c.textContent=txt;if(sub){const m=document.createElement('div');m.className='meta';m.textContent=sub;c.append(m)}tr.append(c)};
async function loadMore(){
  const [u,t]=await Promise.all([sb.rpc('manager_users'),sb.rpc('manager_tickets')]);
  if(!u.error)U=u.data;if(!t.error){TKS=t.data.tickets;DELS=t.data.deletions}
  const open=TKS.filter(x=>x.status==='aberto').length;$('#nopen').hidden=!open;$('#nopen').textContent=open;
  drawUsers();drawTickets();drawDels()}
function drawUsers(){
  const q=$('#uq').value.trim().toLowerCase(),l=U.filter(x=>!q||(x.email||'').toLowerCase().includes(q)||(x.name||'').toLowerCase().includes(q));
  $('#ucount').textContent=l.length+' de '+n(U.length,'cadastro','cadastros');
  $('#urows').replaceChildren(...l.map(x=>{const tr=document.createElement('tr');
    td(tr,x.name||'(sem nome)',x.email+(x.confirmed?'':' · não confirmou o e-mail'));td(tr,fdate(x.created_at));
    td(tr,fdate(x.last_use),x.last_sign_in?'último login '+fdate(x.last_sign_in):'');td(tr,x.use_days);td(tr,x.google?'Google':'E-mail e senha');td(tr,x.tickets);return tr}))}
function drawTickets(){
  const k=$('#tkf').value,st=$('#tsf').value;
  const l=TKS.filter(x=>(!k||x.kind===k)&&(st==='pend'?x.status!=='resolvido':!st||x.status===st));
  if(!l.length){const p=document.createElement('p');p.className='meta';p.textContent='Nenhum chamado aqui.';return $('#tks').replaceChildren(p)}
  $('#tks').replaceChildren(...l.map(x=>{const c=document.createElement('div');c.className='card tk';
    const h=document.createElement('div');h.className='meta';
    const pill=document.createElement('span');pill.className='pill '+x.status;pill.textContent=STAT[x.status];
    h.append(pill,' '+KIND[x.kind]+' · '+fdate(x.created_at)+' · '+(x.email||'conta excluída')+(x.platform?' · '+PLAT[x.platform]:''));
    const m=document.createElement('p');m.textContent=x.message;c.append(h,m);
    if(x.reply){const r=document.createElement('p');r.className='meta';r.textContent='Sua resposta ('+fdate(x.replied_at)+'): '+x.reply;c.append(r)}
    if(x.email){const ta=document.createElement('textarea');ta.maxLength=2000;ta.rows=2;ta.placeholder='Escreva uma resposta (a pessoa vê no app, em Fale com a gente)';ta.setAttribute('aria-label','Resposta ao chamado');c.append(ta);
      const row=document.createElement('div');row.className='row';
      const send=document.createElement('button');send.className='btn';send.textContent='Responder';send.onclick=()=>reply(x.id,'respondido',ta.value,send);
      const done=document.createElement('button');done.className='ghost';done.textContent=x.status==='resolvido'?'Reabrir':'Marcar como resolvido';done.onclick=()=>reply(x.id,x.status==='resolvido'?'aberto':'resolvido',ta.value,done);
      row.append(send,done);c.append(row)}
    return c}))}
async function reply(id,status,text,btn){
  if(status==='respondido'&&!text.trim())return alert('Escreva a resposta antes de enviar.');
  btn.disabled=true;const {error}=await sb.rpc('manager_reply',{p_id:id,p_status:status,p_reply:text});btn.disabled=false;
  if(error)return alert('Não consegui salvar. Verifique a internet e tente de novo.');loadMore()}
function drawDels(){
  if(!DELS.length){const tr=document.createElement('tr');td(tr,'Nenhuma conta excluída até agora.');return $('#drows').replaceChildren(tr)}
  $('#drows').replaceChildren(...DELS.map(x=>{const tr=document.createElement('tr');td(tr,fdate(x.day));td(tr,x.account_days==null?'—':n(x.account_days,'dia','dias'));td(tr,x.reason||'—');return tr}))}
$('#uq').oninput=drawUsers;$('#tkf').onchange=drawTickets;$('#tsf').onchange=drawTickets;
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;
  document.querySelectorAll('[data-v]').forEach(o=>o.setAttribute('aria-selected',o===b));
  for(const v of ['nums','users','tickets','dels'])$('#v-'+v).hidden=v!==view;if(view==='nums')draw()});
$('#glogin').onclick=()=>sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});
$('#reload').onclick=load;
document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{range=b.dataset.r;document.querySelectorAll('[data-r]').forEach(o=>o.setAttribute('aria-pressed',o===b));draw()});
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(draw,150)});
sb.auth.onAuthStateChange((ev,s)=>{if(ev==='INITIAL_SESSION'||(s?s.user.id:'')!==asked)setTimeout(load,0)});
