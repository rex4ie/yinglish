const $ = id => document.getElementById(id)
const samples = [
  ['WZyRbnpGyzQ','The moon speech at Rice University','John F. Kennedy · 1962'],
  ['VjnygQ02aW4','First inaugural address','Barack Obama · 2009'],
  ['3s6U8GActdQ','Inaugural address, part two','John F. Kennedy · 1961']].map(([id,title,channel])=>({id,title,channel}))
let session, player, ready, request
const normalize = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const random = list => list[Math.floor(Math.random()*list.length)]
function videoId(s){
  if(/^[\w-]{11}$/.test(s)) return s
  try {
    const url = new URL(s.includes('://')?s:'https://'+s)
    const host=url.hostname.replace(/^(www|m|music)\./,'')
    const parts=url.pathname.split('/')
    const id=host==='youtu.be'?parts[1]:host==='youtube.com'?
      (url.searchParams.get('v')||(['embed','shorts','live'].includes(parts[1])&&parts[2])):''
    if(/^[\w-]{11}$/.test(id)) return id
  } catch {}
}
function cards(items){
  $('cards').replaceChildren()
  for(const item of items){
    if(!/^[\w-]{11}$/.test(item.id)) continue
    const b=document.createElement('button')
    b.className='card'
    b.innerHTML='<img alt=""><strong></strong><span></span>'
    b.firstChild.src='https://i.ytimg.com/vi/'+item.id+'/hqdefault.jpg'
    b.children[1].textContent=item.title
    b.lastChild.textContent=[item.channel,item.duration].filter(Boolean).join(' · ')
    b.onclick=()=>load({id:item.id})
    $('cards').append(b)
  }
}
cards(samples)
$('help').onclick=()=>document.querySelector('dialog').showModal()
$('search').onsubmit=e=>{
  e.preventDefault()
  const q=$('query').value.trim(), id=videoId(q)
  if(q) load(id?{id}:{q})
}
async function load(params){
  if(!$('goal').reportValidity()) return
  request?.abort()
  request=new AbortController()
  $('notice').textContent=params.id?'Finding English captions…':'Searching YouTube…'
  try{
    const options={signal:request.signal}
    const query=new URLSearchParams(params)
    let r
    if(params.id && !samples.some(item=>item.id===params.id)){
      r=await fetch('/api/captions?'+query,options).catch(()=>null)
    }
    if(!r?.ok) r=await fetch('/api/youtube?'+query,options)
    const data=await r.json()
    if(!r.ok) throw Error(data.error)
    $('notice').textContent=''
    if(params.id) start(params.id,data)
    else {
      $('heading').textContent=data.length?'Search results':'No matches. Try a different search.'
      cards(data)
    }
  }catch(err){
    if(err.name==='AbortError') return
    $('notice').textContent=err.message
    if(params.id) $('manual').open=true
  }
}
$('importer').onclick=()=>{
  const id=videoId($('query').value.trim())
  if(!id) return $('notice').textContent='Paste a YouTube link in the search box first.'
  if(!$('goal').reportValidity()) return
  const cues=[]
  for(const line of $('paste').value.split(/\r?\n/)){
    const match=line.trim().match(/^(\d+(?::\d\d){1,2})(?:\s+(.*))?$/)
    if(match) cues.push({offset:match[1].split(':').reduce((n,v)=>60*n+Number(v),0),text:match[2]||''})
    else if(cues.length) cues.at(-1).text+=' '+line
  }
  request?.abort()
  try{start(id,cues)}catch(err){$('notice').textContent=err.message}
}
function start(id,cues){
  const decoder=document.createElement('textarea')
  const pool=[]
  cues.forEach(({text,offset,duration},i)=>{
    decoder.innerHTML=text.replaceAll('<','&lt;')
    const words=decoder.value.replace(/\[[^\]]*\]|\([^)]*\)/g,' ').trim().split(/\s+/)
    const choices=words.map((w,j)=>/^[\p{P}]*[a-z]+(?:['’-][a-z]+)*[\p{P}]*$/iu.test(w)&&normalize(w).length>1?j:-1).filter(j=>j>=0)
    const end=Math.min(offset+(duration||8),cues[i+1]?.offset??Infinity)
    if(words.length>=2 && choices.length && end>offset) pool.push({words,choices,offset,end})
  })
  if(!pool.length) throw Error('No usable phrases found. Try another video or check the timestamps.')
  const n=Math.min(pool.length,$('goal').valueAsNumber)
  const list=Array.from({length:n},(_,i)=>{
    const cue=random(pool.slice(Math.floor(i*pool.length/n),Math.floor((i+1)*pool.length/n)))
    return {...cue,blank:random(cue.choices)}
  })
  session={id,cues,list,index:0,score:0}
  $('notice').textContent=''
  $('home').hidden=true
  $('lesson').hidden=false
  $('exercise').hidden=false
  $('again').hidden=true
  window.scrollTo(0,0)
  render()
  if(window.YT?.Player) mount()
  else if(!$('yt-api')){
    window.onYouTubeIframeAPIReady=mount
    const script=document.createElement('script')
    script.id='yt-api'
    script.src='https://www.youtube.com/iframe_api'
    script.onerror=()=>{$('feedback').textContent='YouTube player could not load. Check your connection.';script.remove()}
    document.head.append(script)
  }
}
function mount(){
  if(!session) return
  player?.destroy()
  ready=false
  player=new YT.Player('player',{videoId:session.id,playerVars:{playsinline:1,start:Math.floor(session.list[0].offset)},events:{
    onReady:()=>{ready=true; replay()},
    onError:()=>{$('feedback').textContent='YouTube cannot play this video here. Choose another video.'}
  }})
}
function replay(){
  if(!ready||!session) return

  const cue=session.list[session.index]
  if(!cue) return
  player.loadVideoById({videoId:session.id,startSeconds:Math.max(0,cue.offset-.15),endSeconds:cue.end+.2})
  player.setPlaybackRate(Number($('speed').value))
}
$('speed').onchange=()=>{if(ready) player.setPlaybackRate(Number($('speed').value))}
$('replay').onclick=replay
function render(){
  const {index,list,score}=session
  $('score').textContent=score+' correct'
  $('progress').max=list.length
  $('progress').value=index
  $('feedback').textContent=''
  if(index===list.length){
    player?.pauseVideo()
    $('count').textContent='Finished · '+list.length+' phrases'
    $('exercise').hidden=true
    $('again').hidden=false
    return
  }
  $('count').textContent='Phrase '+(index+1)+' of '+list.length
  const {words,blank}=list[index]
  const input=document.createElement('input')
  input.id='word'
  input.setAttribute('aria-label','Missing word')
  input.autocomplete='off'
  input.spellcheck=false
  input.style.width=Math.max(7,normalize(words[blank]).length+2)+'ch'
  $('phrase').replaceChildren(words.slice(0,blank).join(' ')+' ',input,' '+words.slice(blank+1).join(' '))
  $('check').textContent='Check answer'
  $('show').disabled=false
  input.focus({preventScroll:true})
}
function resolve(reveal){
  const cue=session.list[session.index]
  const word=cue.words[cue.blank]
  const input=$('word')
  if(!reveal && normalize(input.value)!==normalize(word)){
    $('feedback').textContent='Try again. You can replay the phrase.'
    input.select()
    return
  }
  if(!reveal) session.score++
  $('score').textContent=session.score+' correct'
  $('feedback').textContent=reveal?'Answer revealed.':'Correct!'
  input.value=word
  input.readOnly=true
  $('show').disabled=true
  $('check').textContent=session.index+1===session.list.length?'Finish':'Next phrase →'
  $('check').focus({preventScroll:true})
}
$('show').onclick=()=>resolve(true)
$('answer').onsubmit=e=>{
  e.preventDefault()
  if(!$('word').readOnly) return resolve(false)
  session.index++
  render()
  replay()
}
$('again').onclick=()=>start(session.id,session.cues)
$('back').onclick=()=>{
  ready=false
  session=null
  player?.destroy()
  player=null
  $('lesson').hidden=true
  $('home').hidden=false
}




