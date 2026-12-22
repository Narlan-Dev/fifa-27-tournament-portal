type Node = Record<string, unknown>;

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null;
export const segmentsOf = (path: string) => path.split('/').filter(Boolean);

/** Immutably writes a value into the mirrored tree. Arrays become objects so sibling items survive. */
function setAt(node: unknown, [head, ...rest]: string[], value: unknown): unknown {
  if (head === undefined) return value ?? null;

  const copy: Node = isNode(node) ? { ...node } : {};
  const next = setAt(copy[head], rest, value);
  if (next === null) delete copy[head];
  else copy[head] = next;
  return Object.keys(copy).length ? copy : null;
}

/** Folds a Realtime Database streaming event ("put" or "patch") into the mirrored tree. */
export function applyStreamEvent(state: unknown, type: 'put' | 'patch', path: string, data: unknown): unknown {
  if (type === 'put') return setAt(state, segmentsOf(path), data);
  if (!isNode(data)) return state;
  return Object.entries(data).reduce((tree, [key, value]) => setAt(tree, [...segmentsOf(path), ...segmentsOf(key)], value), state);
}
