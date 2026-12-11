const { chatButton } = require('./chat')
const { randomBytes } = require('node:crypto')
const { topics } = require('./review')
const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])

function render(state) {
  const nonce = randomBytes(18).toString('base64')
  let content = ''
  if (state.report) {
    const { findings, evaluable } = state.report
    if (state.report.engine) content += '<p>' + escape(state.report.engine) + '</p>'
    content += '<p>' + state.files.length + ' file(s) reviewed · ' + findings.length + ' finding(s)</p>'
    for (const [key,label] of Object.entries(topics)) {
      const cards = findings.map((f,i) => {
        if (f.topic !== key) return ''
        const links = f.locations.map((loc,j) =>
          '<button class="link" data-f="' + i + '" data-l="' + j + '">' + escape(state.files[loc.file].path) +
          ' · L' + loc.start + (loc.end !== loc.start ? '–' + loc.end : '') + '</button>').join('')
        return '<li><strong>' + escape(f.title) + '</strong><p>' + escape(f.reason) + '</p><p><b>Suggested fix</b><br>' +
          escape(f.suggestion) + '</p>' + links + chatButton(i) + '</li>'
      }).join('')
      const status = cards ? 'issue' : evaluable.includes(key) ? 'ok' : 'unknown'
      const icon = {issue:'✕',ok:'✓',unknown:'?'}[status]
      const detail = cards ? '<ul>' + cards + '</ul>' :
        '<p>' + (status === 'ok' ? 'No issues found in the reviewed code.' : 'More context is needed to assess this topic.') + '</p>' + chatButton()
      content += '<details data-topic="' + key + '"><summary><span class="' + status + '">' + icon + '</span> ' + label + '</summary>' + detail + '</details>'
    }
  }
  if (state.skipped?.length) content += '<details><summary>Skipped items (' + state.skipped.length + ')</summary><p>' +
    state.skipped.map(escape).join('<br>') + '</p></details>'
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'">
  <style nonce="${nonce}">body{font-family:var(--vscode-font-family);color:var(--vscode-foreground);padding:4px 8px;overflow-wrap:anywhere}
  button,summary{font:inherit;cursor:pointer}summary{padding:5px 0}button:focus-visible,summary:focus-visible{outline:1px solid var(--vscode-focusBorder)}
  button{border:0;border-radius:3px;padding:5px 8px;background:var(--vscode-button-secondaryBackground);color:var(--vscode-button-secondaryForeground)}
  ul{padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,22rem),1fr));gap:10px;margin:4px 0 12px}
  li{padding:12px;min-width:0;border:1px solid var(--vscode-contrastBorder,var(--vscode-widget-border,color-mix(in srgb,currentColor 22%,transparent)));border-radius:6px;background:var(--vscode-editorWidget-background)}
  .link{display:block;text-align:left;background:transparent;color:var(--vscode-textLink-foreground);padding:3px 0;overflow-wrap:anywhere}.link:hover{text-decoration:underline}
  .ok{color:var(--vscode-testing-iconPassed)}.issue{color:var(--vscode-testing-iconFailed)}.unknown{color:var(--vscode-descriptionForeground)}
  p{line-height:1.45;margin:6px 0}</style></head>
  <body data-token="${escape(state.token)}"><button id="choose">Choose folder</button> <button id="selectModel">Select review model…</button> <button id="history">Session reviews</button>
  ${state.message ? '<p role="status">' + escape(state.message) + '</p>' : ''}${content}
  <script nonce="${nonce}">const api=acquireVsCodeApi();
  document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if (b.classList.contains('ask')) {
      api.postMessage({action:'chat',token:document.body.dataset.token,topic:b.closest('details').dataset.topic,
        finding:b.hasAttribute('data-index')?Number(b.dataset.index):null});return;
    }
    api.postMessage(['choose','history','selectModel'].includes(b.id)?{action:b.id}:{action:'open',token:document.body.dataset.token, finding:Number(b.dataset.f), location:Number(b.dataset.l)});
  });</script></body></html>`
}
module.exports = { render }
