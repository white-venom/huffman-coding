// UI: recompress on every keystroke, then paint the stats, the code table, the
// encoded bits, and lay out the tree as an SVG.

const textEl = document.getElementById('text');
const statsEl = document.getElementById('stats');
const codesEl = document.getElementById('codes');
const bitsEl = document.getElementById('bits');
const rtEl = document.getElementById('rt');
const svg = document.getElementById('tree');

const show = (ch) => ch === ' ' ? '␠' : ch === '\n' ? '⏎' : ch === '\t' ? '⇥' : ch;

function update() {
  const text = textEl.value;
  const { freq, tree, codes, bits, originalBits, compressedBits } = window.Huffman.compress(text);

  // round-trip check
  const back = window.Huffman.decode(bits, tree);
  rtEl.textContent = back === text ? '✓ decodes back exactly' : '✗ mismatch';

  // stats
  const ratio = originalBits ? (1 - compressedBits / originalBits) : 0;
  statsEl.innerHTML = `
    <div class="stat"><b>${originalBits}</b><span>original bits (UTF-8)</span></div>
    <div class="stat"><b>${compressedBits}</b><span>huffman bits</span></div>
    <div class="stat"><b>${(ratio * 100).toFixed(1)}%</b><span>smaller</span></div>
    <div class="barwrap"><div class="track"><div class="fill" style="width:${Math.max(0, compressedBits / originalBits * 100 || 0).toFixed(1)}%"></div></div><small>compressed size vs original</small></div>`;

  // code table, most frequent first
  const rows = [...codes.entries()].map(([ch, code]) => ({ ch, code, f: freq.get(ch) || 0 })).sort((a, b) => b.f - a.f);
  codesEl.innerHTML = rows.map((r) => `<div class="code-row"><span class="ch">${escapeHtml(show(r.ch))}</span><span class="bits">${r.code}</span><span class="freq">×${r.f}</span></div>`).join('');

  // encoded bits (cap the display so huge inputs don't lag the DOM)
  bitsEl.textContent = bits.length > 4000 ? bits.slice(0, 4000) + ' …' : (bits || '(empty)');

  drawTree(tree);
}

function escapeHtml(s) { return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

// ---- tree layout: leaves get sequential x, parents sit above the midpoint ----
function drawTree(tree) {
  svg.innerHTML = '';
  if (!tree) return;
  const GAPX = 60, GAPY = 66, R = 15, PAD = 30;
  let leafX = 0, maxDepth = 0;
  (function assign(n, depth) {
    n.depth = depth; maxDepth = Math.max(maxDepth, depth);
    const isLeaf = n.ch !== null && n.ch !== undefined;
    if (isLeaf) { n.x = leafX++; return; }
    if (n.left) assign(n.left, depth + 1);
    if (n.right) assign(n.right, depth + 1);
    const xs = [n.left, n.right].filter(Boolean).map((c) => c.x);
    n.x = xs.reduce((a, b) => a + b, 0) / xs.length;
  })(tree, 0);

  const W = Math.max(leafX, 1) * GAPX + PAD * 2;
  const Hh = (maxDepth + 1) * GAPY + PAD;
  svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
  svg.setAttribute('width', W); svg.setAttribute('height', Hh);
  const px = (n) => PAD + n.x * GAPX + R;
  const py = (n) => PAD + n.depth * GAPY;

  const NS = 'http://www.w3.org/2000/svg';
  const line = (x1, y1, x2, y2, label) => {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    l.setAttribute('stroke', '#3a4166'); l.setAttribute('stroke-width', '1.5'); svg.appendChild(l);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', (x1 + x2) / 2 - 4); t.setAttribute('y', (y1 + y2) / 2); t.setAttribute('fill', '#7c84ad'); t.setAttribute('font-size', '11'); t.setAttribute('font-family', 'monospace'); t.textContent = label; svg.appendChild(t);
  };
  (function drawEdges(n) {
    for (const [child, lbl] of [[n.left, '0'], [n.right, '1']]) if (child) { line(px(n), py(n), px(child), py(child), lbl); drawEdges(child); }
  })(tree);
  (function drawNodes(n) {
    const isLeaf = n.ch !== null && n.ch !== undefined;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', px(n)); c.setAttribute('cy', py(n)); c.setAttribute('r', R);
    c.setAttribute('fill', isLeaf ? '#3a2c12' : '#232a44'); c.setAttribute('stroke', isLeaf ? '#ffb454' : '#4b5580'); c.setAttribute('stroke-width', '2'); svg.appendChild(c);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', px(n)); t.setAttribute('y', py(n) + 4); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', isLeaf ? '13' : '11'); t.setAttribute('font-family', 'monospace');
    t.setAttribute('fill', isLeaf ? '#ffb454' : '#aab0d0'); t.textContent = isLeaf ? show(n.ch) : n.w; svg.appendChild(t);
    if (n.left) drawNodes(n.left); if (n.right) drawNodes(n.right);
  })(tree);
}

textEl.addEventListener('input', update);
update();
