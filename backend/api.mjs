const json = (body, status = 200) => Response.json(body, {status, headers: {'Cache-Control':'no-store'}});
const fail = (status,error) => json({error},status);
const id = () => crypto.randomUUID().replaceAll('-','').slice(0,16);
const buckets = new Map();
function allowed(request,path,limit) {
  const minute = Math.floor(Date.now()/60000);
  const visitor = request.headers.get('x-shipsite-qa-visit') || request.headers.get('cf-connecting-ip') || 'local';
  const key = path + ':' + visitor;
  if (buckets.size > 8192) for (const [k,b] of buckets) if(b.minute !== minute) buckets.delete(k);
  let b = buckets.get(key);
  if (b?.minute !== minute) buckets.set(key,b={minute,count:0});
  return ++b.count <= limit;
}
async function contact(request,db,data) {
  const email = typeof data.email==='string' ? data.email.trim() : '';
  const message = typeof data.message==='string' ? data.message.trim() : '';
  const name = typeof data.name==='string' ? data.name.trim() : '';
  const key = request.headers.get('Idempotency-Key') || data.idempotency_key || null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254 || !message || message.length>4000 || name.length>160 || (key && (typeof key!=='string'||key.length>128))) return fail(400,'invalid_request');
  const payload=JSON.stringify({name,email,message});
  const result=await db.prepare('INSERT INTO shipsite_contact_messages(id,path,payload,created_at,request_key) VALUES (?,?,?,?,?) ON CONFLICT(request_key) DO NOTHING').bind('msg_'+id(),'/contact/',payload,new Date().toISOString(),key).run();
  if(!result.meta.changes){
    const row=await db.prepare('SELECT payload FROM shipsite_contact_messages WHERE request_key=?').bind(key).first();
    if(row?.payload!==payload) return fail(409,'idempotency_conflict');
  }
  return json({ok:true});
}
const names = new Set(['page_view','task_start','task_complete','task_error','price_view','cta_click','paywall_shown','download','tool_view','tool_start','tool_complete','tool_error','export','share','first_paid_use']);
const keys = new Set(['tool','operation','capability','reason','error','format','duration','duration_ms','ms','retry','probe','plan','product','tier','moment','where','offer','variant','experiment','experiment_id','variant_id','plan_id','offer_id','entrance','utm_source','referrer','action','mode','state','elapsed_ms','success','code']);
async function events(db,{name,path,props}) {
  if(!names.has(name)||typeof path!=='string'||!/^\/(?:[a-z0-9-]+\/)*$/.test(path)||path.length>150) return fail(400,'invalid_request');
  // Aggregate collection only. No query, session, order or attempt identifiers.
  const safe={};
  for (const [k,v] of Object.entries(props||{})) {
    if(keys.has(k) && (typeof v==='boolean'||Number.isFinite(v)|| (typeof v==='string'&&/^[\w .:/-]{1,96}$/.test(v)))) safe[k]=v;
  }
  await db.batch([
    db.prepare('INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES (?,?,?,?,?,?)').bind('evt_'+id(),name,path,JSON.stringify(safe),new Date().toISOString(),''),
    db.prepare('DELETE FROM shipsite_events WHERE occurred_at < ?').bind(new Date(Date.now()-90*86400000).toISOString())
  ]);
  return json({ok:true});
}
export async function api(request,env){
  const {pathname:path,origin}=new URL(request.url);
  const method=request.method;
  if (method==='POST' && request.headers.has('Origin') && request.headers.get('Origin')!==origin) return fail(403,'origin_denied');
  if(!allowed(request,path,path==='/api/_site/contact'?6:180)) return fail(429,'rate_limited');
  if(path.startsWith('/api/pay/')) return fail(503,'payments_not_connected');
  switch(method+' '+path){
    case 'GET /api/auth/config':return json({sign_in_ready:false});
    case 'GET /api/auth/google/start':return request.headers.get('accept')?.includes('text/html') ? Response.redirect(origin+'/') : fail(409,'google_auth_not_configured');
    case 'GET /api/auth/google/callback':return Response.redirect(origin+'/');
    case 'GET /api/auth/me':return json({user:null});
    case 'POST /api/auth/logout':return json({ok:true});
    case 'GET /api/entitlements':return json({plan:'free',remaining:null,resets_at:null});
    case 'POST /api/exports/authorize':return fail(401,'sign_in_required');
    case 'POST /api/_site/contact':
    case 'POST /api/_site/events':break;
    default:return fail(404,'not_found');
  }
  if(Number(request.headers.get('content-length'))>16384)return fail(413,'body_too_large');
  let data;
  try {
    const bytes=await request.arrayBuffer();
    if(bytes.byteLength>16384)return fail(413,'body_too_large');
    data=JSON.parse(new TextDecoder().decode(bytes));
    if(!data || typeof data!=='object')return fail(400,'invalid_request');
  }catch{return fail(400,'invalid_request')}
  try{return path==='/api/_site/events' ? await events(env.DB,data) : await contact(request,env.DB,data)}
  catch{return fail(503,'storage_unavailable')}
}
