/* Local workspace management. Existing dl-* keys and DigitalLabFiles remain intact. */
const workspaceDataKeys = [
  'profile','done','projects','team','light','answers',
  'code0','code1','code2','fridayPrefs','fridayMessages','fridayTasks',
  ...Array.from({length:10},(_,i)=>'ccLabOne'+i)
];
const backupFormat='thrivikram-digital-lab-v1';
const maxBackupBytes=100*1024*1024;
const maxStudyFileBytes=30*1024*1024;
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const validText=(v,max=10000)=>typeof v==='string'&&v.length<=max;
const optionalText=(v,max)=>v===undefined||validText(v,max);
function validWorkspaceValue(key,v){
  if(key==='profile')return isRecord(v)&&validText(v.name,100)&&v.name.trim()&&validText(v.roll,100)&&Object.entries(v).every(([k,x])=>['name','roll','degree','branch','university','batch','semester','section','skills','bio'].includes(k)&&validText(x,500));
  if(key==='done')return Array.isArray(v)&&v.length<=100&&v.every(x=>typeof x==='string'&&/^(?:ds[0-4]|cc[0-4]|lab[0-2]|cert[0-2]|career[0-5])$/.test(x));
  if(key==='projects')return Array.isArray(v)&&v.length<=200&&v.every(x=>isRecord(x)&&validText(x.title,500)&&optionalText(x.desc,10000)&&optionalText(x.repo,2000)&&optionalText(x.demo,2000));
  if(key==='team')return isRecord(v)&&optionalText(v.name,500)&&optionalText(v.members,10000);
  if(key==='light'||/^ccLabOne\d$/.test(key))return typeof v==='boolean';
  if(key==='answers')return isRecord(v)&&Object.entries(v).every(([k,x])=>/^(?:[0-9]|[1-4][0-9])$/.test(k)&&['A','B','C','D'].includes(x));
  if(/^code[0-2]$/.test(key))return validText(v,100000);
  if(key==='fridayPrefs')return isRecord(v)&&['en-IN','te-IN'].includes(v.lang)&&['audio','save','trail'].every(k=>typeof v[k]==='boolean')&&optionalText(v.voice,200);
  if(key==='fridayMessages')return Array.isArray(v)&&v.length<=20&&v.every(x=>isRecord(x)&&['user','assistant'].includes(x.role)&&validText(x.content,100000));
  if(key==='fridayTasks')return Array.isArray(v)&&v.length<=1000&&v.every(x=>isRecord(x)&&validText(x.title,100)&&typeof x.when==='number'&&Number.isFinite(x.when)&&x.when>0&&(x.sent===undefined||typeof x.sent==='boolean'));
  return false;
}
function validateWorkspaceBackup(b){
  if(!isRecord(b)||b.format!==backupFormat||!isRecord(b.settings)||!Array.isArray(b.files)||b.files.length>1000)throw Error('This is not a supported Thrivikram Digital Lab backup.');
  for(const [k,v] of Object.entries(b.settings))if(!workspaceDataKeys.includes(k)||!validWorkspaceValue(k,v))throw Error('Invalid saved setting: '+k);
  for(const f of b.files){
    if(!isRecord(f)||!validText(f.name,500)||!f.name||!validText(f.type,200)||!Number.isSafeInteger(f.lastModified)||f.lastModified<0||!Number.isSafeInteger(f.size)||f.size<=0||f.size>maxStudyFileBytes||![null,'ds','cc'].includes(f.subject)||!Number.isInteger(f.module)||f.module<0||f.module>5||!validText(f.base64,Math.ceil(maxStudyFileBytes/3)*4)||f.base64.length!==Math.ceil(f.size/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(f.base64))throw Error('Invalid file record in backup.');
  }
  return b;
}
function encodeStudyFile(blob){
  return new Promise((resolve,reject)=>{const r=new FileReader();r.onerror=()=>reject(r.error);r.onload=()=>resolve(String(r.result).split(',')[1]);r.readAsDataURL(blob)});
}
async function buildWorkspaceBackup(){
  const settings={};const omitted=[];
  for(const k of workspaceDataKeys){
    const raw=localStorage.getItem('dl-'+k);
    if(raw===null)continue;
    try{const value=JSON.parse(raw);if(validWorkspaceValue(k,value))settings[k]=value;else omitted.push(k)}catch{omitted.push(k)}
  }
  const rows=await perform('readonly',s=>s.getAll());
  if(rows.some(r=>!r.file||r.file.size<=0||r.file.size>maxStudyFileBytes||!validText(r.name,500)))throw Error('A saved file is invalid or exceeds the 30 MB per-file backup limit. Download it individually from Subjects before retrying.');
  if(rows.reduce((n,r)=>n+r.file.size,0)>70*1024*1024)throw Error('Files exceed the single-backup limit (70 MB). Download large files individually before making a smaller backup.');
  const files=[];
  for(const r of rows)files.push({name:r.name,type:r.file.type||'',size:r.file.size,lastModified:r.file.lastModified||0,subject:r.subject||null,module:r.module||0,base64:await encodeStudyFile(r.file)});
  const backup={format:backupFormat,createdAt:new Date().toISOString(),settings,files};
  validateWorkspaceBackup(backup);
  return {backup,omitted};
}
function combineWorkspaceSettings(current,incoming,replace=false){
  const result={...current};
  for(const [key,value] of Object.entries(incoming)){
    if(key==='done'){result[key]=[...new Set([...(Array.isArray(current[key])?current[key]:[]),...value])];continue}
    if(key==='answers'){result[key]=replace?{...current[key],...value}:{...value,...current[key]};continue}
    if(replace||!Object.hasOwn(current,key))result[key]=value;
  }
  return result;
}
async function sha256File(blob){
  // Used for duplicate detection, not authentication.
  if(!globalThis.crypto?.subtle)return null;
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
}
async function restoreWorkspaceBackup(backup,replace){
  validateWorkspaceBackup(backup);
  const decoded=[];
  for(const row of backup.files){
    let raw;try{raw=atob(row.base64)}catch{throw Error('Invalid encoded file: '+row.name)}
    if(raw.length!==row.size)throw Error('Incorrect file size: '+row.name);
    const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
    const file=new File([bytes],row.name,{type:row.type,lastModified:row.lastModified});
    decoded.push({name:row.name,file,subject:row.subject,module:row.module});
  }
  const current={},rawSaved={};
  for(const k of workspaceDataKeys){
    const raw=localStorage.getItem('dl-'+k);rawSaved[k]=raw;
    if(raw!==null){try{current[k]=JSON.parse(raw)}catch{throw Error('Existing browser data needs repair before importing. No data changed.')}}
  }
  const merged=combineWorkspaceSettings(current,backup.settings,replace);
  // Update settings only after the entire backup has been validated and decoded.
  try{for(const [k,v] of Object.entries(merged))localStorage.setItem('dl-'+k,JSON.stringify(v))}
  catch(e){for(const [k,v] of Object.entries(rawSaved))try{if(v===null)localStorage.removeItem('dl-'+k);else localStorage.setItem('dl-'+k,v)}catch{}throw Error('Not enough browser storage. Settings restore was cancelled.')}
  let added=0,duplicates=0;
  try{
    const existing=await perform('readonly',s=>s.getAll());
    const known=new Set();
    const key=async r=>{const hash=await sha256File(r.file);return hash?JSON.stringify([r.name,r.subject||null,r.module||0,hash]):null};
    for(const r of existing){const k=await key(r);if(k)known.add(k)}
    const additions=[];
    for(const r of decoded){const k=await key(r);if(k&&known.has(k)){duplicates++;continue}if(k)known.add(k);additions.push(r)}
    if(additions.length){
      const d=await db();
      await new Promise((resolve,reject)=>{const tx=d.transaction('files','readwrite');for(const r of additions)tx.objectStore('files').add(r);tx.oncomplete=()=>{d.close();resolve()};tx.onabort=tx.onerror=()=>{d.close();reject(tx.error||Error('File import failed'))}});
      added=additions.length;
    }
  }catch(e){for(const [k,v] of Object.entries(rawSaved)){try{if(v===null)localStorage.removeItem('dl-'+k);else localStorage.setItem('dl-'+k,v)}catch{}}throw Error('Files could not be restored; settings rolled back. Existing study files were not removed.')}
  return {added,duplicates};
}
function workspaceDataPanel(){
  return `<article class="panel workspace-backup" id="workspace-data"><h2>Workspace data</h2><p class="sub">Your profile, progress, projects, quiz answers and uploaded files are stored on this device. This is a personal workspace, not an authenticated multi-user admin service.</p>
  <div class="row workspace-stats"><div><b id="storageCount">—</b><small>Study files</small></div><div><b id="storageUsage">—</b><small>Saved file size</small></div><div><b id="storagePersistent">—</b><small>Browser protection</small></div></div>
  <p class="sub">Export a backup before clearing browser data or moving to another device. Backups contain private study materials and profile information; keep them somewhere safe.</p>
  <div class="actions"><button class="primary" type="button" onclick="exportWorkspace(this)">Export complete backup</button><button class="secondary" type="button" onclick="requestWorkspacePersistence()">Protect local storage</button></div>
  <label class="field">Restore from backup<input id="workspaceImport" type="file" accept=".json,application/json"></label>
  <label class="check"><input id="restoreReplace" type="checkbox"> Replace matching saved settings (unchecked keeps existing settings; progress and files are always merged)</label>
  <button class="secondary" type="button" onclick="importWorkspace(this)">Restore backup</button>
  <p id="workspaceMessage" role="status" class="sub"></p></article>`;
}
async function refreshWorkspaceStatus(){
  const el=$('#storageCount');if(!el)return;
  try{const rows=await perform('readonly',s=>s.getAll());if(!el.isConnected)return;el.textContent=rows.length;$('#storageUsage').textContent=(rows.reduce((sum,r)=>sum+(r.file?.size||0),0)/1024/1024).toFixed(2)+' MB'}catch{el.textContent='Unavailable'}
  try{if(el.isConnected)$('#storagePersistent').textContent=await navigator.storage?.persisted?.()?'Protected':'Best effort'}catch{}
}
function workspaceMessage(s){const n=$('#workspaceMessage');if(n)n.textContent=s;toast(s)}
async function exportWorkspace(button){
  button.disabled=true;
  try{const {backup,omitted}=await buildWorkspaceBackup();const blob=new Blob([JSON.stringify(backup)],{type:'application/json'});if(blob.size>maxBackupBytes)throw Error('Backup exceeds 100 MB. Download study files separately.');
    download('thrivikram-digital-lab-'+new Date().toISOString().slice(0,10)+'.json',blob);
    workspaceMessage('Backup downloaded'+(omitted.length?' · invalid settings omitted: '+omitted.join(', '):'')+'. Keep it private.');
  }catch(e){workspaceMessage(e.message||'Backup failed.')}finally{button.disabled=false}
}
async function importWorkspace(button){
  const file=$('#workspaceImport').files[0],replace=$('#restoreReplace').checked;
  if(!file)return workspaceMessage('Choose a backup file first.');
  if(file.size>maxBackupBytes)return workspaceMessage('Backup exceeds 100 MB.');
  if(!confirm(replace?'Restore this backup and replace matching saved settings? Existing files will be kept.':'Merge this backup without overwriting existing settings?'))return;
  button.disabled=true;
  try{
    const backup=validateWorkspaceBackup(JSON.parse(await file.text()));
    const result=await restoreWorkspaceBackup(backup,replace);
    workspaceMessage('Restored '+result.added+' file(s), skipped '+result.duplicates+' duplicate(s). Reloading to apply changes.');
    setTimeout(()=>location.reload(),1100);
  }catch(e){workspaceMessage(e.message||'Could not restore backup.');button.disabled=false}
}
async function requestWorkspacePersistence(){
  if(!navigator.storage?.persist)return workspaceMessage('This browser does not support persistent storage requests.');
  try{const ok=await navigator.storage.persist();workspaceMessage(ok?'Browser storage protection enabled. Backups are still recommended.':'Browser did not grant storage protection. Export regular backups.');refreshWorkspaceStatus()}catch{workspaceMessage('Storage protection request failed.')}
}
const previousPeople=people;
people=()=>previousPeople()+(active==='profiles'?workspaceDataPanel():'');
const renderWithWorkspace=render;
render=()=>{renderWithWorkspace();if($('#workspace-data'))refreshWorkspaceStatus()};
render();
