// Optional offline artwork generator. cwebp is only needed to regenerate the wallpaper.
import {execFileSync} from 'node:child_process'
const w=2560,h=1600
const pixels=Buffer.alloc(w*h*3)
const {exp,sin,cos,pow,abs,max,min}=Math
const fog=(x,y)=>exp(-x*x-y*y)
const clamp=t=>min(1,max(0,t))
const roll=t=>.5+.5*Math.tanh(t)
let seed=107
function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return seed/4294967296}
for(let i=0;i<w;i++){
  const x=i/w
  // Light is painted along each curved fold, from a wide top rim to the shadow under the curl.
  const folds=[
    [.27+.32*cos(x*5.2+.1)-.54*(x-.5),.42,.78,.63,.21],
    [.36+.38*cos(x*5.6-.2)-.48*(x-.5),.34,.83,.69,.21],
    [.49+.34*cos(x*5.1-.35)-.37*(x-.5)-.33*roll(11*(x-.84)),.36,.92,.72,.16],
    [.54+.29*cos(x*5.1-.3)-.42*roll(10*(x-.86)),.39,.65,.81,.16],
    [.63+.24*cos(x*5.1-.12)-.46*roll(12*(x-.85)),.32,.4,.88,.24],
    [.68+.18*cos(x*5+.22)-.52*roll(9*(x-.87)),.27,.9,.83,.27],
    [.83+.20*cos(x*5+.55)-.67*roll(9*(x-.86)),.29,.9,.7,.20],
    [.87+.16*cos(x*5+.3)-.57*roll(9*(x-.91)),.31,.55,.61,.24],
    [.85+.21*cos(x*5.9+.7)-.42*roll(9*(x-.89)),.36,.95,.43,.28],
    [1.05+.24*cos(x*6.1+1.7)-.56*roll(10*(x-.95)),.22,.8,.17,.28]
  ]
  for(let j=0;j<h;j++){
    const y=j/h
    const a=fog((x-.65)*2.7,(y-.15)*2),b=fog((x-.25)*2.4,(y-.67)*3.8)
    let r=3+2*a+11*b,g=10+52*a+36*b,bl=35+130*a+128*b
    for(let k=0;k<folds.length;k++){
      const [p,depth,highlight,at,width]=folds[k]
      const dist=y-p, d=abs(dist)/depth
      const top=fog((x-at)/width,0)
      const side=fog((x-at+.31)/.15,0)
      const glow=top*exp(-d*7)
      const light=highlight*top
      r+=glow*4;g+=glow*21;bl+=glow*45
      if(dist<0)continue
      const t=exp(-d*(2.7+3*sin(x*7+k)*.65))
      const thread=pow(.5+.5*cos((dist/(.18+depth)+.6)*850+k+15*x),12)
      const line=exp(-d*460)
      const edge=exp(-d*32)
      const illum=(.11+.87*light+.29*side)*(.95+.06*thread)
      const cloud=fog((x-.5)*3, (y-.4)*2)
      const f=clamp(.94-.36*glow-.27*cloud)
      r=r*(1-f)+f*(4+10*cloud+illum*(8*t+25*edge+66*line)+side*31*t)
      g=g*(1-f)+f*(10+14*cloud+illum*(132*t+54*edge+77*line)+side*22*t)
      bl=bl*(1-f)+f*(34+69*cloud+illum*(246*t+18*edge+74*line)+side*120*t)
    }
    const shade=1-.28*pow(2*x-1,2)-.14*pow(2*y-1,2)
    const noise=rand()*2
    const idx=3*(j*w+i)
    for(const [n,c] of [r,g,bl].entries())pixels[idx+n]=Math.round(255*clamp((c*shade+noise)/255))
  }
}
const data=Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),pixels])
execFileSync('cwebp',['-quiet','-q','94','-o','public/art/desktop.webp','--','-'],{input:data})
