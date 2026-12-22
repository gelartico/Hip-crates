import test from 'node:test';
import assert from 'node:assert/strict';
import {migration as sql} from '../scripts/rubrics';
import {readFileSync} from 'node:fs';
import {stats} from '../src/account/stats';
import type {Result} from '../src/account/backend';

test('La migración conserva las 16 rúbricas de la versión estudiantil',()=>{

  assert.equal(sql.trim().split('\n').length,17);
  assert.equal(sql,readFileSync('supabase/migrations/20261222000200_rubrics.sql','utf8'));
});
test('XP por mejor resultado, promedio por intento y racha por día argentino',()=>{
  const result=(case_id:string,finished_at:string,xp=100):Result=>({
    case_id,finished_at,xp,id:'test',version:'v1',system_id:'test',passed:xp/100,criteria:1,outcome:'test'
  });
  const rows=[result('a','2026-05-07T02:59Z'),result('a','2026-05-07T03:00Z',0),
    result('b','2026-05-07T04:00Z'),result('c','2026-05-08T02:00Z')];
  const now=new Date('2026-05-08T14:00Z');
  assert.deepEqual(stats(rows,now),{xp:300,level:2,performance:75,streak:2,mastered:new Set(['a','b','c'])});
  assert.equal(stats(rows,new Date('2026-05-09T03:00Z')).streak,0);
  assert.equal(stats([],now).performance,null);
});

import {movement,receipt} from '../src/account/rewards';

test('XP netos de la entrega confirmada, sin atribuir logros de otra partida',()=>{
  const row=(id:string,case_id:string,xp:number):Result=>({
    id,case_id,xp,version:'v1',system_id:'respiratorio',finished_at:'2026-01-15T15:00Z',passed:1,criteria:1,outcome:'test'
  });
  const rows=[row('6','a',100),row('5','a',100),row('4','a',67),row('3','a',33),row('2','b',100),row('1','c',100)];
  const attempt=(id:string)=>receipt(rows,id,'a',['a','b','c']);
  assert.equal(attempt('4').earned,34);
  assert.equal(attempt('4').badge,false);
  assert.equal(attempt('5').earned,33);
  assert.equal(attempt('5').levelUp,true);
  assert.equal(attempt('5').badge,true);
  assert.equal(attempt('6').earned,0);
  assert.equal(attempt('6').levelUp,false);
  assert.equal(attempt('6').badge,false);
  assert.throws(()=>attempt('2'));
  assert.throws(()=>attempt('no existe'));
});
test('Posición mensual del servidor, sin inventar ascensos al cambiar de temporada',()=>{
  const row={scope:'campus',place:3,month:'2026-02'};
  const before=[{...row,place:5}];
  assert.equal(movement(before,row,'2026-02-01T03:00Z'),2);
  assert.equal(movement(before,row,'2026-02-01T02:59Z'),0);
  assert.equal(movement([],row,'2026-02-01T03:00Z'),0);
  assert.equal(movement(before,{...row,place:undefined},'2026-02-01T03:00Z'),0);
});
