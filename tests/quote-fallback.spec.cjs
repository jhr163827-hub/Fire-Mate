const {test,expect}=require('@playwright/test');
test.use({viewport:{width:390,height:844},serviceWorkers:'block'});
// 실시간 조회가 안 된 종목도 저장소의 일별 종가(chart-data)에서 가장 최근 값을 써서 '실패'로 남기지 않음.
test('💹 실시간 시세를 못 받은 미국·국내 종목은 chart-data의 최신 종가로 채우고 실패로 세지 않음, 자료도 없으면 「이전 가격」',async({page})=>{
 await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
 await page.route(/\/chart-data\/(QQQ|KR-069500)\.json/,r=>r.fulfill({json:{points:[{date:'2026-12-04',close:100},{date:'2026-12-07',close:110}]}}));
 await page.route(/\/chart-data\/(ZZZZ)\.json/,r=>r.fulfill({status:404,body:''}));
 await page.addInitScript(()=>{window.__fmChartQuoteTest=1;if(sessionStorage.qa)return;sessionStorage.qa=1;localStorage.setItem('firemate_smart_v3',JSON.stringify({tx:[],rec:[],favorites:[],accounts:[],fire:{target:1e9,asset:1e8,monthly:100,ret:7},budgets:{},balance:{cash:0,fx:1400,other:0,debt:0},
  holdings:[{id:'u',ticker:'QQQ',name:'QQQ',type:'USD',qty:1,price:90,quoteAt:'2026-11-01T21:00:00Z'},{id:'k',ticker:'069500',name:'KODEX 200',type:'KRW',qty:1,price:9000,quoteAt:'2026-11-01T06:30:00Z'},{id:'z',ticker:'ZZZZ',name:'없는 종목',type:'USD',qty:1,price:5}]}));localStorage.setItem('firemate_td_key_v1','abcdefgh12')});
 await page.goto('/index.html');await page.locator('#homeRefreshStocks').click();
 await expect(page.locator('#homeLastQuote')).toContainText('1종목은 이전 가격',{timeout:30000});await expect(page.locator('#homeLastQuote')).not.toContainText('실패');
 const h=await page.evaluate(()=>Object.fromEntries(JSON.parse(localStorage.getItem('firemate_smart_v3')).holdings.map(x=>[x.ticker,[x.price,x.quoteAt?.slice(0,10),Math.round(x.dayChangePct||0)]])));
 expect(h.QQQ).toEqual([110,'2026-12-07',10]);expect(h['069500']).toEqual([110,'2026-12-07',10]);expect(h.ZZZZ[0]).toBe(5);
});

test('🪙 업비트가 429(요청 많음)로 거절하면 한 번 더 시도하고, 그래도 안 되면 Cloudflare 시세 함수의 BTC-KRW로 채움',async({page})=>{
 let upbit=0,cf='';
 await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
 await page.route('https://api.upbit.com/**',r=>{upbit++;return r.fulfill({status:429,body:'too many'})});
 await page.route(/fire-mate-627\.pages\.dev\/api\/quotes/,r=>{cf=r.request().url();return r.fulfill({json:{live:true,quotes:{'BTC-KRW':{price:150000000,prevClose:148500000,at:'2026-12-08T10:00:00Z'}}}})});
 await page.addInitScript(()=>{window.__fmCfTest=1;if(sessionStorage.qa)return;sessionStorage.qa=1;localStorage.setItem('firemate_smart_v3',JSON.stringify({tx:[],rec:[],favorites:[],accounts:[],fire:{target:1e9,asset:1e8,monthly:100,ret:7},budgets:{},balance:{cash:0,fx:1400,other:0,debt:0},
  holdings:[{id:'b',ticker:'BTC',name:'비트코인',type:'CRYPTO_KRW',qty:0.01,price:100000000}]}))});
 await page.goto('/index.html');await page.locator('#homeRefreshStocks').click();
 await expect(page.locator('#homeLastQuote')).toContainText('1/1종목',{timeout:30000});await expect(page.locator('#homeLastQuote')).not.toContainText('이전 가격');
 expect(upbit).toBe(2);expect(cf).toContain('BTC-KRW');
 const h=await page.evaluate(()=>JSON.parse(localStorage.getItem('firemate_smart_v3')).holdings[0]);expect(h.price).toBe(150000000);expect(Math.round(h.dayChangePct*100)/100).toBe(1.01);
});
