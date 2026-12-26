// Refresh just the dependencies used by this game from a trusted local PlayKit clone.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
const [, , source, revision] = process.argv;
if (!source || !/^[a-f0-9]{40}$/.test(revision??'')) throw Error('node sync-playkit.mjs <path> <commit SHA>');
const files = execFileSync('git',['ls-files','vendor/playkit'],{encoding:'utf8'}).trim().split('\n');
const data = files.map(file => execFileSync('git',['-C',source,'show',revision+':'+file.slice('vendor/playkit/'.length)]));
files.forEach((file,i)=>writeFileSync(file,data[i]));
writeFileSync('playkit.lock',revision+'\n');
