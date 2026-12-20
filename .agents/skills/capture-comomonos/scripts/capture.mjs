// Record the actual site. Timing follows the browser even when capture is slower than playback.
import {execFileSync} from 'node:child_process';
import {constants, copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, extname, join, resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {withBrowser} from '../../verify-comomonos-site/scripts/browser.mjs';

const [story, output] = process.argv.slice(2);
if (!story || !output || !['.png','.mp4'].includes(extname(output))) {
  throw Error('Usage: node capture.mjs shots.json output.png|output.mp4');
}
if (existsSync(output)) throw Error('Choose a new output file');
const {width=400, height=500, scale=2, touch=true, scenes, audio} = JSON.parse(readFileSync(story));
const video = extname(output) === '.mp4';
if (![width,height,scale].every(v => Number.isInteger(v) && v > 0) ||
    !Array.isArray(scenes) || !scenes.length || !scenes[0].path) {
  throw Error('Use positive integer dimensions and start with a local path');
}
if (video && (width*scale % 2 || height*scale % 2)) throw Error('MP4 needs even pixel dimensions');
if (video) {
  try {
    execFileSync('ffmpeg', ['-version']);
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('Install FFmpeg with libx264 to record MP4 or choose PNG output');
    throw error;
  }
}
const dir = mkdtempSync(join(tmpdir(), 'comomonos-capture-'));
const frames = [], filters = ['fps=30'];
let elapsed = 0;

function captions() {
  const size = Math.round(width*scale / 16);
  const extra = size*3 + size%2;
  copyFileSync(new URL('../../../../assets/fonts/jersey10.woff2', import.meta.url), join(dir,'title.woff2'));
  filters.push('pad=iw:ih+' + extra + ':0:0:color=0x0C0C1D');
  const label = 'drawtext=fontfile=title.woff2:expansion=none:x=(w-text_w)/2';
  filters.push(label + ':text=comomonos.com:fontcolor=0xFFDA51:fontsize=' + Math.round(.67*size) + ':y=h-' + size);
  let start = 0;
  scenes.forEach(({caption,seconds=2},i) => {
    if (caption) {
      writeFileSync(join(dir,i+'.txt'),caption);
      filters.push(label + ':textfile=' + i + '.txt:fontcolor=0xFFF9EA:fontsize=' + size +
        ':y=h-' + Math.round(2.45*size) + ":enable='gte(t," + start + ")*lt(t," + (start+seconds) + ")'");
    }
    start += seconds;
  });
}

async function shoot(page, scene) {
  const {path, ready, scroll, click=[], key=[], hold=[], delay=0, seconds=2} = scene;
  if (!Number.isFinite(seconds) || seconds <= 0) throw Error('Each scene needs positive seconds');
  if (path) await page.go(path);
  if (scroll) {
    const target = 'q(' + JSON.stringify(scroll) + ')';
    await page.until(target);
    await page.evaluate(target + '.scrollIntoView({block:"start",behavior:"instant"})');
  }
  for (const selector of click) await page.click(selector, touch);
  if (ready) await page.until('q(' + JSON.stringify(ready) + ')?.offsetWidth');
  for (const code of key) await page.key(code);
  if (delay) await wait(delay);
  for (const code of hold) await page.key(code,true);
  await page.settle();
  if (video) {
    const start = performance.now();
    let time = 0;
    do {
      const file = frames.length + '.png';
      writeFileSync(join(dir,file), await page.screenshot());
      frames.push({file, at:elapsed + time});
      await wait(Math.max(0, 1000/30 - (performance.now() - start - time*1000)));
      time = (performance.now() - start)/1000;
    } while (time < seconds);
    elapsed += seconds;
  } else {
    writeFileSync(join(dir,'still.png'), await page.screenshot());
  }
  for (const code of hold) await page.key(code,false);
}

function encode() {
  const list = frames.map(({file,at}, i) =>
    'file ' + file + '\nduration ' + ((frames[i+1]?.at ?? elapsed)-at).toFixed(6));
  list.push('file ' + frames.at(-1).file);
  writeFileSync(join(dir,'frames.txt'), list.join('\n') + '\n');
  if (scenes.some(s => s.caption)) captions();
  const sound = audio ? ['-i',resolve(dirname(story),audio),'-af','apad','-c:a','aac','-b:a','128k'] : ['-an'];
  execFileSync('ffmpeg', ['-v','error','-nostdin','-f','concat','-i','frames.txt', ...sound,
    '-vf',filters.join(','),'-t',String(elapsed),'-c:v','libx264','-threads','4','-crf','18',
    '-pix_fmt','yuv420p','-movflags','+faststart','clip.mp4'], {cwd:dir, stdio:'inherit'});
}

try {
  await withBrowser(async page => {
    await page.resize(width,height,scale,touch);
    for (const scene of scenes) {
      console.log(scene.caption || scene.path || 'Next scene');
      await shoot(page,scene);
    }
  });
  if (video) encode();
  copyFileSync(join(dir,video ? 'clip.mp4' : 'still.png'), output, constants.COPYFILE_EXCL);
  console.log(resolve(output));
} finally {
  rmSync(dir, {recursive:true, force:true});
}
