(() => {
 const root=document.querySelector('.ux-hero');if(!root)return;
 const scene=root.querySelector('.ux-scene'),stage=root.querySelector('.ux-stage');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const still=()=>reduced.matches||document.documentElement.dataset.motion==='off';
 let frame=0;
 const reset=()=>{cancelAnimationFrame(frame);stage.style.removeProperty('--rx');stage.style.removeProperty('--ry');};
 scene.addEventListener('pointermove',event=>{
  if(still()||event.pointerType!=='mouse')return;
  cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
   const rect=scene.getBoundingClientRect();stage.style.setProperty('--ry',`${-7+((event.clientX-rect.left)/rect.width-.5)*10}deg`);stage.style.setProperty('--rx',`${4-((event.clientY-rect.top)/rect.height-.5)*6}deg`);
  });
 });
 scene.addEventListener('pointerleave',reset);document.addEventListener('tuplus:motion',reset);
 // Turnos: laptop, tablet, celular. En cada ronda el mismo equipo vuelve con otra imagen.
 // La imagen cambia solo mientras su equipo está oculto, así nunca se ve en un marco que no es el suyo.
 const devices=[...scene.querySelectorAll('.hv-device')];
 const images=devices.map(device=>[...device.querySelectorAll('img')]);
 const total=devices.length*images[0].length;
 const imageAt=step=>images[step%devices.length][Math.floor(step/devices.length)];
 // Cada imagen se descarga recién cuando le toca.
 const load=img=>{
  if(img.dataset.src){img.src=img.dataset.src;delete img.dataset.src;}
  return img.decode?img.decode():Promise.resolve();
 };
 const DELAY=3500;
 let step=0,timer=0,visible=true,busy=false;
 async function next(){
  if(busy)return;busy=true;
  const index=(step+1)%total,device=devices[index%devices.length],img=imageAt(index);
  // Si una imagen falla, se salta ese turno.
  try{await load(img);}catch{step=index;busy=false;schedule();return;}
  for(const other of images[index%devices.length])other.classList.toggle('is-shown',other===img);
  if(img.dataset.bar)img.parentElement.dataset.bar=img.dataset.bar;
  for(const other of devices)other.classList.toggle('is-active',other===device);
  step=index;busy=false;schedule();
 }
 // Gira solo; se detiene fuera de pantalla, en otra pestaña o con movimiento reducido.
 function schedule(){
  clearTimeout(timer);
  if(still()||document.hidden||!visible)return;
  load(imageAt((step+1)%total)).catch(()=>{});
  timer=setTimeout(next,DELAY);
 }
 document.addEventListener('visibilitychange',schedule);
 document.addEventListener('tuplus:motion',schedule);
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();},{threshold:.15}).observe(scene);
 reduced.addEventListener('change',schedule);
 schedule();
})();
