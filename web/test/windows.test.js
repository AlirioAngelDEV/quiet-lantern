'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const test=require('node:test');
const read=file=>fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8');

test('GitHub and web offer a stable direct Windows download without setup tools',()=>{
  const link='https://github.com/wiedertv/quiet-lantern/releases/latest/download/QuietLantern-Setup.exe';
  assert.ok(read('README.md').includes(link));
  assert.ok(read('README.md').includes('releases/latest/download/QuietLantern.exe'));
  assert.ok(read('web/public/index.html').includes('href="'+link+'"'));
});
test('setup is per-user and uninstall never recursively removes user data',()=>{
  const installer=read('windows/quiet-lantern.nsi');
  assert.match(installer,/RequestExecutionLevel user/);
  assert.match(installer,/WriteUninstaller/);
  assert.match(installer,/CreateShortCut "\$SMPROGRAMS/);
  assert.doesNotMatch(installer,/EmberFocus|HKLM|RMDir\s+\/r\b|Delete\s+.*\*/i);
  assert.match(installer,/File \/oname=QuietLantern.exe/);
});
