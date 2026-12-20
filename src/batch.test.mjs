import test from 'node:test';
import assert from 'node:assert/strict';
import {compareBatch} from './batch.mjs';
test('reports changed programs without log messages',()=>{
 const r=compareBatch({captures:[['Program A invoke [1]','Program log: secret','Program A success'],['Program A invoke [1]','Program A failed: error']]});
 assert.equal(r.changes[0].programs[0].after.failed,1);
 assert.ok(!JSON.stringify(r).includes('secret'));
});
test('rejects insufficient captures',()=>assert.throws(()=>compareBatch({captures:[[]]})));
test('preserves incomplete invocation warnings',()=>assert.equal(compareBatch({captures:[[],['Program A invoke [1]']]}).captures[1].warnings.length,1));
