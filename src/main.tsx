import React,{useEffect,useRef,useState,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import '@fontsource/inter/cyrillic-300-italic.css';
import '@fontsource/inter/cyrillic-500.css';
import '@fontsource/inter/latin-300-italic.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/jetbrains-mono/cyrillic-300.css';
import '@fontsource/jetbrains-mono/cyrillic-400.css';
import '@fontsource/jetbrains-mono/cyrillic-700.css';
import '@fontsource/jetbrains-mono/latin-300.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import {asset,scenarios,quotes,features,privacyCards,faq,socialLinks} from './content';
import {activateAnalytics,deactivateAnalytics,track,type Source} from './analytics';
import {defaultConfig,type Config} from './types';
import Legal from './legal';
import './style.css';
import './helvetica.css';

import {sendFormspree} from './formspree';
const pages=import.meta.env.MODE==='pages';
const formIdPublic=import.meta.env.VITE_FORMSPREE_ID?.trim()??'xpprolpj';
const operatorName=import.meta.env.VITE_OPERATOR_NAME?.trim()||'';
const operatorAddress=import.meta.env.VITE_OPERATOR_ADDRESS?.trim()||'';
const operatorContact=import.meta.env.VITE_OPERATOR_CONTACT?.trim()||'';
const consentVersion=import.meta.env.VITE_CONSENT_VERSION?.trim()||'';
const useFormspree=pages&&import.meta.env.VITE_ENABLE_FORMSPREE==='true'&&
  /^[a-z0-9]{6,32}$/i.test(formIdPublic)&&Boolean(operatorName&&operatorAddress&&operatorContact&&consentVersion);
const staticDemo=pages&&!useFormspree;
// Public counter ID for the GitHub Pages educational demo; production uses server METRICA_ID.
const pagesMetricaId=115231216;
const analyticsPreferenceKey='tochka-analytics-v1';
const clamp=(v:number,min=0,max=1)=>Math.max(min,Math.min(max,v));
const scrollToId=(id:string)=>document.getElementById(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
function useConfig(){
  const [config,setConfig]=useState<Config>(pages?{...defaultConfig,demoMode:staticDemo,metricaId:pagesMetricaId,...(useFormspree?{collectionEnabled:true,operatorName,operatorAddress,operatorContact,consentVersion}:{})}:defaultConfig);
  useEffect(()=>{if(pages)return;fetch('/api/config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(data&&typeof data.collectionEnabled==='boolean')setConfig(data);}).catch(()=>{});},[]);
  return config;
}
function useScrollEffect(callback:()=>void){
  useEffect(()=>{
    let raf=0; const update=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;callback()})};
    update();addEventListener('scroll',update,{passive:true});addEventListener('resize',update);
    return()=>{removeEventListener('scroll',update);removeEventListener('resize',update);cancelAnimationFrame(raf)};
  },[callback]);
}
function Headline({first,second,tag='h2'}:{first:string;second?:string;tag?:'h1'|'h2'}){
  const Tag=tag;return <Tag className="headline">{first}{second&&<em>{second}</em>}</Tag>;
}
function LeadForm({source,config,onSuccess}:{source:'hero'|'final';config:Config;onSuccess:(demo:boolean)=>void}){
  const [email,setEmail]=useState(''),[agreed,setAgreed]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [expanded,setExpanded]=useState(false);const input=useRef<HTMLInputElement>(null);
  const formId='email-'+source;
  async function submit(e:React.FormEvent){
    e.preventDefault();if(busy)return;setError('');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||email.length>254){setError('Проверьте адрес электронной почты');input.current?.focus();return;}
    if(!staticDemo&&!agreed){setError('Подтвердите согласие на обработку данных');return;}
    if(!config.collectionEnabled&&!config.demoMode){setError('Сбор заявок пока недоступен. Попробуйте позже.');return;}
    if(staticDemo){track('waitlist_demo_success',{source});setEmail('');setAgreed(false);onSuccess(true);return;}
    setBusy(true);track('waitlist_submit',{source});
    try{
      if(useFormspree){
        await sendFormspree(formIdPublic,email,source,config.consentVersion,agreed);
        track('waitlist_success',{source});
        setEmail('');setAgreed(false);onSuccess(false);return;
      }
      const response=await fetch('/api/waitlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.trim(),consent:true,consentVersion:config.consentVersion,source})});
      const result=await response.json();
      if(!response.ok||!result.ok)throw new Error('request');
      track(result.demo?'waitlist_demo_success':'waitlist_success',{source});setEmail('');setAgreed(false);onSuccess(Boolean(result.demo));
    }catch{setError('Не удалось отправить заявку. Попробуйте ещё раз.');track('waitlist_error',{source});}
    finally{setBusy(false);}
  }
  return <form className={'lead-form ym-hide-content '+(expanded?'expanded ':'')+(error?'has-error':'')} noValidate onSubmit={submit} id={'form-'+source}>
      <div className="input-shell">
        <label className="sr-only" htmlFor={formId}>Ваш e-mail</label>
        <input disabled={busy} ref={input} id={formId} name="email" type="email" autoComplete="email" className="ym-disable-keys" placeholder="Введите e-mail" value={email} maxLength={254} aria-invalid={Boolean(error)} aria-describedby={formId+'-error'} onFocus={()=>{setExpanded(true);track('waitlist_focus',{source});}} onChange={e=>{setEmail(e.target.value);if(error)setError('')}} required/>
        <button type="submit" className="submit-button" disabled={busy}>{busy?'Отправляем…':<><span className="wide-label">Получить ранний доступ</span><span className="short-label">Получить доступ</span></>}</button>
      </div>
      {!staticDemo&&<label className="form-consent"><input type="checkbox" checked={agreed} onChange={e=>{setAgreed(e.target.checked);if(error)setError('')}} required/><span>Соглашаюсь на <a href="?page=consent" target="_blank" rel="noreferrer">обработку данных</a>. <a href="?page=privacy" target="_blank" rel="noreferrer">Политика</a></span></label>}
      <p className="form-error" id={formId+'-error'} role="status" hidden={staticDemo&&!error}>{error}</p>
    </form>;
}
function Header(){
  const go=(source:Source)=>{track('cta_click',{source});scrollToId('access');};
  return <header className="floating-header"><nav aria-label="Основная навигация">
    <a className="nav-logo" href="#top" aria-label="На главную" onClick={e=>{e.preventDefault();scrollToId('top')}}><img src={asset('b9a5c1148f5eb988.svg')} alt=""/></a>
    <button onClick={()=>scrollToId('how')}>О проекте</button><button className="nav-cta" onClick={()=>go('menu')}>Получить ранний доступ</button>
  </nav></header>;
}
function HeroMedia(){
  const ref=useRef<HTMLVideoElement>(null);
  const [manual,setManual]=useState(false);
  const optedIn=useRef(false);
  const play=useCallback(()=>{
    const v=ref.current;
    if(!v)return;
    v.defaultMuted=true;
    v.muted=true;
    if(!v.hasAttribute('src')||v.error){
      v.src=asset('hero-wind.mp4');
      v.load();
    }
    v.play().catch(()=>{if(v.paused)setManual(true)});
  },[]);
  useEffect(()=>{
    const v=ref.current!;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const network=(navigator as Navigator & {connection?:EventTarget & {saveData?:boolean}}).connection;
    let visible=true;
    function update(){
      if(document.hidden||!visible){v.pause();return}
      if(!optedIn.current&&(reduced.matches||network?.saveData)){
        v.autoplay=false;
        v.pause();
        setManual(true);
        return;
      }
      v.autoplay=true;
      play();
    }
    function preferences(){optedIn.current=false;update()}
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      update();
    });
    observer.observe(v);
    update();
    reduced.addEventListener('change',preferences);
    network?.addEventListener('change',preferences);
    document.addEventListener('visibilitychange',update);
    window.addEventListener('pageshow',update);
    return ()=>{
      observer.disconnect();
      reduced.removeEventListener('change',preferences);
      network?.removeEventListener('change',preferences);
      document.removeEventListener('visibilitychange',update);
      window.removeEventListener('pageshow',update);
      v.pause();
    };
  },[play]);
  return <>
    <video ref={ref} className="hero-photo" poster={asset('hero-poster.webp')} muted loop playsInline aria-hidden="true"
      onPlaying={()=>setManual(false)}
      onPause={e=>{if(e.currentTarget.paused)setManual(true)}}
      onError={()=>setManual(true)}/>
    {manual&&<button type="button" className="hero-play" aria-label="Включить фоновое видео"
      onClick={()=>{optedIn.current=true;play()}}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path fill="currentColor" d="M4 2L16 9 4 16Z"/></svg>
    </button>}
  </>;
}

