import {defineConfig,type Plugin} from 'vite'
import fs from 'node:fs'
// The finished game may only use what is inside it. connect-src is limited to the local Capacitor bridge.
const CSP="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'"
const csp=():Plugin=>({name:'csp',transformIndexHtml:{order:'pre',handler:(html,ctx)=>ctx.server?html.replace(/<meta http-equiv="Content-Security-Policy".*?>\n/,''):html.replace('__CSP__',CSP)}})
/** Also writes the whole game as one file that can be opened with a double-click. */
const oneFile=():Plugin=>({name:'one-file',apply:'build',writeBundle(options,bundle){
 let html='',js='',css=''
 for(const f of Object.values(bundle)){if(f.fileName.endsWith('.html'))html=String((f as {source:string}).source);else if(f.type==='chunk')js+=f.code;else if(f.fileName.endsWith('.css'))css+=f.source}
 if(!html||!js)throw new Error('one-file: nothing to write')
 html=html.replace(/<script type="module".*?<\/script>\n?/s,'').replace(/<link rel="(stylesheet|modulepreload)".*?>\n?/gs,'').replace('</head>',()=>`<style>${css}</style>\n</head>`).replace('</body>',()=>`<script type="module">${js.replace(/<\/script/g,'<\\/script')}</script>\n</body>`)
 if((options.dir??'').replace(/\\/g,'/').endsWith('/dist'))fs.writeFileSync('Santas-Snowball-Adventure.html',html)
}})
export default defineConfig({base:'./',publicDir:false,build:{target:'es2022',assetsInlineLimit:1e6,cssCodeSplit:false,chunkSizeWarningLimit:9000,modulePreload:false,rollupOptions:{output:{inlineDynamicImports:true}}},plugins:[csp(),oneFile()]})
