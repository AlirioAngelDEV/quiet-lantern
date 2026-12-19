'use strict';
const http = require('node:http');
const {readFileSync,readdirSync} = require('node:fs');
const {join,extname} = require('node:path');
const {service} = require('./engine');
const reject = code => {throw Object.assign(new Error('Invalid request'),{code})};

function createServer(clock=Date.now) {
  const {handle,prune}=service(clock);
  const dir=join(__dirname,'public');
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.ogg':'audio/ogg'};
  const files=new Map();
  for(const name of readdirSync(dir)) {
    if(mime[extname(name)]) files.set('/'+name,{data:readFileSync(join(dir,name)),type:mime[extname(name)]});
  }
  const server=http.createServer(async(req,res)=>{
    const send=(code,data,type='application/json')=>{
      res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer',
        'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'self' 'unsafe-inline'"});
      res.end(data);
    };
    try {
      if(req.method==='GET'){
        const file=files.get(req.url==='/'?'/index.html':req.url);
        if (!file) reject(404);
        return send(200,file.data,file.type);
      }
      if(req.method!=='POST'||req.url!=='/room') reject(404);
      if(req.headers['content-type']!=='application/json') reject(415);
      if(req.headers['sec-fetch-site']==='cross-site') reject(403);
      let body='';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        body+=chunk;
        if(body.length>4096) reject(413);
      }
      send(200,JSON.stringify(handle(JSON.parse(body))));
    }catch(error){
      const code=Number.isInteger(error.code)?error.code:400;
      send(code,JSON.stringify({error:code}));
    }
  });
  const clean=setInterval(prune,60000).unref();
  server.once('close',()=>clearInterval(clean));
  return server;
}
module.exports={createServer};
if(require.main===module){
  const host=process.env.HOST||'127.0.0.1';
  const port=Number(process.env.PORT||4173);
  createServer().listen(port,host,()=>console.log('Quiet Lantern: http://'+host+':'+port));
}
