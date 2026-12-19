// Generate the compact edition from the rendered report using puppeteer-core and local Chrome.
const pp=require('puppeteer-core'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const dir=path.resolve(__dirname,'../ai')
 const b=await pp.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']})
 try{
 const p=await b.newPage()
 await p.setViewport({width:1280,height:960,deviceScaleFactor:2})
 await p.goto(pathToFileURL(path.join(dir,'index.html')).href)
 await p.waitForSelector('#graph [data-id]')
 await p.addStyleTag({content:`
 body{background:repeating-linear-gradient(45deg,#161819,#1b1e20 3px,#161819 7px);font-family:Arial,sans-serif}
 main{display:block;padding:60px 64px 0}
 header img{width:208px}
 header small{font-size:16px;color:#c0c8cb}
 header h1{font-size:72px;letter-spacing:-.052em;margin:20px 0 24px}
 header .lead{font-size:25px;line-height:1.3;margin-bottom:8px}
 header p{max-width:none;font-size:19px;line-height:1.45}
 #canvas{margin:24px 0 28px}
 #graph [data-id] path,#graph [data-id] text{opacity:1}

 #graph .leader{opacity:.85}
 .tabletop{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:18px}
 .tabletop h2{font-size:27px;letter-spacing:-.025em}
 .tabletop span{color:#c9d2d4;font-size:16px}
 .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
 .miniCard{background:#212427;border:1px solid #3c4346;border-radius:14px;padding:15px}
 .miniCard h3{display:flex;align-items:center;gap:6px;font-size:17px;letter-spacing:-.025em;padding-bottom:11px;margin:0 0 11px;border-bottom:1px solid #ffffff29}
 .miniCard h3 b{margin-left:auto;font-size:14px;letter-spacing:0}
 .miniRow{display:flex;justify-content:space-between;align-items:baseline;font-size:15px;letter-spacing:-.025em;gap:4px}
 .miniRow span{color:#c8d0d4;font-size:14px;font-variant-numeric:tabular-nums}
 .track{height:5px;background:#42474a;border-radius:4px;margin:5px 0 10px}
 .track:last-child{margin-bottom:0}
 .track i{display:block;height:100%;background:var(--tone);border-radius:4px}
 .method{border-top:1px solid #ffffff36;padding-top:20px;margin-top:26px;font-size:16px;color:#c5cbd0;display:grid;grid-template-columns:106px 1fr;gap:6px 10px}
 .method b{color:var(--mint);letter-spacing:.09em;font-size:14px}
 .credits{margin:22px 64px 0;padding:20px 0 46px;justify-content:space-between;font-size:17px}
 .profiles a{font-size:17px}
 `})
 await p.evaluate(()=>{
 const head=document.querySelector('header'),footer=document.querySelector('.credits'),canvas=$('canvas')
 document.documentElement.dataset.poster='ai'
 head.querySelector('p:last-child').textContent='The three most downloaded libraries in each of 20 AI categories. Farther right means more downloads. Higher up means faster growth. Dashed lines show the medians for these 60 libraries.'
 const main=document.querySelector('main')
 const article=document.querySelector('article')
 article.style.cssText='padding:0;background:none'
 draw()
 const copy=canvas.cloneNode(true)
 main.replaceChildren(head,copy)

 const grid=document.createElement('div')
 grid.innerHTML='<div class="tabletop"><h2>Top 3 by 30-day downloads</h2><span>Percentages show growth across all ten libraries in each category.</span></div><div class="grid">'+groups.map(g=>
 '<section class="miniCard" style="--tone:'+color(g.i)+'"><h3>'+icon(g.i)+g.n+'<b class="'+tone(g.g)+'">'+pct(g.g)+'</b></h3>'+g.items.slice(0,3).map(l=>
 '<div class="miniRow"><strong>'+l.n+'</strong><span>'+compact(l.d)+'</span></div><div class="track"><i style="width:'+100*l.d/g.items[0].d+'%"></i></div>').join('')+'</section>').join('')+'</div>'
 main.append(grid)
 main.insertAdjacentHTML('beforeend','<div class="method"><b>SOURCE</b><span>PyPI Stats, excluding mirrors. Nov 17 – Dec 16, 2026 compared with Oct 18 – Nov 16, 2026.</span><b>READING</b><span>Bars compare downloads with the category leader. Downloads include dependencies and automated installs.</span><b>SCALES</b><span>Logarithmic downloads and inverse hyperbolic sine growth. Explore all 200 packages at dataprofessor.github.io/python-in-motion/ai/</span></div>')
 document.querySelector('nav.head').remove()
 })
 const html=await p.evaluate(()=>'<html><head>'+document.head.innerHTML+'</head><body>'+document.querySelector('main').outerHTML+document.querySelector('.credits').outerHTML+'</body></html>')
 const print=await b.newPage()
 await print.setViewport({width:1280,height:960,deviceScaleFactor:2})
 await print.setContent('<!doctype html>'+html)
 await print.evaluate(()=>document.fonts.ready)
 const size=await print.evaluate(()=>[document.querySelectorAll('.miniRow').length,document.querySelectorAll('#graph [data-id] text').length,[...document.querySelectorAll('.miniRow,.miniCard h3')].filter(n=>n.scrollWidth>n.clientWidth+1||n.offsetHeight>45).map(n=>n.textContent)])
 assert.equal(size[0],60);assert.equal(size[1],60)
 console.log(size)
 assert.deepEqual(size[2],[])
 const overlaps=await print.evaluate(()=>{
 const labels=[...document.querySelectorAll('#graph [data-id] text')].map(n=>n.getBoundingClientRect())
 return labels.filter((a,i)=>labels.slice(i+1).some(b=>b.left<a.right&&b.right>a.left&&b.top<a.bottom&&b.bottom>a.top)).length
 })
 assert.equal(overlaps,0)
 await print.screenshot({path:path.join(dir,'infographic.png'),fullPage:true})
 }finally{await b.close()}
})()
