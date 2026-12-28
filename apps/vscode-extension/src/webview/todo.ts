// No task data is interpolated into HTML. The host sends validated snapshots;
// render user-controlled content via textContent and ordinary form values.
export const todoStyles = `
#shared-todo .todo-top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
#shared-todo .todo-board{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin-top:10px}
#shared-todo .todo-category{border:1px solid var(--vscode-panel-border);border-radius:6px;padding:0 8px 8px}
#shared-todo .todo-category>summary{padding:8px 0;cursor:pointer;font-weight:600}
#shared-todo .todo-category>div{max-height:52vh;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
#shared-todo .todo-detail>summary{font-size:11px;color:var(--vscode-descriptionForeground);cursor:pointer;padding:3px 0}
#shared-todo .todo-row .subtitle{font-size:11px;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#shared-todo .todo-title{display:block;min-width:0;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#shared-todo .todo-meta{display:flex;align-items:center;min-width:0;gap:3px;overflow:hidden;flex-wrap:nowrap}
#shared-todo .todo-meta .badge{white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
#shared-todo .todo-detail p{white-space:normal;overflow-wrap:anywhere}
#shared-todo .todo-row .links button{padding:3px 6px;font-size:11px}
#shared-todo .todo-board section{min-width:0;margin:0}
#shared-todo .todo-row{margin-top:6px;padding:8px;border:1px solid var(--vscode-panel-border);border-radius:6px;overflow-wrap:anywhere}
#shared-todo .todo-row p{margin:4px 0}#shared-todo .todo-row .badge{display:inline-block;margin:2px}
#shared-todo .todo-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
#shared-todo .todo-form label{display:grid;gap:2px;min-width:0}
#shared-todo .todo-form textarea{width:100%;min-height:70px;color:var(--vscode-input-foreground);background:var(--vscode-input-background);border:1px solid var(--vscode-input-border)}
#shared-todo .todo-form .wide{grid-column:1/-1}
#shared-todo [hidden]{display:none!important}
#shared-todo .todo-top label{display:flex;align-items:center;gap:4px}
@media(max-width:700px){#shared-todo .todo-board,#shared-todo .todo-form{grid-template-columns:minmax(0,1fr)}}
`;
export const todoHtml = `<details name="maestro" id="shared-todo"><summary>Minhas tarefas (Dashboard)</summary><div class="accordion-body">
<p class="overview-help">Mesma lista do Dashboard privado. Checkpoints de execução do Maestro permanecem separados. Nenhuma tarefa executa automações por si só.</p>
<div class="todo-top"><div class="links"><button type="button" id="todo-connect">Conectar Dashboard</button><button type="button" id="todo-forget" class="secondary">Remover credencial</button><button type="button" id="todo-refresh" class="secondary" disabled>Sincronizar</button><button type="button" id="todo-open" class="secondary">Abrir Dashboard</button><button type="button" id="todo-popout" class="secondary">Destacar visão</button><button type="button" id="todo-disconnect" class="secondary" hidden>Desconectar painel</button></div><label><input id="todo-done" type="checkbox" disabled> Concluídas e arquivadas</label></div>
<p id="todo-message" role="status" aria-live="polite">Conecte-se ao Dashboard privado.</p>
<div id="todo-content" hidden>
<div class="links"><label>Projeto <select id="todo-filter" aria-label="Filtrar por projeto"><option value="">Todos os projetos</option></select></label><label>Pendência <select id="todo-pending-filter" aria-label="Filtrar por pendência"><option value="">Todas</option><option value="none">Sem pendência</option><option value="user">Minha</option><option value="gepeto">Gepeto</option><option value="continuity">Continuidade</option><option value="external">Externa</option></select></label><label>Buscar <input id="todo-search" type="search" placeholder="Buscar tarefas" maxlength="120" autocomplete="off"></label><button type="button" id="todo-new">Nova tarefa</button></div>
<form id="todo-form" class="todo-form" hidden>
<label class="wide">Título<input required maxlength="240" id="todo-title" autocomplete="off"></label>
<label>Projeto<input required maxlength="120" id="todo-project" list="todo-projects" autocomplete="off"><datalist id="todo-projects"></datalist></label>
<label>Prioridade<select id="todo-priority"><option value="primary">Principal</option><option value="secondary">Secundária</option></select></label>
<label>Status<select id="todo-status"><option value="open">Aberta</option><option value="scheduled">Programada</option><option value="doing">Em andamento</option><option value="waiting">Aguardando</option><option value="done">Concluída</option><option value="archived">Arquivada</option></select></label>
<label>Pendência<select id="todo-pending"><option value="none">Nenhuma</option><option value="user">Minha</option><option value="gepeto">Gepeto</option><option value="continuity">Continuidade</option><option value="external">Externa</option></select></label>
<label>Prazo/data<input type="date" id="todo-due"></label>
<label class="wide">Detalhes<textarea maxlength="8000" id="todo-detail"></textarea></label>
<div class="links wide"><button type="submit" id="todo-save">Salvar no Dashboard</button><button type="button" class="secondary" id="todo-cancel">Cancelar</button></div></form>
<p class="overview-help">Arraste uma tarefa para a outra prioridade ou para Tarefas do projeto. A cópia pede confirmação e preserva o original.</p><div class="todo-board"><details open class="todo-category" aria-label="Tarefas primárias"><summary>Primárias <span id="todo-primary-count" class="badge">0</span></summary><div id="todo-primary"></div></details><details open class="todo-category" aria-label="Tarefas secundárias"><summary>Secundárias <span id="todo-secondary-count" class="badge">0</span></summary><div id="todo-secondary"></div></details></div>
</div></div></details>`;
export const todoScript = `
(function(){
const el=id=>document.getElementById('todo-'+id);
let dragged=null;
let tasks=[],projects=[],connected=false,busy=false,editing=null,revision=0,submitting=false;
const labels={none:'Sem pendência',user:'Minha',gepeto:'Gepeto',continuity:'Continuidade',external:'Externa',open:'Aberta',scheduled:'Programada',doing:'Em andamento',waiting:'Aguardando',done:'Concluída',archived:'Arquivada'};
const send=(type,extra={})=>vscode.postMessage({type:'todo-'+type,...extra});
function node(tag,value,cls){const x=document.createElement(tag);if(value!==undefined)x.textContent=value;if(cls)x.className=cls;return x}
function fields(){return {title:el('title').value,project:el('project').value,priority:el('priority').value,status:el('status').value,pending:el('pending').value,due:el('due').value||null,detail:el('detail').value}}
function edit(t){
editing=t||null;el('form').hidden=false;
for(const key of ['title','project','priority','status','pending','due','detail'])el(key).value=t?.[key]??({priority:'primary',status:'open',pending:'none'}[key]||'');
el('title').focus();
}
function closeForm(){editing=null;el('form').hidden=true}
function moveTask(t,priority){if(!connected||busy||!el('form').hidden||!t||t.priority===priority)return;submitting=true;const {id,rev,title,project,status,pending,due,detail}=t;send('update',{id,rev,fields:{title,project,priority,status,pending,due,detail}})}
function copyTask(t){if(!connected||busy||!el('form').hidden||!t)return;send('copy-to-project',{id:t.id,rev:t.rev})}
function render(){
const filter=el('filter').value;const pendingFilter=el('pending-filter').value;const search=el('search').value.trim().toLocaleLowerCase();
for(const kind of ['primary','secondary']){
 const list=el(kind);list.replaceChildren();const selected=tasks.filter(t=>t.priority===kind&&(!filter||t.project===filter)&&(!pendingFilter||t.pending===pendingFilter)&&(!search||(t.title+' '+t.project+' '+t.detail).toLocaleLowerCase().includes(search)));el(kind+'-count').textContent=String(selected.length);
 if(!selected.length){list.append(node('p','Nenhuma tarefa.','empty'));continue}
 for(const t of selected){
   const row=node('article',undefined,'todo-row');row.draggable=connected&&!busy&&el('form').hidden;row.ondragstart=e=>{if(!row.draggable){e.preventDefault();return}dragged={id:t.id,rev:t.rev};e.dataTransfer.effectAllowed='copyMove';e.dataTransfer.setData('text/plain','gamb-todo')};row.ondragend=()=>{dragged=null};const title=node('strong',t.title,'todo-title');title.title=t.title;const project=node('p',t.project,'subtitle');project.title=t.project;row.append(title,project);
   const meta=node('div',undefined,'todo-meta');meta.append(node('span',labels[t.status]||t.status,'badge'),node('span',labels[t.pending]||t.pending,'badge'));if(t.due)meta.append(node('span',t.due,'badge'));row.append(meta);
   {const detail=node('details',undefined,'todo-detail');detail.append(node('summary','Detalhes'),node('p',t.title),node('p',t.project));if(t.detail)detail.append(node('p',t.detail));row.append(detail)}
   const actions=node('div',undefined,'links');
   const modify=node('button','Editar','secondary');modify.type='button';modify.disabled=busy;modify.onclick=()=>{edit(t);render()};actions.append(modify);
   const move=node('button',kind==='primary'?'Mover para secundária':'Mover para principal','secondary');move.type='button';move.disabled=busy||!el('form').hidden;move.onclick=()=>moveTask(t,kind==='primary'?'secondary':'primary');actions.append(move);
   const copy=node('button','Copiar para projeto','secondary');copy.type='button';copy.disabled=busy||!el('form').hidden;copy.onclick=()=>copyTask(t);actions.append(copy);
   row.append(actions);list.append(row);
 }
}
}
function fillProjects(){
 const old=el('filter').value;el('filter').replaceChildren(node('option','Todos os projetos'));
 el('filter').firstChild.value='';el('projects').replaceChildren();
 for(const p of projects){const option=node('option',p.project);option.value=p.project;el('filter').append(option);const data=node('option');data.value=p.project;el('projects').append(data);}
 el('filter').value=projects.some(p=>p.project===old)?old:'';
}
function state(s){
 if(s.type!=='todo-state'||!Array.isArray(s.tasks)||!Array.isArray(s.projects)||s.revision<revision)return;
 revision=s.revision;connected=s.connected;busy=s.busy;tasks=s.tasks;projects=s.projects;
 el('content').hidden=!connected;el('connect').hidden=connected;el('disconnect').hidden=!connected;el('connect').disabled=busy;el('forget').disabled=busy;el('disconnect').disabled=busy;el('refresh').disabled=busy||!connected;el('done').disabled=busy||!connected;el('done').checked=s.includeDone;el('save').disabled=busy;el('new').disabled=busy;
 if(s.message)el('message').textContent=s.message;
 if(!busy&&submitting){if(s.message.startsWith('Alteração confirmada'))closeForm();submitting=false}
 fillProjects();render();
}
window.addEventListener('message',e=>state(e.data));send('ready');
el('connect').onclick=()=>send('connect');
el('forget').onclick=()=>send('forget');
el('disconnect').onclick=()=>{closeForm();send('disconnect')};
el('open').onclick=()=>send('open');
if(el('popout'))el('popout').onclick=()=>send('popout');
el('refresh').onclick=()=>send('refresh',{includeDone:el('done').checked});
el('done').onchange=()=>send('refresh',{includeDone:el('done').checked});
for(const kind of ['primary','secondary']){const target=el(kind).parentElement;target.ondragover=e=>{if(dragged&&connected&&!busy&&el('form').hidden){e.preventDefault();e.dataTransfer.dropEffect='move'}};target.ondrop=e=>{if(!dragged)return;e.preventDefault();const t=tasks.find(t=>t.id===dragged.id&&t.rev===dragged.rev);dragged=null;moveTask(t,kind)}}
const projectDrop=document.querySelector('#tasks > summary');if(projectDrop){projectDrop.ondragover=e=>{if(dragged&&connected&&!busy&&el('form').hidden){e.preventDefault();e.dataTransfer.dropEffect='copy'}};projectDrop.ondrop=e=>{if(!dragged)return;e.preventDefault();const t=tasks.find(t=>t.id===dragged.id&&t.rev===dragged.rev);dragged=null;copyTask(t)}}
el('filter').onchange=render;el('pending-filter').onchange=render;el('search').oninput=render;
el('new').onclick=()=>{edit(null);render()};
el('cancel').onclick=()=>{closeForm();render()};
el('form').onsubmit=e=>{e.preventDefault();submitting=true;if(editing)send('update',{id:editing.id,rev:editing.rev,fields:fields()});else send('create',{fields:fields()})};

})();
`;

