// Run after simulating a Vercel build. No credentials required.
import assert from 'node:assert/strict';
import handler from '../../api/pilot.js';
const res={setHeader(){},end(data){this.data=data}};
await handler({method:'POST',headers:{'content-type':'application/json'},body:{op:'menu'}},res);
if(process.argv.includes('--closed')){
  assert.equal(res.statusCode,404);
}else{
  assert.equal(res.statusCode,200);
  assert.equal(JSON.parse(res.data).length,Number(process.env.EXPECT_CASES??4));
}
console.log('OK',res.statusCode);
