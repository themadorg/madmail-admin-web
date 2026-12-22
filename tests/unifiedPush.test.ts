import { test } from 'node:test';
import assert from 'node:assert/strict';
import { subscriptionRequest } from '../src/lib/unifiedPush';

test('registration sends only Web Push fields and the selected mailbox', () => {
    const subscription = { endpoint: 'https://push.example.org/sub', keys: { auth: 'a', p256dh: 'b' } };
    assert.deepEqual(subscriptionRequest(' alice@example.org ', JSON.stringify({ ...subscription, extra: 'private' })),
        { action: 'add', mailbox: 'alice@example.org', subscription });
});

test('rejects a bare distributor URL and incomplete subscriptions', () => {
    for (const raw of ['https://push.example.org', '{}', '{"endpoint":"x","keys":{"auth":"a"}}']) {
        assert.throws(() => subscriptionRequest('a@example.org', raw));
    }
});
