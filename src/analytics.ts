// No personal data, e-mail, free-form content, or IDs are forwarded to Metrica.
export type Source='hero'|'final'|'menu'|'footer';
type Goal='waitlist_focus'|'waitlist_submit'|'waitlist_success'|'waitlist_demo_success'|'waitlist_error'|'cta_click'|'faq_open'|'feature_open'|'social_dzen'|'social_telegram'|'social_threads'|'scroll_25'|'scroll_50'|'scroll_75'|'scroll_100';
declare global { interface Window { ym?: ((...args: unknown[])=>void)&{a?:unknown[][];l?:number}; } }
let activeId:number|undefined;
let enabled=false;
const safeParams=(params?:{source?:Source;index?:number})=>params?{...(params.source?{source:params.source}:{}),...(Number.isFinite(params.index)?{index:params.index}: {})}:undefined;
export function track(goal:Goal, params?:{source?:Source;index?:number}){
  if(enabled && activeId && window.ym) window.ym(activeId,'reachGoal',goal,safeParams(params));
}
// Only pass known campaign tags. Never forward the full query or fragment.
export function landingUrl(){
  const url=new URL(location.origin+location.pathname);
  const tags=new URLSearchParams(location.search);
  const source=tags.get('utm_source');
  if(source && ['telegram','dzen','threads'].includes(source)){
    url.searchParams.set('utm_source',source);
    if(tags.get('utm_medium')==='social')url.searchParams.set('utm_medium','social');
    if(tags.get('utm_campaign')==='early_access')url.searchParams.set('utm_campaign','early_access');
    const content=tags.get('utm_content');
    if(content && /^(profile|bio|pinned|post_[0-9]{1,5}|article_[0-9]{1,5}|chatgpt_psychologist|relationship_crisis|loneliness)$/.test(content)){
      url.searchParams.set('utm_content',content);
    }
  }
  return url.href;
}
export function activateAnalytics(id:number){
  if(!Number.isSafeInteger(id)||id<1) return;
  if(enabled) return;
  activeId=id;enabled=true;
  if(!window.ym){
    const ym=((...args:unknown[])=>{ (ym.a??=[]).push(args); }) as NonNullable<Window['ym']>;
    ym.l=Date.now(); window.ym=ym;
    const script=document.createElement('script');script.async=true;script.src='https://mc.yandex.ru/metrika/tag.js?id='+id;script.referrerPolicy='strict-origin';script.dataset.metrica='true';document.head.appendChild(script);
  }
  window.ym(id,'init',{clickmap:false,trackLinks:false,accurateTrackBounce:true,webvisor:false,ecommerce:false,trackHash:false,defer:true});
  window.ym(id,'hit',landingUrl());
}
export function deactivateAnalytics(){
  if(enabled && activeId)window.ym?.(activeId,'destruct');
  enabled=false;activeId=undefined;
}
