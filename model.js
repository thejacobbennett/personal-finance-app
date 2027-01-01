/* Household Finance: calendar-aware, cents-based financial model. No network calls. */
const Model=(()=>{
const C=s=>Math.round(Number(s||0)*100),money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(c/100),exact=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
const month=d=>d.slice(0,7),norm=s=>String(s??'').toLowerCase().replace(/\s+/g,' ').trim(),date=s=>{s=String(s||'').trim();if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);return m?(m[3].length===2?'20'+m[3]:m[3])+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0'):''};
const spend=t=>['Expense','Refund'].includes(t.flow)?-t.amount:0,inc=t=>t.flow==='Income'?t.amount:0,regular=t=>t.flow==='Income'&&!/bonus|extra payroll/i.test(t.sub)?t.amount:0;
const sum=(arr,f)=>arr.reduce((a,x)=>a+f(x),0);
function csv(text){const rows=[];let row=[],v='',quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(ch==='"'){if(quoted&&text[i+1]==='"'){v+='"';i++;}else quoted=!quoted;}else if(ch===','&&!quoted){row.push(v);v='';}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(v);if(row.some(x=>x!==''))rows.push(row);row=[];v='';}else v+=ch;}if(quoted)throw Error('Unclosed CSV quote');if(v||row.length){row.push(v);rows.push(row);}if(rows.length)rows[0][0]=rows[0][0].replace(/^\uFEFF/,'');return rows}
function fingerprint(t){return [t.source,t.date,t.post,t.amount,norm(t.raw),norm(t.memo)].join('|')}
const validDate=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const x=new Date(s+'T00:00:00Z');return !isNaN(x)&&x.toISOString().slice(0,10)===s};
const validMonth=s=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
function classify(raw,memo,type,amount,source,history){
 const text=norm(raw+' '+memo),match=history.find(t=>t.source===source&&norm(t.raw)===norm(raw)&&norm(t.memo)===norm(memo)&&Math.sign(t.amount)===Math.sign(amount));
 let base={merchant:raw.trim().slice(0,80),category:'Needs review',sub:amount<0?'Unidentified expense':'Unverified deposits / peer payments',kind:'Unknown',flow:amount<0?'Expense':'Unclassified inflow',review:true,note:'New import; verify classification.'};
 if(source==='Chase'&&/^(Payment|Reversal)$/i.test(type)||/external withdrawal chase/i.test(text))return {...base,merchant:'Chase payment',category:'Transfer',sub:'Credit card payment / reversal',flow:'Transfer',kind:'Non-spending',review:false};
 if(source==='Chase'&&type==='Adjustment')return {...base,category:'Credits',sub:'Card rewards / statement credits',flow:'Statement credit',kind:'Non-spending',review:true};
 if(source==='Chase'&&type==='Fee')return {...base,category:'Financial costs',sub:/interest/.test(text)?'Credit card interest':'Annual fee',flow:amount<0?'Expense':'Refund',kind:'Financial cost',review:false};
 if(/capital one.*transfer|transfer.*capital one/.test(text))return {...base,merchant:'Capital One',category:'Transfer',sub:'Capital One savings transfer',flow:'Transfer',kind:'Non-spending',review:true};
 if(/transfer|rocket savings|overdraft protection deposit/.test(text)&&source!=='Chase')return {...base,category:'Transfer',sub:'Other account transfer',flow:'Transfer',kind:'Non-spending',review:true};
 if(match)return {...base,merchant:match.merchant,category:match.category,sub:match.sub,kind:match.kind,flow:match.flow,review:match.review,note:'Matched prior transaction description.'};
 if(source==='Chase'&&amount>0)return {...base,flow:'Refund',sub:'Unidentified refund'};
 if(amount>0&&/payroll/.test(text))return {...base,category:'Income',sub:'Other payroll',flow:'Income',kind:'Non-spending',review:true};
 return base;
}
// Capital One exports contain a running savings balance, not a second spending ledger.
const capitalOneColumns=['account number','transaction description','transaction date','transaction type','transaction amount','balance'];
function capitalOneHeader(rows){return rows.findIndex(r=>capitalOneColumns.every(k=>r.map(norm).includes(k)))}
function isCapitalOneSavings(text){return capitalOneHeader(csv(text))>=0}
function savingsCents(raw){const v=String(raw??'').trim().replace(/[$,]/g,'').replace(/^\((.+)\)$/,'-$1');if(!/^-?\d+(?:\.\d{1,2})?$/.test(v))throw Error('invalid amount or balance');const n=Math.round(Number(v)*100);if(!Number.isSafeInteger(n))throw Error('invalid amount or balance');return n}
function savingsBalanceHistory(history){const byDate=new Map();for(const h of Array.isArray(history)?history:[])if(validDate(h?.date)&&Number.isSafeInteger(h.balanceCents)&&h.balanceCents>=0)byDate.set(h.date,{date:h.date,balanceCents:h.balanceCents});return [...byDate.values()].sort((a,b)=>a.date.localeCompare(b.date))}
function mergeSavingsHistory(old,incoming){const byDate=new Map(savingsBalanceHistory(old).map(h=>[h.date,h]));let added=0,updated=0,unchanged=0;for(const h of savingsBalanceHistory(incoming)){const prior=byDate.get(h.date);if(!prior)added++;else if(prior.balanceCents!==h.balanceCents)updated++;else unchanged++;byDate.set(h.date,h)}return {history:savingsBalanceHistory([...byDate.values()]),added,updated,unchanged}}
function parseCapitalOneSavings(text){
 const all=csv(text),i=capitalOneHeader(all);if(i<0)throw Error('Choose a Capital One activity CSV with Transaction Date, Transaction Type, Transaction Amount and Balance.');
 const h=all[i].map(norm),rows=[],accounts=new Set();
 for(let j=i+1;j<all.length;j++){const r=all[j];if(r.every(v=>!v.trim()))continue;try{
  const o=Object.fromEntries(h.map((k,n)=>[k,r[n]??''])),d=date(o['transaction date']),type=norm(o['transaction type']),account=o['account number'].trim(),amount=savingsCents(o['transaction amount']),balanceCents=savingsCents(o.balance);
  if(!validDate(d)||!account||!['credit','debit'].includes(type)||balanceCents<0)throw Error('invalid account, date, transaction type or savings balance');
  accounts.add(account);rows.push({date:d,amount:type==='debit'?-Math.abs(amount):Math.abs(amount),balanceCents});
 }catch(e){throw Error('Row '+(j+1)+': '+e.message)}}
 if(!rows.length)throw Error('The file contains no savings activity.');if(accounts.size!==1)throw Error('Export a single savings account at a time.');
 const asc=rows.every((r,n)=>!n||r.date>=rows[n-1].date),desc=rows.every((r,n)=>!n||r.date<=rows[n-1].date);
 if(!asc&&!desc)throw Error('Use the original Capital One date-sorted CSV, so the last balance of each date can be identified.');
 const score=rs=>rs.slice(1).filter((r,n)=>r.balanceCents-rs[n].balanceCents===r.amount).length;
 const forward=score(rows),reverse=score(rows.slice().reverse());
 if(asc&&desc&&forward===reverse&&new Set(rows.map(r=>r.balanceCents)).size>1)throw Error('Could not identify the closing balance for the repeated transaction date. Use the original complete export.');
 const chronological=desc&&(!asc||reverse>=forward)?rows.slice().reverse():rows,snapshotMap=new Map(),warnings=[];
 let gaps=0;for(let n=0;n<chronological.length;n++){const r=chronological[n],prev=chronological[n-1];if(prev&&r.balanceCents-prev.balanceCents!==r.amount){if(prev.date===r.date)throw Error('Same-day activity does not reconcile. Use the complete original export.');gaps++}snapshotMap.set(r.date,{date:r.date,balanceCents:r.balanceCents})}
 if(gaps)warnings.push(gaps+' balance transition'+(gaps===1?'':'s')+' did not reconcile. Reported balances are retained; no missing transactions are inferred.');
 const history=savingsBalanceHistory([...snapshotMap.values()]),accountSuffix=[...accounts][0].replace(/\D/g,'').slice(-4);
 return {history,accountSuffix:accountSuffix.length===4?accountSuffix:'',latest:history.at(-1),rows:rows.length,warnings}
}
function parseImport(text,history=[]){let all=csv(text),i=all.findIndex(r=>r.includes('Transaction ID')&&r.includes('Budget month')||r.includes('Transaction Number')&&r.includes('Amount Debit')||r.includes('Transaction Date')&&r.includes('Amount')&&r.includes('Type'));if(i<0)throw Error('Unsupported CSV. Use the categorized export, checking CSV, or Chase activity CSV.');let h=all[i],canonical=h.includes('Budget month'),chase=h.includes('Type')&&!canonical,rows=[],errors=[];for(let j=i+1;j<all.length;j++){let obj=Object.fromEntries(h.map((k,kindex)=>[k,all[j][kindex]??'']));try{
 let source=canonical?obj.Source:chase?'Chase':'Checking',d=date(canonical?obj['Transaction date']:chase?obj['Transaction Date']:obj.Date),post=date(canonical?obj['Post date']:chase?obj['Post Date']:obj.Date)||d,raw=canonical?obj['Source description']:obj.Description,memo=canonical?obj['Source memo']:obj.Memo,amount=canonical?C(obj['Signed amount']):chase?C(obj.Amount):C(obj['Amount Debit'])+C(obj['Amount Credit']);
 if(!source||!validDate(d)||!validDate(post)||!Number.isSafeInteger(amount)||!raw)throw Error('invalid date, source, amount or description');
 const assigned=canonical?{merchant:obj.Merchant,category:obj.Category,sub:obj.Subcategory,kind:obj['Spending type'],flow:obj.Flow,review:obj['Needs review']==='Yes',note:obj['Classification note']}:classify(raw,memo,obj.Type,amount,source,history);
 const t={...assigned,source,date:d,post,budget:canonical?obj['Budget month']:month(d),amount,raw,memo,sourceCat:canonical?obj['Source category']:obj.Category||'',sourceType:canonical?obj['Source type']:obj.Type||'Bank transaction',originalId:canonical?obj['Transaction ID']:chase?'':obj['Transaction Number']||'',canonical};
 if(!validMonth(t.budget)||!t.category||!t.sub||!['Expense','Refund','Transfer','Income','Statement credit','Unclassified inflow'].includes(t.flow))throw Error('invalid budget month, category or flow');
 if(canonical&&C(obj['Net spending'])!==spend(t))throw Error('net spending does not match flow and signed amount');
 rows.push(t);
 }catch(e){errors.push('Row '+(j+1)+': '+e.message)}}
 return {rows,errors,format:canonical?'Categorized ledger':chase?'Chase activity':'Checking activity'};}
