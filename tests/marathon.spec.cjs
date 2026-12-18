const {test,expect}=require('@playwright/test');
test.beforeEach(async({page})=>{await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,route=>route.abort())});
test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const st=(page,k)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),k);
const PASTE=`DAY 1 — 어벤져스의 탄생

순서	영화	러닝타임

1	아이언맨 1 ⭐	126분	디즈니+
2	아이언맨 2	124분

총 4시간 10분

DAY 2 — 캐릭터에 빠져드는 날
3	아이언맨 3 ⭐	130분

과감하게 생략해도 되는 작품
- 인크레더블 헐크`;

test('🍿 정주행 목록: 채팅에서 복사한 표를 붙여넣으면 DAY별 순서·시간·⭐, 체크하면 완료·남은 시간, 이미 담긴 영화는 다시 안 만듦, 목록만 지우기',async({page})=>{
 await page.addInitScript(()=>{if(sessionStorage.qa)return;sessionStorage.qa=1;localStorage.setItem('firemate_content_v1',JSON.stringify({list:[{id:'old',title:'아이언맨 2',kind:'movie',status:'want',rating:4,at:1,up:1}]}))});
 await page.goto('/index.html');await page.locator('#settingsBottom').click();await page.locator('#fmContentOpen').click();
 await page.locator('#fmRunNew').click();await page.fill('#fmRunName','마블 정주행');await page.fill('#fmRunTxt',PASTE);
 await expect(page.locator('#fmRunNote')).toHaveText('3편 읽었어요 · 6시간 20분 · 2일');await page.locator('#fmLifeForm .primary').click();
 await expect(page.locator('#fmLifeHead')).toHaveText('🍿 마블 정주행');await expect(page.locator('.fm-run-grp .fm-life-h')).toHaveText([/DAY 1 0\/2 · 4시간 10분/,/DAY 2 0\/1/]);
 await expect(page.locator('.fm-run-row b')).toHaveText(['1. 아이언맨 1 ⭐','2. 아이언맨 2','3. 아이언맨 3 ⭐']);await expect(page.locator('.fm-run-row small').first()).toHaveText('2시간 6분 · 📺 디즈니+');await expect(page.locator('.fm-life-prog small')).toContainText('남은 6시간 20분 · 다음: 아이언맨 1');
 const v=await st(page,'firemate_content_v1');expect(v.list).toHaveLength(3);expect(v.list.find(c=>c.id==='old')).toMatchObject({run:v.runs[0].id,ord:2,grp:'DAY 1',min:124,rating:4});
 await page.locator('.fm-run-chk').nth(0).click();await page.locator('.fm-run-chk').nth(1).click();await expect(page.locator('.fm-cele')).toContainText('DAY 1 끝');
 await expect(page.locator('.fm-life-prog b')).toHaveText('2 / 3편');await expect(page.locator('.fm-life-prog small')).toContainText('남은 2시간 10분 · 다음: 아이언맨 3');
 expect((await st(page,'firemate_content_v1')).list.filter(c=>c.status==='done').map(c=>c.title).sort()).toEqual(['아이언맨 1','아이언맨 2']);
 await page.locator('#fmLifeOverlay [data-close]').click();await expect(page.locator('[data-run]')).toContainText('2 / 3편 · 남은 2시간 10분');
 await page.locator('[data-run]').click();await page.locator('#fmRunDel').click();await page.locator('#fmAskOk').click();
 const w=await st(page,'firemate_content_v1');expect(w.runs).toEqual([]);expect(w.list).toHaveLength(3);expect(w.list.some(c=>c.run)).toBe(false);
});
