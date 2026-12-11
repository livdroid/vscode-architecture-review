<p align="center">
  <img src="icon.png" alt="" width="80" height="80">
</p>

# Architecture Review

Review how files in a folder work together. The extension traces imports, calls and shared rules across subfolders, then groups findings under file relationships, Clean Architecture, Clean Code, SOLID and DRY/KISS.

**[Download the latest VSIX](https://github.com/livdroid/vscode-architecture-review/releases/latest/download/architecture-codex.vsix)**

## Quick start

1. For GitHub Copilot, use VS Code 1.90+ with Copilot enabled and sign in to GitHub. For Codex or Claude Code, use VS Code 1.85+ and sign in to the corresponding CLI on the machine hosting the workspace.
2. Download the VSIX above. In VS Code, run **Extensions: Install from VSIX…** and select the downloaded file.
3. Open a trusted workspace. In the review view, use **Select review provider** to choose Codex, Claude Code or GitHub Copilot.

Right-click a folder in the Explorer and select **Review folder**. Open a finding and click a filename to highlight the cited lines. **Ask a question** starts a chat about that finding. The selected provider receives the included text files. Set `architectureCodex.excludedDirectories` to skip additional directories. Reports stay in memory until you quit VS Code.

Use **Select review model** in the review view toolbar to choose a model for the current provider. Codex and Claude also accept an exact model ID. Copilot lists models available to your VS Code account. Each provider remembers its selection for reviews, fixes and chat. Choose **Provider default** to reset a CLI or Copilot selection. The report displays the model used when the provider reports it.

Choose **Switch provider** inside an open chat or **Select review provider** in the review view. The next request uses the new provider. In a chat, it receives the finding and conversation so far. A reply already in progress finishes with its original provider unless you choose **Cancel reply**.

## Example review

Review the [checkout example](examples/checkout/demo.mjs) by selecting its parent `examples/checkout` folder. Its four JavaScript modules contain 100 lines in total. Running `node examples/checkout/demo.mjs` prints the preview and receipt totals and writes `orders.jsonl` in the current directory.

**One cart, two prices.** At exactly 5,000 cents, the screen shows 50.00 while checkout charges 45.00. The preview uses `>` and the domain uses `>=` for the same membership discount. The finding links both rules.

![The DRY and KISS card links the two discount calculations to the example cart.](docs/screenshots/simplicity.png)

<details>
<summary>The domain imports its own screen</summary>

The screen imports checkout, and checkout imports the screen to display its result. Returning the receipt to the caller breaks the cycle.

![File relationships card showing both ends of the import cycle.](docs/screenshots/relations.png)

</details>

<details>
<summary>Receipt storage is fixed inside checkout</summary>

Checkout imports a file-backed writer directly. The suggested change lets callers supply the receipt writer or handle persistence themselves.

![Clean Architecture finding with links to the checkout dependency and storage implementation.](docs/screenshots/architecture.png)

</details>

## Token usage

Across three initial Codex reviews of the same four-file checkout folder (100 lines total), the mean was **15,143 tokens per review**. The CLI reported an average of 14,351 input tokens (including 0 cached) and 792 output tokens. These measurements cover the initial review only. Model, cache reuse and findings affect usage. This folder fit in one request. Larger folders can require multiple batches and additional requests to compare evidence across them. Usage with Claude Code and GitHub Copilot has not been measured.

## Development

To build the VSIX from source, run `npm run package` (Python 3 required). Press **F5** to launch the extension in a development window. Run `npm test` with Node.js 18+ to run its tests.

Every push to the `release` branch runs the tests and publishes the same VSIX to GitHub Releases and the VS Code Marketplace. The package uses the major and minor version from `package.json` and the workflow run number as its patch version. Marketplace Trusted Publishing authorizes `release.yml` for this repository under the `livdroid` publisher.