export function renderTodoWindowHtml(nonce:string):string {
  const html=todoHtml.replace('id="shared-todo"','id="shared-todo" open').replace('<button type="button" id="todo-popout" class="secondary">Destacar visão</button>','');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'"><style nonce="${nonce}">body{padding:12px;color:var(--vscode-foreground);background:var(--vscode-editor-background);font-family:var(--vscode-font-family);font-size:var(--vscode-font-size)}button{color:var(--vscode-button-foreground);background:var(--vscode-button-background);border:1px solid transparent;padding:6px 8px;border-radius:5px;cursor:pointer}button.secondary{color:var(--vscode-button-secondaryForeground);background:var(--vscode-button-secondaryBackground)}button:disabled{opacity:.5;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--vscode-focusBorder)}input,select{color:var(--vscode-input-foreground);background:var(--vscode-input-background);border:1px solid var(--vscode-input-border);padding:4px}.links{display:flex;gap:6px;flex-wrap:wrap}.badge{color:var(--vscode-badge-foreground);background:var(--vscode-badge-background);padding:2px 5px;border-radius:4px}.subtitle,.overview-help{color:var(--vscode-descriptionForeground)}summary{font-weight:600;cursor:pointer}${todoStyles}</style></head><body>${html}<script nonce="${nonce}">const vscode=acquireVsCodeApi();${todoScript}</script></body></html>`;
}
