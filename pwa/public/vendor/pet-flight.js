/* Projectiles share the actors' timeline. Coordinates are CSS pixels in the
   visible viewport. A small fixed strip is allocated only while a shot is live. */
const PetFlight=(()=>{
  const {min,max,abs,round,ceil,hypot,sin,cos,PI}=Math;
  const {mix,ease,clamp,fract,TAU,shots,muzzle,pose,strikeTimes,knightKills}=PetMotion;
  const effects={
    bow:["chewie","is-chewie-bowcaster"],
    rifle:["mando","is-mando-rifle"],
    blaster:["boba","is-boba-target"],
    flame:["boba","is-boba-flamer"],
    rocket:["boba","is-boba-rocket"],
    birds:["mando","is-mando-birds"],
    cable:["boba","is-boba-whipcord"],
    struggle:["boba","is-drag-struggle"],
    deflect:["vader","is-vader-deflect"],
    "bow-aim":["chewie","is-chewie-attack-cursor"],
    "flame-aim":["boba","is-boba-attack-cursor"],
    "flask-aim":["eiffel_bot","is-uge-attack-cursor"],
    "knight-arrows":["knight","is-knight-arrow-aura"],
    "plague-summon":["plague","is-plague-summon"],
    "plague-blight":["plague","is-plague-blight"],
    "plague-aim":["plague","is-plague-attack-cursor"],
    "medieval-battle":["plague","is-plague-duel-cast"],
    "medieval-plague-win":["plague","is-plague-duel-win"],
    "knight-bandit":["knight","is-knight-bandit"],
    "plague-patient":["plague","is-plague-patient"]
  };
  const names=new Map(Object.entries(effects).map(([name,[,action]])=>[action,name]));
  names.set("is-chewie-duel-shoot","duel");
  function supported(action,id){
    return action==="is-drag-struggle"?id==="boba":names.has(action);
  }
  const white="#fffbd7",gold="#ffcd55",light="#e3fbff",blue="#51dcff";
  const amber=["#7d2530","#ff521c",gold,white];
  const plasma=["#183e7f","#248fff",blue,light];
  const ember=["#821733","#ea2537","#ff9070",white];
  const emerald=["#07584b","#05ab77","#63f6b8","#efffd2"];
  const fire=["#a12424","#ef3a19","#fd7516","#ffb822","#ffe588",white];
  const blightCols=["#2e0c4d","#7c2ae8","#c77dff","#f0d9ff"];
  const crimsonCols=["#2b090e","#6e1f2a","#993b47","#d9bcc0"];
  const distance=(from,to)=>hypot(from.x-to.x,from.y-to.y);
  const interpolate=(from,to,f)=>({x:mix(from.x,to.x,f),y:mix(from.y,to.y,f)});
  function point({p,x,y,sx=1,sy=1,tilt},local){
    const dx=p.direction*(local.x-24),dy=local.y-63;
    if(!tilt)return {x:x+dx*sx,y:y+dy*sy};
    // A tilted canvas' bounding rectangle is larger than its drawing.
    // Rotate the grip around its actual canvas centre (24,20).
    return {x:x+dx*tilt.a+(dy+43)*tilt.c,y:y+dx*tilt.b+(dy+43)*tilt.d};
  }
  const emitted=(actor,age)=>{
    const p=actor.p;
    // Do not drag a released shot with the arm when the weapon kicks back.
    const frame=age==null?p:pose(p.id,{direction:p.direction,action:p.action,age,time:p.time-p.age+age,aim:p.aim});
    return point(actor,muzzle(frame));
  };
  function render(c,cast,screen,observe){
    const actor=cast.find(a=>supported(a.p.action,a.p.id));
    if(!actor||actor.p.reduced||actor.p.asleep)return null;
    const {p}=actor, {direction:dir,age:t,action}=p;
    const {width:w,height:h}=screen;
    const kind=names.get(action);
    const edge=(sign,pad=30)=>sign>0?w+pad:-pad;
    const ceiling=y=>min(h-4,max(4,y));
    function rayToEdge(from,through,spreadRad=0,pad=96){
      let dx=through.x-from.x,dy=through.y-from.y;
      let len=hypot(dx,dy);
      if(len<4){dx=dir;dy=0;len=1;}
      let ux=dx/len,uy=dy/len;
      if(spreadRad){
        const cs=cos(spreadRad),sn=sin(spreadRad);
        const rx=ux*cs-uy*sn,ry=ux*sn+uy*cs;
        ux=rx;uy=ry;
      }
      const dist=hypot(w,h)+pad;
      return {x:from.x+ux*dist,y:from.y+uy*dist,ux,uy,dist};
    }
    const aim=p.aim?.client
      ?{x:max(0,min(w,p.aim.client.x-(screen.ox||0))),y:max(0,min(h,p.aim.client.y-(screen.oy||0)))}
      :p.aim?point(actor,p.aim):null;
    const barrelAng=p.aimAngle||0;
    const barrelDir={x:dir*cos(barrelAng),y:sin(barrelAng)};
    function aimRay(from,goal,spreadRad=0,pad=96){
      const dot=goal?(goal.x-from.x)*barrelDir.x+(goal.y-from.y)*barrelDir.y:0;
      const through=dot>12?goal:{x:from.x+barrelDir.x*160,y:from.y+barrelDir.y*160};
      return rayToEdge(from,through,spreadRad,pad);
    }
    let phase="ready",priority=0;
    function trace(type,from,tip,sign=dir){
      if(observe)observe({type,from,tip,sign,t,kind});
      const exit=sign>0?tip.x>=w-19:tip.x<=19;
      const n=type==="contact"?5:exit?4:type==="reflected"?3:abs(tip.x-from.x)>64?2:1;
      if(n>priority){priority=n;phase=["ready","release","flight","return","edge","contact"][n];}
    }
    function px(x,y,b,d,color,alpha=1){
      if(b<=0||d<=0)return;
      c.fillStyle=color;
      c.globalAlpha=alpha;
      c.fillRect(round(x),round(y),round(b),round(d));
    }
    function line(a,b,color,size=1,opacity=1){
      const dx=b.x-a.x,dy=b.y-a.y,n=max(1,ceil(max(abs(dx),abs(dy))));
      const o=(size-1)/2;
      for(let j=0;j<=n;j++)px(a.x+dx*j/n-o,a.y+dy*j/n-o,size,size,color,opacity);
    }
    function flash(origin,f,colors,n=6){
      if(f<0||f>1)return;
      const {x,y}=origin,size=(1-f)*3;
      for(let j=0;j<n;j++){
        const a=j*TAU/n+.23;
        const radius=(3+f*10)*(j%2?.74:1);
        const ray=r=>({x:x+r*cos(a),y:y+r*sin(a)+f*f*3});
        line(ray(radius*(.21+f*.79)),ray(radius),colors[j%2?2:1],1,1-f*.67);
      }
      px(x-size-1,y-1,size*2+3,3,colors[2],1-f);
      px(x-1,y-size-1,3,size*2+3,colors[3],1-f);
    }
    // Tapered pixel tracer. A short afterimage remains visible after the
    // bright head crosses the screen boundary.
    function bolt(from,to,f,colors,type="bolt",scale=1){
      if(f<0||f>1)return;
      const tip=interpolate(from,to,f);
      const len=max(1,distance(from,to));
      const size=min(68,22+w*.027)*scale;
      const tail=d=>interpolate(from,to,max(0,f-d/len));
      line(tail(size),tip,colors[0],3,.44);
      line(tail(size*.78),tip,colors[1],1,.84);
      line(tail(size*.5),tip,colors[1],5,.36);
      line(tail(size*.46),tip,colors[2],3);
      line(tail(size*.36),tip,colors[3],1);
      px(tip.x-1,tip.y-1,3,3,colors[3]);
      trace(type,from,tip,to.x>=from.x?1:-1);
    }
    const duration=(a,b)=>min(.46,.19+distance(a,b)/2250);
    function shoot(when,i){
      const dt=t-when;
      const goal=kind==="bow-aim"?aim:null;
      if(dt<0||dt>(goal?.95:.56))return;
      const colors=kind==="rifle"?plasma:kind==="blaster"?ember:amber;
      const from=emitted(actor,when);
      flash(from,dt/.10,colors);
      if(goal){
        const spread=[-.024,.018,-.030,.010,.028][i%5];
        const ray=aimRay(from,goal,spread,96);
        const end={x:ray.x,y:ray.y};
        const speed=1850;
        const totalDur=max(.32,ray.dist/speed);
        const hitDot=(goal.x-from.x)*ray.ux+(goal.y-from.y)*ray.uy;
        const hitT=hitDot>12?distance(from,goal)/speed:-1;
        if(hitT>0&&dt>=hitT&&dt<hitT+.11){
          flash(goal,(dt-hitT)/.11,colors);
          trace("contact",from,goal);
        }
        bolt(from,end,dt/totalDur,colors,"aim",1);
      }else{
        const end={x:edge(dir,88),y:ceiling(from.y+[-6,5,-12,1,7][i%5])};
        bolt(from,end,dt/duration(from,end),colors,"bolt",kind==="rifle"?1.5:1);
      }
    }
    function deflect(when,i){
      const dt=t-when;
      if(dt<-.34||dt>.57)return;
      const side=kind==="duel"?-dir:dir;
      let start,hit;
      if(kind==="duel"){
        const defender=cast.find(a=>a.p.action==="is-vader-duel-deflect");
        if(!defender)return;
        start=emitted(actor,when-.324);
        const hand=defender.p.arms[1];
        hit=point(defender,{x:hand.x,y:hand.y-10});
        flash(start,(dt+.324)/.105,amber);
      }else{
        const frame=pose("vader",{action,age:when,direction:dir}).blade;
        hit=point(actor,{x:frame.x+.93*frame.vx,y:frame.y+.93*frame.vy});
        start={x:edge(side,60),y:ceiling(hit.y+[18,-25,16][i])};
      }
      const colors=kind==="duel"?amber:emerald;
      const approach=kind==="duel"?.324:.34;
      if(dt<0)bolt(start,hit,1+dt/approach,colors,"incoming",kind==="duel"?.56:1);
      if(dt>=0&&dt<.14){
        if(kind==="duel")flash(hit,dt/.14,colors,10);
        trace("contact",start,hit);
      }
      if(dt>=.022){
        const away={x:edge(side,90),y:ceiling(hit.y+[-40,47,-22][i])};
        bolt(hit,away,(dt-.022)/duration(hit,away),colors,"reflected",1.17);
      }
    }
    function dart(when,i){
      const dt=t-when;
      if(dt<0||dt>.94)return;
      const from=emitted(actor,when);
      const end={x:edge(dir,52),y:ceiling(from.y+[-26,-8,17,-21,7,22,-34,11][i])};
      const duration=min(.91,.48+distance(from,end)/2460)+.022*(i%2);
      const f=dt/duration;
      if(f>1)return;
      const path=q=>{
        q=clamp(q);
        const u=.33*q+.67*q*q, arc=sin(PI*q);
        const rise=min(from.y-5,24+(i%4)*8);
        return {x:mix(from.x,end.x,u),y:ceiling(mix(from.y,end.y,q)-
          rise*arc*(i%3===2?-.4:.83)+sin(q*TAU*1.6+i)*arc*6)};
      };
      const tip=path(f);
      for(let j=1;j<=6;j++){
        const lag=j*.021;
        const tail=path(f-lag),front=path(f-lag+.016);
        line(tail,front,j===1?gold:j<4?"#97c3de":"#5680a0",j===1?2:1,1-j*.098);
      }
      const aft=path(f-min(.045,6/distance(from,end)));
      line(aft,tip,"#192737",5);line(aft,tip,"#bcdbed",3);
      px(tip.x-1,tip.y-1,3,2,white);
      flash(from,dt/.064,amber,4);
      trace("dart",from,tip);
    }
    function rocket(){
      const from=emitted(actor,.32);
      const dt=t-.32;
      const end={x:edge(dir,126),y:ceiling(from.y-14)};
      const f=dt/min(1.81,1.04+distance(from,end)/1850);
      if(f<0||f>1)return;
      function path(u){
        u=clamp(u);
        const accel=max(0,(u-.1)/.9);
        const lift=ease(u/.31)*(1-ease((u-.38)/.58));
        const rise=min(max(0,from.y-22),50);
        return {x:mix(from.x,end.x,accel*accel),
          y:max(11,ceiling(mix(from.y,end.y,u)-rise*lift-5*sin(u*PI)))};
      }
      const tip=path(f), last=path(f-.012);
      const angle=f<.012?-PI/2:Math.atan2(tip.y-last.y,tip.x-last.x);
      const at=(d,k=0)=>({x:tip.x+d*cos(angle)-k*sin(angle),y:tip.y+d*sin(angle)+k*cos(angle)});
      for(let j=1;j<24;j++){
        const tail=path(f-j*.009);
        if(f<j*.009)break;
        const r=1+Math.floor(j/6);
        px(tail.x-r,tail.y-r+sin(j*3+t*12)*r,r*2,r*2,j%2?"#929bb2":"#d2d7df",.56-j*.021);
      }
      line(at(-5),at(-18-4*sin(50*t)),fire[1],4,.9);
      line(at(-5),at(-15-3*sin(47*t)),gold,3);
      line(at(-5),at(-11),white,1);
      for(const s of [-1,1])line(at(-1),at(-6,s*4),"#933632",3);
      line(at(-5),at(6),"#131828",7);line(at(-4),at(5),"#7e94a8",5);
      line(at(-3,-1),at(4,-1),light,2);line(at(5),at(8),"#e73928",4);line(at(9),at(10),gold,2);
      trace("rocket",from,tip);
    }
    function splash(when,i){
      const dt=t-when;
      if(dt<0||dt>.85)return;
      const from=emitted(actor,when);
      const target=aim;
      if(target){
        const spread=[-.06,.03,-.03,.06,-.015,.045][i%6];
        const ray=aimRay(from,target,spread,60);
        const dot=(target.x-from.x)*barrelDir.x+(target.y-from.y)*barrelDir.y;
        const distGoal=dot>12?max(24,distance(from,target)):140;
        const hitT=min(.22,max(.09,distGoal/950));
        const speed=distGoal/hitT;
        const vx=ray.ux*speed;
        const g=180;
        const vy=dot>12?(target.y-from.y-.5*g*hitT*hitT)/hitT:ray.uy*speed;
        if(dot>12&&dt>=hitT&&dt<hitT+.11){flash(target,(dt-hitT)/.11,plasma);trace("contact",from,target);}
        const pos=s=>({x:from.x+vx*s,y:from.y+vy*s+.5*g*s*s});
        const tip=pos(dt);
        if(tip.x<-40||tip.x>w+40||tip.y<-40||tip.y>h+40)return;
        for(let j=0;j<5;j++){
          const v=pos(max(0,dt-j*.012));
          px(v.x-2,v.y-2,5-j,5-j,j?"#07b2cd":blue,1-j*.12);
        }
        px(tip.x,tip.y-1,2,2,light);trace("splash",from,tip);
        return;
      }
      const end={x:edge(dir,35),y:ceiling(from.y+16+(i%3)*9)};
      const u=dt/min(.49,.28+distance(from,end)/3100);
      if(u>1)return;
      const arc=q=>({x:mix(from.x,end.x,q),y:ceiling(mix(from.y,end.y,q)-4*q*(1-q)*min(from.y-6,20+i*3))});
      const tip=arc(u);
      for(let j=0;j<5;j++){
        const v=arc(max(0,u-j*.009));
        px(v.x-2,v.y-2,5-j,5-j,j?"#07b2cd":blue,1-j*.12);
      }
      px(tip.x,tip.y-1,2,2,light);trace("splash",from,tip);
    }
    function flame(){
      const from=emitted(actor);
      const short=kind==="flame-aim", goal=short?aim:null;
      let ux=dir, uy=0, length=0;
      const goalDist=goal?distance(from,goal):0;
      if(goal){
        const ray=aimRay(from,goal,0,48);
        ux=ray.ux; uy=ray.uy;
        const tx=ux>1e-3?(w+48-from.x)/ux:ux<-1e-3?(-48-from.x)/ux:9999;
        const ty=uy>1e-3?(h+48-from.y)/uy:uy<-1e-3?(-48-from.y)/uy:9999;
        const edgeDist=max(120,min(tx,ty));
        length=max(min(edgeDist,goalDist+175),min(edgeDist,320));
      }else{
        length=max(180,min(420,abs(edge(dir,48)-from.x)));
      }
      const end={x:from.x+ux*length,y:from.y+uy*length};
      const nx=-uy, ny=ux;
      const flight=min(.68,.38+length/1700);
      const u=(t-.16)/flight;
      const front=clamp(u),rear=kind==="struggle"?0:clamp(1+(t-(short?1.60:2.08))/flight);
      if(front<=rear)return;
      function path(q){
        const base=interpolate(from,end,q);
        const pulse=q*length*.045-t*15;
        const sway=(sin(pulse)*2.6+sin(q*17-t*11)*4.2)*min(1,q*4)*(.55+q*1.35);
        return {x:base.x+nx*sway,y:base.y+ny*sway};
      }
      if(goal&&front*length>=goalDist&&rear*length<goalDist){
        flash(goal,fract(t*4.7),amber,5);trace("contact",from,goal);
      }
      const head=path(front);
      trace("flame",from,head);
      const stride=length>650?4:3;
      for(let j=round(rear*length);j<front*length;j+=stride){
        const q=j/length;
        const v=path(q);
        const age=q*flight;
        const adv=t-age;
        const fade=min(1,(front-q)*20,(q-rear)*14+.05);
        const heat=.52+.28*sin(23*adv)+.2*sin(39*adv+q*7);
        // Narrow tight jet right at the wrist nozzle (~2.5px) expanding smoothly into a huge ~40px half-width billowing cone!
        const cone=2.2+38*Math.pow(q,1.55);
        const radius=cone*(.52+heat*.50)*fade;
        const core=radius*(.74-q*.32);
        const alpha=clamp(1-q*.38)*min(1,fade*3);
        const slice=(r,col,op)=>{
          if(r<.6)return;
          line({x:v.x-nx*r,y:v.y-ny*r},{x:v.x+nx*r,y:v.y+ny*r},col,stride,op);
        };
        if(heat+fade*.24>q*.78){
          slice(radius,fire[0],.30*alpha);
          slice(radius*.82,heat>.52?fire[2]:fire[1],.84*alpha);
        }
        if(heat>.22*q+.06)slice(core,fire[3],alpha);
        if(q<.55&&heat>q*.85+.06)slice(core*.48,fire[4],alpha);
        if(j<36&&!rear)slice(max(1.2,core*.35),white,.95);
      }
      // Expanding fire tongues & billowing sparks spreading outward along the widening cone
      for(let i=0;i<40;i++){
        const f=fract(u*(.74+(i%5)*.055)+i*.38197);
        if(f<rear||f>front)continue;
        const v=path(f),s=i%2?-1:1;
        const fade=min(1,(front-f)*18,(f-rear)*14);
        const k=(.34+.66*sin(PI*f))*fade;
        const flameLength=min((f-rear)*length,11+8*(i%4)*(0.5+f));
        const spreadW=2.5+34*Math.pow(f,1.55);
        const offset=s*(spreadW*(.45+(i%5)*.14))*k;
        const width=round((i%3+2)*(.7+f*1.1)*k);
        if(width<1)continue;
        for(let j=0;j<flameLength;j+=2){
          const q=j/flameLength;
          const off=offset*(1-q*q*.6)+sin(q*5+i+13*t)*2.2*k;
          const tx=v.x-ux*j+nx*off;
          const ty=v.y-uy*j+ny*off;
          px(tx,ty,2,max(1,round(1+width*q)),fire[q>.60?3:i%2?2:1],.86);
        }
        if(i%3===0){
          px(v.x+nx*(offset*1.28),v.y+ny*(offset*1.28),3,2,i%2?gold:fire[2],.86);
        }
      }
    }
    function cable(){
      const from=emitted(actor);
      const extension=clamp((t-.14)/.62),release=ease((t-1.28)/.75);
      const pull=(1-(1-extension)**2)*(1-release);
      if(!pull)return;
      const reach=abs(edge(dir,22)-from.x);
      const path=q=>{
        const slack=(1-ease((t-.57)/.25)+release)*sin(q*PI);
        return {x:from.x+dir*q*pull*reach,
          y:from.y-pull*q*4+slack*(12+6*sin(12*q-16*t))+
            pull*sin(q*PI*3-t*12)*2};
      };
      let prev=from;
      const n=ceil(pull*reach/5);
      for(let j=1;j<=n;j++){
        const cur=path(j/n);
        line(prev,cur,"#314155",3,.65);line(prev,cur,j%3?light:"#87b7c8",1);prev=cur;
      }
      for(const sign of [-1,1]){
        const end={x:prev.x+dir*6,y:prev.y+sign*4};
        line(prev,end,"#263343",4);line(prev,end,"#b6d7dc",2);
        px(end.x-2,end.y,4,2,gold);
      }
      trace("cable",from,prev);
    }
    function drawArrow45(tipX,tipY,travelDir,alpha=1,inFlight=true){
      const tx=tipX-travelDir*13,ty=tipY-13;
      if(inFlight)line({x:tx-travelDir*9,y:ty-9},{x:tx,y:ty},"#dce8f5",1,.28*alpha);
      line({x:tx,y:ty},{x:tipX,y:tipY},"#593822",2,alpha);
      px(tipX-1,tipY-1,3,3,"#9aa8ba",alpha);px(tipX,tipY,1,1,white,alpha);
      line({x:tx,y:ty},{x:tx-travelDir*3,y:ty+1},"#d7cec2",1,alpha);
      line({x:tx,y:ty},{x:tx+travelDir*1,y:ty-3},"#b81d32",1,alpha);
    }
    function knightArrows(){
      // 3 arrows plunge diagonally from above at ~45°: 2 miss & stick vibrating in ground, 1 stabs shoulder!
      const travelDir=dir;
      const hitPt=point(actor,{x:19,y:36});
      const groundY=actor.y-1;
      const specs=[
        {start:.08,dur:.34,tx:actor.x-dir*24,ty:groundY,miss:true},
        {start:.34,dur:.38,tx:hitPt.x,ty:hitPt.y,miss:false},
        {start:.56,dur:.36,tx:actor.x+dir*28,ty:groundY,miss:true},
      ];
      specs.forEach((sp)=>{
        const dt=t-sp.start;
        if(dt<0)return;
        const drop=sp.ty+18;
        const startPt={x:sp.tx-travelDir*drop,y:-18};
        if(dt<=sp.dur){
          const f=min(1,dt/sp.dur);
          const x=mix(startPt.x,sp.tx,f),y=mix(startPt.y,sp.ty,f);
          drawArrow45(x,y,travelDir,1,true);
          trace("incoming",startPt,{x,y},travelDir);
        }else if(!sp.miss){
          if(dt<=sp.dur+.22){
            flash(hitPt,(dt-sp.dur)/.22,crimsonCols,8);
            trace("contact",startPt,hitPt,travelDir);
          }
        }else if(t<5.5){
          const stickAge=dt-sp.dur;
          const wob=stickAge<.35?sin(stickAge*46)*Math.exp(-stickAge*8)*1.8:0;
          const alpha=clamp((5.5-t)/.4);
          drawArrow45(sp.tx,sp.ty+wob*.25,travelDir,alpha,false);
          if(stickAge<.18)flash({x:sp.tx,y:sp.ty},stickAge/.18,["#420710","#9e825a","#d7cec2",white],5);
          trace("contact",startPt,{x:sp.tx,y:sp.ty},travelDir);
        }
      });
    }
    function blightClot(x,y,r,phaseSeed=0){
      px(x-r-1,y-r,r*2+2,r*2,blightCols[0],.78);
      px(x-r,y-r-1,r*2,r*2+2,blightCols[0],.78);
      px(x-r,y-r,r*2,r*2,blightCols[1],.95);
      px(x-max(1,r-1),y-max(1,r-1),max(2,r*1.4),max(2,r*1.4),blightCols[2]);
      px(x-1,y-1,2,2,blightCols[3]);
      for(let d=0;d<3;d++){
        const dx=sin(t*11+d*2.1+phaseSeed)*(r+3);
        const dy=cos(t*9+d*1.7+phaseSeed)*(r+2)+(d===0?3:0);
        px(x+dx,y+dy,2,2,d===2?"#50c848":blightCols[2],.85);
      }
    }
    function blightVolley(when,i){
      const dt=t-when;
      if(dt<0||dt>.72)return;
      const from=emitted(actor,when);
      const goal=kind==="plague-aim"?aim:null;
      const closeGoal=goal&&distance(from,goal)<42;
      let end;
      if(goal&&!closeGoal&&(goal.x-from.x)*barrelDir.x+(goal.y-from.y)*barrelDir.y>12){
        end=goal;
      }else if(goal){
        const ray=aimRay(from,goal,[-.04,0,.04][i%3],0);
        const dist=120+i*24;
        end={x:from.x+ray.ux*dist,y:from.y+ray.uy*dist};
      }else{
        end={x:edge(dir,64),y:ceiling(from.y+[-10,2,12][i%3])};
      }
      if(closeGoal&&dt<.14){flash(goal,dt/.14,blightCols,7);trace("contact",from,goal);}
      const dxE=end.x-from.x,dyE=end.y-from.y,dE=max(1,hypot(dxE,dyE));
      const nx=-dyE/dE,ny=dxE/dE;
      const arcAmp=goal?-14:[-12,6,-6][i%3];
      const dur=goal&&!closeGoal?.34:min(.56,.26+dE/1400);
      if(dt<=dur){
        const f=dt/dur;
        const arc=sin(f*PI)*arcAmp;
        const cx=mix(from.x,end.x,f)+nx*arc,cy=mix(from.y,end.y,f)+ny*arc;
        for(let j=1;j<=4;j++){
          const pf=max(0,f-j*.055);
          const pa=sin(pf*PI)*arcAmp;
          const px0=mix(from.x,end.x,pf)+nx*pa,py0=mix(from.y,end.y,pf)+ny*pa;
          px(px0-2,py0-2,4,4,j%2?blightCols[1]:blightCols[0],.55-j*.1);
          if(j===2)px(px0,py0+3,2,2,"#50c848",.7);
        }
        blightClot(cx,cy,4,i*1.9);
        flash(from,dt/.12,blightCols,6);
        trace(goal&&!closeGoal?"aim":"bolt",from,{x:cx,y:cy},end.x>=from.x?1:-1);
      }else if(dt<=dur+.22){
        const f=(dt-dur)/.22;
        flash(end,f,blightCols,10);
        for(let j=0;j<6;j++){
          const ang=j*TAU/6+i;
          const r=4+f*18;
          px(end.x+cos(ang)*r,end.y+sin(ang)*r+f*f*10,3,3,j%3===0?"#50c848":blightCols[2],1-f);
        }
        trace("contact",from,end);
      }
    }
    function drawSkeleton(sx,sy,walkPhase,rise,faceDir,captain=false){
      const h=round((captain?29:24)*rise);
      if(h<4)return;
      const top=sy-h;
      const bob=abs(sin(walkPhase*TAU))*(captain?1.2:1.6);
      const y=top-bob;
      // Glowing necromantic mist ring while summoning
      if(rise<.98)px(sx-(captain?12:9),sy-2,captain?24:18,3,rise<.5?blightCols[1]:"#50c848",.65);
      // Skull
      px(sx-4,y,8,6,"#e2dac8");px(sx-3,y+6,6,2,"#9e9686");
      px(sx+(faceDir>0?1:-3),y+2,2,2,"#0a0911");px(sx+(faceDir>0?1:-3),y+2,1,1,captain?"#c77dff":"#50c848");
      if(captain){
        // Dark iron horned helm on the Skeleton Captain
        px(sx-5,y-2,10,4,"#3a3842");px(sx-4,y-1,8,1,"#7c8594");
        line({x:sx-4,y:y-1},{x:sx-7,y:y-5},"#9aa4b4",2);
        line({x:sx+4,y:y-1},{x:sx+7,y:y-5},"#9aa4b4",2);
      }
      if(h<12)return;
      // Ribcage & spine
      px(sx-1,y+8,2,captain?10:8,"#e2dac8");
      for(let r=0;r<(captain?4:3);r++)px(sx-(captain?5:4),y+9+r*2,captain?10:8,1,r%2?"#9e9686":"#e2dac8");
      const swing=sin(walkPhase*TAU)*(captain?2.5:3);
      if(captain){
        // Heavy dark-iron battleaxe + iron-rimmed wooden shield held forward
        line({x:sx-faceDir*3,y:y+10},{x:sx-faceDir*9,y:y+5+swing},"#593822",2);
        px(sx-faceDir*12-(faceDir>0?0:3),y+2+swing,6,7,"#5e6672");px(sx-faceDir*12-(faceDir>0?0:2),y+3+swing,2,5,"#b8c2d0");
        px(sx+faceDir*4-(faceDir>0?0:4),y+8,5,11,"#4e3322");px(sx+faceDir*4-(faceDir>0?0:4),y+8,5,1,"#7c8594");
        px(sx+faceDir*4-(faceDir>0?0:4),y+18,5,1,"#7c8594");px(sx+faceDir*6-(faceDir>0?0:1),y+12,2,3,"#9aa4b4");
      }else{
        // Rusty blade arm
        line({x:sx+faceDir*3,y:y+10},{x:sx+faceDir*9,y:y+8+swing},"#b8ae9c",2);
        line({x:sx+faceDir*9,y:y+8+swing},{x:sx+faceDir*15,y:y+2+swing},"#7d8590",2);
      }
      if(h<19)return;
      // Legs
      const step=sin(walkPhase*TAU)*(captain?2.6:3);
      const legTop=y+(captain?18:16);
      line({x:sx-2,y:legTop},{x:sx-2+step,y:sy},"#e2dac8",2);
      line({x:sx+2,y:legTop},{x:sx+2-step,y:sy},"#9e9686",2);
    }
    function drawBrokenSkeletonParts(sx,groundY,dt,toKnight,i,captain=false){
      const dur=1.65;
      if(dt<0||dt>dur)return;
      const alpha=clamp((dur-dt)/.40);
      const g=160;
      const hitVx=captain?-toKnight*26:-toKnight*18;
      // Knockback physics with floor bounce so EVERY bone visibly flies apart and clatters onto the fog floor
      function body(vx,vy,y0,spin){
        let x=sx+(vx+hitVx)*dt;
        let y=y0+vy*dt+.5*g*dt*dt;
        const vyImp=Math.sqrt(max(0,vy*vy+2*g*(groundY-y0)));
        if(y>groundY){
          const tImp=(-vy+vyImp)/g;
          const bDt=dt-tImp;
          const bounceV=-vyImp*.38;
          y=groundY+bounceV*bDt+.5*g*bDt*bDt;
          if(y>groundY)y=groundY;
          x=sx+(vx+hitVx)*(tImp+bDt*.45);
        }
        return {x,y,ang:spin*dt};
      }
      // 1. Skull (+ jaw piece)
      const sk=body((i%2?18:-14)*1.2,-82-i*8,groundY-22,6);
      px(sk.x-4,sk.y-6,8,6,"#e2dac8",alpha);px(sk.x-2,sk.y-4,2,2,"#0a0911",alpha);px(sk.x+1,sk.y-4,2,2,"#0a0911",alpha);
      const jaw=body((i%2?-22:16),-54,groundY-16,9);
      px(jaw.x-3,jaw.y-2,6,2,"#9e9686",alpha);
      // 2. Ribcage chunk
      const rib=body((i%2?-8:10),-62,groundY-14,4);
      px(rib.x-4,rib.y-5,8,5,"#e2dac8",alpha);px(rib.x-3,rib.y-3,6,1,"#9e9686",alpha);px(rib.x-3,rib.y-1,6,1,"#9e9686",alpha);
      // 3. Femurs & arm bone
      const parts=[
        [28,-70,groundY-8,5,2,"#e2dac8"],
        [-24,-66,groundY-8,5,2,"#9e9686"],
        [14,-90,groundY-14,4,2,"#b8ae9c"],
        [-10,-48,groundY-10,4,2,"#e2dac8"],
      ];
      parts.forEach(([vx,vy,y0,bw,bh,col])=>{
        const b=body(vx,vy,y0,7);
        px(b.x-bw/2,b.y-bh,bw,bh,col,alpha);
      });
      // 4. Weapon (rusty sword or Captain battleaxe + horned helm + wooden shield splinters!)
      const wp=body(toKnight*-34,-78,groundY-14,8);
      if(captain){
        px(wp.x-4,wp.y-7,7,7,"#5e6672",alpha);line({x:wp.x,y:wp.y},{x:wp.x+5,y:wp.y-8},"#593822",2,alpha);
        const hm=body(12,-98,groundY-26,7);
        px(hm.x-4,hm.y-4,8,4,"#3a3842",alpha);px(hm.x-6,hm.y-6,3,3,"#9aa4b4",alpha);px(hm.x+3,hm.y-6,3,3,"#9aa4b4",alpha);
        const sh1=body(-32,-56,groundY-15,5),sh2=body(-16,-44,groundY-13,6);
        px(sh1.x-3,sh1.y-5,5,5,"#4e3322",alpha);px(sh1.x-3,sh1.y-5,5,1,"#7c8594",alpha);
        px(sh2.x-2,sh2.y-4,4,4,"#4e3322",alpha);
      }else{
        line({x:wp.x-4,y:wp.y-2},{x:wp.x+4,y:wp.y-6},"#7d8590",2,alpha);
      }
      // Necrotic mist puff on impact
      if(dt<.55){
        const f=dt/.55;
        flash({x:sx,y:groundY-14},f,crimsonCols,captain?14:10);
        for(let d=0;d<(captain?6:4);d++){
          const ang=d*TAU/(captain?6:4)+i;
          px(sx+cos(ang)*(6+f*20),groundY-14+sin(ang)*(4+f*12),3,3,d%2?"#50c848":blightCols[2],(1-f)*.75);
        }
      }
    }
    function medievalBattle(){
      const plagueWins=kind==="medieval-plague-win";
      const defender=cast.find(a=>a.p.action===(plagueWins?"is-knight-duel-lose":"is-knight-duel-slay"));
      if(!defender)return;
      const pX=actor.x,kX=defender.x,groundY=max(actor.y,defender.y)-1;
      const toKnight=kX>=pX?1:-1;
      // Act 1: Pulsing necromantic summoning circle ahead of Plague Doctor
      if(t>=.06&&t<1.95){
        const cf=ease(t/.30)*(1-ease((t-1.60)/.35));
        const rx=pX+toKnight*28,pulse=1+sin(t*14)*.14;
        px(rx-24*cf*pulse,groundY-2,48*cf*pulse,4,blightCols[1],.55*cf);
        px(rx-16*cf*pulse,groundY-1,32*cf*pulse,2,"#50c848",.70*cf);
        for(let w=0;w<4;w++){
          const wf=fract(t*1.2+w*.25);
          px(rx-16+w*10+sin(t*8+w)*3,groundY-4-wf*26,2,3,w%2?"#50c848":blightCols[2],(1-wf)*.75*cf);
        }
      }
      if(plagueWins){
        // Alternate shift ending (knight -> plague): Plague Doctor overwhelms Knight!
        const spTimes=[.25,.70,1.15];
        spTimes.forEach((spT,i)=>{
          const dt=t-spT;
          if(dt<0)return;
          const captain=i===2;
          const rise=ease(dt/.44);
          const startX=pX+toKnight*(20+i*5);
          const stopX=kX-toKnight*(i===0?34:44+i*12);
          const walkF=clamp((t-(spT+.30))/(i===0?1.95-(spT+.30):2.8));
          const sx=mix(startX,stopX,walkF);
          if(i===0&&t>=1.95){
            drawBrokenSkeletonParts(stopX,groundY,t-1.95,toKnight,0,false);
            trace("contact",{x:startX,y:groundY-12},{x:stopX,y:groundY-12},toKnight);
          }else if(t<5.05){
            drawSkeleton(sx,groundY,t*(captain?2.0:2.5)+i*.31,rise,toKnight,captain);
            if(dt<.48)flash({x:sx,y:groundY-4},dt/.48,blightCols,captain?8:6);
            trace("incoming",{x:startX,y:groundY-12},{x:sx,y:groundY-12},toKnight);
          }
        });
        shots[action].forEach((when,i)=>{
          const dt=t-when;
          const big=i===2;
          if(dt<0||dt>(big?.96:.70))return;
          const from=emitted(actor,when);
          const hit={x:kX-(big?0:toKnight*18),y:groundY-26};
          const dur=big?.45:.48;
          if(dt<=dur){
            const f=dt/dur;
            const arc=sin(f*PI)*(big?18:22);
            const cx=mix(from.x,hit.x,f),cy=mix(from.y,hit.y,f)-arc;
            for(let j=1;j<=4;j++){
              const pf=max(0,f-j*.065);
              px(mix(from.x,hit.x,pf)-(big?3:2),mix(from.y,hit.y,pf)-sin(pf*PI)*(big?18:22)-(big?3:2),big?6:4,big?6:4,blightCols[1],.55-j*.11);
            }
            blightClot(cx,cy,big?7:4,i*2.3);
            flash(from,dt/.12,blightCols,big?10:6);
          }else{
            const f=(dt-dur)/(big?.51:.22);
            flash(hit,f,blightCols,big?16:10);
            for(let j=0;j<(big?10:5);j++){
              const a=j*TAU/(big?10:5)+i;
              px(hit.x+cos(a)*(4+f*(big?28:16)),hit.y+sin(a)*(4+f*(big?22:14)),big?4:3,big?4:3,j%3===0?"#50c848":blightCols[2],1-f);
            }
            trace("contact",from,hit,toKnight);
          }
        });
        if(t>=3.65){
          const vf=ease((t-3.65)/.40);
          px(pX-20*vf,groundY-2,40*vf,4,blightCols[1],.55*vf);
          px(pX-12*vf,groundY-1,24*vf,2,"#50c848",.70*vf);
          for(let s=0;s<6;s++){
            const u=fract(t*.9+s/6);
            px(pX+sin(s*2.1+t*4)*14,groundY-4-u*40,2,3,s%2?blightCols[2]:"#50c848",(1-u)*vf);
          }
        }
        return;
      }
      // Acts 1-3: 4 Skeletons (4th is the Tall Horned Skeleton Captain!) — every single one shatters into bouncing parts
      const spawnTimes=[.25,.60,.95,1.30];
      spawnTimes.forEach((spT,i)=>{
        const killT=knightKills[i];
        const captain=i===3;
        const dt=t-spT;
        if(dt<0)return;
        const rise=ease(dt/.44);
        const walkF=clamp((t-(spT+.32))/(killT-(spT+.32)));
        const startX=pX+toKnight*(20+i*5);
        const endX=kX-toKnight*(captain?34:36+(i%2)*4);
        const sx=mix(startX,endX,walkF);
        if(t<killT){
          drawSkeleton(sx,groundY,t*(captain?2.0:2.5)+i*.31,rise,toKnight,captain);
          if(dt<.48)flash({x:sx,y:groundY-4},dt/.48,blightCols,captain?8:6);
          trace("incoming",{x:startX,y:groundY-12},{x:sx,y:groundY-12},toKnight);
        }else{
          drawBrokenSkeletonParts(endX,groundY,t-killT,toKnight,i,captain);
          trace("contact",{x:startX,y:groundY-12},{x:endX,y:groundY-12},toKnight);
        }
      });
      // 4 High-arcing purple blight magic clots deflected across the wide duel
      shots[action].forEach((when,i)=>{
        const dt=t-when;
        if(dt<0||dt>.74)return;
        const from=emitted(actor,when);
        const hit={x:kX-toKnight*22,y:groundY-26};
        const dur=.50;
        if(dt<=dur){
          const f=dt/dur;
          const cx=mix(from.x,hit.x,f),cy=mix(from.y,hit.y,f)-sin(f*PI)*24;
          for(let j=1;j<=3;j++){
            const pf=max(0,f-j*.07);
            px(mix(from.x,hit.x,pf)-2,mix(from.y,hit.y,pf)-sin(pf*PI)*24-2,4,4,blightCols[1],.5-j*.12);
          }
          blightClot(cx,cy,4,i*2.3);
          flash(from,dt/.12,blightCols,6);
        }else{
          const f=(dt-dur)/.24;
          flash(hit,f,i===0?crimsonCols:blightCols,10);
          for(let j=0;j<5;j++){
            const a=j*TAU/5+i;
            px(hit.x+cos(a)*(4+f*16),hit.y+sin(a)*(4+f*16),3,3,j===0?"#50c848":blightCols[2],1-f);
          }
          trace("contact",from,hit,toKnight);
        }
      });
      // Act 4: Plague Doctor drops his bubbling alchemy flask which shatters in toxic smoke!
      if(t>=5.10&&t<6.45){
        const fx=pX+toKnight*8;
        if(t<5.45){
          const ff=(t-5.10)/.35;
          const fy=groundY-22+22*ff*ff;
          px(fx-3,fy-6,6,6,"#d6e6f0");px(fx-2,fy-4,4,4,"#50c848");px(fx-1,fy-8,2,2,"#9aa4b4");
        }else{
          const sf=(t-5.45)/1.0;
          if(sf<.28)flash({x:fx,y:groundY-4},sf/.28,["#1c4022","#50c848","#c77dff",white],8);
          for(let s=0;s<7;s++){
            const sx=fx+cos(s*1.2)*(4+sf*18);
            const sy=groundY-4-sf*24-abs(sin(s*2))*8*sf;
            px(sx,sy,4,4,s%2?"#50c848":blightCols[1],(1-sf)*.65);
          }
          for(let gl=0;gl<3;gl++)px(fx-6+gl*6,groundY-2,2,2,"#e3fbff",(1-sf)*.8);
        }
      }
    }
    function knightBandit(){
      const banditActor=cast.find(a=>a.p.id==="bandit");
      const cutX=banditActor?banditActor.x:actor.x+dir*56;
      const groundY=(banditActor?max(actor.y,banditActor.y):actor.y)-1;
      const cutT=4.10;
      if(t<cutT){
        const clashTimes=[1.15,2.15,2.85,3.45];
        let clashed=false;
        clashTimes.forEach((ct,i)=>{
          const cdt=t-ct;
          const dur=i===3?.34:.26;
          if(cdt<0||cdt>dur)return;
          clashed=true;
          const f=cdt/dur;
          const midX=mix(actor.x,cutX,.54);
          const midY=groundY-[29,33,37,30][i];
          flash({x:midX,y:midY},f,["#631822","#ffd269","#b1bed1",white],i===3?14:10);
          line({x:midX-11,y:midY-11},{x:midX+11,y:midY+11},white,i===3?2:1,1-f);
          line({x:midX-11,y:midY+11},{x:midX+11,y:midY-11},"#ffd269",1,1-f);
          for(let s=0;s<6;s++){
            const ang=s*TAU/6+i*.7;
            const r=4+f*(i===3?24:17);
            px(midX+cos(ang)*r,midY+sin(ang)*r+f*f*11,2,2,s%3===0?"#ffd269":s%3===1?"#edf6ff":crimsonCols[2],1-f);
          }
          if(i===3){
            const rad=7+f*18;
            for(let k=0;k<12;k++){
              const a0=k*TAU/12;
              px(midX+cos(a0)*rad,midY+sin(a0)*rad*.8,2,2,k%2?"#b1bed1":crimsonCols[2],(1-f)*.85);
            }
          }
          trace("contact",{x:actor.x,y:midY},{x:midX,y:midY},dir);
        });
        if(!clashed)trace("incoming",{x:cutX,y:groundY-26},{x:actor.x+dir*26,y:groundY-26},-dir);
        return;
      }
      const dt=t-cutT;
      // Bold horizontal muted-oxblood + silver decapitation slash across neck
      if(dt<.34){
        const sf=dt/.34;
        flash({x:cutX,y:groundY-29},sf,crimsonCols,14);
        line({x:cutX-dir*28,y:groundY-29},{x:cutX+dir*32,y:groundY-29},crimsonCols[1],4,1-sf);
        line({x:cutX-dir*28,y:groundY-29},{x:cutX+dir*32,y:groundY-29},crimsonCols[2],2,1-sf);
        line({x:cutX-dir*24,y:groundY-29},{x:cutX+dir*28,y:groundY-29},white,1,(1-sf)*.9);
        for(let s=0;s<6;s++){
          const a=s*TAU/6+.3;
          px(cutX+cos(a)*(6+sf*22),groundY-29+sin(a)*(4+sf*14)+sf*sf*8,2,2,s%2?crimsonCols[2]:white,1-sf);
        }
      }
      // Rising ash & dark-crimson smoke wisps from neck/body
      if(dt<1.35){
        const af=dt/1.35;
        for(let s=0;s<8;s++){
          const sx=cutX+dir*(4+s*3)+sin(s*1.9+dt*4)*5;
          const sy=groundY-24-af*28-(s%3)*5;
          px(sx,sy,4+s%2,4+s%2,s%2?"#3a3538":crimsonCols[1],(1-af)*.72);
        }
      }
      // Realistic double-bounce projectile physics
      const g=240;
      function doubleBounce(vx,vy,y0,floorOffset=0){
        const fy=groundY-floorOffset;
        let x=cutX+dir*vx*dt;
        let y=y0+vy*dt+.5*g*dt*dt;
        const v1=Math.sqrt(max(0,vy*vy+2*g*(fy-y0)));
        if(y>fy){
          const t1=(-vy+v1)/g;
          const b1=dt-t1;
          const u1=-v1*.42;
          y=fy+u1*b1+.5*g*b1*b1;
          x=cutX+dir*vx*(t1+b1*.55);
          if(y>fy){
            const t2=2*(-u1)/g;
            const b2=b1-t2;
            const u2=u1*.30;
            y=fy+u2*b2+.5*g*b2*b2;
            x=cutX+dir*vx*(t1+t2*.55+b2*.28);
            if(y>fy){y=fy;x=cutX+dir*vx*(t1+t2*.55+min(.25,b2)*.20);}
          }
        }
        return {x,y};
      }
      // Full-size 20x22 tumbling hooded Bandit head (1:1 match to Portraits Bandit!)
      if(dt<1.95){
        const ha=clamp((1.95-dt)/.45);
        const hd=doubleBounce(48,-125,groundY-41,11);
        const ang=dir*min(dt,1.35)*7.5;
        c.save();
        c.translate(round(hd.x),round(hd.y));
        c.rotate(ang);
        c.globalAlpha=ha;
        c.fillStyle="#0a0911";c.fillRect(-10,-11,20,22);
        c.fillStyle="#1d1719";c.fillRect(-9,-10,18,20);
        c.fillStyle="#34282b";c.fillRect(-8,-9,12,8);
        c.fillStyle="#4a3a3e";c.fillRect(-7,-9,6,2);
        c.fillStyle="#d6b194";c.fillRect(-6,-2,12,5);
        c.fillStyle="#0a0911";c.fillRect(-4,-1,3,2);c.fillRect(1,-1,3,2);
        c.fillStyle="#5c1c22";c.fillRect(-7,3,14,6);
        c.fillStyle="#7d2932";c.fillRect(-6,3,12,2);
        c.fillStyle="#2b090e";c.fillRect(-6,7,12,2);
        c.restore();
        trace("contact",{x:cutX,y:groundY-29},{x:hd.x,y:hd.y},dir);
      }
      // Full-size 16px spinning curved steel dagger
      if(dt<1.85){
        const da=clamp((1.85-dt)/.40);
        const dg=doubleBounce(64,-96,groundY-26,4);
        const dx0=dg.x-dir*8;
        c.save();
        c.translate(round(dx0),round(dg.y));
        c.rotate(dir*dt*11);
        c.globalAlpha=da;
        c.fillStyle="#0a0911";c.fillRect(-9,-3,18,6);
        c.fillStyle="#666c86";c.fillRect(-3,-2,11,4);
        c.fillStyle="#b1bed1";c.fillRect(-2,-2,10,2);
        c.fillStyle="#9e825a";c.fillRect(-4,-4,2,8);
        c.fillStyle="#3b2418";c.fillRect(-8,-1,4,2);
        c.restore();
      }
    }
    function plaguePatient(){
      const patientActor=cast.find(a=>a.p.id==="patient");
      const groundY=(patientActor?max(actor.y,patientActor.y):actor.y)-1;
      const stopX=(patientActor&&t<2.55)?patientActor.x:actor.x+dir*74;
      if(t>=2.05&&t<2.55){
        // Full-size glowing bubbling glass alchemy flask arcing to Pilgrim's feet
        const ff=(t-2.05)/.50;
        const fx=mix(actor.x+dir*18,stopX,ff);
        const fy=mix(groundY-30,groundY-4,ff)-sin(ff*PI)*24;
        for(let j=1;j<=3;j++){
          const pf=max(0,ff-j*.08);
          const tx=mix(actor.x+dir*18,stopX,pf);
          const ty=mix(groundY-30,groundY-4,pf)-sin(pf*PI)*24;
          px(tx-2,ty-2,4,4,j%2?"#c77dff":"#50c848",.65-j*.16);
        }
        px(fx-5,fy-6,10,12,"#0a0911");
        px(fx-4,fy-5,8,10,"#d6e6f0");
        px(fx-3,fy-1,6,5,"#50c848");
        px(fx-2,fy-5,4,3,"#9e825a");
        px(fx-1,fy-2,2,2,"#c77dff");
        trace("incoming",{x:actor.x+dir*18,y:groundY-30},{x:fx,y:fy},dir);
      }else if(t>=2.55){
        const dt=t-2.55;
        if(dt<1.65){
          const sf=dt/1.65;
          if(dt<.35)flash({x:stopX,y:groundY-6},dt/.35,["#1c4022","#50c848","#c77dff",white],14);
          // 14 swirling tall emerald-violet smoke puffs billowing up to groundY-50
          for(let s=0;s<14;s++){
            const sx=stopX+cos(s*0.9+dt*1.6)*(6+sf*28);
            const sy=groundY-4-sf*46-abs(sin(s*1.7))*8*(1-sf*.3);
            const sz=6+(s%6);
            px(sx-sz/2,sy-sz/2,sz,sz,s%3===0?"#50c848":s%3===1?"#7c2ae8":"#c77dff",(1-sf)*.72);
          }
          // Glittering shattered glass shards at ground level
          for(let gl=0;gl<5;gl++){
            px(stopX-10+gl*5+dir*(gl-2)*sf*6,groundY-2-max(0,sin(sf*PI)*4*(gl%2)),3,2,"#e3fbff",(1-sf)*.85);
          }
          // Full-size bouncing leather gold coin pouch + 4 bouncing gold coins
          const py=groundY-min(12,dt*48)+min(12,dt*dt*130);
          const px0=stopX-dir*4,py0=min(groundY-10,py-10);
          const pa=clamp((1.65-dt)/.40);
          px(px0-5,py0,10,10,"#0a0911",pa);
          px(px0-4,py0+1,8,8,"#6b4c32",pa);
          px(px0-3,py0+1,6,2,"#9e825a",pa);
          px(px0-2,py0+4,4,2,"#ffd269",pa);
          for(let ci=0;ci<4;ci++){
            const cvx=(ci%2?1:-1)*(10+ci*7);
            const cvy=-58-ci*12;
            const cy=min(groundY-2,groundY-6+cvy*dt+120*dt*dt);
            const cx=stopX+dir*(cvx*dt);
            px(cx-1,cy-1,3,3,ci%2?"#ffd269":"#fffbd7",pa);
          }
          trace("contact",{x:actor.x+dir*18,y:groundY-30},{x:stopX,y:groundY-14},dir);
        }
      }
    }
    function plagueSummonMarch(){
      // Summon 3 skeletons from necromantic rings that patrol strictly inside #pet-track and sink back into the mist!
      const groundY=actor.y-1;
      const tb=screen.trackBounds;
      const minX=tb?tb.left+16:max(24,actor.x-96);
      const maxX=tb?tb.right-16:min(w-24,actor.x+96);
      const clampStage=x=>max(minX,min(maxX,x));
      const roomDir=(dir>0?maxX-actor.x:actor.x-minX)>=48?dir:-dir;
      const spawns=[.10,.38,.66];
      const sink=1-ease((t-2.55)/.52);
      spawns.forEach((spT,i)=>{
        const dt=t-spT;
        if(dt<0||sink<=.02)return;
        const rise=ease(dt/.40)*sink;
        const startX=clampStage(actor.x+roomDir*(24+i*20));
        const stopX=clampStage(startX+roomDir*22);
        const moveF=ease((dt-.34)/.85);
        const sx=mix(startX,stopX,moveF);
        if(dt<.48)flash({x:startX,y:groundY-4},dt/.48,blightCols,6);
        if(t>=2.52&&t<3.12){
          const sf=(t-2.52)/.60;
          px(sx-11*(1-sf*.4),groundY-2,22*(1-sf*.4),3,i%2?blightCols[1]:"#50c848",.65*(1-sf));
          for(let m=0;m<3;m++)px(sx-6+m*6,groundY-4-sf*22-m*3,2,3,m%2?blightCols[2]:"#50c848",(1-sf)*.75);
        }
        const walkSpeed=moveF<.98?t*2.6+i*.35:t*.6+i*.35;
        drawSkeleton(sx,groundY,walkSpeed,rise,roomDir);
        trace(moveF>.2?"bolt":"incoming",{x:startX,y:groundY-12},{x:sx,y:groundY-12},roomDir);
      });
    }
    switch(kind){
      case "flame":case "flame-aim":case "struggle":flame();break;
      case "rocket":rocket();break;
      case "cable":cable();break;
      case "birds":shots[action].forEach(dart);break;
      case "flask-aim":shots[action].forEach(splash);break;
      case "deflect":strikeTimes.forEach(deflect);break;
      case "duel":shots[action].forEach((time,i)=>deflect(time+.324,i));break;
      case "knight-arrows":knightArrows();break;
      case "knight-bandit":knightBandit();break;
      case "plague-patient":plaguePatient();break;
      case "plague-summon":plagueSummonMarch();break;
      case "plague-blight":case "plague-aim":shots[action].forEach(blightVolley);break;
      case "medieval-battle":case "medieval-plague-win":medievalBattle();break;
      default:shots[action].forEach(shoot);
    }
    c.globalAlpha=1;
    return {kind,phase,side:dir===1?"right":"left"};
  }

  function create(doc){
    let layer=null;
    function clear(){
      if(!layer)return;
      layer.remove();
      layer=null;
    }
    function paint(entries){
      if(!entries.length||doc.hidden){clear();return;}
      const root=doc.documentElement;
      const viewport=doc.defaultView.visualViewport;
      const width=round(min(root.clientWidth,viewport?.width||root.clientWidth));
      const height=round(min(root.clientHeight,viewport?.height||root.clientHeight));
      const ox=round(viewport?.offsetLeft||0),oy=round(viewport?.offsetTop||0);
      const cast=[];
      for(const {canvas,p} of entries){
        const box=canvas.getBoundingClientRect();
        if(!box.width||!box.height||box.bottom<oy||box.top>oy+height)continue;
        const sx=box.width/canvas.width,sy=box.height/canvas.height;
        const x=box.left+box.width/2-ox;
        if(p.drag&&doc.defaultView.DOMMatrixReadOnly){
          const transform=doc.defaultView.getComputedStyle(canvas.parentElement).transform;
          const tilt=new doc.defaultView.DOMMatrixReadOnly(transform==="none"?undefined:transform);
          cast.push({p,x,y:box.top+box.height/2-oy,tilt});
        }else cast.push({p,x,y:box.top+95*sy-oy,sx,sy});
      }
      const actor=cast.find(a=>supported(a.p.action,a.p.id));
      if(!actor||!width||!height){clear();return;}
      if(!layer){
        layer=doc.createElement("canvas");
        layer.className="pet-flight";
        layer.setAttribute("aria-hidden","true");
        doc.body.append(layer);
      }
      // Limit the buffer to the actual vertical flight envelope. Never resize
      // inside an unchanged frame, and never put the strip inside the track.
      const trackEl=doc.getElementById("pet-track");
      const tr=trackEl?trackEl.getBoundingClientRect():null;
      const trackBounds=tr&&tr.width>0?{left:tr.left-ox,right:tr.right-ox}:null;
      const mark=actor.p.aim?.client;
      const top=mark?0:max(0,round(actor.y)-127);
      const bottom=mark?height:min(height,round(actor.y)+95);
      const strip=max(1,bottom-top);
      if(layer.width!==width)layer.width=width;
      if(layer.height!==strip)layer.height=strip;
      layer.style.transform="translate3d("+ox+"px,"+(oy+top)+"px,0)";
      const c=layer.getContext("2d");
      c.clearRect(0,0,width,strip);
      c.save();c.translate(0,-top);
      const meta=render(c,cast,{width,height,ox,oy,trackBounds});
      c.restore();
      if(!meta){clear();return;}
      for(const [key,val] of Object.entries(meta)){
        if(layer.dataset[key]!==val)layer.dataset[key]=val;
      }
    }
    return {paint,clear};
  }
  return {effects,supported,render,create,point,emitted};
})();
