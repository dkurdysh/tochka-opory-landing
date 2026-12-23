import {landingUrl} from './analytics.ts';

export async function sendFormspree(id:string,email:string,source:'hero'|'final',version:string,consent:boolean){
  if(!/^[a-z0-9]{6,32}$/i.test(id)||!consent||!version)throw new Error('Invalid form configuration or consent');
  const tags=new URL(landingUrl()).searchParams;
  const utm_source=tags.get('utm_source');
  const response=await fetch('https://formspree.io/f/'+id,{
    method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},
    credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(15000),
    body:JSON.stringify({email:email.trim(),source,consent,consentVersion:version,
      ...(utm_source?{utm_source,utm_medium:tags.get('utm_medium'),utm_campaign:tags.get('utm_campaign')}:{})})
  });
  const result=await response.json();
  if(!response.ok||result?.ok!==true||result.errors?.length)throw new Error('Formspree rejected submission');
}
