'use strict';
const {read}=require('../web/storage');
let checkedAt=0;
module.exports=async function health(req,res){
  if(req.method!=='GET')return res.status(405).end();
  res.setHeader('Cache-Control','public, s-maxage=60');
  try{
    if(Date.now()-checkedAt>60000){
      await read('usage/daily.json');
      checkedAt=Date.now();
    }
    res.status(200).json({status:'ok'});
  }catch{
    console.error('health_storage_unavailable');
    res.status(503).json({status:'degraded'});
  }
};
