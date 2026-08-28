# Huffman Coding

Type some text and watch it get compressed. You get the whole picture: the code
table, the encoded bit-string, how many bits you saved, and the Huffman tree the
codes came from.

Open `index.html`.

## What Huffman does

Fixed-width encoding (like ASCII) spends 8 bits on every character, whether it's a
super-common `e` or a rare `z`. Huffman gives common characters *short* codes and
rare ones *long* codes, so typical text ends up meaningfully smaller — usually
40–60% here.

The algorithm is greedy and short: count character frequencies, then repeatedly
merge the two least-frequent nodes into a subtree until one tree is left. Frequent
characters float near the root (short paths), rare ones sink to the leaves. Because
it's a tree with characters only at the leaves, **no code is a prefix of another**,
which is exactly what makes the bit-stream decodable without any separators.

## What you'll see

- **Stats** — original vs compressed size in bits, and the % saved.
- **Code table** — each character's code, sorted by frequency, so you can see the
  short-codes-for-common-chars effect directly.
- **Encoded bits** — the actual output, with a live check that it decodes back to
  exactly what you typed.
- **The tree** — left edge is `0`, right edge is `1`; a character's code is its
  path from the root.

The engine (`engine.js`) is DOM-free and round-trip tested in node across normal
text and edge cases (single symbol, one character). Plain JS + SVG, no libraries.
