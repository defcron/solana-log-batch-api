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
app.get('/llms.txt',c=>c.text(`# Solana Log Batch API
Compare 2–20 Solana log captures. POST JSON to /v1/compare. Price 0.10 USDC on Base via x402 V2.
- [Example](/example)
- [OpenAPI](/openapi.json)
- [Payment information](/.well-known/paycheck.json)
`));
app.get('/openapi.json',c=>c.json({
  openapi:'3.1.0',info:{title:'Solana Log Batch API',version:'1.0.0',
    description:'Compare invocation counts and outcomes across Solana log captures.'},
  paths:{'/v1/compare':{post:{operationId:'compareSolanaLogs',
    'x-payment-info':{protocols:[{x402:{}}],price:{mode:'fixed',currency:'USD',amount:'0.10'}},
    requestBody:{required:true,content:{'application/json':{schema:{type:'object',required:['captures'],
      properties:{captures:{type:'array',minItems:2,maxItems:20,items:{type:'array',items:{type:'string'}}}}},example}}},
    responses:{'200':{description:'Capture summaries and changes'},'400':{description:'Invalid input'},'402':{description:'Payment required'}}
  }}}
}));
app.get('/.well-known/x402',c=>c.json({x402Version:2,name:'Solana Log Batch API',resources:[{
  url:new URL('/v1/compare',c.req.url).href,method:'POST',network:'eip155:8453',price_usdc:'0.10',
  description:'Compare Solana log captures',example_url:new URL('/example',c.req.url).href,probe_body:example
}]}));
app.onError(()=>new Response(JSON.stringify({error:'Service temporarily unavailable'}),{
  status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}
}));
app.get('/.well-known/paycheck.json',c=>c.json({payTo:[recipient],requests:{'/v1/compare':{method:'POST',headers:{'Content-Type':'application/json'},body:example}}}));
app.get('/v1/compare',c=>c.json({
  name:'Solana Log Batch API',method:'POST',price:'0.10 USDC',network:'eip155:8453',
  documentation:new URL('/openapi.json',c.req.url).href,example:new URL('/example',c.req.url).href
}));
app.use('/v1/compare',bodyLimit({maxSize:262144}));
app.post('/v1/compare',async(c,next)=>{
  if(!c.req.header('payment-signature')) {
    const quote = {
      x402Version:2,error:'Payment required',
      resource:{url:c.req.url,description:'Compare up to 20 Solana log captures against the first capture.',mimeType:'application/json'},
      accepts:[{scheme:'exact',network:'eip155:8453',amount:'100000',
        asset:'0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
        maxTimeoutSeconds:300,extra:{name:'USD Coin',version:'2'},payTo:recipient}]
    };
    return new Response(JSON.stringify(quote),{status:402,headers:{
      'Content-Type':'application/json','Cache-Control':'no-store',
      'Payment-Required':btoa(JSON.stringify(quote)),
      'Access-Control-Expose-Headers':'Payment-Required, Payment-Response'
    }});
  }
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
