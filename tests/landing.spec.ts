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
