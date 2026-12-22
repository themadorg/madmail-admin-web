import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    bandwidthCategories,
    byteTicks,
    categoryBytes,
    fillBandwidthDays,
    formatBandwidthDate,
} from '../src/lib/bandwidth';

const GB = 1024 ** 3;

test('days the server leaves out are filled with zeros across a month end', () => {
    const entry = { day: '2027-03-01', bytes_in: 5, bytes_out: 7, by_category: {} };
    const days = fillBandwidthDays([entry], '2027-02-27', 4);
    assert.deepEqual(days.map((d) => d.day), ['2027-02-27', '2027-02-28', '2027-03-01', '2027-03-02']);
    assert.deepEqual(days.map((d) => d.bytes_out), [0, 0, 7, 0]);
});

test('categories from a newer server follow the known ones', () => {
    const zero = { bytes_in: 0, bytes_out: 0 };
    assert.deepEqual(bandwidthCategories({ new_kind: zero, web: zero, imap: zero }), [
        'imap',
        'smtp',
        'federation',
        'web',
        'new_kind',
    ]);
    assert.equal(categoryBytes({}, 'imap', 'out'), 0);
    assert.equal(categoryBytes({ imap: { bytes_in: 1, bytes_out: 2 } }, 'imap', 'in'), 1);
});

test('axis ticks are round, cover the maximum and stay few', () => {
    assert.deepEqual(byteTicks(3.2 * GB).map((t) => t.label), ['0', '1 GB', '2 GB', '3 GB', '4 GB']);
    assert.deepEqual(byteTicks(0).map((t) => t.label), ['0', '1 B']);
    for (const max of [1, 3, 900, 1023, 1024, 1500, 700 * 1024, 1023 * GB, 5000 * GB]) {
        const ticks = byteTicks(max);
        assert.ok(ticks[ticks.length - 1].value >= max);
        assert.ok(ticks.length <= 5);
    }
});

test('dates keep the UTC Gregorian period in every language', () => {
    assert.equal(formatBandwidthDate('2027-01', 'en', { month: 'long', year: 'numeric' }), 'January 2027');
    assert.match(formatBandwidthDate('2027-01', 'fa', { month: 'long', year: 'numeric' }), /2027/);
    assert.equal(formatBandwidthDate('2027-01-31', 'en', { day: 'numeric', month: 'short' }), 'Jan 31');
    assert.equal(formatBandwidthDate('bad', 'en', {}), 'bad');
});