function merge(existing,incoming){const out=existing.slice(),byId=new Set(existing.filter(t=>t.originalId).map(t=>t.source+'|'+t.originalId)),counts=new Map(),seen=new Map();for(const t of existing){let f=fingerprint(t);counts.set(f,(counts.get(f)||0)+1)}let skipped=0,ambiguous=0;
 for(const t of incoming){let key=t.source+'|'+t.originalId,f=fingerprint(t),n=(seen.get(f)||0)+1;seen.set(f,n);if(t.originalId&&byId.has(key)){skipped++;continue}if(n<=(counts.get(f)||0)){skipped++;ambiguous++;continue}let id=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random();out.push({...t,id});if(t.originalId)byId.add(key)}
 return {rows:out,added:out.length-existing.length,skipped,ambiguous};}
const months=y=>Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0'));
function metrics(rows,y){let a=months(y).map(m=>{let r=rows.filter(t=>t.budget===m);return{m,spend:sum(r,spend),income:sum(r,inc),regular:sum(r,regular),debt:sum(r,t=>t.category==='Debt payments'?spend(t):0),count:r.length}});let reg=sum(a,x=>x.regular),covered=a.filter(x=>x.count).length;let denominator=y==='2026'&&covered===12?12:covered;return {monthly:a,regular:reg,smoothed:denominator?reg/denominator:0,covered,denominator,spend:sum(a,x=>x.spend),income:sum(a,x=>x.income)}}
function group(rows){let groups={};for(const t of rows){if(!['Expense','Refund'].includes(t.flow))continue;const g=groups[t.category]??={name:t.category,total:0,rows:[],subs:{}};g.total+=spend(t);g.rows.push(t);const s=g.subs[t.sub]??={name:t.sub,total:0,rows:[]};s.total+=spend(t);s.rows.push(t)}return Object.values(groups).sort((a,b)=>b.total-a.total)}
function payment(price,down,rate,years){let p=price*(1-down/100),r=rate/1200,n=years*12;if(!n||p<0||r<0)return 0;return r?p*r/(1-Math.pow(1+r,-n)):p/n}
function growth(start,monthly,apy,months){let r=Math.pow(1+apy/100,1/12)-1;return r?start*Math.pow(1+r,months)+monthly*(Math.pow(1+r,months)-1)/r:start+monthly*months}
// Scheduled contributions occur at the end of the selected month. Offset 1
// is the first projected month; deposits outside the selected horizon do not
// earn interest or inflate the reported contribution total.
function scheduledContributions(deposits,months,apy=0){
 const valid=(Array.isArray(deposits)?deposits:[]).filter(d=>d&&Number.isInteger(d.offset)&&d.offset>=1&&d.offset<=months&&Number.isFinite(d.amount)&&d.amount>=0);
 return {amount:sum(valid,d=>d.amount),future:sum(valid,d=>growth(d.amount,0,apy,months-d.offset))};
}
// Distinct starting balances retain their own rate assumptions. Monthly
// and scheduled deposits compound in the selected destination account.
function savingsProjection(accounts,monthly,months,lumpSums=[],destinationIndex=0){
 const entered=Array.isArray(accounts)?accounts:[],safe=v=>Number.isFinite(Number(v))&&Number(v)>=0?Number(v):0,rate=v=>Number.isFinite(Number(v))?Math.min(30,Math.max(-50,Number(v))):0,n=Math.max(0,Math.min(360,Math.round(safe(months)))),deposit=safe(monthly);
 const list=entered.length?entered:[{balance:0,apy:0}],destination=Number.isInteger(destinationIndex)&&destinationIndex>=0&&destinationIndex<list.length?destinationIndex:0,starting=sum(list,a=>safe(a.balance)),regularContributions=deposit*n,scheduled=scheduledContributions(lumpSums,n,rate(list[destination].apy)),contributions=regularContributions+scheduled.amount,
 future=list.reduce((total,a,i)=>total+growth(safe(a.balance),i===destination?deposit:0,rate(a.apy),n),0)+scheduled.future,
 difference=future-starting-contributions;
 return {starting,regularContributions,lumpContributions:scheduled.amount,contributions,interest:Math.abs(difference)<1e-8?0:difference,future,monthly:deposit,months:n};
}
// Retirement accounts are independent of HYSA and goal allocations. Annual
// investment return may be negative, and real value is inflation-adjusted.
function retirementProjection(accounts,monthly,annualReturn,months,inflation){
 const safe=v=>Number.isFinite(Number(v))&&Number(v)>=0?Number(v):0,n=Math.min(720,Math.round(safe(months))),deposit=safe(monthly),rate=Number.isFinite(Number(annualReturn))?Math.max(-20,Math.min(20,Number(annualReturn))):0,infl=Math.min(15,safe(inflation)),starting=sum(Array.isArray(accounts)?accounts:[],a=>safe(a.balance)),contributions=deposit*n,future=growth(starting,deposit,rate,n);
 return {starting,contributions,future,gain:future-starting-contributions,real:future/Math.pow(1+infl/100,n/12),months:n,monthly:deposit};
}
function monthsTo(target,start,contrib,apy,lumpSums=[]){if(start>=target)return 0;for(let m=1;m<=600;m++)if(growth(start,contrib,apy,m)+scheduledContributions(lumpSums,m,apy).future>=target)return m;return null}
// Check-ins are manually confirmed allocated balances, not ledger cash flow.
function goalHistory(goal){
 const dates=new Map();
 for(const h of Array.isArray(goal?.history)?goal.history:[]){
  const balance=Number(h?.balance);
  if(validDate(h?.date)&&Number.isFinite(balance)&&balance>=0&&Number.isSafeInteger(Math.round(balance*100)))dates.set(h.date,{date:h.date,balance:Math.round(balance*100)/100});
 }
 return [...dates.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
function recordGoalBalance(goal,date,balance,today){
 if(!validDate(date)||date>today||!Number.isFinite(balance)||balance<0||!Number.isSafeInteger(Math.round(balance*100)))throw Error('Enter a valid balance and check-in date (not in the future).');
 const history=goalHistory(goal);
 if(history.length&&date<history.at(-1).date)throw Error('Check-in date cannot be earlier than the latest check-in.');
 const next=goalHistory({history:[...history,{date,balance}]});
 return {...goal,current:next.at(-1).balance,history:next};
}
function goalProgress(goal,today){
 const history=goalHistory(goal).filter(h=>h.date<=today),last=history.at(-1),first=history[0],prev=history.at(-2),current=Math.max(0,Number(goal.current)||0),target=Math.max(0,Number(goal.target)||0),monthly=Math.max(0,Number(goal.monthly)||0),apy=Math.max(0,Number(goal.apy)||0);
 const fraction=target?current/target:0,remaining=Math.max(0,target-current),milestones=[.25,.5,.75,1],next=milestones.find(p=>fraction<p),nextAmount=next?Math.max(0,Math.round((target*next-current)*100)/100):0;
 const actualDelta=prev?Math.round((last.balance-prev.balance)*100)/100:null,trackedDelta=history.length>1?Math.round((last.balance-first.balance)*100)/100:null;
 const span=first&&last?(Date.parse(last.date+'T00:00:00Z')-Date.parse(first.date+'T00:00:00Z'))/86400000:0,monthlyPace=span>=30&&trackedDelta!==null?Math.round(trackedDelta*30.4375/span*100)/100:null;
 const months=target?monthsTo(target,current,monthly,apy):null,anchor=last?.date||today;
 const addMonths=(d,n)=>{const m=shiftMonth(d.slice(0,7),n);const [y,mo]=m.split('-').map(Number);return m+'-'+String(Math.min(+d.slice(-2),new Date(Date.UTC(y,mo,0)).getUTCDate())).padStart(2,'0')};
 const projected=months===null?null:months===0?anchor:addMonths(anchor,months),deadline=validDate(goal.targetDate)?goal.targetDate:null;
 const daysSince=last?Math.floor((Date.parse(today+'T00:00:00Z')-Date.parse(last.date+'T00:00:00Z'))/86400000):null;
 const status=!target?'Set target':fraction>=1?'Goal reached':!deadline?'In progress':deadline<today?'Past target date':projected===null?'Needs a plan':projected<=deadline?'On pace if plan holds':'Projected behind';
 return {history,last,first,prev,current,target,monthly,apy,fraction,remaining,next,nextAmount,actualDelta,trackedDelta,monthlyPace,months,projected,deadline,daysSince,status};
}
function forecast(rows,year,intensity){let yr=rows.filter(t=>t.budget.startsWith(year));let complete=metrics(rows,year).monthly.filter(x=>x.count && !(year==='2026'&&x.m.endsWith('-12'))).map(x=>x.m);let recent=complete.filter(m=>m>=year+'-07');if(!recent.length)recent=complete;let base=yr.filter(t=>recent.includes(t.budget));const divisor=recent.length||1;return group(base).map(g=>{let cut=0;for(const t of g.rows){let v=spend(t),k=norm(t.kind);if(k==='flexible'&&!['Giving','Debt payments','Financial costs'].includes(t.category))cut+=v*intensity;else if(k==='flexible essential')cut+=v*intensity*.35;}let baseline=g.total/divisor;return {name:g.name,baseline,target:Math.max(0,baseline-Math.max(0,cut/divisor)),saving:Math.max(0,cut/divisor)}})}
// Chart transformations work in the source series' units (cents, ratios, or index).
const finite=v=>typeof v==='number'&&Number.isFinite(v);
// Scale against visible transformed values. Zero mode never clips negatives; auto zooms to the observations.
function chartDomain(values,scale='zero',{kind='flow',mode='level'}={}){
 const v=values.filter(finite),min=v.length?Math.min(...v):0,max=v.length?Math.max(...v):0,unit=mode==='index'?1:(mode==='relative'||kind==='ratio'||kind==='rate') ? .001 : 100;
 if(scale!=='auto'){let lo=Math.min(0,min),hi=Math.max(0,max);if(hi===lo)hi=lo+unit;return [lo,hi]}
 if(!v.length)return [0,unit];
 const padding=max===min?Math.max(Math.abs(min)*.05,unit):(max-min)*.07;
 let lo=min-padding,hi=max+padding;
 if(min>=0)lo=Math.max(0,lo);
 if(max<=0&&min<0)hi=Math.min(0,hi);
 if(hi===lo)hi=lo+unit;
 return [lo,hi];
}
function trendValues(s,mode,{kind='flow',benchmark=6,window=3}={}){
 const a=s.values,first=a.findIndex(finite),base=first>=0?a[first]:null,firstPositive=a.findIndex(v=>finite(v)&&v>0),indexBase=firstPositive>=0?a[firstPositive]:null;
 const avg=a.slice(0,benchmark).filter(finite),benchmarkAvg=avg.length?sum(avg,x=>x)/avg.length:null;
 const weighted=(start,end)=>{
  let n=0,d=0,observed=0;
  for(let j=start;j<=end;j++){
   const x=s.numerators?.[j],y=s.denominators?.[j];
   if(finite(x)&&finite(y)){n+=x;d+=y;observed++;}
  }
  return {value:d>0?n/d:null,observed};
 };
 let running=0;
 return a.map((v,i)=>{
  if(mode==='level')return finite(v)?v:null;
  if(mode==='cumulative'&&kind==='ratio'){
   // Include spend in covered zero-income periods; cumulative denominator is the sum of income.
   if(!finite(s.numerators?.[i])||!finite(s.denominators?.[i]))return null;
   return weighted(0,i).value;
  }
  if(mode==='rolling'&&kind==='ratio'){
   if(i<window-1)return null;const r=weighted(i-window+1,i);return r.observed===window?r.value:null;
  }
  if(!finite(v))return null;
  if(mode==='cumulative'){running+=v;return running;}
  if(mode==='fromStart')return finite(base)?v-base:null;
  if(mode==='change')return i>0&&finite(a[i-1])?v-a[i-1]:null;
  if(mode==='relative')return i>0&&finite(a[i-1])&&a[i-1]>0?(v-a[i-1])/a[i-1]:null;
  if(mode==='rolling'){if(i<window-1)return null;const w=a.slice(i-window+1,i+1);return w.every(finite)?sum(w,x=>x)/window:null;}
  if(mode==='benchmark')return finite(benchmarkAvg)?v-benchmarkAvg:null;
  if(mode==='index')return i>=firstPositive&&finite(indexBase)&&indexBase>0?v/indexBase*100:null;
  if(mode==='earnings')return finite(s.referenceValues?.[i])?v-s.referenceValues[i]:null;
  return v;
 });
}

// Compare like-for-like: freeze current protected subcategory obligations, not old category totals.
const protectedDefault=t=>norm(t.kind)==='fixed'||['Debt payments','Financial costs','Giving','Needs review'].includes(t.category)||norm(t.kind)==='periodic'&&((t.category==='Health & wellness'&&/medical|therapy|dental|vision|prescription/i.test(t.sub))||(t.category==='Kids & education'&&/curriculum|tuition|school fees/i.test(t.sub)));
const protectionKey=(category,sub)=>JSON.stringify([category,sub]);
function householdPlan(rows,year,style='Motivated',benchmark=6,desiredContribution=200000,commitmentSettings={},period={}){
 const asOf=period.asOf||year+'-12',m=metrics(rows.filter(t=>t.budget<=asOf),year),start=period.referenceStart||year+'-01',end=period.referenceEnd||year+'-'+String(benchmark).padStart(2,'0'),latestDate=rows.map(t=>t.date).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')).sort().at(-1),partial=period.excludeMonth??(latestDate&&Number(latestDate.slice(-2))<new Date(Number(latestDate.slice(0,4)),Number(latestDate.slice(5,7)),0).getDate()?latestDate.slice(0,7):null);
 const keys=[...new Set(rows.map(t=>t.budget))].filter(k=>k<=asOf&&k!==partial).sort(),earlier=keys.filter(k=>k>=start&&k<=end),later=keys.filter(k=>k>end&&k>=year+'-01'),comparable=earlier.length>0&&later.length>0;
 const recent=later.length?later:keys.filter(k=>k.startsWith(year)),earlierSet=new Set(earlier),recentSet=new Set(recent),earlyRows=rows.filter(t=>earlierSet.has(t.budget)),recentRows=rows.filter(t=>recentSet.has(t.budget)),n=recent.length||1,ne=earlier.length||1,earlySum=sum(earlyRows,spend)/ne;
 const factor={Steady:.4,Motivated:.85,Aggressive:1,Focused:1}[style]??.85;
 const subMap=new Map();
 for(const [period,items] of [['earlier',earlyRows],['recent',recentRows]])for(const t of items){if(!['Expense','Refund'].includes(t.flow))continue;const key=protectionKey(t.category,t.sub);if(!subMap.has(key))subMap.set(key,{key,category:t.category,sub:t.sub,earlierRows:[],recentRows:[]});subMap.get(key)[period+'Rows'].push(t);}
 const obligations=[...subMap.values()].map(x=>{
   const setting=commitmentSettings[x.key]||{},auto=[...x.recentRows,...x.earlierRows].some(protectedDefault),mode=setting.mode||'auto',protectedCost=mode==='protected'||mode==='auto'&&auto,earlier=sum(x.earlierRows,spend)/ne,recent=sum(x.recentRows,spend)/n;
   // Refund-only periods do not create a negative forward commitment. Optional explicit monthly amounts win.
   const forward=protectedCost?(setting.monthly!=null&&Number.isFinite(Number(setting.monthly))?Math.max(0,Number(setting.monthly)):Math.max(0,recent)):0;
   return {...x,auto,mode,protected:protectedCost,earlier,recent,forward,override:setting.monthly??null};
 });
 const categoryNames=[...new Set(obligations.map(x=>x.category))];
 let list=categoryNames.map(name=>{
   const subs=obligations.filter(x=>x.category===name),prot=subs.filter(x=>x.protected),reviewable=subs.filter(x=>!x.protected),baseline=sum(subs,x=>x.recent),earlier=sum(subs,x=>x.earlier),protectedEarlier=sum(prot,x=>x.earlier),protectedRecent=sum(prot,x=>x.recent),fixed=sum(prot,x=>x.forward),reviewBaseline=sum(reviewable,x=>x.recent),reviewEarlier=sum(reviewable,x=>x.earlier),projectedBaseline=fixed+Math.max(0,reviewBaseline),adjustedEarlier=earlier-protectedEarlier+fixed;
   const hist=comparable?Math.max(0,Math.min(reviewBaseline-reviewEarlier,Math.max(0,reviewBaseline))):0;
   return {name,baseline,earlier,adjustedEarlier,protectedEarlier,protectedRecent,fixed,projectedBaseline,reviewBaseline,reviewEarlier,hist};
 }).filter(x=>x.baseline!==0||x.earlier!==0||x.fixed!==0).sort((a,b)=>b.baseline-a.baseline);
 const base=sum(list,x=>x.baseline),projectedBase=sum(list,x=>x.projectedBaseline),adjustedEarlier=sum(list,x=>x.adjustedEarlier),protectedChange=sum(list,x=>x.fixed-x.protectedEarlier);
 const historicalGap=comparable?Math.max(0,projectedBase-Math.max(0,adjustedEarlier)):0,capacity=sum(list,x=>x.hist),reduction=Math.min(historicalGap*factor,capacity);
 list=list.map(x=>({...x,cut:capacity?x.hist*reduction/capacity:0}));
 return {list:list.map(x=>({...x,target:Math.max(x.fixed,x.projectedBaseline-x.cut),saving:x.baseline-Math.max(x.fixed,x.projectedBaseline-x.cut)})),obligations:obligations.sort((a,b)=>b.forward-a.forward||b.recent-a.recent),baseline:base,projectedBaseline:projectedBase,earlier:earlySum,adjustedEarlier,protectedChange,protectedMonthly:sum(list,x=>x.fixed),earlierMonths:earlier.length,recentMonths:recent.length,earlierKeys:earlier,recentKeys:recent,comparable,partial,referenceStart:start,referenceEnd:end,historicalGap,factor,ceiling:comparable?projectedBase-reduction:null,monthlyIncome:m.smoothed};

}

// Conservative category exclusions shared by income fitting and discretionary reviews.
const essentialCategories=new Set(['Food at home','Health & wellness','Transportation','Housing & bills','Kids & education','Giving','Debt payments','Financial costs','Needs review']);
// Apply an income ceiling without silently changing custom targets or cutting protected/essential costs.
function balancePlan(h,{income=null,savingsGoal=0,fit=true,overrides={}}={}){
 const known=Number.isFinite(income)&&income>=0,mi=known?Math.round(income):0,goal=Math.max(0,Math.round(savingsGoal)||0),ceiling=known?Math.max(0,mi-goal):null;
 
 const list=h.list.map(g=>{
  const custom=Object.prototype.hasOwnProperty.call(overrides,g.name)&&Number.isFinite(overrides[g.name]),chosen=Math.max(Math.ceil(g.fixed),Math.round(custom?overrides[g.name]:g.target));
  // Only explicitly flexible recent purchases in reviewable categories are candidates for extra cuts.
  // Assume existing benchmark cuts used this capacity first; never cut essential/mixed/unknown costs further.
  const flexible=essentialCategories.has(g.name)?0:sum((h.obligations||[]).filter(o=>o.category===g.name&&!o.protected&&o.recentRows.length&&o.recentRows.every(t=>norm(t.kind)==='flexible')),o=>Math.max(0,o.recent));
  const capacity=custom?0:Math.max(0,Math.floor(Math.min(chosen-Math.ceil(g.fixed),flexible-(g.cut||0))));
  return {...g,chosen,custom,capacity,additionalCut:0};
 });
 const historicalPlan=sum(list,g=>g.chosen),capacity=sum(list,g=>g.capacity),extraCut=fit&&known?Math.min(capacity,Math.max(0,historicalPlan-ceiling)):0;
 if(extraCut&&capacity){
  for(const g of list)g.additionalCut=Math.min(g.capacity,Math.floor(extraCut*g.capacity/capacity));
  let remainder=extraCut-sum(list,g=>g.additionalCut);
  for(const g of list){const add=Math.min(remainder,g.capacity-g.additionalCut);g.additionalCut+=add;remainder-=add;if(!remainder)break}
  for(const g of list)g.chosen-=g.additionalCut;
 }
 const planned=sum(list,g=>g.chosen),margin=mi-planned;
 return {list,mi,incomeKnown:known,savingsGoal:goal,ceiling,fit,historicalPlan,extraCut,planned,margin,saving:h.baseline-planned,goalShortfall:known?Math.max(0,goal-margin):null,deficit:known?Math.max(0,-margin):null};
}

// Use the categorized merchant label, with narrow aliases for common chain variants.
function merchantIdentity(t){
 const label=String(t.merchant||t.raw||'Unidentified merchant').trim()||'Unidentified merchant',clean=norm(label).replace(/[^\p{L}\p{N}]+/gu,' ').trim(),compact=clean.replace(/\s+/g,'');
 if(/^(chickfil(a|a\d+)|chickfila(store|restaurant|mobile|online|order)\w*)$/.test(compact)||/^chick\s*fil\s*a(?:\s|$)/.test(clean))return {key:'chick-fil-a',name:'Chick-fil-A'};
 if(/^whole\s*foods?(?:\s|$)/.test(clean)||/^wfm(?:\s|$)/.test(clean)||/^wholefoods(?:market)?\d+$/.test(compact))return {key:'whole-foods',name:'Whole Foods'};
 return {key:clean||norm(label),name:label};
}
function merchantReviewableKeys(rows,settings={}){
 const observed=new Map();
 for(const t of rows){if(!['Expense','Refund'].includes(t.flow))continue;const key=protectionKey(t.category,t.sub);observed.set(key,Boolean(observed.get(key)||protectedDefault(t)))}
 return new Set([...observed].filter(([key,auto])=>{const mode=settings[key]?.mode||'auto';return mode!=='protected'&&(mode!=='auto'||!auto)}).map(([key])=>key))
}
function merchantAnalysis(rows,{asOf,keys=[],priorKeys=[],earlierKeys=[],recentKeys=[],partialMonth=null,settings={},scope='reviewable',category=null,sub=null}={}){
 const observed=rows.filter(t=>!asOf||t.budget<=asOf),eligible=merchantReviewableKeys(observed,settings),periods=[new Set(keys),new Set(priorKeys),new Set(earlierKeys),new Set(recentKeys)],benchmarkComparable=earlierKeys.length>0&&recentKeys.length>0;
 // An in-progress final month is a valid comparison, not a missing month.
 // Keep budget-month allocation, but limit the matching prior year's final month
 // to the same transaction-date day as the newest recorded transaction.
 const partial=keys.includes(partialMonth),currentCutoff=partial?rows.map(t=>t.date).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&d.startsWith(partialMonth+'-')).sort().at(-1)||null:null;
 const priorMonth=partial&&keys.at(-1)===partialMonth?shiftMonth(partialMonth,-12):null,priorMonthDays=priorMonth?new Date(Number(priorMonth.slice(0,4)),Number(priorMonth.slice(-2)),0).getDate():0;
 const priorCutoff=priorMonth&&currentCutoff&&priorKeys.at(-1)===priorMonth?priorMonth+'-'+String(Math.min(Number(currentCutoff.slice(-2)),priorMonthDays)).padStart(2,'0'):null;
 const priorComparable=keys.length>0&&priorKeys.length===keys.length&&[keys,priorKeys].every(k=>periodSummary(observed,k).complete)&&(!partial||Boolean(priorCutoff))&&!priorKeys.includes(partialMonth);
 const out=new Map(),fresh=()=>({net:0,gross:0,count:0});
 for(const t of observed){
  if(!['Expense','Refund'].includes(t.flow)||category&&t.category!==category||sub&&t.sub!==sub)continue;
  const pkey=protectionKey(t.category,t.sub);if(scope==='reviewable'&&!eligible.has(pkey))continue;
  const {key,name}=merchantIdentity(t);let g=out.get(key);if(!g)out.set(key,g={key,name,periods:periods.map(fresh),allowedKeys:new Set(),categories:new Map()});g.allowedKeys.add(pkey);
  for(let i=0;i<periods.length;i++){if(!periods[i].has(t.budget)||i===1&&priorCutoff&&t.budget===priorMonth&&t.date>priorCutoff)continue;const m=g.periods[i],v=spend(t);m.net+=v;if(t.flow==='Expense'&&v>0){m.gross+=v;m.count++}if(i===0)g.categories.set(t.category,(g.categories.get(t.category)||0)+v)}
 }
 const merchants=[...out.values()].map(g=>{const [now,prior,earlier,recent]=g.periods,healthy=benchmarkComparable?earlier.net/earlierKeys.length:null,latest=benchmarkComparable?recent.net/recentKeys.length:null;return {key:g.key,name:g.name,allowedKeys:[...g.allowedKeys],categories:[...g.categories].sort((a,b)=>b[1]-a[1]).map(x=>x[0]),total:now.net,purchases:now.count,average:now.count?now.gross/now.count:null,prior:priorComparable?prior.net:null,priorChange:priorComparable?now.net-prior.net:null,healthy,recent:latest,gap:benchmarkComparable?latest-healthy:null,hasPeriod:now.net!==0||now.count>0,healthyPurchases:benchmarkComparable?earlier.count/earlierKeys.length:null,recentPurchases:benchmarkComparable?recent.count/recentKeys.length:null,hasBenchmark:earlier.net!==0||recent.net!==0||earlier.count>0||recent.count>0}}).filter(g=>g.hasPeriod||g.hasBenchmark||g.prior!==null&&g.prior!==0).sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name));
 return {merchants,priorComparable,benchmarkComparable,currentCutoff:priorComparable?currentCutoff:null,priorCutoff:priorComparable?priorCutoff:null,priorKeys}
}

