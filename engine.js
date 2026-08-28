// Huffman coding: count how often each character shows up, build a tree that
// gives frequent characters short bit-codes and rare ones long codes, then
// encode/decode with it. The classic greedy algorithm — always merge the two
// least-frequent nodes — and it's provably optimal for a prefix code.
//
// DOM-free so it can be tested in node (encode -> decode round-trips, and the
// output is genuinely smaller for normal text).

function frequencies(text) {
  const f = new Map();
  for (const ch of text) f.set(ch, (f.get(ch) || 0) + 1);
  return f;
}

// build the tree by repeatedly merging the two lowest-frequency nodes
function buildTree(freq) {
  // small array-backed priority queue is plenty for an alphabet
  let nodes = [...freq.entries()].map(([ch, w]) => ({ ch, w, left: null, right: null }));
  if (nodes.length === 0) return null;
  if (nodes.length === 1) return { ch: null, w: nodes[0].w, left: nodes[0], right: null }; // single symbol
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.w - b.w);
    const a = nodes.shift(), b = nodes.shift();
    nodes.push({ ch: null, w: a.w + b.w, left: a, right: b });
  }
  return nodes[0];
}

function buildCodes(tree) {
  const codes = new Map();
  if (!tree) return codes;
  (function walk(node, prefix) {
    if (node.ch !== null && node.ch !== undefined) { codes.set(node.ch, prefix || '0'); return; }
    if (node.left) walk(node.left, prefix + '0');
    if (node.right) walk(node.right, prefix + '1');
  })(tree, '');
  return codes;
}

function encode(text, codes) {
  let bits = '';
  for (const ch of text) bits += codes.get(ch);
  return bits;
}

function decode(bits, tree) {
  if (!tree) return '';
  // single-symbol tree: every bit is that symbol
  if (tree.left && !tree.right && tree.left.ch !== null) return tree.left.ch.repeat(bits.length);
  let out = '', node = tree;
  for (const bit of bits) {
    node = bit === '0' ? node.left : node.right;
    if (node.ch !== null && node.ch !== undefined) { out += node.ch; node = tree; }
  }
  return out;
}

// pack it up: tree, codes, encoded bits, and the before/after sizes in bits
function compress(text) {
  const freq = frequencies(text);
  const tree = buildTree(freq);
  const codes = buildCodes(tree);
  const bits = encode(text, codes);
  // count bytes the way the source actually takes up (UTF-8), *8 for bits
  const originalBits = (typeof Buffer !== 'undefined' ? Buffer.byteLength(text, 'utf8') : new Blob([text]).size) * 8;
  return { freq, tree, codes, bits, originalBits, compressedBits: bits.length };
}

const API = { frequencies, buildTree, buildCodes, encode, decode, compress };
if (typeof module !== 'undefined') module.exports = API;
if (typeof window !== 'undefined') window.Huffman = API;
