// Original procedural geometry. No screenshot, texture downloads or raster hero assets.
const NS='http://www.w3.org/2000/svg';
function el(parent,tag,attrs={}){const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));parent.append(node);return node;}
function gradient(defs,id,stops,coords={},radial=false){const g=el(defs,radial?'radialGradient':'linearGradient',{id,...coords});for(const [offset,color,opacity] of stops)el(g,'stop',{offset,'stop-color':color,'stop-opacity':opacity??1});}
const points=[[666,224,0.5],[1033,81,-.5],[1214,424,.9],[995,772,1.3],[537,687,-.2],[843,759,-1.1]];
const rods=[[0,2],[0,3],[1,5],[4,2]];
const wires=[[0,1],[0,4],[0,5],[1,2],[1,3],[1,4],[2,3],[2,5],[3,4],[3,5],[4,5],[0,3],[2,4]];
export function drawCourtyard(svg){
 const d=el(svg,'defs');
 gradient(d,'sky',[[0,'#c8e6ff'],[.38,'#80c3f4'],[1,'#319fe9']],{x1:'0%',y1:'75%',x2:'87%',y2:'0%'});
 gradient(d,'floor',[[0,'#b6cfe4'],[.45,'#eef5fc'],[1,'#dbe8f5']],{x1:'0%',y1:'0%',x2:'0%',y2:'100%'});
 gradient(d,'concrete',[[0,'#dce6f1'],[.42,'#bccbda'],[1,'#8194aa']],{x1:'0%',y1:'0%',x2:'0%',y2:'100%'});
 gradient(d,'soffit',[[0,'#aebdcc'],[.55,'#72869c'],[1,'#334b64']],{x1:'0%',y1:'0%',x2:'100%',y2:'100%'});
 gradient(d,'glass',[[0,'#143652'],[.18,'#2f8dc8'],[.4,'#afdff5'],[.57,'#285d90'],[.82,'#103555'],[1,'#6d9db9']],{x1:'0%',y1:'0%',x2:'60%',y2:'100%'});
 gradient(d,'step',[[0,'#f1f7fb'],[.4,'#d2e0ec'],[1,'#8ba2b9']],{x1:'0%',y1:'0%',x2:'0%',y2:'100%'});
 const noise=el(d,'filter',{id:'grain',x:'0%',y:'0%',width:'100%',height:'100%'});el(noise,'feTurbulence',{type:'fractalNoise',baseFrequency:'.56',numOctaves:3,seed:19});el(noise,'feColorMatrix',{type:'saturate',values:0});el(noise,'feComponentTransfer');const f=noise.lastChild;el(f,'feFuncA',{type:'linear',slope:'.1'});
 const poly=(p,fill,attrs={})=>el(svg,'polygon',{points:p,fill,...attrs});const line=(x1,y1,x2,y2,stroke,width=1,opacity=1)=>el(svg,'line',{x1,y1,x2,y2,stroke,'stroke-width':width,opacity});
 el(svg,'rect',{width:1647,height:928,fill:'url(#sky)'});
 // Wispy cloud geometry and distant blue ridge.
 const clouds=el(d,'filter',{id:'cloud-soft'});el(clouds,'feGaussianBlur',{stdDeviation:5});
 let seed=19;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const cloud=el(svg,'g',{filter:'url(#cloud-soft)',opacity:.58});for(let i=0;i<32;i++)el(cloud,'ellipse',{cx:1520+rand()*180,cy:110+rand()*110,rx:8+rand()*47,ry:3+rand()*13,fill:'#f7fbff',transform:'rotate(-28 1580 150)'});
 poly('560,696 620,674 650,685 715,652 759,672 800,659 860,692 930,696','#739fc7',{opacity:.43});
 // Plaza, retaining wall and architectural facade in reference perspective.
 poly('0,680 660,700 1647,620 1647,928 0,928','url(#floor)');
 poly('0,670 660,698 660,741 0,790','url(#concrete)');
 for(let x=0;x<660;x+=75)line(x,670+x*.042,x,790-x*.074,'#7289a5',.8,.5);
 for(let x=30;x<650;x+=58){el(svg,'circle',{cx:x,cy:697+x*.038,r:1.4,fill:'#7791ab',opacity:.65});el(svg,'circle',{cx:x,cy:744-x*.02,r:1.2,fill:'#7791ab',opacity:.65});}
 poly('0,790 115,780 145,678 178,680 146,778 265,771 236,683 273,684 305,768','#537296',{opacity:.30});
 poly('1000,527 1647,309 1647,657 1000,715','url(#glass)');
 const glazing=el(d,'clipPath',{id:'glazing'});el(glazing,'polygon',{points:'1000,527 1647,309 1647,657 1000,715'});
 const glassGroup=el(svg,'g',{'clip-path':'url(#glazing)'});
 for(let i=0;i<22;i++){const x=1000+i*33;el(glassGroup,'polygon',{points:[x,500-i*8,x+20,491-i*8,x+20,710-i*2,x,715-i*2].join(' '),fill:i%4===0?'#bddcf1':i%3===0?'#1b3d5b':'#327eac',opacity:i%4===0?.42:.28});el(glassGroup,'line',{x1:x,y1:300,x2:x,y2:730,stroke:'#071b2b','stroke-width':i%4===0?4:2});}
 for(let i=0;i<3;i++)el(glassGroup,'path',{d:'M985 '+(580+i*54)+' L1660 '+(350+i*93),stroke:'#dceffc','stroke-width':i===1?4:2,opacity:.75,fill:'none'});
 // Abstract reflections, greenery and mullions rather than downloaded textures.
 for(let i=0;i<65;i++){const x=1000+rand()*655,y=600+rand()*100-(x-1000)*.12;el(glassGroup,'ellipse',{cx:x,cy:y,rx:8+rand()*18,ry:4+rand()*15,fill:i%3===0?'#638b37':'#244d3e',opacity:.38});}
 poly('950,461 1647,219 1647,354 950,595','url(#concrete)');
 poly('950,550 1647,304 1647,354 1000,588','url(#soffit)');
 for(let i=0;i<14;i++){const x=955+i*52;line(x,460-i*18,x,550-i*17,'#8296ae',.7,.5);el(svg,'circle',{cx:x+25,cy:477-i*18,r:1.5,fill:'#697e93',opacity:.5});}
 line(950,461,1647,219,'#f3f9ff',2,.8);
 poly('939,675 1647,585 1647,681 939,752','url(#concrete)');
 for(let i=0;i<11;i++)line(940+i*65,675-i*8,940+i*65,752-i*6,'#879bae',.8,.55);
 for(let i=0;i<12;i++){const y=630+i*12.2,x=1530-i*31;poly(x+','+y+' 1647,'+(y-25+i*2)+' 1647,'+(y-14+i*2)+' '+x+','+(y+9),'url(#step)');line(x,y,1647,y-25+i*2,'#f4f9fc',2,.95);line(x,y+9,1647,y-14+i*2,'#6c8299',1,.65);}
 // Perspective floor tile joints and long cast shadows.
 for(let x=-1300;x<=3000;x+=190)line(810+(x-810)*.11,744,x,928,'#a2b8cf',1,.42);
 for(const y of [766,787,815,851,898])line(0,y,1647,y+10,'#a1b7cd',1,.45);
 poly('538,686 565,700 0,823 0,808','#244e7c',{opacity:.23});poly('1000,770 1022,776 216,874 157,864','#214f82',{opacity:.30});poly('843,757 875,767 250,843 186,837','#2b5b8b',{opacity:.28});
 el(svg,'rect',{width:1647,height:928,filter:'url(#grain)',opacity:.22});
}
export function drawFallback(svg){
 const d=el(svg,'defs');gradient(d,'chrome',[[0,'#f7fbff'],[.13,'#b7d9f2'],[.28,'#526e8b'],[.39,'#0b294a'],[.48,'#e9f5ff'],[.56,'#fff'],[.68,'#88b9df'],[.83,'#253a51'],[1,'#dceaff']],{x1:'0%',y1:'0%',x2:'0%',y2:'100%'});
 gradient(d,'joint',[[0,'#fff'],[.2,'#b9daf8'],[.42,'#385676'],[.6,'#152b44'],[.82,'#a5c4df'],[1,'#fff']],{cx:'33%',cy:'24%',r:'80%'},true);
 for(const [a,b] of wires){const p=points[a],q=points[b];el(svg,'line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke:'#f1f6ff','stroke-width':1.3});}
 for(const [a,b] of rods){const p=points[a],q=points[b],len=Math.hypot(q[0]-p[0],q[1]-p[1]),angle=Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;const g=el(svg,'g',{transform:'translate('+p[0]+' '+p[1]+') rotate('+angle+')'});el(g,'rect',{x:0,y:-12,width:len,height:24,rx:10,fill:'url(#chrome)',stroke:'#ecf6ff','stroke-width':.7});}
 for(const [x,y] of points)el(svg,'circle',{cx:x,cy:y,r:17,fill:'url(#joint)',stroke:'#e0efff','stroke-width':1.2});
}
export async function renderSculpture(canvas){
 const T=await import('three');
 let renderer;try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return false;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 const scene=new T.Scene();
 // Procedural reflection environment, deliberately no photograph or external HDR.
 const env=document.createElement('canvas');env.width=1024;env.height=512;const ctx=env.getContext('2d');const g=ctx.createLinearGradient(0,0,0,512);g.addColorStop(0,'#4f9fe1');g.addColorStop(.35,'#8dc7ef');g.addColorStop(.49,'#ebf7ff');g.addColorStop(.52,'#4b687b');g.addColorStop(.7,'#9faebd');g.addColorStop(1,'#e4edf4');ctx.fillStyle=g;ctx.fillRect(0,0,1024,512);
 ctx.fillStyle='#ffffff';ctx.fillRect(160,65,42,186);ctx.fillRect(720,40,24,220);ctx.fillStyle='#1a314a';ctx.fillRect(430,230,160,135);ctx.fillStyle='#536b83';for(let x=0;x<1024;x+=87)ctx.fillRect(x,265,8,100);
 const tex=new T.CanvasTexture(env);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;const pmrem=new T.PMREMGenerator(renderer);const target=pmrem.fromEquirectangular(tex);scene.environment=target.texture;scene.environmentIntensity=1.4;tex.dispose();pmrem.dispose();
 scene.add(new T.HemisphereLight(0xe8f5ff,0x7291ad,2));const sun=new T.DirectionalLight(0xffffff,3.3);sun.position.set(-5,8,10);scene.add(sun);
 const camera=new T.OrthographicCamera(-8.235,8.235,4.64,-4.64,.1,100);camera.position.set(0,0,30);camera.lookAt(0,0,0);
 const p=points.map(([x,y,z])=>new T.Vector3((x-823.5)/100,(464-y)/100,z));
 const chrome=new T.MeshStandardMaterial({color:0xdce8f5,metalness:1,roughness:.105});
 const cable=new T.MeshStandardMaterial({color:0xc4cdd7,metalness:.82,roughness:.32});
 const dark=new T.MeshStandardMaterial({color:0x243344,metalness:.9,roughness:.2});
 function cylinder(a,b,r,material,sides=24){const delta=new T.Vector3().subVectors(b,a);const mesh=new T.Mesh(new T.CylinderGeometry(r,r,delta.length(),sides),material);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());scene.add(mesh);return mesh;}
 for(const [a,b] of wires)cylinder(p[a],p[b],.009,cable,8);
 for(const [a,b] of rods){cylinder(p[a],p[b],.115,chrome,48);for(const t of [.028,.972]){const center=p[a].clone().lerp(p[b],t),axis=p[b].clone().sub(p[a]).normalize();cylinder(center.clone().addScaledVector(axis,-.028),center.clone().addScaledVector(axis,.028),.124,dark,32);}}
 for(const v of p){const mesh=new T.Mesh(new T.SphereGeometry(.18,40,28),chrome);mesh.position.copy(v);scene.add(mesh);}
 function draw(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const scale=Math.max(w/1647,h/928);camera.left=-w/scale/200;camera.right=w/scale/200;camera.top=h/scale/200;camera.bottom=-h/scale/200;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);}
 const observer=new ResizeObserver(draw);observer.observe(canvas);draw();canvas.addEventListener('webglcontextlost',()=>{document.querySelector('#sculpture-fallback').hidden=false;});return true;
}
