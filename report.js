'use strict';
const {read}=require('./web/storage');
async function report(){
  const data=(await read('usage/daily.json'))?.data||{};
  const dates=Object.keys(data).sort().slice(-30);
  if(!dates.length)return console.log('No optional usage counts yet.');
  const fields=['rooms','shared','rounds','minutes','first','returning'];
  const rows=dates.map(day=>({day,...Object.fromEntries(fields.map(key=>[key,Number(data[day][key])||0]))}));
  console.table(rows);
  console.table([Object.fromEntries(fields.map(key=>[key,rows.reduce((n,r)=>n+r[key],0)]))]);
}
report().catch(()=>{console.error('Could not read the private report. Check your Vercel project and storage connection.');process.exitCode=1});
