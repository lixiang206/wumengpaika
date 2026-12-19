/* Minimal browser loader for the CRI HCA WASM decoder from cricodecs (ISC licence, see hca-LICENSE.txt).
   The decoder logic is the wasm-bindgen output; only the Node module loader was replaced by fetch/WebAssembly. */
(function () {
  'use strict';
  let wasm = null;
  const wasmImports = { __wbindgen_placeholder__: {} };
  const cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
  cachedTextDecoder.decode();
  let cachedUint8ArrayMemory0 = null;
  let cachedDataViewMemory0 = null;
  const heap = new Array(128).fill(undefined);
  heap.push(undefined, null, true, false);
  let heap_next = heap.length;
  let WASM_VECTOR_LEN = 0;

  function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    return cachedUint8ArrayMemory0;
  }
  function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
  }
  function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    return cachedDataViewMemory0;
  }
  function addHeapObject(obj) {
    if (heap_next === heap.length) heap.push(heap.length + 1);
    const idx = heap_next;
    heap_next = heap[idx];
    heap[idx] = obj;
    return idx;
  }
  function getObject(idx) { return heap[idx]; }
  function dropObject(idx) {
    if (idx < 132) return;
    heap[idx] = heap_next;
    heap_next = idx;
  }
  function takeObject(idx) {
    const ret = getObject(idx);
    dropObject(idx);
    return ret;
  }
  function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr, ptr + len);
  }
  function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
  }
  wasmImports.__wbindgen_placeholder__.__wbindgen_error_new = function (arg0, arg1) {
    return addHeapObject(new Error(getStringFromWasm0(arg0, arg1)));
  };

  async function init(url) {
    if (wasm) return true;
    const res = await fetch(url);
    if (!res.ok) throw new Error('HCA WASM HTTP ' + res.status);
    const bytes = await res.arrayBuffer();
    const instance = await WebAssembly.instantiate(bytes, wasmImports);
    wasm = (instance.instance || instance).exports;
    return true;
  }

  function decodeHca(buffer, keycode, subkey) {
    if (!wasm) throw new Error('HCA decoder not initialized');
    try {
      const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
      const ptr0 = passArray8ToWasm0(buffer, wasm.__wbindgen_malloc);
      const len0 = WASM_VECTOR_LEN;
      wasm.decodeHca(retptr, ptr0, len0, keycode, subkey);
      const r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
      const r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
      const r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
      const r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
      if (r3) throw takeObject(r2);
      const v2 = getArrayU8FromWasm0(r0, r1).slice();
      wasm.__wbindgen_free(r0, r1, 1);
      return v2;
    } finally {
      wasm.__wbindgen_add_to_stack_pointer(16);
    }
  }

  window.ChartHCA = { init, decodeHca };
})();
