// AdminState bandwidth loading with a mocked API.
import './strip-svelte-state.ts';
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { api } from './stubs/deps.ts';

const { store } = await import('../src/lib/state.svelte.ts');

globalThis.localStorage ??= { removeItem: () => {} } as unknown as Storage;

function answer(res: { error?: string; status: number }) {
    Object.assign(api, { bandwidth: async () => res });
}

beforeEach(() => {
    store.connected = true;
    store.bandwidthSupported = null;
    store.toast = '';
});

test('a failed probe is silent and keeps the tab', async () => {
    answer({ error: 'timeout', status: 500 });
    await store.loadBandwidth({ probe: true });
    assert.equal(store.bandwidthSupported, true);
    assert.equal(store.toast, '');

    await store.loadBandwidth();
    assert.equal(store.toast, 'timeout');
});

test('a server without the routes gets no tab', async () => {
    answer({ error: 'unknown resource: /admin/bandwidth', status: 404 });
    await store.loadBandwidth({ probe: true });
    assert.equal(store.bandwidthSupported, false);
    assert.equal(store.toast, '');
});

test('the next server starts with the default account list', () => {
    store.bandwidthMonth = 'previous';
    store.bandwidthUsersLimit = 500;
    store.bandwidthUsername = 'a@test';
    store.disconnect();
    assert.equal(store.bandwidthMonth, 'current');
    assert.equal(store.bandwidthUsersLimit, 50);
    assert.equal(store.bandwidthUsername, '');
});
