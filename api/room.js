'use strict';
const {transact}=require('../web/cloud');
const db=require('../web/storage');

module.exports=async function room(req,res){
  res.setHeader('Cache-Control','private, no-store');
  const error=code=>res.status(code).json({error:code});
  if(req.method!=='POST')return error(405);
  if(req.headers['content-type']?.split(';')[0]!=='application/json')return error(415);
  if(req.headers['sec-fetch-site']==='cross-site')return error(403);
  if(req.headers.origin && req.headers.origin!=='https://'+req.headers.host)return error(403);
  try{
    const b=req.body;
    if(!b||typeof b!=='object'||Array.isArray(b))return error(400);
    if(JSON.stringify(b).length>4096)return error(413);
    if(b.op==='qr' && b.origin!=='https://'+req.headers.host)return error(400);
    res.status(200).json(await transact(db,b));
  }catch(e){
    if([400,403,404,409,503].includes(e.code))return error(e.code);
    console.error('room_storage_unavailable',e.constructor?.name);
    return error(503);
  }
};
