/* Deliberately fictional data, isolated from both personal browser storage and the cloud. */
const DemoFinance=(()=>{
 const rows=[],asOf='2026-11',snapshotDate='2026-11-30';
 function tx(m,i,merchant,category,sub,amount,kind='Flexible',flow='Expense',review=false,day=12){
  const date=m+'-'+String(day).padStart(2,'0');
  rows.push({id:'demo-'+m+'-'+i,originalId:'demo-'+m+'-'+i,source:i%3===0?'Demo credit card':'Demo checking',date,post:date,budget:m,amount:Math.round(amount*100),raw:merchant,memo:'',merchant,category,sub,kind,flow,review,note:'Fictional demonstration transaction',sourceCat:'',sourceType:'Demo'});
 }
 for(const year of [2025,2026])for(let k=1;k<=12;k++){
  const m=year+'-'+String(k).padStart(2,'0'),n=year===2025?1.08:1,season=1+(Math.sin(k*1.35)*.14)+(k>6?.12:0);
  if(m>asOf)continue;
  tx(m,1,'Example employer','Income','Primary payroll',4650,'Non-spending','Income',false,5);
  tx(m,2,'Example employer','Income','Primary payroll',4650,'Non-spending','Income',false,21);
  if(k===7)tx(m,3,'Example employer','Income','Annual bonus',4200,'Non-spending','Income',false,10);
  tx(m,4,'Maplewood Rentals','Housing & bills','Rent',-1850*n,'Fixed','Expense',false,1);
  tx(m,5,'Example Electric','Housing & bills','Electricity',-160*season,'Fixed');
  tx(m,6,'Metro Fiber','Housing & bills','Internet',-75,'Fixed');
  for(let i=0;i<5;i++)tx(m,10+i,'Fresh Market demo','Food at home','Groceries',-(190+15*i)*season*n,'Flexible essential','Expense',false,3+i*5);
  for(let i=0;i<6;i++)tx(m,20+i,['Corner Cafe','Green Table','Pine Street Pizza'][i%3],'Dining & drinks',i%2?'Restaurants':'Coffee & snacks',-(42+11*i)*season*n,'Flexible','Expense',false,4+i*3);
  for(let i=0;i<3;i++)tx(m,30+i,'Example Fuel','Transportation','Fuel',-67*season,'Flexible essential','Expense',false,7+i*8);
  tx(m,33,'Example Auto','Transportation','Car insurance',-205,'Fixed');
  tx(m,34,'Learning Academy demo','Kids & education','Tuition',k>6?-720:-430,'Fixed');
  tx(m,35,'Learning Academy demo','Kids & education','Activities',-110*season,'Periodic');
  tx(m,36,'Oak & Willow','Shopping','Clothing',-170*season*n);
  tx(m,37,'Maple Home Supply','Shopping','Household supplies',-195*season*n,'Flexible essential');
  tx(m,38,'Demo Health Clinic','Health & wellness','Medical',-105*season,'Periodic');
  tx(m,39,'Community fund','Giving','Charitable giving',-325,'Fixed');
  tx(m,40,'Demo lender','Debt payments','Student loan payment',-440,'Fixed');
  tx(m,41,'Demo credit card','Financial costs','Credit card interest',-85*season,'Financial cost');
  tx(m,42,'Demo Savings','Transfer','Savings transfer',-800,'Non-spending','Transfer',false,new Date(year,k,0).getDate());
  tx(m,43,'Stream demo','Entertainment','Subscriptions',-32,'Flexible');
  tx(m,44,'Evening at the movies','Entertainment','Recreation',-95*season);
  // Occasional large purchases create realistic surplus and deficit months.
  if(m==='2025-09')tx(m,46,'Example Auto Repairs','Transportation','Auto repairs',-3400,'Periodic');
  if(m==='2026-08')tx(m,46,'Family getaway demo','Entertainment','Travel',-4100,'Periodic');
  if(m==='2026-10')tx(m,46,'Maple Home Supply','Shopping','Furniture',-3400,'Periodic');
  if(k%3===0)tx(m,45,'Unrecognized merchant demo','Needs review','Unidentified expense',-64,'Unknown','Expense',true);
 }
 return {appearance:{name:'Morgan Household Finances',theme:'ocean',density:'comfortable'},rows,snapshotDate,report:{asOf,period:'YTD',basis:'priorMonth'},savings:{balance:20300,monthly:1800,targetMonthly:2400,apy:3.5,projection:{lumpSums:[{id:'demo-lump-1',name:'Example tax refund',amount:2500,month:'2027-04',enabled:true},{id:'demo-lump-2',name:'Example annual bonus',amount:5000,month:'2027-07',enabled:true}]}},retirement:{accounts:[{id:'ret-demo-1',name:'Example 401(k)',balance:84000,source:'manual'},{id:'ret-demo-2',name:'Example IRA',balance:26000,source:'manual'}],monthly:900,annualReturn:6,inflation:2.5,targetMonth:'2056-11'},goals:[{id:'demo-goal',name:'Home fund',target:70000,current:18400,monthly:2400,apy:3.5,targetDate:'2028-10-31',history:[{date:'2026-08-31',balance:9800},{date:'2026-09-30',balance:11900},{date:'2026-10-31',balance:14200},{date:'2026-11-15',balance:16600},{date:snapshotDate,balance:18400}]},{id:'demo-goal-2',name:'Vacation fund',target:5000,current:1900,monthly:350,apy:3.5,targetDate:'2027-09-30',history:[{date:'2026-09-30',balance:850},{date:'2026-10-31',balance:1200},{date:'2026-11-15',balance:1550},{date:snapshotDate,balance:1900}]}],imports: [{date:snapshotDate,format:'Synthetic sample',added:rows.length,skipped:0}]};
})();
