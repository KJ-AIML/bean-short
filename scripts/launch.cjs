'use strict';

const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const readline=require('node:readline');
const {spawnSync}=require('node:child_process');
const {argumentsFor,run}=require('./render.cjs');

async function promptInTerminal(out){
  console.log('Paste the narration. Type .render on its own line to make the MP4.');
  const rl=readline.createInterface({input:process.stdin,output:process.stdout,terminal:process.stdin.isTTY});
  const lines=[];
  for await(const line of rl){if(line.trim()==='.render')break;lines.push(line);}
  rl.close();const story=lines.join('\n').trim();if(!story)return;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bean-short-input-'));
  const file=path.join(dir,'narration.txt');
  try{fs.writeFileSync(file,story,'utf8');await run(argumentsFor([file,'--out-dir',out]));}
  finally{fs.rmSync(file,{force:true});fs.rmdirSync(dir);}
}
async function launch(input,out){
  const folder=out||process.env.BEAN_SHORT_OUTPUT_DIR||path.join(os.homedir(),'Videos','Bean Shorts');
  if(input)return run(argumentsFor([input,'--out-dir',folder]));
  const runtime=path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','python','python.exe');
  const pythons=[process.env.BEAN_SHORT_PYTHON,runtime,'python','python3'].filter(Boolean);
  for(const python of new Set(pythons)){
    const available=spawnSync(python,['-c','import tkinter'],{stdio:'ignore',windowsHide:true,timeout:5000});
    if(available.status!==0)continue;
    const start=spawnSync(python,['-B',path.join(__dirname,'window.py'),process.execPath,folder],{stdio:'inherit',windowsHide:true,env:{...process.env,PYTHONUTF8:'1'}});
    if(start.status===0)return;
    if(start.status!==3)throw new Error(start.error?.message||'The story window closed with an error.');
  }
  await promptInTerminal(folder);
}
if(require.main===module)launch(process.argv[2],process.argv[3]).catch(e=>{console.error(e.message);process.exitCode=1;});
