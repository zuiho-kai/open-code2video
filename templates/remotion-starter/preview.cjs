// One bundle and one browser for every preview in the shot table.
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {bundle}=require('@remotion/bundler');
const {openBrowser,selectComposition,renderStill}=require('@remotion/renderer');
async function proof(){
  const [story,folder,...numbers]=process.argv.slice(2);
  const inputProps=JSON.parse(fs.readFileSync(story,'utf8').replace(/^\uFEFF/,''));
  const browserExecutable=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium']
    .find(p=>p && fs.existsSync(p));
  const outDir=fs.mkdtempSync(path.join(os.tmpdir(),'c2v-proof-'));
  let browser;
  try{
    const serveUrl=await bundle({entryPoint:path.resolve('Video.tsx'),outDir});
    browser=await openBrowser('chrome',{browserExecutable});
    const config={serveUrl,inputProps,browserExecutable,puppeteerInstance:browser};
    const composition=await selectComposition({...config,id:'Film'});
    for(const frame of numbers.map(Number)){
      if(!Number.isInteger(frame)||frame<0||frame>=composition.durationInFrames)throw Error('Bad frame '+frame);
      await renderStill({...config,composition,frame,imageFormat:'png',output:path.join(folder,frame+'.png'),overwrite:true});
    }
  }finally{
    await browser?.close({silent:true});
    fs.rmSync(outDir,{recursive:true,force:true,maxRetries:3});
  }
}
proof().catch(e=>{console.error(e);process.exitCode=1});
