import {test,expect} from '@playwright/test';
test('landing loads, navigation stays visible and has no horizontal overflow',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');
  await expect(page.getByRole('heading',{level:1})).toContainText('А что, если можно');
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await expect(page.getByRole('navigation')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth)+1);
  expect(errors).toEqual([]);
});
test('validation, separate consent and demo confirmation',async({page})=>{
  await page.goto('/'); const form=page.locator('#form-hero');await form.getByRole('button').click();await expect(form.getByRole('status')).toContainText('Проверьте');
  await form.getByRole('textbox').fill('demo@example.invalid');await form.getByRole('button').click();await expect(form.getByRole('status')).toContainText('Подтвердите');
  await form.getByRole('checkbox').check();await form.getByRole('button').click();await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('Спасибо за доверие. Мы напишем вам, когда откроется доступ');
  await expect(page.getByRole('heading',{name:'Скоро поговорим'})).toBeFocused();
  await expect(page.getByRole('dialog')).not.toContainText('Учебный прототип');
  await page.getByRole('button',{name:'Хорошо',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('FAQ and feature state',async({page})=>{
  await page.goto('/');const q=page.getByRole('button',{name:'Почему не просто ChatGPT?'});await q.click();await expect(q).toHaveAttribute('aria-expanded','true');await expect(page.locator('#faq-answer-0')).toBeVisible();await q.click();await expect(q).toHaveAttribute('aria-expanded','false');
  const feature=page.locator('.feature-card').first();await feature.click();await expect(feature).toHaveAttribute('aria-expanded','true');
});
test('API rejects invalid requests',async({request})=>{
 const response=await request.post('/api/waitlist',{data:{email:'demo@example.invalid',consent:false,consentVersion:'2026-12-draft',source:'hero'}});
 expect(response.status()).toBe(400);
});

test('analytics is opt-in and demo conversion excludes entered email',async({page})=>{
  const id=115231216;
  let loads=0;
  await page.route('**/api/config',route=>route.fulfill({json:{collectionEnabled:false,demoMode:true,metricaId:id,consentVersion:'2026-12-draft',operatorName:'',operatorAddress:'',operatorContact:''}}));
  await page.route(/https:\/\/mc\.yandex\.ru\/metrika\/tag\.js(?:\?.*)?$/,route=>{
    loads++;
    return route.fulfill({contentType:'application/javascript',body:'window.__metricaCalls=window.ym?.a||[];window.ym=(...args)=>window.__metricaCalls.push(args);'});
  });
  await page.goto('/');
  const settings=page.getByRole('region',{name:'Настройки аналитики'});
  await expect(settings).toBeVisible();
  expect(loads).toBe(0);
  await settings.getByRole('button',{name:'Отклонить'}).click();
  await expect(settings).toHaveCount(0);
  expect(loads).toBe(0);
  await expect(page.locator('footer').getByRole('button',{name:/^настройки аналитики$/i})).toHaveCount(0);
  await page.getByRole('link',{name:/политика конфиденциальности/i}).click();
  await page.getByRole('button',{name:/^настройки аналитики$/i}).click();
  await settings.getByRole('button',{name:'Принять'}).click();
  await expect.poll(()=>loads).toBe(1);
  await page.goto('/');
  await expect.poll(()=>loads).toBe(2);
  await expect.poll(()=>page.evaluate(()=>Array.isArray((window as any).__metricaCalls))).toBe(true);
  const form=page.locator('#form-hero');
  await form.getByRole('textbox').fill('demo@example.invalid');
  await form.getByRole('checkbox').check();
  await form.getByRole('button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const calls=await page.evaluate(()=>(window as any).__metricaCalls as unknown[][]);
  expect(calls.some(args=>args[0]===id&&args[1]==='reachGoal'&&args[2]==='waitlist_demo_success')).toBeTruthy();
  expect(calls.some(args=>args[1]==='reachGoal'&&args[2]==='waitlist_success')).toBeFalsy();
  expect(JSON.stringify(calls)).not.toContain('demo@example.invalid');
  const init=calls.find(args=>args[1]==='init');
  expect(init?.[2]).toMatchObject({webvisor:false,clickmap:false,trackLinks:false,ecommerce:false});
});

test('public privacy page identifies actual data practices without draft placeholders',async({page})=>{
  await page.goto('/?page=privacy');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Политика конфиденциальности');
  await expect(page.getByRole('link',{name:'На главную',exact:true})).toBeVisible();
  await expect(page.locator('.legal-back')).toHaveText('');
  await expect(page.locator('.legal-page')).not.toContainText('Черновик для согласования');
  await expect(page.locator('.legal-page')).not.toContainText('[ФИО');
  await expect(page.locator('.legal-page')).toContainText('не сохраняется в базе проекта');
  await page.goto('/?page=consent');
  await expect(page.locator('.legal-page')).toContainText('адреса электронной почты не сохраняются');
});

test('closing the cookie banner does not enable analytics',async({page})=>{
  let loads=0;
  await page.route('**/api/config',route=>route.fulfill({json:{collectionEnabled:false,demoMode:true,metricaId:115231216,consentVersion:'2026-12-draft',operatorName:'',operatorAddress:'',operatorContact:''}}));
  await page.route(/https:\/\/mc\.yandex\.ru\/metrika\/tag\.js(?:\?.*)?$/,route=>{loads++;return route.abort()});
  await page.goto('/');
  const settings=page.getByRole('region',{name:'Настройки аналитики'});
  await expect(settings.getByRole('heading')).toHaveText('Немного о cookie');
  await expect(settings.getByRole('link',{name:'Политика конфиденциальности'})).toHaveAttribute('href','?page=privacy');
  await settings.getByRole('button',{name:'Закрыть'}).click();
  await expect(settings).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('tochka-analytics-v1'))).toBe('no');
  await page.reload();
  await expect(settings).toHaveCount(0);
  expect(loads).toBe(0);
});

test('footer panel reveals the pinned wordmark as the visitor scrolls',async({page})=>{
  await page.goto('/');
  await page.locator('.wordmark img:visible').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const measure=async(offset:number)=>page.evaluate(async(offset)=>{
    const max=document.documentElement.scrollHeight-innerHeight;
    window.scrollTo({top:max-offset,behavior:'instant'});
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    const panel=document.querySelector('.footer-inner')!.getBoundingClientRect();
    const wordmark=document.querySelector('.wordmark')!.getBoundingClientRect();
    return {panelBottom:panel.bottom,wordmarkBottom:wordmark.bottom,viewport:innerHeight};
  },offset);
  const before=await measure(56);
  const end=await measure(0);
  expect(before.panelBottom-end.panelBottom).toBeGreaterThan(45);
  expect(Math.abs(before.wordmarkBottom-before.viewport)).toBeLessThan(3);
  expect(Math.abs(end.wordmarkBottom-end.viewport)).toBeLessThan(3);
  // The sticky wordmark can extend beyond its containing block while scrolling back.
  // Clip its painting at the footer edge, and keep the preceding content above it.
  const stacking=await page.evaluate(()=>{
    const footer=document.querySelector('.site-footer')!;
    const main=document.querySelector('.landing-main')!;
    return {clip:getComputedStyle(footer).clipPath,footerZ:Number(getComputedStyle(footer).zIndex),mainZ:Number(getComputedStyle(main).zIndex),mainBackground:getComputedStyle(main).backgroundColor};
  });
  expect(stacking.clip).not.toBe('none');
  expect(stacking.mainZ).toBeGreaterThan(stacking.footerZ);
  expect(stacking.mainBackground).not.toBe('rgba(0, 0, 0, 0)');

  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth)+1);
});