function Hero({config,onSuccess}:{config:Config;onSuccess:(d:boolean)=>void}){
  const ref=useRef<HTMLElement>(null);
  useScrollEffect(useCallback(()=>{const e=ref.current;if(!e)return;const p=matchMedia('(prefers-reduced-motion: reduce)').matches?0:clamp(scrollY/(innerHeight*.66));e.style.setProperty('--hero-progress',String(p));},[]));
  return <section id="top" className="hero" ref={ref}>
    <div className="hero-frame">
      <HeroMedia/>
      <div className="hero-shade"/>
      <div className="hero-copy"><Headline first="А что, если можно" second="рассказать всё?" tag="h1"/><p className="mono">Персональный ИИ-собеседник, с которым можно говорить обо всём открыто — даже о том, чем сложно поделиться</p></div>
      <LeadForm source="hero" config={config} onSuccess={onSuccess}/>
    </div>
  </section>;
}
function ScenarioVisual({i}:{i:number}){
  const s=scenarios[i];return <div className={'scenario-visual '+s.kind}>
    <img className="scenario-bg" src={asset(s.photo)} alt=""/>
    <div className="scenario-glass">
      <img className="glass-logo desktop-asset" src={asset(i===2?'f9e6cc71e0bef1ca.svg':'7ebdfdf6b38ba1b3.svg')} alt=""/>
      <img className="glass-logo mobile-asset" src={asset('b091914b647bf788.svg')} alt=""/>
      {s.kind==='chat'?<><div className="chat-art desktop-asset"><img src={asset('261146f503b8a6c5.png')} alt="Пример диалога с ИИ-собеседником"/><img src={asset('0ce46ac5300e01f9.png')} alt=""/></div><img className="chat-mobile mobile-asset" src={asset('8b4c9605fe8cdc2c.png')} alt="Пример диалога с ИИ-собеседником"/></>:s.kind==='clock'?<><img className="clock-art desktop-asset" src={asset('71222924dc37af4c.svg')} alt="02:17"/><img className="clock-art mobile-asset" src={asset('94b247a5cc788367.svg')} alt="02:17"/></>:<><img className="voice-art desktop-asset" src={asset('917bd3ff960f73e1.svg')} alt=""/><img className="voice-art mobile-asset" src={asset('64ad8a563ff2f456.png')} alt=""/><span className="voice-caption">Начните общение</span></>}
    </div>
  </div>;
}
function ScenarioCopy({i}:{i:number}){return <div className="scenario-copy"><h3>{scenarios[i].title}</h3><p className="mono">{scenarios[i].description}</p></div>}
function How(){
  const ref=useRef<HTMLDivElement>(null);const stack=useRef<HTMLDivElement>(null);
  useScrollEffect(useCallback(()=>{
    if(!ref.current||!stack.current)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r=ref.current.getBoundingClientRect();const scene=stack.current.clientHeight;
    const p=reduced?0:clamp(-r.top/Math.max(1,r.height-scene),0,1)*2;
    stack.current.querySelectorAll<HTMLElement>('.stack-card').forEach((el,i)=>{
      const d=i-p;
      const base=clamp(d,0,2);const lift=d<0?clamp(-d,0,1.35):0;
      el.style.transform='translate3d(0, '+(base*58-lift*650)+'px,0) scale('+(1-base*.10+Math.min(lift,.4)*.014)+')';
      el.style.opacity=String(d<-.88?clamp(1-(-d-.88)*4):1);
      const copy=el.querySelector<HTMLElement>('.scenario-copy');if(copy){copy.style.opacity=String(clamp(1-Math.abs(d)*1.25));copy.style.transform='translateY('+clamp(d,-1,1)*18+'px)';}
    });
  },[]));
  return <section id="how" className="how section">
    <Headline first="Тот, с кем можно поговорить" second="в любой момент"/>
    <div ref={ref} className="stack-scroll desktop-motion"><div className="stack-scene" ref={stack}>
      {scenarios.map((s,i)=><div className={'stack-card stack-'+i} key={s.kind} style={{zIndex:3-i}}><ScenarioVisual i={i}/><ScenarioCopy i={i}/></div>)}
    </div></div>
    <div className="scenario-mobile snap-track" aria-label="Сценарии общения">{scenarios.map((s,i)=><article className="scenario-mobile-card" key={s.kind}><ScenarioCopy i={i}/><ScenarioVisual i={i}/></article>)}</div>
  </section>;
}
function Quotes(){
  const ref=useRef<HTMLElement>(null);const [alternate,setAlternate]=useState(false);
  useScrollEffect(useCallback(()=>{if(!ref.current)return;const r=ref.current.getBoundingClientRect();const p=clamp((innerHeight-r.top)/(innerHeight+r.height));ref.current.style.setProperty('--quote-p',String(p));setAlternate(p>.54);},[]));
  return <section className="quotes section" ref={ref} aria-label="Когда нужна поддержка">
    <div className="quotes-head"><h2 className={alternate?'out':''}>Не всегда<br/> близкие могут<br/> услышать нас</h2><h2 className={alternate?'in':''}>Иногда нужен<br/> взгляд со стороны</h2></div>
    {quotes.map((q,i)=><div className={'quote-unit quote-'+i} key={q.photo}><img className="quote-photo" src={asset(q.photo)} alt="" loading="lazy"/><blockquote><img src={asset('94b8b17fe25b9bab.svg')} alt=""/>{q.text}</blockquote></div>)}
  </section>;
}
function Dots({count,current,onClick}:{count:number;current:number;onClick:(i:number)=>void}){return <div className="dots" aria-label="Переключение карточек">{Array.from({length:count},(_,i)=><button key={i} aria-label={'Карточка '+(i+1)} aria-current={i===current} onClick={()=>onClick(i)}><span/></button>)}</div>;}
function Features(){
  const [index,setIndex]=useState(0),[expanded,setExpanded]=useState<number|null>(null);const trackRef=useRef<HTMLDivElement>(null);
  const select=(i:number)=>{const parent=trackRef.current;const el=parent?.children[i] as HTMLElement|undefined;if(el&&parent)parent.scrollTo({left:el.offsetLeft-parent.offsetLeft-16,behavior:'smooth'});setIndex(i)};
  return <section id="features" className="features section">
    <img className="section-photo" src={asset('a50d0aca036291de.png')} alt="" loading="lazy"/>
    <Headline first="Что вам нужно" second="именно сейчас?"/>
    <div className="feature-cards snap-track" ref={trackRef} onScroll={()=>{const e=trackRef.current;if(e&&e.children.length){const step=(e.children[1] as HTMLElement).offsetLeft-(e.children[0] as HTMLElement).offsetLeft;setIndex(clamp(Math.round(e.scrollLeft/step),0,2));}}}>
      {features.map((f,i)=><button key={f.title} type="button" className={'feature-card feature-'+i+(expanded===i?' open':'')} aria-expanded={expanded===i} onMouseEnter={()=>{if(matchMedia('(hover:hover)').matches)track('feature_open',{index:i})}} onClick={()=>{setExpanded(expanded===i?null:i);track('feature_open',{index:i});}}>
        <div className="feature-front"><img className="feature-graphic desktop-asset" src={asset(f.graphic)} alt=""/><img className="feature-graphic mobile-asset" src={asset('mobileGraphic' in f?f.mobileGraphic:f.graphic)} alt=""/><h3>{f.title}</h3></div><div className="feature-back"><p>{f.description}</p></div>
      </button>)}
    </div><div className="mobile-only"><Dots count={3} current={index} onClick={select}/></div>
  </section>;
}
function Privacy(){
  const ref=useRef<HTMLDivElement>(null),sticky=useRef<HTMLDivElement>(null);
  useScrollEffect(useCallback(()=>{if(!ref.current||!sticky.current)return;const r=ref.current.getBoundingClientRect();const p=clamp(-r.top/Math.max(1,r.height-sticky.current.clientHeight));sticky.current.style.setProperty('--privacy-p',String(p));},[]));
  const card=(i:number)=><article className={'privacy-card privacy-'+i} key={i}><div className="privacy-photo"><img src={asset(privacyCards[i].photo)} alt="" loading="lazy"/></div><div className="privacy-copy"><h3>{privacyCards[i].title}</h3><p className="mono">{privacyCards[i].description}</p></div></article>;
  return <section id="privacy" className="privacy section"><Headline first="Говорите о том, что волнует," second="не беспокоясь о приватности"/><div className="privacy-scroll desktop-motion" ref={ref}><div className="privacy-sticky" ref={sticky}>{privacyCards.map((_,i)=>card(i))}</div></div><div className="privacy-mobile">{privacyCards.map((_,i)=>card(i))}</div></section>;
}
function FAQ(){const [open,setOpen]=useState<number[]>([]);return <section className="faq section" id="faq"><Headline first="Если остались вопросы"/><div className="faq-list">{faq.map(([q,a],i)=>{const active=open.includes(i);return <article className={'faq-item'+(active?' active':'')} key={q}><h3><button aria-expanded={active} aria-controls={'faq-answer-'+i} onClick={()=>{setOpen(old=>active?old.filter(x=>x!==i):[...old,i]);if(!active)track('faq_open',{index:i});}}>{q}<img src={asset('5c78738bccd6f283.svg')} alt=""/></button></h3><div id={'faq-answer-'+i} className="faq-answer" aria-hidden={!active}><div><p>{a}</p></div></div></article>})}</div></section>}
function FinalCTA({config,onSuccess}:{config:Config;onSuccess:(d:boolean)=>void}){return <section className="final-cta" id="access"><img className="section-photo" src={asset('de05778b29267f8e.png')} alt="" loading="lazy"/><div className="final-shade"/><div className="final-content"><Headline first="Сделайте первый шаг" second="к пониманию своих чувств"/><LeadForm source="final" config={config} onSuccess={onSuccess}/></div></section>}
function Footer({demo}:{demo:boolean}){return <footer className="site-footer"><div className="footer-inner">
  <div className="footer-main"><Headline first="Искать понимание." second="Находить опору"/><button className="black-button" onClick={()=>{track('cta_click',{source:'footer'});scrollToId('access')}}>Получить ранний доступ</button></div>
  <div className="footer-info"><div className="footer-links"><div><p>Проект</p><a href="#how">О нас</a><a href="#features">Как это работает?</a></div><div><p>Социальные сети</p>{socialLinks.map(s=><a href={s.href} key={s.name} target="_blank" rel="noreferrer" onClick={()=>track(s.goal)}>{s.name}</a>)}</div><div><p>Над проектом работали</p><span>Курдыш Дарина</span><span>Гриднев Сергей</span></div></div>
  <div className="legal-links"><a href="?page=privacy">Политика конфиденциальности</a><a href="?page=consent">Согласие на обработку данных</a></div>
  <div className="footer-disclaimer"><div><img src={asset('9dbefa09f23b71f1.svg')} alt=""/> <b>2026</b></div><p>Сервис эмоциональной поддержки. Не заменяет профессиональную психологическую помощь</p>{demo&&<p>Учебный прототип. Заявки не отправляются.</p>}</div></div>
  </div><div className="wordmark"><img className="desktop-asset" src={asset('9d79da6c0bc7ea5f.svg')} alt="Точка опоры"/><img className="mobile-asset" src={asset('84c544d0b202e549.svg')} alt="Точка опоры"/></div></footer>}
