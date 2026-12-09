const vscode = require('vscode')
const { createHash } = require('node:crypto')

function digest(text) {
  return createHash('sha256').update(text.replace(/\r\n?/g, '\n'), 'utf16le').digest('hex')
}

function decode(bytes) {
  const utf16 = bytes[0] === 255 && bytes[1] === 254 ? 'utf-16le' :
    bytes[0] === 254 && bytes[1] === 255 ? 'utf-16be' : undefined
  try {
    const text = new TextDecoder(utf16 || 'utf-8', { fatal: true }).decode(bytes)
    if (!text.includes('\0')) return text
  } catch { /* Binary data or unsupported encoding. */ }
}

async function collect(folder, excluded, signal) {
  const { workspace, Uri, FileType } = vscode
  const files = [], skipped = []
  const open = new Map(workspace.textDocuments.map(doc => [doc.uri.toString(), doc]))
  async function visit(uri, prefix) {
    signal.throwIfAborted()
    let entries
    try { entries = await workspace.fs.readDirectory(uri) }
    catch (error) {
      if (!prefix) throw error
      skipped.push(prefix + ' — lecture impossible')
      return
    }
    for (const [name, type] of entries.sort(([a],[b]) => a.localeCompare(b))) {
      signal.throwIfAborted()
      const path = prefix + name
      const child = Uri.joinPath(uri, name)
      if (type & FileType.SymbolicLink) { skipped.push(path + ' — lien symbolique'); continue }
      if (name === '.git' || ((type & FileType.Directory) && excluded.has(name))) {
        skipped.push(path + ' — répertoire exclu')
        continue
      }
      if (type & FileType.Directory) { await visit(child, path + '/'); continue }
      if (!(type & FileType.File)) { skipped.push(path + ' — type inconnu'); continue }
      if (/^(\.env($|\.)|id_(rsa|ed25519)$)|\.(p12|pfx|key|pem)$/i.test(name)) {
        skipped.push(path + ' — fichier de configuration sensible')
        continue
      }
      let text
      try { text = open.get(child.toString())?.getText() ?? decode(await workspace.fs.readFile(child)) }
      catch { skipped.push(path + ' — lecture impossible'); continue }
      if (text === undefined) { skipped.push(path + ' — binaire ou encodage non reconnu'); continue }
      files.push({ id: files.length, path, uri: child, text, digest: digest(text) })
    }
  }
  await visit(folder, '')
  return { files, skipped }
}
module.exports = { collect, digest }
