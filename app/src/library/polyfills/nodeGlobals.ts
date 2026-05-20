import { Buffer as BufferPolyfill } from 'buffer';

declare global {
  // Some MikroORM dependencies still check the Node global directly when
  // cloning config objects. Keep this browser shim small and explicit.
  // eslint-disable-next-line no-var
  var Buffer: any;
}

globalThis.Buffer ??= BufferPolyfill;
