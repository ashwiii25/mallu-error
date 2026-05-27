"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
function activate(context) {
    console.log('Mallu Error extension is now active!');
    // Track last shown counts per document to avoid spamming memes
    const lastCounts = new Map();
    // Throttle showing memes per document (ms)
    const lastShown = new Map();
    const MIN_INTERVAL_MS = 30 * 1000; // 30 seconds
    const exceptionKeywords = [
        'ioexception',
        'filenotfoundexception',
        'sqlexception',
        'classnotfoundexception',
        'arithmeticexception',
        'nullpointerexception',
        'arrayindexoutofboundsexception',
        'numberformatexception',
        'zerodivisionexception',
        'illegalargumentexception',
        'outofmemoryerror',
        'stackoverflowerror',
        'virtualmachineerror',
        'unhandled exception',
        'exception',
        'runtime error',
        'stack trace',
        'traceback',
        'fatal error'
    ];
    function isExceptionDiagnostic(diagnostic) {
        const text = `${diagnostic.message} ${diagnostic.source ?? ''}`.toLowerCase();
        return exceptionKeywords.some(keyword => text.includes(keyword));
    }
    async function collectImageUris(folderUri) {
        const entries = await vscode.workspace.fs.readDirectory(folderUri);
        const images = [];
        for (const [name, type] of entries) {
            const childUri = vscode.Uri.joinPath(folderUri, name);
            if (type === vscode.FileType.Directory) {
                images.push(...await collectImageUris(childUri));
                continue;
            }
            const lower = name.toLowerCase();
            if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.gif') || lower.endsWith('.webp')) {
                images.push(childUri);
            }
        }
        return images;
    }
    async function showMeme(reason) {
        try {
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0]?.uri;
            let images = [];
            if (workspaceFolder) {
                try {
                    images = await collectImageUris(vscode.Uri.joinPath(workspaceFolder, 'media'));
                }
                catch {
                    images = [];
                }
            }
            if (images.length === 0) {
                try {
                    images = await collectImageUris(vscode.Uri.joinPath(context.extensionUri, 'media'));
                }
                catch {
                    images = [];
                }
            }
            if (images.length === 0) {
                vscode.window.showWarningMessage('No memes found in workspace/media or bundled extension media folder.');
                return;
            }
            const chosen = images[Math.floor(Math.random() * images.length)];
            const panel = vscode.window.createWebviewPanel('memeViewer', 'Meme Alert', { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, {
                enableScripts: false,
                retainContextWhenHidden: false,
                localResourceRoots: [
                    context.extensionUri,
                    ...(vscode.workspace.workspaceFolders?.map(folder => folder.uri) ?? [])
                ]
            });
            const webviewUri = panel.webview.asWebviewUri(chosen);
            panel.webview.html = `<!doctype html>
<html>
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width,initial-scale=1" />
		<style>
			:root { color-scheme: dark; }
			body {
				margin: 0;
				font-family: Segoe UI, Arial, sans-serif;
				background: rgba(20, 20, 20, 0.96);
				display: flex;
				justify-content: center;
				align-items: center;
				height: 100vh;
				overflow: hidden;
			}
			.toast {
				max-width: 360px;
				padding: 12px;
				border-radius: 12px;
				background: #1f1f1f;
				box-shadow: 0 8px 30px rgba(0,0,0,.45);
				border: 1px solid rgba(255,255,255,.08);
			}
			img {
				display: block;
				width: 100%;
				height: auto;
				max-height: 320px;
				object-fit: contain;
				border-radius: 10px;
			}
			.reason {
				margin-top: 8px;
				font-size: 12px;
				line-height: 1.35;
				color: #d7d7d7;
			}
		</style>
	</head>
	<body>
		<div class="toast">
			<img src="${webviewUri}" alt="meme" />
			<div class="reason">${reason}</div>
		</div>
	</body>
</html>`;
        }
        catch (err) {
            console.error('Error showing meme', err);
        }
    }
    // Initialize counts for currently open documents so we don't pop immediately on activation
    for (const doc of vscode.workspace.textDocuments) {
        const diagnostics = vscode.languages.getDiagnostics(doc.uri);
        const errors = diagnostics.filter(d => d.severity === vscode.DiagnosticSeverity.Error).length;
        const warnings = diagnostics.filter(d => d.severity === vscode.DiagnosticSeverity.Warning).length;
        const exceptions = diagnostics.filter(isExceptionDiagnostic).length;
        lastCounts.set(doc.uri.toString(), { errors, warnings, exceptions });
    }
    // Show meme when diagnostics change (syntax errors -> Error severity)
    const diagsListener = vscode.languages.onDidChangeDiagnostics(async (e) => {
        for (const uri of e.uris) {
            const diagnostics = vscode.languages.getDiagnostics(uri);
            const errors = diagnostics.filter(d => d.severity === vscode.DiagnosticSeverity.Error).length;
            const warnings = diagnostics.filter(d => d.severity === vscode.DiagnosticSeverity.Warning).length;
            const exceptions = diagnostics.filter(isExceptionDiagnostic).length;
            const key = uri.toString();
            const prev = lastCounts.get(key) ?? { errors: 0, warnings: 0, exceptions: 0 };
            const now = Date.now();
            const last = lastShown.get(key) ?? 0;
            // If new syntax errors or exception-like diagnostics appeared, show a meme (throttled per document)
            if ((errors > prev.errors || exceptions > prev.exceptions) && now - last >= MIN_INTERVAL_MS) {
                lastCounts.set(key, { errors, warnings, exceptions });
                lastShown.set(key, now);
                await showMeme(exceptions > prev.exceptions ? 'Unhandled exception detected' : 'Syntax error detected');
            }
            // If warnings increased, treat them as potential logical issues and show a meme (throttled)
            else if (warnings > prev.warnings && now - last >= MIN_INTERVAL_MS) {
                lastCounts.set(key, { errors, warnings, exceptions });
                lastShown.set(key, now);
                await showMeme('Possible logical issue (warning) detected');
            }
            else {
                // update counts without showing
                lastCounts.set(key, { errors, warnings, exceptions });
            }
        }
    });
    context.subscriptions.push(diagsListener);
    // Basic status command
    const hello = vscode.commands.registerCommand('mallu-error.helloWorld', () => {
        vscode.window.showInformationMessage('Mallu Error is active.');
    });
    // Manual command to show a random meme
    const showCmd = vscode.commands.registerCommand('mallu-error.showRandomMeme', async () => {
        await showMeme('Manual meme (you asked for it)');
    });
    context.subscriptions.push(hello, showCmd);
}
function deactivate() { }
//# sourceMappingURL=extension.js.map