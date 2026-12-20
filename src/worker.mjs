import {Hono} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import {HTTPFacilitatorClient} from '@x402/core/server';
import {ExactEvmScheme} from '@x402/evm/exact/server';
import {paymentMiddleware,x402ResourceServer} from '@x402/hono';
import {compareBatch} from './batch.mjs';
import {recipient} from './recipient.mjs';
const app = new Hono();
const example = {captures:[['Program A invoke [1]','Program A success'],['Program A invoke [1]','Program A failed: custom program error: 0x1']]};
const server = new x402ResourceServer(new HTTPFacilitatorClient({url:'https://facilitator.payai.network'}))
  .register('eip155:8453',new ExactEvmScheme());
const pay = paymentMiddleware({'POST /v1/compare':{
  accepts:{scheme:'exact',network:'eip155:8453',payTo:recipient,price:'$0.10'},
  description:'Compare up to 20 Solana log captures against the first capture.',mimeType:'application/json'
}},server);
app.get('/',c=>c.html(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Solana Log Batch API</title><main style="font:18px/1.5 system-ui;max-width:50rem;margin:3rem auto;padding:1rem">
<h1>Solana Log Batch API</h1><p>Compare 2–20 transaction log captures against the first capture. The report includes program counts, failures, incomplete frames and changes. Raw log messages are omitted.</p>
<p>Price: 0.10 USDC on Base per comparison using x402 V2.</p>
<p><a href="/example">Example request and result</a> · <a href="/.well-known/paycheck.json">Payment information</a></p>
<pre>POST /v1/compare
Content-Type: application/json

{"captures":[["Program A invoke [1]","Program A success"],["Program A invoke [1]","Program A failed: error"]]}</pre>
<p>Supply a valid x402 payment signature after receiving HTTP 402. Review logs for sensitive information before sending. Inputs are processed in memory.</p>
<p>For a C$1,000 scoped integration review and walkthrough, email <a href="mailto:jeremy@jeremycarter.ca">jeremy@jeremycarter.ca</a>.</p></main></html>`));
app.get('/example',c=>c.json({request:example,result:compareBatch(example)}));
app.get('/.well-known/paycheck.json',c=>c.json({payTo:[recipient],requests:{'/v1/compare':{method:'POST',headers:{'Content-Type':'application/json'},body:example}}}));
app.use('/v1/compare',bodyLimit({maxSize:262144}));
app.post('/v1/compare',async(c,next)=>{
  if(c.req.header('payment-signature')) {
    try { c.set('result',compareBatch(await c.req.json())); }
    catch(e) { return c.json({error:e.message},400); }
  }
  const response = await pay(c,next);
  if(response?.status===402 && response.headers.has('payment-required')) {
    const headers=new Headers(response.headers);
    headers.set('Content-Type','application/json');headers.set('Cache-Control','no-store');
    return new Response(atob(headers.get('payment-required')),{status:402,headers});
  }
  return response;
},c=>c.get('result') ? c.json(c.get('result')) : c.json({error:'Payment signature required'},400));
export default app;
