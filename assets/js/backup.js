/**
 * Chunked JSON serialization for large local-first workspaces.
 * The output is compact, valid JSON and remains compatible with JSON.parse.
 */
function* jsonTokens(value, ancestors) {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'bigint') throw new TypeError('BigInt values cannot be exported as JSON.');
    const encoded = JSON.stringify(value);
    yield encoded === undefined ? 'null' : encoded;
    return;
  }

  if (ancestors.has(value)) throw new TypeError('The workspace contains a circular reference and cannot be exported as JSON.');
  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      yield '[';
      for (let index = 0; index < value.length; index++) {
        if (index) yield ',';
        yield* jsonTokens(value[index], ancestors);
      }
      yield ']';
      return;
    }

    yield '{';
    let first = true;
    for (const key of Object.keys(value)) {
      const item = value[key];
      const itemType = typeof item;
      if (itemType === 'undefined' || itemType === 'function' || itemType === 'symbol') continue;
      if (!first) yield ',';
      first = false;
      yield JSON.stringify(key);
      yield ':';
      yield* jsonTokens(item, ancestors);
    }
    yield '}';
  } finally {
    ancestors.delete(value);
  }
}

/** Yield bounded string chunks instead of creating one workspace-sized JSON string. */
export function* jsonStringChunks(value, chunkChars = 256 * 1024) {
  const limit = Math.max(1024, Math.floor(Number(chunkChars) || 256 * 1024));
  let buffer = '';
  for (const token of jsonTokens(value, new Set())) {
    buffer += token;
    while (buffer.length >= limit) {
      // Do not split a UTF-16 surrogate pair: each chunk is encoded separately
      // by Blob / TextEncoder, so a split pair would become replacement chars.
      let cut = limit;
      const before = buffer.charCodeAt(cut - 1);
      const after = buffer.charCodeAt(cut);
      if (before >= 0xD800 && before <= 0xDBFF && after >= 0xDC00 && after <= 0xDFFF) cut--;
      yield buffer.slice(0, cut);
      buffer = buffer.slice(cut);
    }
  }
  if (buffer) yield buffer;
}
