# Folder architecture review for VS Code

Right-click a folder in the Explorer and select **Analyser un dossier avec Codex**. The command palette offers the same action. Refresh repeats the last review. The report covers relationships between files, Clean Architecture, Clean Code, SOLID, and DRY/KISS. Each card explains a problem, suggests a change and links to the relevant lines. A relationship finding links at least two files. After changing a file, run the review again to follow updated locations.

The recursive scan reads UTF-8 and BOM-marked UTF-16 text, including unsaved edits in open documents. The panel reports skipped items such as symlinks, binary or unreadable files, Git metadata, common private-key and environment filenames, and excluded dependency or build directories. Set `architectureCodex.excludedDirectories` to choose which directory names to skip.

Codex receives the text of included files. Large folders are split into batches. The extension preserves findings from each batch and compares the extracted evidence across batches. Cross-file findings therefore depend on the references retained during the initial review. You can cancel from the progress notification.

**Analyses de la session** opens earlier folder reports in the current workspace. The last reviewed folder is restored when the window reloads.

## Installation and development

1. Install VS Code 1.85 or newer on the desktop and use a trusted workspace. Install Codex CLI on the machine hosting the workspace, then authenticate with `codex login`.
2. From this repository, run `npm run package` (Python 3 required). In VS Code, choose **Extensions: Install from VSIX…** and select the generated `architecture-codex-0.3.1.vsix`.
3. If VS Code cannot find Codex, set `architectureCodex.executable` to its absolute path. On Windows, point it to `codex.exe` if your launcher is a batch file.

Press **F5** in this repository to start an Extension Development Host. Run `npm test` with Node.js 18 or newer to execute the test suite.

## Review session

The interface and review answers are in French. **Poser une question** opens a chat about the selected finding and keeps follow-up questions in context until you close the chat tab. The last report for each folder stays in memory across tab closures and window reloads. Quitting VS Code clears the reports.

Codex CLI receives the source being reviewed and uses your signed-in account. The extension requests structured output in an ephemeral, read-only CLI session. It sets neither a model nor a reasoning effort and invokes the CLI with `--ignore-user-config`. The CLI version determines its defaults.
