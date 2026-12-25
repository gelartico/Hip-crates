// Run against the Vercel beta build produced with public canary inputs only.
import {readdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const path='build/guest/assets/';
const code=readdirSync(path).filter(f=>f.endsWith('.js')).map(f=>readFileSync(path+f,'utf8')).join('');
assert.ok(code.includes('Guardia completa'));
assert.ok(code.includes('Volver al selector'));
for (const text of ['FAKE_EXTERNAL_ORIGIN','FAKE_EXTERNAL_KEY','/api/pilot','2.0-draft.1','Ficha docente','Guardias de razonamiento','SUPABASE_SERVICE_ROLE_KEY','drive.google.com']){
  assert.ok(!code.includes(text),text);
}
console.log('OK isolated v1 guest');
