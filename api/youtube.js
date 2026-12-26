async function search(q) {
  const response=await fetch('https://www.youtube.com/results?hl=en&search_query='+encodeURIComponent(q))
  const html=await response.text()
  const raw=html.split('var ytInitialData = ')[1]?.split(';</script>')[0]
  if(!raw) throw Error('Search page unavailable')
  const results=new Map()
  JSON.parse(raw, (key,v)=>{
    if(key==='videoRenderer' && v.videoId && v.title?.runs && !v.upcomingEventData) {
      results.set(v.videoId,{id:v.videoId,title:v.title.runs.map(t=>t.text).join(''),
        channel:v.ownerText?.runs?.[0]?.text,duration:v.lengthText?.simpleText})
    }
    return v
  })
  return [...results.values()].slice(0,12)
}
const {fetchTranscript} = require('youtube-transcript-plus')

module.exports = async function handler(req,res) {
  const {searchParams:p} = new URL(req.url,'http://localhost')
  const q = p.get('q')?.trim()
  const id = p.get('id')
  function send(code,value) {
    res.writeHead(code,{'Content-Type':'application/json'})
    res.end(JSON.stringify(value))
  }
  try {
    if (q && q.length <= 160) {
      return send(200,await search(q))
    }
    if (/^[\w-]{11}$/.test(id || '')) {
      const saved=require('../speeches.json')[id]
      if(Array.isArray(saved)) return send(200,saved)
      const cues = await fetchTranscript(id,{lang:'en'})
      return send(200,cues)
    }
    send(400,{error:'Enter a video link or a shorter search.'})
  } catch (err) {
    console.error(err.name,err.message.slice(0,180),err.cause?.code)
    send(502,{error:q?'YouTube search is unavailable. Try a link.':'Could not retrieve English captions. Try another video or paste a timestamped transcript.'})
  }
}



