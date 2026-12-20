import express from 'express';
import helmet from 'helmet';
import {rateLimit} from 'express-rate-limit';
import pg from 'pg';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const app=express();
app.disable('x-powered-by');
const env=process.env;
const port=Number(env.PORT||8787), host=env.HOST||'127.0.0.1';
const demoMode=env.DEMO_MODE==='true'&&env.NODE_ENV!=='production';
const version=env.CONSENT_VERSION||'2026-12-draft';
const operatorName=env.OPERATOR_NAME||'',operatorAddress=env.OPERATOR_ADDRESS||'',operatorContact=env.OPERATOR_CONTACT||'';
const metricaId=/^\d+$/.test(env.METRICA_ID||'')?Number(env.METRICA_ID):null;
const collectionEnabled=env.ENABLE_COLLECTION==='true'&&Boolean(env.DATABASE_URL&&env.PUBLIC_ORIGIN&&operatorName&&operatorAddress&&operatorContact&&version&&!version.endsWith('-draft'));
const pool=collectionEnabled?new pg.Pool({connectionString:env.DATABASE_URL,connectionTimeoutMillis:5000,max:5}):null;
if(pool)pool.on('error',()=>console.error('Database pool unavailable'));
if(env.TRUST_PROXY==='1')app.set('trust proxy',1);
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'","https://mc.yandex.ru","https://mc.yandex.com"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:","https://mc.yandex.ru","https://mc.yandex.com"],connectSrc:["'self'","https://mc.yandex.ru","https://mc.yandex.com"],fontSrc:["'self'"],frameAncestors:["'none'"]}},crossOriginEmbedderPolicy:false,strictTransportSecurity:env.NODE_ENV==='production'?undefined:false}));
app.use('/api',express.json({limit:'4kb'}));
app.get('/api/config',(_req,res)=>{
  res.set('Cache-Control','no-store').json({collectionEnabled,demoMode,metricaId,consentVersion:version,operatorName,operatorAddress,operatorContact});
});
app.get('/api/health',async(_req,res)=>{
  if(!pool)return res.json({ok:true,collectionEnabled:false});
  try{await pool.query('SELECT 1');res.json({ok:true,collectionEnabled});}catch{res.status(503).json({ok:false,collectionEnabled:false});}
});
const limiter=rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:'draft-8',legacyHeaders:false,message:{ok:false,error:'too_many_requests'}});
app.post('/api/waitlist',limiter,async(req,res)=>{
  res.set('Cache-Control','no-store');
  // Same-origin production writes. No permissive CORS; no logging of request body.
  if(collectionEnabled && req.get('origin')!==env.PUBLIC_ORIGIN)return res.status(403).json({ok:false,error:'origin'});
  if(!req.is('application/json'))return res.status(415).json({ok:false,error:'content_type'});
  const {email,consent,consentVersion,source}= req.body||{};
  if(typeof email!=='string'||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||!['hero','final'].includes(source))
    return res.status(400).json({ok:false,error:'invalid_input'});
  if(consent!==true||consentVersion!==version)return res.status(400).json({ok:false,error:'consent_required'});
  if(demoMode&&!collectionEnabled)return res.json({ok:true,demo:true});
  if(!collectionEnabled||!pool)return res.status(503).json({ok:false,error:'collection_disabled'});
  try{
    await pool.query('INSERT INTO waitlist (email,consent_version,source) VALUES ($1,$2,$3) ON CONFLICT (lower(email)) DO NOTHING',[email.trim().toLowerCase(),consentVersion,source]);
    // Do not leak whether the provided e-mail already exists.
    return res.json({ok:true,demo:false});
  }catch{console.error('Waitlist insert failed');return res.status(503).json({ok:false,error:'unavailable'});}
});
const dist=path.join(root,'dist');
if(existsSync(dist))app.use(express.static(dist,{index:'index.html',maxAge:0}));
app.use('/api',(_req,res)=>res.status(404).json({ok:false,error:'not_found'}));
app.use((err,_req,res,_next)=>{const status=err.status===413?413:400;res.status(status).json({ok:false,error:'invalid_request'});});
app.listen(port,host,()=>console.log('Tochka Opory server on '+host+':'+port+'; collection '+(collectionEnabled?'enabled':demoMode?'demo':'disabled')));
