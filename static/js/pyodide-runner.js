/* ─────────────────────────────────────────────
   Pyodide loader — shared by all chapters.
   Loads Pyodide lazily on first run, caches it,
   and exposes window.runPython(code, outputEl).
   ───────────────────────────────────────────── */

(function () {
    let pyodidePromise = null;
    let pyodideReady = false;

    // Update all status indicators on the page
    function setStatus(state, text) {
        document.querySelectorAll('.pyodide-loading').forEach(el => {
            el.classList.toggle('ready', state === 'ready');
            el.textContent = text;
        });
    }

    // Load Pyodide script tag on demand
    function loadPyodideScript() {
        return new Promise((resolve, reject) => {
            if (window.loadPyodide) return resolve();
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    // Initialize Pyodide (idempotent — only loads once)
    async function initPyodide() {
        if (pyodidePromise) return pyodidePromise;

        pyodidePromise = (async () => {
            setStatus('loading', 'Loading Python runtime…');
            await loadPyodideScript();

            setStatus('loading', 'Initializing Python…');
            const pyodide = await window.loadPyodide({
                indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/',
            });

            setStatus('loading', 'Loading NumPy…');
            await pyodide.loadPackage(['numpy']);

            pyodideReady = true;
            setStatus('ready', 'Python ready');
            return pyodide;
        })();

        return pyodidePromise;
    }

    // Run Python code and write result/stdout into outputEl
    async function runPython(code, outputEl) {
        outputEl.classList.remove('error');
        outputEl.textContent = 'Loading Python...';

        try {
            const pyodide = await initPyodide();

            // Capture stdout
            pyodide.runPython(`
import sys
from io import StringIO
sys.stdout = StringIO()
sys.stderr = StringIO()
            `);

            let result;
            try {
                result = await pyodide.runPythonAsync(code);
            } catch (e) {
                outputEl.classList.add('error');
                outputEl.textContent = e.message;
                return;
            }

            const stdout = pyodide.runPython('sys.stdout.getvalue()');
            const stderr = pyodide.runPython('sys.stderr.getvalue()');

            let out = stdout;
            if (stderr) out += (out ? '\n' : '') + stderr;
            if (result !== undefined && result !== null) {
                const r = String(result);
                if (r !== 'undefined' && r !== 'None') {
                    if (!out.endsWith(r)) out += (out ? '\n' : '') + r;
                }
            }

            outputEl.textContent = out || '(no output)';
        } catch (err) {
            outputEl.classList.add('error');
            outputEl.textContent = 'Error: ' + err.message;
        }
    }

    // Start loading Pyodide in background after a short delay,
    // so the user doesn't have to wait on first "Run" click.
    function warmStart() {
        setTimeout(() => {
            if (!pyodidePromise) initPyodide().catch(() => {});
        }, 1500);
    }

    // Hook up "Run" buttons on the page to their editable code
    function wireRunnableBlocks() {
        document.querySelectorAll('[data-runnable]').forEach(block => {
            const editor = block.querySelector('.code-editable');
            const output = block.querySelector('.code-output');
            const runBtn = block.querySelector('[data-action="run"]');
            const resetBtn = block.querySelector('[data-action="reset"]');
            const originalCode = editor.textContent;

            runBtn.addEventListener('click', async () => {
                runBtn.disabled = true;
                runBtn.textContent = 'Running…';
                await runPython(editor.textContent, output);
                runBtn.disabled = false;
                runBtn.textContent = 'Run ▶';
            });

            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    editor.textContent = originalCode;
                    output.textContent = '';
                });
            }

            // Handle Tab key in the editor
            editor.addEventListener('keydown', (e) => {
                if (e.key === 'Tab') {
                    e.preventDefault();
                    const sel = window.getSelection();
                    const range = sel.getRangeAt(0);
                    const tab = document.createTextNode('    ');
                    range.insertNode(tab);
                    range.setStartAfter(tab);
                    range.setEndAfter(tab);
                    sel.removeAllRanges();
                    sel.addRange(range);
                }
            });

            // Ctrl/Cmd+Enter to run
            editor.addEventListener('keydown', (e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    runBtn.click();
                }
            });
        });

        // Copy buttons
        document.querySelectorAll('[data-action="copy"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const block = btn.closest('.code-block');
                const code = block.querySelector('pre, .code-editable').textContent;
                navigator.clipboard.writeText(code).then(() => {
                    const old = btn.textContent;
                    btn.textContent = 'Copied ✓';
                    setTimeout(() => { btn.textContent = old; }, 1400);
                });
            });
        });
    }

    // Expose a lightweight hook for widgets that want to run Python too
    window.LLMChampion = {
        runPython,
        initPyodide,
        isReady: () => pyodideReady,
    };

    document.addEventListener('DOMContentLoaded', () => {
        wireRunnableBlocks();
        // Warm-start only if the page has any runnable blocks
        if (document.querySelector('[data-runnable]')) warmStart();
    });
})();