function SuccessModal({close}:{close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);useEffect(()=>{const d=dialog.current;if(d){d.showModal();d.querySelector<HTMLElement>('#modal-heading')?.focus({preventScroll:true});const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{d.close();document.body.style.overflow=old;}}},[]);
  return <dialog ref={dialog} className="success-modal" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}} aria-labelledby="modal-heading"><div className="modal-inner"><button className="modal-close" aria-label="Закрыть" onClick={close}><img src={asset('c54ed66d6e93fc86.svg')} alt=""/></button><img src={asset('7f1e4b792926970e.svg')} alt=""/><h2 id="modal-heading" tabIndex={-1}>Скоро поговорим</h2><p className="mono">Спасибо за доверие. Мы напишем вам, когда откроется доступ</p><button className="modal-ok" onClick={close}>Хорошо</button></div></dialog>
}
function App(){
 const config=useConfig();
 const [success,setSuccess]=useState<boolean|null>(null);
 const [cookies,setCookies]=useState(false);const [analyticsChoice,setAnalyticsChoice]=useState<string|null>(()=>{try{return localStorage.getItem(analyticsPreferenceKey)}catch{return null}});
 const seen=useRef(new Set<number>());
 useEffect(()=>{if(config.metricaId&&analyticsChoice==='yes')activateAnalytics(config.metricaId);else deactivateAnalytics();},[config.metricaId,analyticsChoice]);
 useScrollEffect(useCallback(()=>{const depth=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*100;[25,50,75,100].forEach(n=>{if(depth>=n-1&&!seen.current.has(n)){seen.current.add(n);track(('scroll_'+n) as 'scroll_25'|'scroll_50'|'scroll_75'|'scroll_100')}})},[]));
 const choose=(value:string)=>{try{localStorage.setItem(analyticsPreferenceKey,value)}catch{}setAnalyticsChoice(value);setCookies(false)};
 const page=new URLSearchParams(location.search).get('page');
 const dismissCookies=()=>analyticsChoice?setCookies(false):choose('no');
 const analyticsPanel=(cookies||Boolean(config.metricaId&&!analyticsChoice))&&<aside className="cookie-panel" role="region" aria-label="Настройки аналитики">
   <h3>Немного о cookie</h3>
   <button type="button" className="cookie-close" aria-label="Закрыть" onClick={dismissCookies}/>
   <p>Мы используем cookie и Яндекс Метрику, чтобы анализировать посещения и улучшать сайт. Аналитика включается только с вашего согласия. При отказе сайт продолжит работать.</p>
   <a className="cookie-policy" href={page==='privacy'?'#cookie-policy':'?page=privacy'}>Политика конфиденциальности</a>
   <div className="cookie-actions"><button type="button" className="cookie-decline" onClick={()=>choose('no')}>Отклонить</button><button type="button" className="black-button" onClick={()=>choose('yes')}>Принять</button></div>
 </aside>;
 if(page==='privacy'||page==='consent') return <><Legal type={page} config={config} onCookies={()=>setCookies(true)}/>{analyticsPanel}</>;
 return <><Header/><main className="landing-main"><Hero config={config} onSuccess={setSuccess}/><How/><Quotes/><Features/><Privacy/><FAQ/><FinalCTA config={config} onSuccess={setSuccess}/></main><Footer demo={config.demoMode&&!config.collectionEnabled}/>{success!==null&&<SuccessModal close={()=>setSuccess(null)}/>}
 {analyticsPanel}</>
}
createRoot(document.getElementById('root')!).render(<App/>);
