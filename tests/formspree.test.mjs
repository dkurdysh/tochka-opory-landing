import {sendFormspree} from '../src/formspree.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
test('Only allowed fields reach Formspree after consent',async t=>{
  let count=0;
  let status=200;
  globalThis.location=new URL('https://example.org/?utm_source=threads&utm_campaign=early_access&utm_medium=social&utm_content=loneliness&private=secret');
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    count++;
    assert.equal(url,'https://formspree.io/f/mocktest');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.deepEqual(JSON.parse(options.body),{email:'test@example.org',source:count===1?'hero':'final',consent:true,consentVersion:'test',utm_source:'threads',utm_medium:'social',utm_campaign:'early_access'});
    return Response.json({ok:status===200},{status});
  });
  const submit=(source,consent=true,id='mocktest')=>sendFormspree(id,' test@example.org ',source,'test',consent);
  await assert.rejects(submit('hero',false));
  await assert.rejects(submit('hero',true,'../other'));
  assert.equal(count,0);
  await submit('hero');
  await submit('final');
  status=429;
  await assert.rejects(submit('final'),/rejected/);
  assert.equal(count,3);
});
