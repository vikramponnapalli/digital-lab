data.cc.units=[
['Cloud fundamentals and virtualisation','Trace cloud computing from utility computing to shared infrastructure. Compare the roles of provider, consumer and auditor. Review elasticity, resource pooling, vendor lock-in and the ways Xen, VMware and Hyper-V isolate virtual machines.'],
['Cloud models and architectures','Compare the NIST model and Cloud Cube model. Distinguish public, private, hybrid and community deployments. Map infrastructure, platforms and software to IaaS, PaaS and SaaS. Study composability, virtual appliances and browser-based operating systems.'],
['Cloud services and capacity planning','Estimate peak workload, storage and bandwidth before selecting capacity. Compare pods and silos, SaaS and service-oriented architecture. Review Salesforce CRM, identity interoperability and compliance services.'],
['Platform as a Service','A managed application platform handles infrastructure and runtime maintenance. Compare application builders such as WaveMaker with Google App Engine and Microsoft Azure. Review Google Web Toolkit and web publishing frameworks.'],
['Infrastructure as a Service','Choose an EC2 instance for workload requirements, launch it from an Amazon Machine Image and compare pricing options. Distinguish block and object storage. Connect load balancing and automatic scaling to changing demand.']]
data.cc.detail='22IT102003 · B.Tech VI semester'
const oldHome=home,oldSubjects=subjects,oldCloud=cloudPage,oldRender=render
home=()=>oldHome().replace(/<div class="visual".*?<\/section>/,'<img class="ruby" src="Spider-4K.webp" alt="Mechanical spider with a ruby crystal body"></section>')
function library(cc){return cc?`<section class="panel"><h3>Cloud Computing · 22IT102003</h3><div class="actions"><a class="secondary" download href="CC_QUIZ.docx">Quiz · DOCX</a>${btn('Practice quiz','quizCC(0)')}</div></section>`:''}
subjects=()=>oldSubjects().replace('<div class="panel">',library(subject==='cc')+'<div class="panel">')
cloudPage=()=>oldCloud().replace('<div class="tabs">',library(true)+'<div class="tabs">')
function quizCC(i){let a=read('answers',{});dialog(`<h2>Cloud Computing · Module ${1+Math.floor(i/10)}</h2><div class="tabs">${[1,2,3,4,5].map(n=>btn('M'+n,'quizCC('+(n-1)*10+')','secondary')).join('')}</div><b>Question ${i%10+1} of 10</b><p class="quiztext">${esc(questionsCC[i])}</p><div class="actions">${['A','B','C','D'].map(x=>btn(x,"pickCC("+i+",'"+x+"')",a[i]===x?'primary':'secondary')).join('')}</div><p class="sub">Self-practice · ${Object.keys(a).length}/50 answered on this device</p><div class="actions">${i?btn('Previous','quizCC('+(i-1)+')','secondary'):''}${i<49?btn('Next','quizCC('+(i+1)+')'):btn('Finish','closeDialog()')}</div>`)}
function pickCC(i,x){save('answers',{...read('answers',{}),[i]:x});quizCC(i)}
render=()=>{oldRender();$('.profile small').textContent=profile.branch;$('.avatar').textContent=profile.name.trim().split(/\s+/).filter(Boolean).map(x=>x[0]).join('').slice(0,2)||'PT'}
document.addEventListener('click',e=>{if(!e.target.closest('aside,#menu'))$('#sidebar').classList.remove('open')})

