export {sound,type SfxKey} from './audio';
import type {AudioSettings,KingdomSaveData} from './types';
import {GRID_W,GRID_H} from './config';

const prefix='liminglab:hamster-underground:';
const save=prefix+'kingdom:v1', backup=save+':previous', audio=prefix+'audio:v1';
const memory=new Map<string,string|null>();
function notice(message:string){
  const el=document.getElementById('storage-note')!;
  el.textContent=message;
  el.hidden=false;
}
function read(key:string){
  try{
    const raw=memory.has(key)?memory.get(key):localStorage.getItem(key);
    return raw?JSON.parse(raw):null;
  }catch{return null}
}
function write(key:string,value:unknown){
  const raw=value===null?null:JSON.stringify(value);
  try{
    if(raw===null)localStorage.removeItem(key);
    else localStorage.setItem(key,raw);
    memory.delete(key);
  }catch{
    memory.set(key,raw);
    notice('本地存储受限，刷新可能丢失进度');
  }
}
function valid(data:any):data is KingdomSaveData{
  return [1,2].includes(data?.schemaVersion) && Number.isFinite(data.day)
    && Array.isArray(data.tiles) && data.tiles.length===GRID_W*GRID_H
    && data.tiles.every((t:any)=>typeof t?.t==='string')
    && Array.isArray(data.hamsters) && data.hamsters.every((h:any)=>h && typeof h==='object');
}
export async function loadKingdomSave():Promise<KingdomSaveData|null>{
  const current=read(save);
  if(valid(current))return current;
  const previous=read(backup);
  if(valid(previous)){
    notice('已找回上一份存档');
    window.setTimeout(()=>{const el=document.getElementById('storage-note')!;
      if(el.textContent==='已找回上一份存档') el.hidden=true},4000);
    return previous;
  }
  if(read(prefix+'reset'))return null;
  const old=read('hamster_kingdom_save_v1');
  return valid(old)?old:null;
}
export async function saveKingdomData(data:KingdomSaveData){
  if(!valid(data))return;
  const prev=read(save);
  if(valid(prev))write(backup,prev);
  write(save,data);
}
export async function deleteKingdomSave(){
  write(prefix+'reset',true);
  write(save,null);
  write(backup,null);
}
export async function loadAudioSettings():Promise<Partial<AudioSettings>|null>{
  return read(audio)??read('hamster_audio_settings_v1');
}
export async function saveAudioSettings(settings:AudioSettings){write(audio,settings)}
export function registerAutoSave(snapshot:()=>KingdomSaveData|null){
  const flush=()=>{const data=snapshot(); if(data)void saveKingdomData(data)};
  const hidden=()=>{if(document.hidden)flush()};
  const timer=window.setInterval(flush,15000);
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',hidden);
  return ()=>{
    clearInterval(timer);
    window.removeEventListener('pagehide',flush);
    document.removeEventListener('visibilitychange',hidden);
  };
}
