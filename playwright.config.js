module.exports={
  use:{baseURL:'http://127.0.0.1:4173',channel:process.env.BROWSER_CHANNEL || undefined},
  webServer:{command:'node server.js',url:'http://127.0.0.1:4173'}
}
