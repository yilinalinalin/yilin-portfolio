// Inputs: Opportunity and Pick-Up Figma exports, lipstick cutout and original hover frame (see indices below).
// The returned function renders a deterministic frame at time t in a 12s loop.
async function createTapFilm(paths) {
  const images = await Promise.all(paths.map(async src => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }));
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = 900;
  const c = canvas.getContext('2d');
  const ink = '#17181c', white='#fff';
  function box(x,y,w,h,r,color,border) {
    c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle=color; c.fill();
    if(border){ c.lineWidth=2; c.strokeStyle=border; c.stroke(); }
  }
  function txt(str,x,y,size,color=ink,weight=500,align='left',font='Arial') {
    c.font=weight+' '+size+'px '+font; c.fillStyle=color;c.textAlign=align;
    c.textBaseline='middle'; c.fillText(str,x,y);
  }
  function layer(alpha,fn,x=0,y=0,scale=1,rot=0){
    if(alpha<=0)return;
    c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(scale,scale);c.rotate(rot);fn();c.restore();
  }
  function product(i,x,y,h,rot=0) {
    const img=images[i],w=h*img.width/img.height;
    layer(1,()=>{c.shadowColor='#381a121e';c.shadowBlur=h*.06;c.shadowOffsetY=h*.04;c.drawImage(img,-w/2,-h/2,w,h)},x,y,1,rot);
  }
  const lerp=(a,b,k)=>a+(b-a)*k;
  const smooth=x=>x*x*(3-2*x);
  const clamp=x=>Math.min(1,Math.max(0,x));
  function cursor(x,y,k){
    layer(1,()=>{
      c.fillStyle=ink;c.lineWidth=3;c.strokeStyle=white;c.lineJoin='round';
      const arrow=new Path2D('M0 0 L4 38 L14 29 L22 45 L30 41 L22 25 L36 24 Z');
      c.stroke(arrow);c.fill(arrow);
    },x,y,1-.19*Math.sin(k*Math.PI));
    layer(Math.sin(k*Math.PI)*.6,()=>{c.beginPath();c.arc(x,y,40*k,0,7);c.lineWidth=3;c.strokeStyle='#007e79';c.stroke()});
  }
  function heart(x,y,s,color){
    layer(1,()=>{c.fillStyle=color;c.fill(new Path2D('M0 14 C-32 -5 -10 -22 0 -10 C10 -22 32 -5 0 14Z'))},x,y,s)
  }
  return function render(t) {
    const p=(a,b)=>smooth(clamp((t-a)/(b-a)));
    const gradient=c.createRadialGradient(720,430,40,720,430,860);
    gradient.addColorStop(0,'#25282e');gradient.addColorStop(1,'#101114');
    box(0,0,1440,900,0,gradient);
    // Preserve both Figma exports. Only the sample product fields change.
    const list=p(3.32,4.48), send=p(7.25,8.55), reset=p(11.45,12);
    const stage=t<3.6?0:t<7.7?1:2;
    ['Opportunity Pool','Pick-Up Pool','Creator video'].forEach((label,i)=>{
      const x=75+452*i, active=i===stage;
      box(x,36,390,3,2,'#424449');
      const k=clamp((t-[0,3.6,7.7][i])/[3.6,4.1,4.3][i]);
      if(k)box(x,36,390*k,3,2,'#54dfd3');
      txt('0'+(i+1),x,78,22,active?'#60ebd8':'#98999f',500,'left','Menlo');
      txt(label,x+52,78,31,active?white:'#999ba1',active?600:400);
    });
    const hover=p(1.22,1.55);
    const screen=(fn)=>{
      c.save();c.beginPath();c.roundRect(66,133,1308,650,14);c.clip();fn();c.restore();
    };
    const zoom=p(.58,2.12);
    const scale=.78+.87*zoom;
    const ax=66-285*zoom,ay=133-505*zoom;
    const travel=p(4.95,6.48);
    const scale2=(.96-.18*travel)*(1-.31*send);
    const bx=66-80*(1-travel),by=133;
    const flight=p(3.04,4.5);
    screen(()=>{
      layer(1-list,()=>{
        c.drawImage(images[0],0,0);
        box(450,395,207,219,0,white);
        box(455,618,203,52,0,white);
        txt('Rose satin lipstick',459,634,16);
        txt('Soft rose · 3.5 g',459,656,16);
        box(456,726,198,27,0,white);
        txt('Earn $2.40',459,740,16,ink,600);
        box(551,729,44,21,3,'#eee');txt('20%',573,740,15,ink,600,'center');
        if (t<3.04) product(1,553,502,173);
        layer(hover,()=>{
          box(446,390,214,222,2,'#0003');
          // Copy, chat and Select controls from the recorded hover state.
          c.drawImage(images[3],482,289,256,59,458,558,190,44);
        });
        layer(p(.24,.68)*(1-p(3,3.25)),()=>cursor(lerp(810,566,p(.25,1.45))+45*p(1.62,2.52),lerp(547,474,p(.25,1.45))+105*p(1.62,2.52),p(2.55,3.12)));
      },ax,ay,scale);
    });
    const offset=bx-73*scale2,top=by-73*scale2;
    layer(list,()=>{
      c.save();c.beginPath();c.roundRect(66,133,1308-444*send,650,14);c.clip();
      layer(1,()=>{
        c.drawImage(images[2],0,0);
        box(534,450,43,43,4,'#fafafa');
        box(584,446,222,52,0,white);
        txt('Rose satin lipstick',588,461,16);
        txt('Soft rose · 3.5 g',588,484,16);
        box(947,431,56,31,0,white);txt('20%',992,447,16,ink,500,'right');
        box(1066,431,55,31,0,white);txt('$12',1108,447,16,ink,500,'right');
        layer(p(4.5,4.86),()=>box(519,421,1152,166,0,'#00ae9d0d','#00a89a'));
        layer(p(5.04,5.34)*(1-p(7.07,7.36)),()=>cursor(lerp(745,1560,travel),515-68*travel-65*Math.sin(travel*Math.PI),p(6.62,7.11)));
      },offset,top,scale2);
      c.restore();
    });
    if(t>=3.04) {
      const k=flight, lift=Math.sin(Math.PI*k);
      const x=lerp(ax+553*scale,offset+555*scale2,k),y=lerp(ay+502*scale,top+471*scale2,k)-122*lift;
      layer(Math.min(1,5*lift),()=>box(x-88*lift,y-111*lift,176*lift,222*lift,18*lift,white));
      product(1,x,y,lerp(173*scale,38*scale2,k),-.13*lift);
    }
    // Creator post: draw a rose swatch in real time, then reveal the shopping link.
    layer(send,()=>{
      box(-194,-337,388,674,44,'#080809','#55565b');
      box(-185,-328,370,656,37,'#f7dccf');c.clip();
      const g=c.createLinearGradient(-150,-280,180,260);
      g.addColorStop(0,'#fcefe4');g.addColorStop(.66,'#e9b0a2');g.addColorStop(1,'#7e403b');
      box(-185,-328,370,656,0,g);
      txt('My everyday',0,-245,36,'#662e2b',400,'center','Georgia');
      txt('rose lip',0,-191,58,'#662e2b',400,'center','Georgia');
      const swipe=p(8.35,9.48);
      for(let j=0;j<100;j++){
        const v=Math.sin(j*112.513+j*j*0.49),yy=j*.87;
        c.beginPath();c.moveTo(-179+j*.45,36+yy);
        c.lineTo(-179+j*.45+swipe*(280+v*15),36+yy-swipe*(161+v*6));
        c.strokeStyle='rgba(162,42,45,'+(.48+.23*v)+')';c.lineWidth=2.1;c.stroke();
      }
      product(1,-35+25*Math.sin((t-7)*1.6),15+8*Math.sin(3*t),238+46*p(8.2,10.7),.2+.16*Math.sin(t*1.8));
      const bottom=c.createLinearGradient(0,112,0,328);bottom.addColorStop(0,'#0000');bottom.addColorStop(1,'#200605bb');box(-185,110,370,220,0,bottom);
      heart(147,82,1.12,t>9.2?'#ff385e':white);
      box(132,128,30,23,10,white);txt('↗',147,194,38,white,600,'center');
      txt('CREATOR VIDEO   /   EXAMPLE',-156,192,17,white,600);
      layer(p(8.4,8.9),()=>{
        box(-158,221,295,58,10,'#fffc');
        box(-141,240,22,21,3,'#e57713');
        c.strokeStyle='#e57713';c.lineWidth=2;c.beginPath();c.arc(-130,240,6,Math.PI,2*Math.PI);c.stroke();
        txt('Rose satin lipstick',-106,251,21,ink,600);
      },0,14*(1-p(8.4,8.9)));
      box(-150,303,300,3,1,'#ffffff40');box(-150,303,300*p(6.7,11.6),3,1,white);
      for(let j=0;j<5;j++){const k=clamp((t-9.1-j*.21)/1.25);layer(Math.sin(k*Math.PI),()=>heart(145-25*Math.sin(k*4+j)-22*k,75-178*k,.5+k*.45,'#ff4569'))}
    },1152+205*(1-send),456,.72+.22*send);
    const caption = t<3.6 ? 'Select a product in the Opportunity Pool' :
      t<5.65 ? 'It appears automatically in the Pick-Up Pool' :
      t<7.7 ? 'Copy the product link to share with a creator' : 'Example  ·  A creator features the product in a short video';
    txt(caption,720,842,31,white,500,'center');
    if(reset>0){
      if(!render.start)throw Error('Render frame zero first');
      layer(reset,()=>c.drawImage(render.start,0,0));
    }
    if(t===0){render.start=document.createElement('canvas');render.start.width=1440;render.start.height=900;render.start.getContext('2d').drawImage(canvas,0,0)}
    return canvas.toDataURL('image/jpeg',.96);
  };
}
