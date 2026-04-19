"""
LLM Champion v2 — interactive learning hub with live visualizers
and runnable Python (via Pyodide, in-browser NumPy).

Run:
    pip install -r requirements.txt
    python app.py

Then open http://localhost:5000
"""

from flask import Flask, render_template, abort

app = Flask(__name__)

CHAPTERS = [
    {
        "slug": "tokenization", "num": "01",
        "title": "Tokenization & Embeddings", "short_title": "Tokenization",
        "desc": "How raw text becomes vectors. BPE, tokens, and the embedding matrix that turns integers into meaning.",
        "tag": "text → tensors",
        "part": "Part I — The forward pass",
    },
    {
        "slug": "positional", "num": "02",
        "title": "Positional Encoding", "short_title": "Positional",
        "desc": "Why transformers need to be told \"where\" each token is. Sinusoidal encodings and what they look like geometrically.",
        "tag": "order matters",
        "part": "Part I — The forward pass",
    },
    {
        "slug": "attention", "num": "03",
        "title": "Self-Attention (Q, K, V)", "short_title": "Attention",
        "desc": "The core mechanism. Edit the input matrix and watch Q, K, V, and attention weights update live.",
        "tag": "the big one",
        "part": "Part I — The forward pass",
    },
    {
        "slug": "multihead", "num": "04",
        "title": "Multi-Head Attention", "short_title": "Multi-Head",
        "desc": "Running attention in parallel. Why multiple heads learn different patterns and how they're stitched back together.",
        "tag": "parallel paths",
        "part": "Part I — The forward pass",
    },
    {
        "slug": "mlp", "num": "05",
        "title": "Feed-Forward Layer (MLP)", "short_title": "MLP",
        "desc": "The other half of every transformer block. Where the model actually stores factual knowledge.",
        "tag": "the memory",
        "part": "Part I — The forward pass",
    },
    {
        "slug": "layernorm", "num": "06",
        "title": "Layer Norm & Residuals", "short_title": "LayerNorm",
        "desc": "The plumbing that makes deep transformers trainable. Skip connections and the normalisation step.",
        "tag": "stability",
        "part": "Part I — The forward pass",
    },
    {
        "slug": "training", "num": "07",
        "title": "Training: Loss & Gradients", "short_title": "Training",
        "desc": "Cross-entropy loss, backprop, and the optimiser. How billions of parameters get nudged in the right direction.",
        "tag": "learning",
        "part": "Part II — Training & sampling",
    },
    {
        "slug": "sampling", "num": "08",
        "title": "Sampling: Temp, Top-k, Top-p", "short_title": "Sampling",
        "desc": "How the model turns probabilities into actual generated text. The knobs that control creativity vs coherence.",
        "tag": "generation",
        "part": "Part II — Training & sampling",
    },
    {
        "slug": "modern", "num": "09",
        "title": "RoPE, GQA, MoE & more", "short_title": "Modern",
        "desc": "What's changed since 2017. Rotary positional embeddings, grouped-query attention, and mixture-of-experts.",
        "tag": "state of the art",
        "part": "Part III — Modern additions",
    },
]

CHAPTER_BY_SLUG = {c["slug"]: c for c in CHAPTERS}


def get_nav_context(current_slug=None):
    current_idx = None
    if current_slug:
        for i, c in enumerate(CHAPTERS):
            if c["slug"] == current_slug:
                current_idx = i
                break
    prev_chapter = CHAPTERS[current_idx - 1] if current_idx and current_idx > 0 else None
    next_chapter = CHAPTERS[current_idx + 1] if current_idx is not None and current_idx < len(CHAPTERS) - 1 else None
    return {
        "all_chapters": CHAPTERS,
        "current_slug": current_slug,
        "prev_chapter": prev_chapter,
        "next_chapter": next_chapter,
    }


@app.route("/")
def index():
    parts = {}
    for c in CHAPTERS:
        parts.setdefault(c["part"], []).append(c)
    return render_template("index.html", parts=parts, **get_nav_context())


@app.route("/chapter/<slug>")
def chapter(slug):
    if slug not in CHAPTER_BY_SLUG:
        abort(404)
    chapter_data = CHAPTER_BY_SLUG[slug]
    return render_template(
        f"chapters/{slug}.html",
        chapter=chapter_data,
        **get_nav_context(current_slug=slug),
    )


@app.errorhandler(404)
def not_found(e):
    return render_template("404.html", **get_nav_context()), 404


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
