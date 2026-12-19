const test = require('node:test');
const assert = require('node:assert/strict');
const {setLocale,tr,dayLabel,sessionLabel,profileName}=require('./ui/locale.js');

test('Spanish is the default, with English available without reloading',()=>{
  assert.equal(tr('Start together'),'Empezar juntos');
  assert.match(dayLabel('2026-01-05'),/ene/i);
  assert.equal(sessionLabel(1),'1 sesión completada');
  assert.equal(sessionLabel(2),'2 sesiones completadas');
  setLocale('en');
  assert.equal(tr('Start together'),'Start together');
  assert.match(dayLabel('2026-01-05'),/Jan/);
  assert.equal(sessionLabel(1),'1 session completed');
  assert.equal(sessionLabel(0),'0 sessions completed');
  setLocale('es');
  assert.equal(tr('Pause'),'Pausar');
});
test('Only built-in profile captions change language, not user names',()=>{
  setLocale('es');
  assert.equal(profileName('My focus',0),'Mi objetivo');
  assert.equal(profileName('Partner',1),'Pareja');
  assert.equal(profileName('Luz',0),'Luz');
  assert.equal(profileName('Focus',1),'Focus');
  setLocale('en');
  assert.equal(profileName('Partner',1),'Partner');
});
