import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  allBlocked,
  effectiveModes,
  inheritsAll,
  overrideModes,
  type TransportModes,
} from '../src/lib/federationTransport';

const global: TransportModes = { https: 'allow', http: 'block', smtp: 'allow' };

test('missing override transports are shown as inherit', () => {
  assert.deepEqual(overrideModes({ smtp: 'block' }), {
    https: 'inherit',
    http: 'inherit',
    smtp: 'block',
  });
});

test('an override wins over the global mode in both directions', () => {
  assert.deepEqual(effectiveModes(global, { http: 'allow', smtp: 'block' }), {
    https: 'allow',
    http: 'allow',
    smtp: 'block',
  });
  assert.deepEqual(effectiveModes(global, {}), global);
});

test('all transports blocked is detected only when every one is blocked', () => {
  assert.equal(allBlocked(global), false);
  assert.equal(allBlocked({ https: 'block', http: 'block', smtp: 'block' }), true);
});

test('an override that inherits everything is empty', () => {
  assert.equal(inheritsAll(overrideModes({})), true);
  assert.equal(inheritsAll(overrideModes({ https: 'allow' })), false);
});
