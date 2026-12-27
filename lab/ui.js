import icons from './vendor/icons.js'
export const icon=(name,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
export const esc=str=>String(str).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x])
export const b=(action,label,ic='',cls='',attrs='')=>`<button type="button" data-act="${action}" class="${cls}" ${attrs}>${ic?icon(ic):''}${label}</button>`
export const ib=(action,ic,label,cls='')=>b(action,'',ic,'ib '+cls,`aria-label="${label}" title="${label}"`)
export const row=(label,value,ic='')=>`<div class="row"><span>${ic?icon(ic,17):''}${label}</span><strong>${value}</strong></div>`
export const clock=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')
export const $=id=>document.getElementById(id)
