const esc=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]??c));
export function renderManualHtml(markdown:string,nonce:string,detached=false):string {
  const lines=markdown.slice(0,100000).split(/\r?\n/);
  const body=lines.map(line=>{
    const heading=/^(#{1,4})\s+(.+)$/.exec(line);
    if(heading){const level=heading[1]!.length;return '<h'+level+'>'+esc(heading[2]!)+'</h'+level+'>';}
    if(/^[-*] /.test(line))return '<p class="bullet">• '+esc(line.slice(2))+'</p>';
    if(!line.trim())return '';
    return '<p>'+esc(line)+'</p>';
  }).join('');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'"><style nonce="${nonce}">body{padding:20px;font-family:var(--vscode-font-family);color:var(--vscode-foreground);background:var(--vscode-editor-background)}nav{position:sticky;top:0;background:var(--vscode-editor-background);display:flex;gap:8px;flex-wrap:wrap;padding:8px 0}main{max-width:850px;margin:auto;line-height:1.65}button{background:var(--vscode-button-secondaryBackground);color:var(--vscode-button-secondaryForeground);border:0;border-radius:4px;padding:8px 12px;cursor:pointer}button:focus-visible{outline:2px solid var(--vscode-focusBorder)}p{overflow-wrap:anywhere}.bullet{padding-left:16px}</style></head><body><nav><button id="back" type="button">Voltar ao painel</button>${detached?'':'<button id="detach" type="button" aria-label="Destacar visao" title="Destacar visao">Destacar visao</button>'}<button id="github" type="button">Manual no GitHub</button></nav><main>${body}</main><script nonce="${nonce}">const vscode=acquireVsCodeApi();for(const id of ['back','detach','github']){const b=document.getElementById(id);if(b)b.onclick=()=>vscode.postMessage({type:'manual-'+id})}</script></body></html>`;
}
