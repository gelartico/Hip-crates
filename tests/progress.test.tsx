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
