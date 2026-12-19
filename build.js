'use strict';
const fs=require('node:fs');
const path=require('node:path');
const dir=path.join(__dirname,'web','public');
const out=path.join(__dirname,'dist');
fs.mkdirSync(out,{recursive:true});
for(const file of fs.readdirSync(dir)){
  if(!/\.(css|js|webp|ogg)$/.test(file))continue;
  fs.copyFileSync(path.join(dir,file),path.join(out,file));
}
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8')
  .replace('<body>','<body data-hosted>')
  .replace('</head>','<script defer src="/analytics.js"></script>\n</head>');
fs.writeFileSync(path.join(out,'index.html'),html);