// Rank positive groups so the cumulative share is monotone and reaches 100%.
function paretoAnalysis(rows,{keys=[],asOf,dimension='merchant',metric='spend',cutoff=80,scope='all',settings={},merchantGroups=[]}={}){
 const observed=rows.filter(t=>!asOf||t.budget<=asOf),period=new Set(keys),eligible=scope==='reviewable'?merchantReviewableKeys(observed,settings):null,aliases=new Map(),groups=new Map();
 for(const g of Array.isArray(merchantGroups)?merchantGroups:[])if(g&&typeof g.name==='string'&&g.name.trim()&&Array.isArray(g.keys))for(const k of g.keys)if(typeof k==='string'&&!aliases.has(k))aliases.set(k,{id:String(g.id||g.name),name:g.name.trim()});
 for(const t of observed){
  if(!period.has(t.budget)||!['Expense','Refund'].includes(t.flow))continue;
  const pkey=protectionKey(t.category,t.sub);if(eligible&&!eligible.has(pkey))continue;
  const identity=merchantIdentity(t),alias=aliases.get(identity.key),category=t.category||'',sub=t.sub||'';
  const key=dimension==='category'?'category:'+category:dimension==='subcategory'?'subcategory:'+JSON.stringify([category,sub]):alias?'group:'+alias.id:'merchant:'+identity.key;
  let g=groups.get(key);if(!g)groups.set(key,g={key,name:dimension==='category'?(category||'Uncategorized'):dimension==='subcategory'?(sub||'Unassigned subcategory'):(alias?.name||identity.name),category:dimension!=='merchant'?category:null,sub:dimension==='subcategory'?sub:null,customGroup:dimension==='merchant'&&Boolean(alias),identities:new Set(),allowedKeys:new Set(),net:0,purchases:0});
  g.net+=spend(t);if(t.flow==='Expense'&&spend(t)>0)g.purchases++;g.identities.add(identity.key);g.allowedKeys.add(pkey);
 }
 const all=[...groups.values()].map(g=>({...g,identities:[...g.identities],allowedKeys:[...g.allowedKeys],amount:metric==='count'?g.purchases:g.net})),ranked=all.filter(g=>g.amount>0).sort((a,b)=>b.amount-a.amount||a.name.localeCompare(b.name)||a.key.localeCompare(b.key)),excluded=all.filter(g=>g.amount<=0),total=sum(ranked,g=>g.amount),net=sum(all,g=>g.net),threshold=Math.max(1,Math.min(100,Math.round(Number(cutoff)||80)));
 let running=0,cutoffCount=0;
 const items=ranked.map((g,i)=>{if(total&&running*100<total*threshold)cutoffCount=i+1;running+=g.amount;return {...g,rank:i+1,share:g.amount/total,cumulative:running,cumulativeShare:running/total}});
 return {items:items.map(g=>({...g,priority:g.rank<=cutoffCount})),threshold,cutoffCount,cutoffAmount:cutoffCount?items[cutoffCount-1].cumulative:0,cutoffShare:cutoffCount?items[cutoffCount-1].cumulativeShare:0,total,net,excludedCount:excluded.length,excludedNet:sum(excluded,g=>g.net)};
}

