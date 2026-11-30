import { describe, expect, it } from 'vitest';
import { loanRequest } from '../../src/contexts/loans/domain/schedule.js';
import { monthDate } from '../../src/shared/domain/dates.js';

const agreement = () => ({ name: 'Business financing', currency: 'USD', principal: '900.01',
  annualRate: '8.50', firstDueOn: '2030-01-31', installments: ['450.01', '460.00'] });

describe('agreed monthly loan schedule', () => {
  it('sends the agreed amounts without deriving them from the informational rate', () => {
    expect(loanRequest(agreement())).toEqual({ name: 'Business financing', currency: 'USD', principal: 900.01,
      annualRate: 8.5, firstDueOn: '2030-01-31', installments: [450.01, 460] });
  });
  it('keeps an absent rate distinct from zero', () => {
    expect(loanRequest({ ...agreement(), annualRate: '' }).annualRate).toBeNull();
    expect(loanRequest({ ...agreement(), annualRate: '0' }).annualRate).toBe(0);
  });
  it('keeps the original day when monthly dates cross a shorter month', () => {
    expect([0, 1, 2].map(index => monthDate('2030-01-31', index)))
      .toEqual(['2030-01-31', '2030-02-28', '2030-03-31']);
  });
  it('compares totals as integer cents', () => {
    expect(loanRequest({ ...agreement(), principal: '0.30', installments: ['0.10', '0.20'] }).principal).toBe(0.3);
    expect(() => loanRequest({ ...agreement(), installments: ['450.00', '450.00'] })).toThrow('total');
  });
  it.each(['0', '-1', '1.001', '10000000', '1e3', 'NaN'])('rejects invalid installment %s', amount => {
    expect(() => loanRequest({ ...agreement(), installments: [amount] })).toThrow('amount');
  });
  it.each(['2030-02-30', '2100-12-31', '1999-12-31'])('rejects a schedule outside supported dates %s', firstDueOn => {
    expect(() => loanRequest({ ...agreement(), firstDueOn })).toThrow('date');
  });
  it('limits the number of installments', () => {
    expect(() => loanRequest({ ...agreement(), installments: [] })).toThrow('count');
    expect(() => loanRequest({ ...agreement(), installments: Array(61).fill('20') })).toThrow('count');
  });
  it.each(['-1', '100.01', '0.001', 'abc'])('rejects invalid informational rate %s', annualRate => {
    expect(() => loanRequest({ ...agreement(), annualRate })).toThrow('rate');
  });
});
