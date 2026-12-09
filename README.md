# Folder architecture review for VS Code

Right-click a folder in the Explorer and select **Review folder**. The command palette offers the same action. Refresh repeats the last review. The report covers relationships between files, Clean Architecture, Clean Code, SOLID, and DRY/KISS. Each card explains a problem, suggests a change and links to the relevant lines. A relationship finding links at least two files. After changing a file, run the review again to follow updated locations.

The recursive scan reads UTF-8 and BOM-marked UTF-16 text, including unsaved edits in open documents. The panel reports skipped items such as symlinks, binary or unreadable files, Git metadata, common private-key and environment filenames, and excluded dependency or build directories. Set `architectureCodex.excludedDirectories` to choose which directory names to skip.

The selected provider receives the text of included files. Large folders are split into batches. The extension preserves findings from each batch and compares the extracted evidence across batches. Cross-file findings therefore depend on the references retained during the initial review. You can cancel from the progress notification.

**Session reviews** opens earlier folder reports in the current workspace. The last reviewed folder is restored when the window reloads.

## Installation and development

1. Install VS Code 1.85 or newer on the desktop and use a trusted workspace. Install and sign in to Codex CLI or Claude Code on the machine hosting the workspace.
2. From this repository, run `npm run package` (Python 3 required). In VS Code, choose **Extensions: Install from VSIX…** and select the generated `architecture-codex-0.5.0.vsix`.
3. If VS Code cannot find Codex, set `architectureCodex.executable` to its absolute path. On Windows, point it to `codex.exe` if your launcher is a batch file.

Press **F5** in this repository to start an Extension Development Host. Run `npm test` with Node.js 18 or newer to execute the test suite.

## Review session

The interface and review answers are in English. **Ask a question** opens a chat with the selected provider about the selected finding and keeps follow-up questions in context until you close the chat tab. The last report for each folder stays in memory across tab closures and window reloads. Quitting VS Code clears the reports.

Use **Select review provider** in the view toolbar or command palette to choose **Codex** (default) or **Claude Code** for this extension. You can also change `architectureCodex.provider` in Settings. Set `architectureCodex.claudeExecutable` if Claude Code is outside PATH. Start `claude` in a terminal and use `/login` if prompted.

The selected CLI receives the review source. Requests run in a temporary directory with structured output. Codex uses a read-only sandbox and Claude Code runs with built-in tools, hooks and session persistence disabled. The extension applies proposed edits through VS Code. Existing reports retain their original provider and model when the selection changes. The model line displays the identifier or identifiers reported by the CLI. If the CLI omits the model, the panel says so. Each new chat uses the selected provider throughout its conversation. [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference)
