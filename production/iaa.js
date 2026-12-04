const fs = require('node:fs');

function summarize(days) {
  if (!Array.isArray(days) || !days.length) throw Error('Expected at least one day of settlement data');
  const seen = new Set();
  const totals = { userDays: 0, impressions: 0, revenueYuan: 0, spendYuan: 0 };
  for (const day of days) {
    if (typeof day.date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day.date) || seen.has(day.date)) {
      throw Error('Each date must be unique and in YYYY-MM-DD format');
    }
    seen.add(day.date);
    for (const key of Object.keys(totals)) {
      if (!Number.isFinite(day[key]) || day[key] < 0 || (['userDays', 'impressions'].includes(key) && !Number.isInteger(day[key]))) {
        throw Error(`Invalid ${key} on ${day.date}`);
      }
      totals[key] += day[key];
    }
  }
  const divide = (value, denominator) => denominator ? value / denominator : null;
  return {
    numberOfDays: days.length, ...totals, averageDAU: totals.userDays / days.length,
    impressionsPerActiveUser: divide(totals.impressions, totals.userDays),
    adARPDAU: divide(totals.revenueYuan, totals.userDays),
    settledECPM: divide(totals.revenueYuan * 1000, totals.impressions),
    revenueLessAcquisitionSpendYuan: Number((totals.revenueYuan - totals.spendYuan).toFixed(2)),
    blendedRevenueToSpend: divide(totals.revenueYuan, totals.spendYuan),
  };
}

function scenario(dau, ads, ecpm, cashCost = 0) {
  for (const value of [dau, ads, ecpm, cashCost]) {
    if (!Number.isFinite(value) || value < 0) throw Error('Scenario inputs must be finite nonnegative numbers');
  }
  const yuanPerDailyUser = 30 * ads * ecpm / 1000;
  return {
    simulated: true, assumedDAU: dau, assumedImpressionsPerUser: ads, assumedSettledECPM: ecpm,
    days: 30, estimatedRevenueYuan: Number((dau * yuanPerDailyUser).toFixed(2)),
    afterInputCashCostYuan: Number((dau * yuanPerDailyUser - cashCost).toFixed(2)),
    dauFor200Revenue: yuanPerDailyUser ? Math.ceil(200 / yuanPerDailyUser) : null,
    dauFor1000Revenue: yuanPerDailyUser ? Math.ceil(1000 / yuanPerDailyUser) : null,
  };
}

if (require.main === module) {
  const [, , mode, ...args] = process.argv;
  if (mode === 'settled' && args.length === 1) {
    console.log(JSON.stringify(summarize(JSON.parse(fs.readFileSync(args[0], 'utf8'))), null, 2));
  } else if (mode === 'scenario' && args.length >= 3 && args.length <= 4) {
    console.log(JSON.stringify(scenario(...args.map(Number)), null, 2));
  } else {
    console.error('Usage: node production/iaa.js settled daily-data.json | scenario <dau> <ads> <ecpm> [cash-cost]');
    process.exitCode = 1;
  }
}
module.exports = { summarize, scenario };
