// На github.io несколько приложений могут делить домен. Работаем только внутри своей папки.
const prefix='debut64-offline-'
const version='63ee0764187052e5'
const cacheId=prefix+version
const files=["manifest.webmanifest","assets/knight.png","assets/stockfish.js","assets/stockfish.wasm","assets/lab.bin","assets/games.bin","assets/library.bin","assets/PTSans-400-cyrillic-26UNVWBW.woff2","assets/PTSans-400-latin-DJC62D63.woff2","assets/PTSans-700-cyrillic-SGHII3K5.woff2","assets/PTSans-700-latin-VFOFQJE4.woff2","assets/PTSansNarrow-700-cyrillic-BYSANK73.woff2","assets/PTSansNarrow-700-latin-TSHDQKNU.woff2","assets/style-IWCSXQNA.css","assets/app-I2NKGONE.js","./","board/","openings/","traps/","repertoire/","games/","exercises/","assets/icon.svg","assets/app-192.png","assets/app-512.png","assets/adaptive.png","assets/touch.png","assets/phone.svg"]
const root=self.registration.scope
const resources=new Set(files.map(file=>new URL(file,root).href))

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheId)
  try{
    await cache.addAll([...resources].map(url=>new Request(url,{cache:'reload'})))
    // При обновлении CDN все страницы должны ссылаться на одну сборку.
    for(const url of resources){
      if(!url.endsWith('/'))continue
      const page=await cache.match(url)
      if(!page || !(await page.text()).includes('/debut64/assets/app-I2NKGONE.js'))throw Error('Версии файлов различаются')
    }
  }catch(e){
    await caches.delete(cacheId)
    throw e
  }
})()))

// Обновляемся после закрытия старых вкладок, без перезагрузки и потери хода посреди партии.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==cacheId)
  await Promise.all(old.map(key=>caches.delete(key)))
  await self.clients.claim()
})()))

self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||!request.url.startsWith(root))return
  const url=new URL(request.url)
  url.search=''
  if(request.mode==='navigate'){
    url.pathname=url.pathname.replace(/index\.html$/,'')
    if(!url.pathname.endsWith('/'))url.pathname+='/'
  }
  if(!resources.has(url.href))return
  const key=url.href
  event.respondWith((async()=>{
    const cache=await caches.open(cacheId)
    const result=await cache.match(key)
    if(result)return result
    const response=await fetch(request)
    if(response.ok && response.status===200 && !response.redirected){
      try{await cache.put(key,response.clone())}catch{}
    }
    return response
  })())
})