const baseRender=render
let rest=matchMedia('(prefers-reduced-motion: reduce)').matches
render=()=>{baseRender();let img=document.querySelector('.ruby');if(img)img.decode().then(()=>{if(img.isConnected)animateSpider(img)}).catch(()=>{})}
function animateSpider(img){
let canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{alpha:false,antialias:false})
canvas.width=1536;canvas.height=864
if(gl){
let program=gl.createProgram()
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(program,s)}
shader(gl.VERTEX_SHADER,'attribute vec2 pos; varying vec2 uv; void main(){uv=vec2(.5+.5*pos.x,.5-.5*pos.y);gl_Position=vec4(pos,0.,1.);}')
shader(gl.FRAGMENT_SHADER,`precision highp float;
varying vec2 uv;uniform float t;uniform sampler2D pic;
void main(){
vec2 p=uv;float s=sign(p.x-.5);vec2 q=vec2(abs(p.x-.5),p.y);
float body=1.-smoothstep(.065,.154,length((q-vec2(0.,.395))*vec2(1.,.29)));
float beat=sin(t*2.3);
p.y-=body*(.012*beat+.006*sin(t*4.6));p.x-=body*.005*sin(t*1.6);
for(int i=0;i<4;i++){
float j=float(i);vec2 joint=i==0?vec2(.23,.12):i==1?vec2(.24,.22):i==2?vec2(.235,.36):vec2(.177,.55);
float weight=1.-smoothstep(.026,.119,length((q-joint)*vec2(1.,.62)));
float lift=sin(t*2.4+j*1.65+s*1.57);
p+=weight*vec2(.009*s*lift,.019*lift);
}
vec3 col=texture2D(pic,p).rgb;
float eye=1.-smoothstep(.002,.035,length((p-vec2(.5,.59))*vec2(1.,.56)));
col+=vec3(1.,.12,.04)*eye*(.42+.38*beat);
col+=vec3(.24,.1,.08)*body*max(0.,1.-abs(p.x+.18*p.y-.56-.2*sin(t*.94))*38.)*max(0.,1.-p.y*2.);
gl_FragColor=vec4(col,1.);}`)
gl.linkProgram(program)
if(gl.getProgramParameter(program,gl.LINK_STATUS)){
gl.useProgram(program);let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
let a=gl.getAttribLocation(program,'pos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);for(let i of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,i,gl.CLAMP_TO_EDGE)
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.viewport(0,0,canvas.width,canvas.height)
let u=gl.getUniformLocation(program,'t');canvas.className='ruby';canvas.setAttribute('aria-label',img.alt);img.replaceWith(canvas)
canvas.draw=t=>{gl.uniform1f(u,t);gl.drawArrays(gl.TRIANGLES,0,3)}
}}
let art=canvas.draw?canvas:img,b=document.createElement('button'),id,last=0,time=0
art.parentNode.append(b);b.className='pause'
function step(now){if(!art.isConnected)return
if(now-last>=32||!last){time+=Math.min(50,now-last)/1000;last=now;if(canvas.draw)canvas.draw(time);else art.style.transform='translateY('+5*Math.sin(time*2)+'px) scale('+(1+.02*Math.sin(time*2))+')'}
if(!rest)id=requestAnimationFrame(step)}
function sync(){cancelAnimationFrame(id);b.textContent=rest?'Play motion':'Pause motion';last=0;step(performance.now())}
b.onclick=()=>{rest=!rest;sync()};sync()
}
const fields=[['name','Full name'],['roll','Roll number'],['degree','Degree'],['branch','Branch'],['university','University'],['batch','Batch'],['semester','Semester'],['section','Section'],['skills','Technical skills'],['bio','About me']]
profile={degree:'B.Tech',batch:'2024–2028',...profile}
profile.semester=profile.semester||'6'
profile.section=profile.section||'Data Science – Section 2'
const teacher=`<aside-faculty><img src="faculty.webp" alt=""><div><b>S. Bosu Babu</b><small>Assistant Professor</small></div></aside-faculty>`
function studentCard(){return `<article class="panel studentCard"><div class="row"><span class="eyebrow">Student profile</span>${btn('Edit profile','editStudent()','secondary')}</div><h2>${esc(profile.name)}</h2><p class="sub">Semester ${esc(profile.semester)} · ${esc(profile.section)}</p><div class="grid">${fields.slice(1).filter(([k])=>profile[k]&&!['semester','section'].includes(k)).map(([k,label])=>`<div><small class="sub">${label}</small><div>${esc(profile[k])}</div></div>`).join('')}</div></article>`}
function people(){return studentCard()+teacher}
function editStudent(){dialog('<h2>Edit student profile</h2><p class="sub">Changes are saved in this browser. Export a backup from Workspace data to transfer them to another device.</p><form id="studentForm">'+fields.map(([k,label],i)=>`<label class="field">${label}<input name="${k}" maxlength="${k==='bio'?500:100}" value="${esc(profile[k]||'')}" ${i<2?'required':''}></label>`).join('')+'<button class="primary">Save profile</button></form>');$('#studentForm').onsubmit=e=>{e.preventDefault();const next={...profile,...Object.fromEntries(new FormData(e.target))};if(save('profile',next)){profile=next;closeDialog();render();toast('Profile saved in this browser')}}}
pages.push(['profiles','◉','Profiles','Profiles'])
$('#profile').onclick=()=>go('profiles')
const prevSubjects=subjects,prevHome=home
subjects=()=>prevSubjects().replace('<div class="tabs">',teacher+'<div class="tabs">')
home=()=>prevHome()+people()
render()

const experimentOne = [
'Install VirtualBox for your host operating system.',
'Obtain the Ubuntu 14.04 LTS ISO specified in the lab.',
'Create a new Linux virtual machine. Select Ubuntu (64-bit).',
'Allocate 2 GB (2048 MB) of RAM.',
'Create a virtual hard disk using the VDI format.',
'Select dynamically allocated storage and set the virtual capacity to 200 GB.',
'In Settings → Storage, attach the Ubuntu ISO to the virtual optical drive.',
'Start the virtual machine and boot from the ISO.',
'Choose Install Ubuntu, then configure the time zone, keyboard and user account.',
'Remove the installation ISO when prompted and restart. Verify that Ubuntu boots from the virtual disk.'
]
function ccExperiments(){
 return `<section class="panel" id="cc-experiments"><h2>Experiments</h2><h3>Experiment 1 · Create an Ubuntu virtual machine in VirtualBox</h3><p class="sub">Ubuntu 14.04 LTS · 2 GB RAM · 200 GB virtual disk</p><div class="actions" style="margin-top:15px"><button class="primary" onclick="openCCLab()">View experiment</button><a class="secondary" href="./CC-Lab-1.docx" download="CC Lab 1.docx">Download lab with screenshots · DOCX</a></div></section>`
}
function openCCLab(){
 dialog(`<h2>Cloud Computing · Experiment 1</h2><p>Create an Ubuntu 14.04 LTS virtual machine in VirtualBox with 2 GB RAM and a dynamically allocated 200 GB virtual disk.</p><p class="sub">This exercise uses a local virtual machine to illustrate infrastructure provisioning. The Ubuntu version is the legacy release specified in the handout. Use an isolated VM for this legacy exercise; choose a supported Ubuntu LTS release for general use.</p>${experimentOne.map((step,i)=>`<label class="check"><input style="flex:none" type="checkbox" ${read('ccLabOne'+i,false)?'checked':''} onchange="save('ccLabOne${i}',this.checked)"><span>${i+1}. ${step}</span></label>`).join('')}<a class="primary" href="./CC-Lab-1.docx" download="CC Lab 1.docx">Download original DOCX</a>`)
}
const ccBeforeLab=cloudPage, subjectsBeforeLab=subjects
cloudPage=()=>ccBeforeLab().replace('<div class="tabs">',ccExperiments()+'<div class="tabs">')
subjects=()=>subject==='cc'?subjectsBeforeLab().replace('<div class="panel">',ccExperiments()+'<div class="panel">'):subjectsBeforeLab()
render()

