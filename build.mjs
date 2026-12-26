import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
const read = path => readFile(path,'utf8')
const [{ text:code }] = (await build({ entryPoints:['src/app.js'],bundle:true,write:false,minify:true,
  target:'es2021',charset:'utf8',legalComments:'none',format:'iife' })).outputFiles
const fonts = [
  ['Body','200 800','normal','@fontsource-variable/manrope/files/manrope-latin-wght-normal'],
  ['Sport','800','italic','@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic'],
  ['Sport','700','normal','@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal']
]
let faces=''
for(const [family,weight,style,name] of fonts) {
  const base64 = (await readFile('node_modules/'+name+'.woff2')).toString('base64')
  faces+='@font-face{font-family:'+family+';font-weight:'+weight+';font-style:'+style+';font-display:swap;src:url(data:font/woff2;base64,'+base64+') format("woff2")}\n'
}
const notices = await Promise.all(['three','@fontsource/barlow-condensed','@fontsource-variable/manrope'].map(async name=>name+'\n'+await read('node_modules/'+name+'/LICENSE')))
const css=await read('src/style.css')
const html=(await read('src/index.html'))
  .replace('<!-- style -->',()=>'<style>'+faces+css+'</style>')
  .replace('<!-- app -->',()=>'<script>'+code.replaceAll(/<\/script/gi,'<\\/script')+'</script>')
  .replace('<!-- licenses -->',()=>'<template id="licenses">'+notices.join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template>')
await mkdir('dist',{recursive:true})
await writeFile('dist/index.html',html)
console.log('Built dist/index.html ('+Buffer.byteLength(html)+' bytes, including font and renderer notices)')
