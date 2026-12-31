// Solves a turn or river in the background: {id, board, range, pot, stack, iters} -> {id, nodes} in the same shape as data/*.json
importScripts('ranges.js', 'solver.js', 'spots.js');
onmessage = ({ data: q }) => postMessage({ id: q.id, nodes: Spots.live(q) });
