const faces=[['idle','기본'],['listen','듣는 중'],['think','생각 중'],['happy','기쁨'],['sad','시무룩'],['surprised','놀람']];
const s=document.getElementById('s');
for(const [id,label] of faces){const c=document.createElement('div');c.className='cell';c.innerHTML='<div class="pic">'+window.MONGLE_SVG+'</div>'+label;c.querySelector('svg').setAttribute('class','mongle face-'+id);s.appendChild(c);}
