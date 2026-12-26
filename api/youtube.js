const {default: youtube} = require('youtube-sr')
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
      const videos = await youtube.search(q,{type:'video',limit:12})
      return send(200,videos.map(({id,title,channel,durationFormatted}) =>
        ({id,title,channel:channel?.name,duration:durationFormatted})))
    }
    if (/^[\w-]{11}$/.test(id || '')) {
      const cues = await fetchTranscript(id,{lang:'en'})
      return send(200,cues)
    }
    send(400,{error:'Enter a video link or a shorter search.'})
  } catch (err) {
    console.warn(err.name,err.message.slice(0,180))
    send(502,{error:q?'YouTube search is unavailable. Try a link.':'Could not retrieve English captions. Try another video or paste a timestamped transcript.'})
  }
}
