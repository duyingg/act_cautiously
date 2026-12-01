const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const messages = [];
const values = new Map();
let failWrites = false;
const context = {
  localStorage: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      if (failWrites) throw new Error('storage full');
      values.set(key, value);
    },
    removeItem: key => values.delete(key)
  },
  window: {webkit: {messageHandlers: {shenxing: {postMessage: value => messages.push(value)}}}}
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../ios/Shenxing/Bridge.js'), 'utf8'), context);
const bridge = context.window.Native;
assert.equal(bridge.read(), '{}');
assert.equal(bridge.write('{"hello":"世界"}'), true);
assert.equal(bridge.read(), '{"hello":"世界"}');
assert.equal(bridge.saveRecovery('backup'), true);
assert.equal(bridge.readRecovery(), 'backup');
assert.equal(bridge.saveThemeBackground('night-shared', 'data:image/jpeg;base64,abc'), true);
assert.equal(bridge.readThemeImage('night-shared'), 'data:image/jpeg;base64,abc');
assert.equal(bridge.deleteThemeImage('night-shared'), true);
assert.equal(bridge.readThemeImage('night-shared'), '');
failWrites = true;
assert.equal(bridge.write('lost'), false);
assert.equal(bridge.saveRecovery('lost'), false);
assert.equal(bridge.read(), '{"hello":"世界"}');
bridge.exportData('exported');
bridge.importData();
bridge.pickThemeImage('night-shared');
assert.equal(JSON.stringify(messages), JSON.stringify([
  {action: 'export', value: 'exported'},
  {action: 'import'},
  {action: 'pickImage', key: 'night-shared'}
]));
console.log('PASS: iOS bridge persistence, failure handling and native document/image routing');
