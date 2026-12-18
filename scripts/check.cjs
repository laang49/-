// Run with Node.js and Playwright installed. Set CHROME to use an existing browser.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  for(const width of [1440,360]){
   const page=await browser.newPage({viewport:{width,height:900}});
   page.setDefaultTimeout(10000);
   const errors=[];
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   await page.goto(process.argv[2]||pathToFileURL(path.resolve(__dirname,'../index.html')).href);
   const click=s=>page.locator(s).first().click();
   const button=name=>page.getByRole('button',{name,exact:true}).first().click();
   const role=i=>page.selectOption('#person',{index:i});
   const count=async n=>assert.equal(await page.locator('article').count(),n);
   await count(2);
   if(process.env.REVIEW) await page.screenshot({path:path.join(process.env.REVIEW,'review'+width+'.png')});
   await click('#create');
   await page.fill('#subject','   ');
   await page.fill('#context','Сводка');
   await page.fill('#next','Сверить');
   await click('#taskForm .primary');
   await count(2);
   await page.fill('#subject','<b>Стык</b>');
   await click('#taskForm .primary');
   await count(3);
   assert.equal(await page.locator('article b, article button').count(),0);
   await role(1);
   await button('Подтвердить приём');
   await button('Завершить задачу');
   await click('.filters button:last-child');
   await count(1);
   assert.equal(await page.locator('li').count(),3);
   const download=page.waitForEvent('download');
   await click('#save');
   const data=fs.readFileSync(await (await download).path(),'utf8');
   for(const s of ['<b>Стык</b>','Приняла','Завершила','портам']) assert(data.includes(s));
   await button('Канал ЦУП');
   await page.fill('#compose input','Проверка');
   await button('Отправить');
   await button('Личный диалог');
   assert(!(await page.innerText('#feed')).includes('Проверка'));
   await role(0);
   await button('Канал ЦУП');
   assert((await page.innerText('#feed')).includes('Проверка'));
   page.on('dialog',d=>d.accept());
   await button('Передача смены');
   await page.fill('#note','Сверить прогноз');
   await button('Сдать смену');
   assert(await page.isHidden('#create'));
   await click('#switch');
   await button('Принять смену');
   await click('#back');
   await button('Принять смену');
   await click('#confirmShift');
   assert.equal(await page.innerText('#phase'),'Смена принята');
   assert.equal(await page.locator('article .s1').count(),2);
   assert.equal(await page.locator('article .s2').count(),1);
   const receipt=page.waitForEvent('download');
   await click('#save');
   const result=fs.readFileSync(await (await receipt).path(),'utf8');
   assert(result.includes('Сверить прогноз')&&!result.includes('ожидается'));
   await click('#reset');
   assert.equal(await page.innerText('#phase'),'Подготовка');
   await count(2);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   console.log(width,'OK');
   await page.close();
  }
 }finally{await browser.close()}
})();

