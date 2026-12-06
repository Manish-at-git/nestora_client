const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');

test('meeting and service request notifications invalidate only the related features', () => {
  let listener;
  let cleanup;
  const dispatched = [];
  const events = [];
  const modules = {
    react: { useEffect: (fn) => { cleanup = fn(); } },
    '@/app/hooks': { useAppDispatch: () => (value) => dispatched.push(value) },
    '@/services/api/baseApi': { baseApi: { util: { invalidateTags: (tags) => tags } } },
    './socketClient': { connectSocket: () => Promise.resolve(), listenSocketMessage: (fn) => { listener = fn; return () => {}; } },
  };
  const windowMock = {
    dispatchEvent: (event) => events.push(event),
    setInterval: () => 1, clearInterval() {}, addEventListener() {}, removeEventListener() {},
  };
  class CustomEventMock { constructor(type, options) { this.type = type; this.detail = options.detail; } }
  const compiled = ts.transpileModule(fs.readFileSync('src/services/realtime/useFeatureRefresh.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', 'window', 'document', 'CustomEvent', compiled)(
    (name) => modules[name], module, module.exports, windowMock, { visibilityState: 'visible' }, CustomEventMock,
  );
  module.exports.useFeatureRefresh(true);
  listener({ type: 'notification.created', notification: { entity_type: 'meeting' } });
  listener({ type: 'notification.created', notification: { entity_type: 'service_request' } });
  assert.deepEqual(dispatched, [['Meetings'], ['ServiceRequests']]);
  assert.deepEqual(events.map((event) => event.detail), dispatched);
  cleanup();
});