// Recurring discretionary purchases independent of benchmark changes.
// The completed-period month denominator includes months with no purchases.
// Limit drill membership to reviewable, consistently flexible subcategories;
// net refunds, exclude transfers, and require purchases in at least two distinct months.
function recurringDiscretionaryMerchants(rows,{keys=[],asOf,settings={}}={}){
 const monthKeys=[...new Set(keys)].sort(),period=new Set(monthKeys),observed=rows.filter(t=>!asOf||t.budget<=asOf),eligible=merchantReviewableKeys(observed,settings),kinds=new Map();
 const activity=observed.filter(t=>period.has(t.budget)&&['Expense','Refund'].includes(t.flow));
 for(const t of activity){const k=protectionKey(t.category,t.sub);kinds.set(k,(kinds.get(k)??true)&&norm(t.kind)==='flexible'&&!essentialCategories.has(t.category))}
 const groups=new Map();
 for(const t of activity){
  const k=protectionKey(t.category,t.sub);if(!eligible.has(k)||!kinds.get(k))continue;
  const {key,name}=merchantIdentity(t);let g=groups.get(key);if(!g)groups.set(key,g={key,name,total:0,purchases:0,gross:0,active:new Set(),allowedKeys:new Set(),categories:new Set()});
  const v=spend(t);g.total+=v;g.allowedKeys.add(k);g.categories.add(t.category);
  if(t.flow==='Expense'&&v>0){g.purchases++;g.gross+=v;g.active.add(t.budget)}
 }
 return [...groups.values()].filter(g=>g.total>0&&g.active.size>=2).map(g=>({key:g.key,name:g.name,total:g.total,monthly:g.total/monthKeys.length,purchases:g.purchases,purchasesPerMonth:g.purchases/monthKeys.length,activeMonths:g.active.size,average:g.gross/g.purchases,allowedKeys:[...g.allowedKeys],categories:[...g.categories]})).sort((a,b)=>b.monthly-a.monthly||b.purchases-a.purchases||a.name.localeCompare(b.name));
}

