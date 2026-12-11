const { configuredProvider, registerProviderPicker, providerSummary } = require('./provider')
const vscode = require('vscode')
const { createChats } = require('./chat')
const { sessionCache } = require('./session')
const { randomUUID } = require('node:crypto')
const { basename } = require('node:path').posix
const { collect, digest } = require('./files')
const { review, topics } = require('./review')
const { request } = require('./transport')
const { render } = require('./panel')

function activate(context) {
  const { window, workspace, commands } = vscode
  context.subscriptions.push(registerProviderPicker(vscode, 'architectureCodex'))
  const openChat = createChats(vscode, context, 'architectureCodex')
  const cache = sessionCache(context)
  function cacheWarning(error) {
    window.showWarningMessage('Session cache unavailable. ' + error.message)
  }
  const workspaceKey = JSON.stringify(workspace.workspaceFolders?.map(f => f.uri.toString()) || [])
  const prefix = 'folder:' + workspaceKey + ':'
  const latest = 'latest:' + workspaceKey
  let view, controller, folder
  let state = { token: randomUUID() }
  const highlight = window.createTextEditorDecorationType({ isWholeLine:true, backgroundColor:new vscode.ThemeColor('editor.findMatchHighlightBackground') })
  function refresh() {
    if (!view) return
    view.description = folder ? basename(folder.path) : undefined
    view.webview.html = render(state)
  }
  async function navigate(message) {
    if (message.token !== state.token || !Number.isInteger(message.finding) || !Number.isInteger(message.location)) return
    const location = state.report?.findings[message.finding]?.locations[message.location]
    if (!location) return
    const file = state.files[location.file]
    try {
      const doc = await workspace.openTextDocument(file.uri)
      if (message.token !== state.token) return
      if (digest(doc.getText()) !== file.digest) return window.showWarningMessage('This file changed. Run the folder review again.')
      const editor = await window.showTextDocument(doc)
      if (message.token !== state.token || digest(doc.getText()) !== file.digest) return
      const range = new vscode.Range(doc.lineAt(location.start - 1).range.start, doc.lineAt(location.end - 1).range.end)
      editor.setDecorations(highlight,[range])
      editor.selection = new vscode.Selection(range.start,range.start)
      editor.revealRange(range,vscode.TextEditorRevealType.InCenterIfOutsideViewport)
    } catch (error) { window.showWarningMessage('Passage unavailable. ' + error.message) }
  }
  async function chat(message) {
    const report = state.report
    if (!report || message.token !== state.token) return
    const finding = report.findings[message.finding]
    if (message.finding !== null && (!Number.isInteger(message.finding) || !finding)) return
    const topic = finding?.topic || message.topic
    if (!Object.hasOwn(topics, topic)) return
    const excerpts = []
    try {
      for (const loc of finding?.locations || []) {
        const file = state.files[loc.file]
        const doc = await workspace.openTextDocument(file.uri)
        if (message.token !== state.token) return
        if (digest(doc.getText()) !== file.digest) {
          window.showWarningMessage('The file ' + file.path + ' changed. Run the folder review again.')
          return
        }
        excerpts.push({ file: file.path, start: loc.start, end: loc.end, code: doc.getText(new vscode.Range(
          doc.lineAt(loc.start - 1).range.start, doc.lineAt(loc.end - 1).range.end)) })
      }
      const title = finding?.title || topics[topic]
      const description = finding ? [finding.reason, finding.suggestion].join('\n') :
        (report.evaluable.includes(topic) ? 'No issues found in the reviewed code.' : 'More context is needed to assess this topic.')
      openChat([state.token, topic, message.finding].join('/'), title, description,
        { folder: folder.path, topic: topics[topic], title, description, excerpts }, folder)
    } catch (error) { window.showWarningMessage('Chat unavailable. ' + error.message) }
  }
  async function restore(uri, expectedState) {
    if (!uri || state !== expectedState) return
    const saved = await cache('get', prefix + uri)
    if (!saved || state !== expectedState) return
    controller?.abort()
    controller = undefined
    folder = vscode.Uri.parse(uri)
    state = { ...saved, files: saved.files.map(f => ({ ...f, uri: vscode.Uri.parse(f.uri) })), token: randomUUID() }
    refresh()
  }
  async function history() {
    try {
      const keys = await cache('keys')
      const folders = keys.filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length))
      if (!folders.length) return window.showInformationMessage('No folders reviewed in this session.')
      const picked = await window.showQuickPick(folders.map(uri => ({ label: vscode.Uri.parse(uri).fsPath, uri })), {
        placeHolder: 'Open a folder review from this session'
      })
      if (picked) await restore(picked.uri, state)
    } catch (error) { cacheWarning(error) }
  }
  const initial = state
  cache('get', latest).then(uri => restore(uri, initial)).catch(cacheWarning)
  async function run(uri) {
    if (!uri) {
      const selected = await window.showOpenDialog({canSelectFiles:false,canSelectFolders:true,canSelectMany:false,openLabel:'Review folder'})
      if (!selected?.length) return
      uri = selected[0]
    }
    controller?.abort()
    const active = new AbortController()
    controller = active
    folder = uri
    const current = {token:randomUUID(),message:'Scanning files…'}
    state = current
    refresh()
    try {
      await commands.executeCommand('architectureCodex.results.focus')
      await window.withProgress({location:vscode.ProgressLocation.Notification,title:'Architecture · ' + basename(uri.path),cancellable:true},async (progress,token) => {
        const cancel = token.onCancellationRequested(() => active.abort())
        try {
          const config = workspace.getConfiguration('architectureCodex',uri)
          const {files,skipped} = await collect(uri,new Set(config.get('excludedDirectories')),active.signal)
          active.signal.throwIfAborted()
          current.skipped = skipped
          if (!files.length) {current.message='No text files to review.';return}
          current.message = 'Reviewing ' + files.length + ' file(s)…'
          refresh()
          const provider = configuredProvider(config)
          const ask = (schema,prompt) => request(provider,schema,prompt,active.signal)
          const report = await review(files,ask,message=>progress.report({message}),active.signal)
          active.signal.throwIfAborted()
          current.files = files.map(({uri,path,digest})=>({uri,path,digest}))
          report.engine = providerSummary(provider)
          current.report = report
          current.message = undefined
          const saved = { report, skipped, files: current.files.map(f => ({ ...f, uri: f.uri.toString() })) }
          try {
            await cache('set', prefix + uri.toString(), saved)
            if (state === current) await cache('set', latest, uri.toString())
          } catch (error) { cacheWarning(error) }
        } finally {cancel.dispose()}
      })
    } catch(error) {
      current.message = active.signal.aborted ? 'Review canceled.' : 'Review failed. ' + error.message
    } finally {if (state === current) {controller=undefined;refresh()}}
  }
  context.subscriptions.push(highlight, commands.registerCommand('architectureCodex.analyzeFolder',run),
    commands.registerCommand('architectureCodex.rerun',()=>run(folder)),
    window.registerWebviewViewProvider('architectureCodex.results',{
      resolveWebviewView(resolved) {
        view=resolved
        view.webview.options={enableScripts:true,localResourceRoots:[]}
        const listener=view.webview.onDidReceiveMessage(m=>{
          if(m?.action==='selectModel') return commands.executeCommand('architectureCodex.selectModel')
          if(m?.action==='history') return history()
          if(m?.action==='chat') return chat(m)
          if(m?.action==='choose') return run()
          if(m?.action==='open') return navigate(m)
        })
        view.onDidDispose(()=>{listener.dispose();if(view===resolved)view=undefined})
        refresh()
      }
    },{webviewOptions:{retainContextWhenHidden:true}}),
    workspace.onDidChangeTextDocument(e=>{if(e.contentChanges.length) for(const editor of window.visibleTextEditors) if(editor.document===e.document) editor.setDecorations(highlight,[])}),
    {dispose(){controller?.abort()}})
}
module.exports = { activate }
