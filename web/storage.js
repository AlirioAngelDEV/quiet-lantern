'use strict';
const {get,put,BlobPreconditionFailedError}=require('@vercel/blob');

async function read(path){
  const found=await get(path,{access:'private',useCache:false});
  if(!found)return null;
  if(found.statusCode!==200 || !found.blob.etag)throw Error('Storage unavailable');
  return {data:await new Response(found.stream).json(),etag:found.blob.etag};
}

async function write(path,data,etag,ttlDays){
  try{
    await put(path,JSON.stringify(data),{
      access:'private',contentType:'application/json',ttlDays,
      addRandomSuffix:false,...(etag?{ifMatch:etag}:{allowOverwrite:false})
    });
    return true;
  }catch(error){
    if(error instanceof BlobPreconditionFailedError || /already exists/i.test(error.message))return false;
    throw error;
  }
}
module.exports={read,write};
