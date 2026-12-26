const {test,expect}=require('@playwright/test')
test('search, goal, scoring, replay and restart', async ({page})=>{
  await page.route('**/iframe_api',r=>r.fulfill({body:`
    window.YT={Player:class {
      constructor(_,options){setTimeout(options.events.onReady)}
      loadVideoById(cue){window.clips=(window.clips||[]).concat(cue)}
      setPlaybackRate(){}
      pauseVideo(){}
      destroy(){}
    }}
    window.onYouTubeIframeAPIReady()
  `}))
  await page.route('**/api/captions?*',r=>r.fulfill({status:502}))
  await page.route('**/api/youtube?*',r=>r.fulfill({json:r.request().url().includes('?q=')?
    [{id:'arj7oStGLkU',title:'Sample talk'}]:
    Array.from({length:10},(_,i)=>({offset:i*3,duration:2,text:'I listen!'}))}))
  await page.goto('/')
  await page.fill('#goal','2')
  await page.fill('#query','english')
  await page.press('#query','Enter')
  await page.getByText('Sample talk').click()
  await expect(page.locator('#count')).toHaveText('Phrase 1 of 2')
  await expect.poll(()=>page.evaluate(()=>window.clips?.length)).toBe(1)
  await page.click('#replay')
  const clips=await page.evaluate(()=>window.clips)
  expect(clips[1]).toEqual(clips[0])
  await page.fill('#word','wrong')
  await page.press('#word','Enter')
  await expect(page.locator('#feedback')).toContainText('Try again')
  await page.fill('#word','LISTEN.')
  await page.press('#word','Enter')
  await page.click('#check')
  await page.click('#show')
  await page.click('#check')
  await expect(page.locator('#score')).toHaveText('1 correct')
  await page.click('#again')
  await expect(page.locator('#score')).toHaveText('0 correct')
  await page.click('#back')
  await page.fill('#query','https://youtu.be/arj7oStGLkU?t=2')
  await page.click('summary')
  await page.fill('#paste','0:01\nHello there.\n0:08 Good morning.')
  await page.click('#importer')
  await expect(page.locator('#count')).toHaveText('Phrase 1 of 2')
})
test('live search and English captions',async({request})=>{
  test.skip(!process.env.LIVE)
  const results=await request.get('/api/youtube?q=english')
  expect((await results.json())[0].id).toHaveLength(11)
  const cues=await request.get('/api/youtube?id=arj7oStGLkU')
  expect((await cues.json()).length).toBeGreaterThan(30)
})