// Calendar-aware periods across year boundaries; no estimates for absent observations.
const shiftMonth=(m,n)=>{const [y,k]=m.split('-').map(Number),i=y*12+k-1+n;return String(Math.floor(i/12))+'-'+String((i%12+12)%12+1).padStart(2,'0')};
function monthRange(start,end){const out=[];for(let x=start;x<=end&&out.length<1200;x=shiftMonth(x,1))out.push(x);return out}
function periodKeys(asOf,period){return monthRange(period==='MTD'?asOf:period==='R12'?shiftMonth(asOf,-11):asOf.slice(0,4)+'-01',asOf)}
function priorPeriodKeys(asOf,period){return periodKeys(shiftMonth(asOf,-12),period)}
function monthlyStats(rows,keys){const g=new Map(keys.map(m=>[m,{m,count:0,spend:0,income:0,regular:0,debt:0}]));for(const t of rows){const a=g.get(t.budget);if(!a)continue;a.count++;a.spend+=spend(t);a.income+=inc(t);a.regular+=regular(t);if(t.category==='Debt payments')a.debt+=spend(t)}return [...g.values()]}
function periodSummary(rows,keys,coverageRows=rows){const a=monthlyStats(rows,keys),coverage=monthlyStats(coverageRows,keys),covered=coverage.filter(x=>x.count).length;return {spend:sum(a,x=>x.spend),income:sum(a,x=>x.income),regular:sum(a,x=>x.regular),debt:sum(a,x=>x.debt),covered,expected:keys.length,complete:covered===keys.length,monthly:a}}
function comparisonKeys(m,basis,customStart,customEnd){if(basis==='yearAgo')return [shiftMonth(m,-12)];if(basis==='priorYearAvg')return monthRange((Number(m.slice(0,4))-1)+'-01',(Number(m.slice(0,4))-1)+'-12');if(basis==='custom')return customStart&&customEnd&&customStart<=customEnd?monthRange(customStart,customEnd):[];if(/^trailing(3|6|12)$/.test(basis)){const n=Number(basis.slice(8));return monthRange(shiftMonth(m,-n),shiftMonth(m,-1))}return [shiftMonth(m,-1)]}
function aggregateMonthly(refs,monthly,kind){
 if(!refs.length)return null;
 const obs=refs.map(k=>monthly.get(k));if(obs.some(x=>!x||(kind==='ratio'?!finite(x.numerator)||!finite(x.denominator):!finite(x.value))))return null;
 if(kind==='ratio'){const n=sum(obs,x=>x.numerator),d=sum(obs,x=>x.denominator);return d>0?n/d:null}
 return sum(obs,x=>x.value)/obs.length;
}
function comparisonValues(keys,monthly,basis,customStart,customEnd,kind='flow'){
 return keys.map(m=>aggregateMonthly(comparisonKeys(m,basis,customStart,customEnd),monthly,kind));
}
// Look back from each plotted calendar month, not from the first visible month.
function rollingMonthlyValues(keys,monthly,kind='flow',window=3){
 return keys.map(m=>aggregateMonthly(monthRange(shiftMonth(m,1-window),m),monthly,kind));
}
// History is independent of the selected KPI reporting period.
const cadenceMonths=c=>c==='quarterly'?3:c==='yearly'?12:1;
function trendHistoryKeys(asOf,history,report,earliest){
 if(history==='all')return monthRange(earliest&&earliest<=asOf?earliest:asOf,asOf);
 if(history==='ytd')return periodKeys(asOf,'YTD');
 if(/^trailing(6|12|24|36|60)$/.test(history||''))return monthRange(shiftMonth(asOf,1-Number(history.slice(8))),asOf);
 return periodKeys(asOf,report==='MTD'?'R12':report);
}
function calendarBuckets(keys,cadence='monthly'){
 const groups=new Map(),unit=cadenceMonths(cadence);
 for(const k of keys){const y=k.slice(0,4),month=Number(k.slice(-2)),q=Math.ceil(month/3),id=unit===12?y:unit===3?y+'-Q'+q:k;let g=groups.get(id);if(!g){g={id,keys:[],start:k,end:k,unit};groups.set(id,g)}g.keys.push(k);g.end=k}
 return [...groups.values()].map(b=>({...b,partial:b.keys.length<b.unit}));
}
function bucketSeries(buckets,monthly,kind='flow'){
 const values=[],numerators=[],denominators=[];
 for(const b of buckets){const obs=b.keys.map(k=>monthly.get(k));
  if(!obs.length||obs.some(x=>!x||(kind==='ratio'?!finite(x.numerator)||!finite(x.denominator):!finite(x.value)))){values.push(null);numerators.push(null);denominators.push(null);continue}
  if(kind==='ratio'){const n=sum(obs,x=>x.numerator),d=sum(obs,x=>x.denominator);numerators.push(n);denominators.push(d);values.push(d>0?n/d:null)}
  else {values.push(sum(obs,x=>x.value));numerators.push(null);denominators.push(null)}
 }
 return {values,numerators,denominators};
}
// Accumulate recorded monthly values independently of display grouping.
function bucketCumulativeValues(buckets,monthly){
 let running=0;
 return buckets.map(b=>{let observed=0;for(const k of b.keys){const v=monthly.get(k)?.value;if(finite(v)){running+=v;observed++}}
  return observed&&observed===b.keys.length?running:null;
 });
}
function bucketComparisonValues(buckets,monthly,basis,customStart,customEnd,kind='flow'){
 return buckets.map(b=>{const refs=basis==='priorMonth'?b.keys.map(k=>shiftMonth(k,-b.unit)):basis==='yearAgo'?b.keys.map(k=>shiftMonth(k,-12)):comparisonKeys(b.start,basis,customStart,customEnd),v=aggregateMonthly(refs,monthly,kind);return finite(v)&&kind!=='ratio'?v*b.keys.length:v});
}
function bucketRollingValues(buckets,monthly,kind='flow'){
 return buckets.map(b=>{const v=aggregateMonthly(monthRange(shiftMonth(b.end,1-3*b.unit),b.end),monthly,kind);return finite(v)&&kind!=='ratio'?v*b.unit:v});
}
// Fit a linear trend to up to six recent completed calendar months. Missing
// observations stay missing, X uses calendar distance, and expenses cannot be
// projected below zero. This is a scenario, not a forecast of bank balances.
function expenseTrendProjection(monthly,asOf,partialMonth=null,horizon=6){
 const end=partialMonth===asOf?shiftMonth(asOf,-1):asOf,reference=monthRange(shiftMonth(end,-5),end),observations=reference.map((m,i)=>({m,x:i,y:monthly.get(m)?.value})).filter(o=>o.m!==partialMonth&&finite(o.y));
 const keys=monthRange(shiftMonth(asOf,1),shiftMonth(asOf,horizon));
 if(observations.length<3)return {keys,values:keys.map(()=>null),observed:observations.map(o=>o.m)};
 const meanX=sum(observations,o=>o.x)/observations.length,meanY=sum(observations,o=>o.y)/observations.length,variance=sum(observations,o=>(o.x-meanX)**2),slope=variance?sum(observations,o=>(o.x-meanX)*(o.y-meanY))/variance:0;
 const offset=partialMonth===asOf?1:0;
 return {keys,values:keys.map((_,i)=>Math.max(0,Math.round(meanY+slope*(6+offset+i-meanX)))),observed:observations.map(o=>o.m)};
}
function expenseProjectionValues(keys,values,buckets,mode='level',actual=[]){
 const monthly=new Map(keys.map((k,i)=>[k,values[i]])),raw=buckets.map(b=>{const v=b.keys.map(k=>monthly.get(k));return v.every(finite)?sum(v,x=>x):null});
 // Cumulative forecasts extend the observed running total, never reset at the year boundary.
 if(mode!=='cumulative')return raw;
 const base=actual.filter(finite).at(-1);if(!finite(base))return raw.map(()=>null);
 let running=base;return raw.map(v=>finite(v)?(running+=v):null);
}
function seriesExtrema(values){const valid=values.map((v,i)=>({v,i})).filter(x=>finite(x.v));if(valid.length<2)return {high:-1,low:-1};let high=valid[0],low=valid[0];for(const x of valid){if(x.v>high.v)high=x;if(x.v<low.v)low=x}return high.v===low.v?{high:-1,low:-1}:{high:high.i,low:low.i}}
function compareSeries(values,references,relative=false){return values.map((v,i)=>Number.isFinite(v)&&Number.isFinite(references[i])&&(!relative||references[i]>0)?relative?(v-references[i])/references[i]:v-references[i]:null)}

return {expenseTrendProjection,expenseProjectionValues,shiftMonth,monthRange,periodKeys,priorPeriodKeys,monthlyStats,periodSummary,comparisonKeys,comparisonValues,rollingMonthlyValues,trendHistoryKeys,cadenceMonths,calendarBuckets,bucketSeries,bucketCumulativeValues,bucketComparisonValues,bucketRollingValues,seriesExtrema,compareSeries,householdPlan,balancePlan,merchantIdentity,merchantAnalysis,paretoAnalysis,recurringDiscretionaryMerchants,protectionKey,trendValues,chartDomain,C,money,exact,month,norm,date,goalHistory,recordGoalBalance,goalProgress,spend,inc,regular,sum,csv,fingerprint,parseImport,isCapitalOneSavings,parseCapitalOneSavings,savingsBalanceHistory,mergeSavingsHistory,merge,metrics,group,payment,growth,scheduledContributions,savingsProjection,retirementProjection,monthsTo,forecast};
})(); if(typeof module!=='undefined')module.exports=Model;
