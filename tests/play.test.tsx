import assert from 'node:assert/strict';
import {test} from 'node:test';
import {daily,dayKey,practice,newRound,getRound,saveRound,recordGuest,guestHistory,clearPractice} from '../src/account/play';
import {modeFor} from '../scripts/buildMode';
import {stats} from '../src/account/stats';
import type {Result} from '../src/account/backend';

const catalog=Array.from({length:16},(_,i)=>({id:'case-'+i,title:'',system:String(i%4)}));
const today=new Date('2026-01-01T03:00:00Z');
const yesterday=new Date(+today-1);
const row=(id:number,passed:number,date:Date):Result=>({id:String(id),passed,case_id:'case-'+id,version:'831a815-v1',
  finished_at:date.toISOString(),criteria:1,xp:passed*100,outcome:passed?'acertada':'no acertada',system_id:String(id%4)});

test('Aislamiento por omisión incluso cuando el proveedor hereda variables públicas',()=>{
  const cloud={VERCEL:'1',VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'preview/gamificacion-integral'};
  for(const name of ['local-accounts','production','pilot','development']){
    assert.deepEqual(modeFor(name,cloud),{beta:true,local:false,pilot:false,legacy:false});
    for(const env of [{...cloud,VERCEL_ENV:'production'},{...cloud,VERCEL_GIT_COMMIT_REF:'wrong'}])
      assert.ok(!Object.values(modeFor(name,env)).some(Boolean));
  }
  assert.equal(modeFor('production',{...cloud,VERCEL_GIT_COMMIT_REF:'preview/cuentas-progreso'}).legacy,false);
  assert.ok(modeFor('production',{...cloud,VERCEL_GIT_COMMIT_REF:'preview/razonamiento-v2'}).pilot);
  assert.throws(()=>modeFor('local-accounts',{TEST_SUPABASE_URL:'https://invalid.example'}));
  assert.ok(modeFor('local-accounts',{TEST_SUPABASE_URL:'http://127.0.0.1:5415',TEST_ANON_KEY:'test'}).local);
});
test('Rotación completa y racha al cambiar de año en Argentina',()=>{
  assert.equal(dayKey(yesterday),'2025-12-31');
  assert.equal(dayKey(today),'2026-01-01');
  assert.notEqual(daily(catalog,yesterday),daily(catalog,today));
  assert.equal(new Set(catalog.map((_,i)=>daily(catalog,new Date(+today+i*86400000)).id)).size,16);
  const rows=[row(0,0,today),row(1,0,today),row(2,1,yesterday),row(3,0,new Date(+today-2*86400000))];
  assert.equal(stats(rows,today).streak,3);
  assert.equal(stats(rows,new Date(+today+2*86400000)).streak,0);
  assert.equal(stats([{...rows[0],outcome:'sin responder'}],today).streak,0);
  assert.equal(practice(catalog,rows,today).badges[2].earned,true);
  assert.equal(stats(rows,today).xp,100);
});
test('Sin premios por repetir y sin recomendaciones de terceros',()=>{
  const rows=[row(0,1,today),row(0,0,yesterday),row(1,0,yesterday)];
  const p=practice(catalog,rows,today);
  assert.equal(p.badges[1].earned,true);
  assert.equal(p.focus?.id,'case-1');
  assert.equal(p.badges[4].earned,false);
  assert.equal(practice(catalog,[rows[0],rows[0]],today).badges[1].earned,false);
  assert.equal(practice(catalog,[rows[0]],today).weak,false);
  assert.equal(stats([rows[0],...rows],today).xp,100);
  assert.equal(practice(catalog,[0,4,8,12].map(i=>row(i,1,today)),today).badges[4].earned,true);
});
test('Pausa por jugador, sistemas distintos y práctica local sin XP',()=>{
  const data=new Map<string,string>();
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>data.get(k),
    setItem:(k:string,v:string)=>data.set(k,v),removeItem:(k:string)=>data.delete(k)},configurable:true});
  const route=newRound(catalog,[]);
  assert.equal(route.ids.length,4);
  saveRound('student',{...route,at:2});
  assert.equal(getRound('student',catalog)?.at,2);
  assert.equal(getRound(null,catalog),undefined);
  saveRound('student',{...route,at:4});
  assert.equal(getRound('student',catalog),undefined);
  saveRound(null,{ids:['case-0','case-4','case-5'],at:1});
  assert.equal(getRound(null,catalog),undefined);
  for(let i=0;i<80;i++)recordGuest('PLE-02',1,1);
  assert.equal(guestHistory().length,64);
  assert.equal(stats(guestHistory()).xp,0);
  clearPractice();
  assert.equal(data.size,0);
});
