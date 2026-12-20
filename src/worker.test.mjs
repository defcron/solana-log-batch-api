import test from 'node:test';
import assert from 'node:assert/strict';
import app from './worker.mjs';
test('unsigned requests return a self-contained x402 v2 quote',async()=>{
 const r=await app.request('https://example.com/v1/compare',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
 assert.equal(r.status,402);
 const q=await r.json();
 assert.equal(q.x402Version,2);assert.equal(q.accepts[0].amount,'100000');
 assert.deepEqual(JSON.parse(atob(r.headers.get('payment-required'))),q);
});
