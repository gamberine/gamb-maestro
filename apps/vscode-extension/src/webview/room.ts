import type {RoomPhase} from '@gamb-maestro/core';

export interface RoomProviderOption {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
}

export const roomPhaseLabels: Record<RoomPhase, string> = {
  brief: 'Abertura', proposal: 'Proposta', review: 'Revisão', decision: 'Decisão',
};

export function renderRoomHtml(options: readonly RoomProviderOption[], nonce: string, objectiveLimit: number, canDetach = false): string {
  // Options and nonce are controlled by the extension host.
  const fields = options.map((option) => '<div class="participant"><label class="participant-name">'
    + (option.id === 'codex'
      ? '<strong>Codex</strong><span class="leader">Líder técnico</span>'
      : '<input type="checkbox" data-peer value="' + option.id + '"><strong>' + option.label + '</strong>')
    + '</label><p>' + option.detail + '</p><label class="model" for="model-' + option.id + '">ID do modelo</label>'
    + '<input id="model-' + option.id + '" type="text" maxlength="120" autocomplete="off" '
    + 'spellcheck="false" ' + (option.id === 'codex' ? 'required' : 'disabled') + '></div>').join('');

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<title>Sala de Conversa | Gamb Maestro</title>
<style nonce="${nonce}">
  :root {
    color-scheme: light dark;
    --surface: var(--vscode-editor-background, #141922);
    --panel: var(--vscode-sideBar-background, #1a202b);
    --text: var(--vscode-editor-foreground, #e8edf5);
    --muted: var(--vscode-descriptionForeground, #a8b2c2);
    --border: var(--vscode-widget-border, #3d4959);
    --accent: var(--vscode-textLink-foreground, #83d5e4);
    --focus: var(--vscode-focusBorder, #83d5e4);
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  html, body { height: 100%; }
  body { display: flex; flex-direction: column; overflow: hidden; margin: 0; color: var(--text); background: var(--surface); font: 14px/1.55 var(--vscode-font-family, system-ui, sans-serif); }
  .room-nav { flex: 0 0 auto; background: var(--surface); border-bottom: 1px solid var(--border); z-index: 2; }
  .room-nav > div { max-width: 1350px; margin-inline: auto; padding: 8px clamp(16px, 4vw, 48px); }
  .room-scroll { flex: 1; min-height: 0; overflow: auto; }
  main { max-width: 1350px; margin-inline: auto; padding: clamp(16px, 4vw, 48px); }
  .room-nav > div { display:flex; gap:8px; flex-wrap:wrap; }
  #back-dashboard { display: inline-flex; align-items: center; gap: 8px; }
  #back-dashboard svg { width: 16px; height: 16px; flex-shrink: 0; }

  h1, h2, p { margin: 0; }
  h1 { font-size: clamp(25px, 4vw, 38px); font-weight: 650; letter-spacing: -.035em; }
  h2 { font-size: 16px; }
  p { color: var(--muted); }
  .brand { color: var(--accent); font-size: 13px; font-weight: 650; }
  .intro { margin-block: 8px 24px; }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(220px, 290px); gap: 20px; align-items: start; }
  .conversation, .participants { border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
  .conversation { min-width: 0; }
  .panel-head, .participants { padding: 16px; background: var(--panel); }
  .panel-head { border-bottom: 1px solid var(--border); }
  .composer { padding: 16px; border-top: 1px solid var(--border); display: grid; gap: 8px; }
  .composer label { font-weight: 650; }
  textarea, input[type=text] { width: 100%; padding: 8px; font: inherit; border: 1px solid var(--border); border-radius: 6px; background: var(--vscode-input-background, var(--surface)); color: var(--vscode-input-foreground, var(--text)); }
  textarea { min-height: 92px; resize: vertical; }
  .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
  button { border: 1px solid var(--border); border-radius: 8px; padding: 6px 12px; min-height: 34px; font: inherit; cursor: pointer; color: var(--text); background: var(--surface); }
  button.primary { border-color: transparent; color: var(--vscode-button-foreground, #111923); background: var(--vscode-button-background, #83d5e4); }
  button.primary:hover:enabled { background: var(--vscode-button-hoverBackground, #b7e8f0); }
  button:disabled { cursor: default; opacity: .6; }
  :focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .participant { display: grid; gap: 5px; border-top: 1px solid var(--border); padding-block: 12px; }
  .participant:first-of-type { margin-top: 10px; }
  .participant-name { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .participant p, .model, .leader, .meta, #status { color: var(--muted); font-size: 12px; }
  .leader { color: var(--accent); margin-left: auto; }
  .empty { padding: 22px 16px; }
  ol { margin: 0; padding: 0; list-style: none; }
  .turn { padding: 16px; border-bottom: 1px solid var(--border); }
  .turn:last-child { border-bottom: 0; }
  .turn.decision { border-left: 3px solid var(--accent); background: var(--panel); }
  .turn p { white-space: pre-wrap; overflow-wrap: anywhere; color: var(--text); margin-top: 8px; }
  .turn .meta { color: var(--muted); }
  @media(max-width: 720px) { .layout { grid-template-columns: minmax(0, 1fr); } .participants { grid-row: 1; } }
</style>
</head>
<body>
<nav class="room-nav" aria-label="Navegação da Sala de Conversa"><div><button type="button" id="back-dashboard" title="Voltar ao Painel Gamb Maestro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>Voltar ao painel</button>${canDetach ? '<button type="button" id="detach-room">Destacar visão</button>' : ''}</div></nav>
<div class="room-scroll">
<main>
  <header>
    <p class="brand">Gamb Maestro</p>
    <h1>Sala de Conversa</h1>
    <p class="intro">Discuta uma tarefa com os colaboradores e acompanhe a decisão técnica do Codex.</p>
  </header>
  <form class="layout" id="room-form">
    <section class="conversation" aria-labelledby="conversation-title">
      <header class="panel-head"><h2 id="conversation-title">Conversa</h2><p id="status" role="status">Aguardando início.</p></header>
      <div role="log" aria-label="Mensagens da sala">
        <p class="empty" id="empty">Selecione os participantes e descreva a tarefa.</p>
        <ol id="turns"></ol>
      </div>
      <div class="composer">
        <label for="objective">O que a equipe precisa decidir?</label>
        <textarea id="objective" maxlength="${objectiveLimit}" required></textarea>
        <div class="actions">
          <button type="button" id="report" hidden>Abrir ata</button>
          <button type="button" id="stop" hidden>Interromper</button>
          <button type="submit" class="primary" id="start">Iniciar conversa</button>
        </div>
      </div>
    </section>
    <section class="participants" aria-labelledby="participants-title">
      <h2 id="participants-title">Participantes</h2>
      ${fields}
      <button type="button" id="configure">Configurar credenciais</button>
    </section>
  </form>
</main>
</div>
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();

  const form = document.getElementById('room-form');
  const objective = document.getElementById('objective');
  const status = document.getElementById('status');
  const start = document.getElementById('start');
  const stop = document.getElementById('stop');
  const report = document.getElementById('report');
  const configure = document.getElementById('configure');
  const peers = Array.from(document.querySelectorAll('[data-peer]'));
  const turns = document.getElementById('turns');
  const empty = document.getElementById('empty');
  const modelField = id => document.getElementById('model-' + id);

  function setBusy(busy) {
    objective.disabled = busy;
    configure.disabled = busy;
    modelField('codex').disabled = busy;
    start.disabled = busy;
    stop.hidden = !busy;
    for (const box of peers) {
      box.disabled = busy;
      modelField(box.value).disabled = busy || !box.checked;
      modelField(box.value).required = box.checked;
    }
  }

  function draft() { return {objective:objective.value, models:Object.fromEntries(['codex',...peers.map(box=>box.value)].map(id=>[id,modelField(id).value])), selected:peers.filter(box=>box.checked).map(box=>box.value)}; }
  function saveDraft() { vscode.postMessage({type:'room-draft',draft:draft()}); }
  document.getElementById('back-dashboard').addEventListener('click', () => vscode.postMessage({type:'room-back-dashboard',draft:draft()}));
  document.getElementById('detach-room')?.addEventListener('click', () => vscode.postMessage({type:'detach-room',draft:draft()}));
  form.addEventListener('input',saveDraft);
  for (const box of peers) box.addEventListener('change', () => {setBusy(false);saveDraft()});
  configure.addEventListener('click', () => vscode.postMessage({type: 'room-configure'}));
  report.addEventListener('click', () => vscode.postMessage({type: 'room-report'}));
  stop.addEventListener('click', () => vscode.postMessage({type: 'room-stop'}));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const selected = peers.filter(box => box.checked).map(box => box.value);
    if (!selected.length) {
      status.textContent = 'Selecione pelo menos um colaborador.';
      peers[0]?.focus();
      return;
    }
    const participants = ['codex', ...selected].map(id => ({id, model: modelField(id).value}));
    setBusy(true);
    status.textContent = 'Aguardando confirmação.';
    vscode.postMessage({type: 'room-start', objective: objective.value, participants, draft:draft()});
  });

  function renderMessage(data) {
    if (data.type === 'restore') {
      objective.value = data.draft.objective;
      for (const id of ['codex',...peers.map(box=>box.value)]) modelField(id).value=data.draft.models[id]||'';
      for (const box of peers) box.checked=data.draft.selected.includes(box.value);
      turns.replaceChildren();empty.hidden=data.turns.length>0;
      for (const turn of data.turns) renderMessage(turn);
      status.textContent=data.message;report.hidden=!data.hasReport;setBusy(data.busy);
    } else if (data.type === 'status') {
      status.textContent = data.message;
      report.hidden = !data.hasReport;
      setBusy(data.busy);
      if (!data.busy) start.focus();
    } else if (data.type === 'reset') {
      turns.replaceChildren();
      empty.hidden = true;
    } else if (data.type === 'turn') {
      const item = document.createElement('li');
      item.className = 'turn';
      if (data.decision) item.classList.add('decision');
      const heading = document.createElement('h2');
      heading.textContent = data.label;
      const meta = document.createElement('p');
      meta.className = 'meta';
      meta.textContent = data.meta;
      const message = document.createElement('p');
      message.textContent = data.text;
      item.append(heading);
      if (data.meta) item.append(meta);
      item.append(message);
      turns.append(item);
    }
  }
  window.addEventListener('message', ({data}) => renderMessage(data));
  vscode.postMessage({type:'room-ready'});
</script>
</body></html>`;
}
