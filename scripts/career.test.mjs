import test from 'node:test';
import assert from 'node:assert/strict';
import { CAREER_DATES, dateInSeoul, elapsedDays, monthsFromDays, totalCareerDays, validDay } from '../src/career.ts';

test('2026-12-10 service excludes gaps and inclusive month inflation', () => {
    assert.equal(totalCareerDays('2026-12-10'), 1357);
    assert.equal(monthsFromDays(totalCareerDays('2026-12-10')), 44);
    assert.equal(elapsedDays(CAREER_DATES.mxon.start, '2026-12-10'), 290);
});
test('snapshots before a job starts never count future employment', () => {
    assert.equal(totalCareerDays('2023-02-15'), 0);
    assert.equal(totalCareerDays('2023-02-16'), 0);
    assert.equal(totalCareerDays('2023-02-17'), 1);
    assert.equal(totalCareerDays('2025-07-10'), elapsedDays('2023-02-16', '2025-07-01'));
});
test('elapsed days include leap days and exclude the end date', () => {
    assert.equal(elapsedDays('2024-02-28', '2024-03-01'), 2);
    assert.equal(elapsedDays('2026-02-28', '2026-03-01'), 1);
});
test('Seoul date is independent of execution host timezone', () => {
    assert.equal(dateInSeoul(new Date('2026-12-09T15:00:00Z')), '2026-12-10');
});
test('snapshots reject nonexistent days and ambiguous months', () => {
    for (const day of ['2026-02-30', '2026-12', '2026-13-01', 'not-a-date']) assert.throws(() => validDay(day));
});
