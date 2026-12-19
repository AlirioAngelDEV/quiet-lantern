'use strict';
const fs=require('node:fs');
const path=require('node:path');
const dir=path.join(__dirname,'web','public');
function build(out){
  fs.mkdirSync(out,{recursive:true});
  const discoveryFiles=['ember-focus.jpg','robots.txt','sitemap.xml'];
  for(const file of fs.readdirSync(dir)){
    if(!/\.(css|js|webp|ogg)$/.test(file) && !discoveryFiles.includes(file))continue;
    fs.copyFileSync(path.join(dir,file),path.join(out,file));
  }
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8')
    .replace('<body>','<body data-hosted>')
    .replace('</head>','<script defer src="/analytics.js"></script>\n</head>');
  fs.writeFileSync(path.join(out,'index.html'),html);
}
if(require.main===module)build(path.join(__dirname,'dist'));
module.exports=build;
