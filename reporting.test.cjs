const assert=require('node:assert/strict'),M=require('./model');
assert.deepEqual(M.periodKeys('2026-02','YTD'),['2026-01','2026-02']);assert.deepEqual(M.periodKeys('2026-02','MTD'),['2026-02']);assert.equal(M.periodKeys('2026-02','R12')[0],'2025-03');assert.equal(M.priorPeriodKeys('2026-02','R12')[0],'2024-03');assert.equal(M.priorPeriodKeys('2026-02','R12').at(-1),'2025-02');assert.equal(M.shiftMonth('2026-01',-1),'2025-12');
const rows=[{budget:'2025-12',flow:'Expense',amount:-100},{budget:'2026-01',flow:'Expense',amount:-150},{budget:'2026-01',flow:'Income',amount:300}];let p=M.periodSummary(rows,['2025-12','2026-01']);assert.equal(p.spend,250);assert.equal(p.income,300);assert.ok(p.complete);assert.ok(!M.periodSummary(rows,['2025-11','2025-12']).complete);let a=new Map([['2025-12',{value:100}],['2026-01',{value:150}]]);assert.deepEqual(M.comparisonValues(['2026-01'],a,'priorMonth'),[100]);assert.deepEqual(M.comparisonValues(['2026-01'],a,'custom','2025-12','2026-01'),[125]);assert.deepEqual(M.comparisonValues(['2026-01'],a,'yearAgo'),[null]);assert.deepEqual(M.compareSeries([150],[100],true),[.5]);assert.deepEqual(M.compareSeries([150],[0],true),[null]);let ratio=new Map([['2025-12',{value:null,numerator:100,denominator:0}],['2026-01',{value:0.5,numerator:150,denominator:300}]]);assert.deepEqual(M.comparisonValues(['2026-01'],ratio,'custom','2025-12','2026-01','ratio'),[250/300]);console.log('PASS: calendar periods, nonoverlapping prior rolling window, complete coverage, custom comparisons and weighted ratios');

const history=new Map([
 ['2025-11',{value:100,numerator:100,denominator:200}],
 ['2025-12',{value:200,numerator:200,denominator:500}],
 ['2026-01',{value:300,numerator:300,denominator:1000}],
 ['2026-02',{value:400,numerator:400,denominator:500}],
]);
assert.deepEqual(M.rollingMonthlyValues(['2026-01','2026-02'],history,'flow'),[200,300]);
assert.deepEqual(M.rollingMonthlyValues(['2026-01','2026-02'],history,'ratio'),[600/1700,900/2000]);
assert.deepEqual(M.rollingMonthlyValues(['2025-11','2025-12','2026-01'],history,'ratio'),[null,null,600/1700]);
const missing=new Map(history);missing.delete('2025-12');assert.deepEqual(M.rollingMonthlyValues(['2026-01','2026-02'],missing,'ratio'),[null,null]);
console.log('PASS: rolling monthly weighted ratio crosses year boundary and rejects missing months');

assert.equal(M.trendHistoryKeys('2026-06','trailing24','YTD','2025-01')[0],'2024-07');
assert.deepEqual(M.trendHistoryKeys('2026-02','all','YTD','2025-11'),['2025-11','2025-12','2026-01','2026-02']);
const grouped=M.calendarBuckets(M.monthRange('2025-11','2026-02'),'quarterly');
assert.deepEqual(grouped.map(b=>[b.start,b.end,b.partial]),[['2025-11','2025-12',true],['2026-01','2026-02',true]]);
assert.deepEqual(M.bucketSeries(grouped,history,'flow').values,[300,700]);
assert.deepEqual(M.bucketSeries(grouped,history,'ratio').values,[300/700,700/1500]);
assert.deepEqual(M.bucketComparisonValues(grouped,history,'priorMonth',null,null,'flow'),[null,null]);
const fullQuarter=M.calendarBuckets(M.monthRange('2026-01','2026-03'),'quarterly');
assert.equal(M.bucketSeries(fullQuarter,history,'flow').values[0],null);
assert.deepEqual(M.seriesExtrema([null,10,40,5,40]),{high:2,low:3});
assert.deepEqual(M.seriesExtrema([7,7]),{high:-1,low:-1});
console.log('PASS: all/trailing history, calendar grouping, weighted rates, missing coverage and extrema');

// True trailing twelve calendar months, even before the first displayed group.
// Uneven income verifies ratio of sums rather than average of monthly ratios.
const twelveHistory=new Map(M.monthRange('2025-01','2026-02').map((m,i)=>[m,{value:(i+1)*100,numerator:(i+1)*100,denominator:i%2?2000:1000}]));
assert.deepEqual(M.rollingMonthlyValues(['2025-11','2025-12','2026-01','2026-02'],twelveHistory,'flow',12),[null,650,750,850]);
assert.deepEqual(M.rollingMonthlyValues(['2026-01','2026-02'],twelveHistory,'ratio',12),[9000/18000,10200/18000]);
const missing12=new Map(twelveHistory);missing12.delete('2025-08');
assert.deepEqual(M.rollingMonthlyValues(['2026-01','2026-02'],missing12,'flow',12),[null,null]);
const quarter12=M.calendarBuckets(M.monthRange('2025-12','2026-02'),'quarterly');
assert.deepEqual(M.rollingMonthlyValues(quarter12.map(b=>b.end),twelveHistory,'flow',12),[650,850]);
console.log('PASS: trailing 12 calendar-month averages, weighted ratios, missing data, and grouped period endpoints');
