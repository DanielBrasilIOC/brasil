import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({headless:true});
const errors=[];
try {
  for (const viewport of [{width:1440,height:1000},{width:390,height:844}]) {
    const page=await browser.newPage({viewport});
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto('http://127.0.0.1:8000/dashboard-v2.html',{waitUntil:'networkidle'});
    await page.waitForSelector('#nav button[data-x="execucao_contratual_2026"]');
    await page.locator('#nav button[data-x="execucao_contratual_2026"]').click();
    await page.waitForFunction(()=>document.querySelector('#count')?.textContent.includes('499 de 499'));
    assert.equal(await page.locator('#tbody tr').count(),499,'expected 499 source rows');
    const row=page.locator('#tbody tr').filter({hasText:'2026NE000684'}).first();
    assert.equal(await row.locator('td').count(),10,'expected 10 columns');
    const days=await row.locator('td').nth(9).innerText();
    const expected=await row.evaluate(tr=>{const [dd,mm,yyyy]=tr.children[6].innerText.split('/').map(Number);const end=Date.UTC(yyyy,mm-1,dd);const now=new Date();return Math.round((end-Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()))/86400000)});
    assert.equal(Number(days),expected,'days-to-expiry must be dynamic');
    const contract=page.locator('#tbody tr').filter({has:page.locator('td:nth-child(2):text-is("Contrato")')}).first();
    assert.equal(await contract.locator('td').nth(8).innerText(),'Verificar','contracts must show Verificar');
    const comodato=page.locator('#tbody tr').filter({has:page.locator('td:nth-child(2):text-is("Comodato")')}).first();
    assert.equal(await comodato.locator('td').nth(8).innerText(),'Verificar','comodatos must show Verificar');
    const unmatched=page.locator('#tbody tr').filter({hasText:'2026NE000711'}).first();
    assert.equal(await unmatched.locator('td').nth(8).innerText(),'—','unmatched empenhos must show dash');
    const filter=page.locator('input[data-exec-filter="0"]');
    await filter.fill('2026NE000684');
    await page.waitForFunction(()=>document.querySelector('#count')?.textContent.includes('1 de 499'));
    assert.equal(await page.locator('#tbody tr').count(),1,'column filter must work');
    await filter.fill('');
    await page.waitForFunction(()=>document.querySelector('#count')?.textContent.includes('499 de 499'));
    await page.close();
  }
  assert.deepEqual(errors,[],'browser JavaScript errors');
  console.log('PASS: 499 rows, 10 columns, column filter, dynamic expiry, Contract Verificar, Comodato Verificar, unmatched empenho dash, desktop/mobile.');
} finally { await browser.close(); }
