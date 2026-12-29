/* Rig coordinates are on the same 48 × 64 grid as the approved portraits.
   Positive x points in the direction of travel. Time is in seconds. */
const PetMotion = (() => {
  const TAU = Math.PI * 2;
  const {sin, cos, abs, min, max, exp} = Math;
  const mix = (a,b,t) => a + (b-a)*t;
  const clamp = x => min(1,max(0,x));
  const ease = x => { x=clamp(x); return x*x*(3-2*x); };
  const fract = x => x-Math.floor(x);
  // The firing cue drives the grip, barrel, muzzle flash and projectile.
  // Durations stay within the planner's existing action and reaction timers.
  const shots={
    "is-chewie-bowcaster":[.18,.60,1.23,1.65,2.14],
    "is-chewie-attack-cursor":[.17,.38,.70,.91,1.18],
    "is-chewie-duel-shoot":[.35,1.15,1.95],
    "is-mando-rifle":[.42,1.19,1.98],
    "is-mando-birds":[.22,.36,.53,.74,1.03,1.21,1.4,1.56],
    "is-boba-target":[.22,.64,1.27,1.69,2.16],
    "is-uge-attack-cursor":[.18,.31,.53,.72,.91,1.04],
    "is-plague-blight":[.36,1.08,1.82],
    "is-plague-attack-cursor":[.22,.68,1.18],
    "is-plague-duel-cast":[1.05,1.85,3.60,4.45],
    "is-plague-duel-win":[.90,1.65,2.55,3.25]
  };
  const RANGED_CURSOR_ACTIONS=new Set([
    "is-chewie-attack-cursor","is-boba-attack-cursor","is-uge-attack-cursor","is-plague-attack-cursor"
  ]);
  function aimPivot(action,dx=0,dy=0){
    switch(action){
      case "is-chewie-attack-cursor":return {x:34+dx,y:43+dy};
      case "is-boba-attack-cursor":return {x:34+dx,y:42+dy};
      case "is-uge-attack-cursor":return {x:31+dx,y:42+dy};
      case "is-plague-attack-cursor":return {x:34+dx,y:41+dy};
      default:return {x:34+dx,y:43+dy};
    }
  }
  function computeAimAngle(action,dx,dy,aim){
    if(!aim||!RANGED_CURSOR_ACTIONS.has(action))return 0;
    const pivot=aimPivot(action,dx,dy);
    const tx=aim.rawX??aim.x,ty=aim.rawY??aim.y;
    if(!Number.isFinite(tx)||!Number.isFinite(ty))return 0;
    const vx=tx-pivot.x,vy=ty-pivot.y;
    if(Math.hypot(vx,vy)<6)return 0;
    if(vx<0)return vy<0?-1.42:1.42;
    return max(-1.42,min(1.42,Math.atan2(vy,vx)));
  }
  function muzzle(p){
    const {x,y}=p.arms[1];
    const ang=p.aimAngle||0,ca=cos(ang),sa=sin(ang);
    switch(p.action){
      case "is-chewie-bowcaster":case "is-chewie-duel-shoot":
      case "is-chewie-attack-cursor":return {x:x+ca*13,y:y+sa*13};
      case "is-mando-rifle":return {x:x+ca*24+sa*2,y:y+sa*24-ca*2};
      case "is-mando-birds":return {x:x+ca*4,y:y+sa*4};
      case "is-boba-target":return {x:x+ca*20+sa*2,y:y+sa*20-ca*2};
      case "is-boba-attack-cursor":case "is-boba-flamer":
      case "is-boba-whipcord":return {x:x+ca*6,y:y+sa*6};
      case "is-boba-rocket":return {x:7+p.dx,y:36+p.dy};
      case "is-uge-attack-cursor":return {x:x+ca*14,y:y+sa*14};
      case "is-plague-blight":case "is-plague-duel-cast":
      case "is-plague-duel-win":return {x:x+8,y:y-4};
      case "is-plague-attack-cursor":return {x:x+ca*9,y:y+sa*9};
      default:return {x:x+5,y};
    }
  }
  // One stride is the distance between two heel strikes of the same foot.
  const rigs = {
    vader:      {stride:28, speed:32, lift:4.2, rise:1.55, swing:5,   stance:7.2, width:11, breath:2.1},
    chewie:     {stride:27, speed:43, lift:6.4, rise:2.85, swing:7.4, stance:5.7, width:8,  breath:3.0},
    eiffel_bot: {stride:18, speed:33, lift:4.6, rise:2.15, swing:5.8, stance:4.2, width:7,  breath:2.8},
    eiffel:     {stride:21, speed:27, lift:3.6, rise:1.35, swing:5.4, stance:5.6, width:8,  breath:2.0},
    mando:      {stride:25, speed:38, lift:4.5, rise:1.55, swing:5.2, stance:5.8, width:8,  breath:2.45},
    boba:       {stride:24, speed:46, lift:5.2, rise:1.9,  swing:6.3, stance:6.0, width:8,  breath:2.65},
    sam:        {stride:30, speed:62, lift:6.5, rise:2.2,  swing:7.8, stance:5.8, width:9,  breath:2.5},
    general:    {stride:26, speed:60, lift:5.0, rise:1.35, swing:5.6, stance:4.7, width:9,  breath:2.2},
    knight:     {stride:27, speed:34, lift:4.6, rise:1.65, swing:5.6, stance:7.0, width:10, breath:2.0},
    plague:     {stride:23, speed:31, lift:4.0, rise:1.35, swing:4.8, stance:6.0, width:8,  breath:2.2},
    bandit:     {stride:26, speed:42, lift:4.8, rise:1.7,  swing:6.2, stance:6.4, width:9,  breath:2.4},
    patient:    {stride:21, speed:26, lift:3.2, rise:1.2,  swing:4.0, stance:5.6, width:8,  breath:3.2}
  };

  function gait(phase, side, rig) {
    const p = fract(phase + (side===1 ? .5 : 0));
    // The stance foot exactly cancels the motion of the platform. During
    // swing, lift the heel first, then extend the knee and lower the toe.
    const u = max(0, 2*p-1);
    const arc = sin(Math.PI*u);
    const travel = p<.5 ? .25-p : -.25+.5*ease(u);
    return {
      planted:p<.5,
      x:rig.stride*travel,
      height:arc*rig.lift*(1+.18*cos(Math.PI*u)),
      toe:arc*cos(Math.PI*u)*2,
      hand:-rig.swing*cos(TAU*p),
      bend:arc*3.5,
    };
  }
  // A complete gait cycle ends in the same stance in which it started.
  // Fit a whole number to each path instead of sliding through the last step.
  function journey(id,from,to,requestedMs,fixedTime=false) {
    const scale=1;
    const distance=abs(to-from)/scale, rig=rigs[id];
    const cycles=max(1,Math.round(distance/rig.stride));
    // The guest cameos have fixed cues in the existing scene timeline.
    const timed=fixedTime||id==="general"||id==="sam"||id==="bandit"||id==="patient";
    const lead=timed?min(110,Math.floor(requestedMs*.18)):id==="vader"?230:180;
    const brake=timed?min(135,Math.floor(requestedMs*.19)):id==="vader"?290:235;
    const duration=timed?max(1,requestedMs-lead-brake):Math.round(max(330,requestedMs));
    return {from,to,cycles,lead,brake,duration,total:lead+duration+brake,
      direction:to<from?-1:1, stride:distance/cycles};
  }
  function progress(path,elapsed){
    const {from,to,cycles,lead,brake,duration,direction,stride}=path;
    const u=clamp((elapsed-lead)/duration);
    // Keep x fixed throughout the rotation. Both feet touch at each end.
    const yaw=ease(min(elapsed/lead, (path.total-elapsed)/brake));
    const aspect=yaw<.12?0:yaw<.86?1:2;
    return {x:mix(from,to,u),direction,aspect,walk:yaw,phase:fract(.5+u*cycles),stride};
  }
  // Three attacks and three guards share this one clock. Coordinates are
  // projected onto the local 48 x 64 grid, with 40 px to the duel midpoint.
  // Time, hips x/y, shoulder yaw, grip x/y, angle, blade depth, step, lift, second hand.
  const strikeTimes=[.60,1.38,2.50];
  const contacts=[31,43,26];
  const duelGap=80;
  const cuts=[
    [0,     0, 0, 0, 35,52, -64, 1, 0,0,0],
    [.15,  -1, 1,-.2,32,41, -96, 1, 0,0,0],
    [.36,  -4, 2,-1, 15,33,-132, 1, 0,0,0],
    [.44,  -4, 2,-1, 13,32,-137, 1, 0,0,0],
    [.53,  -1,-1,-.4,22,27, -96, 1, 0,0,0],
    [.60,   3, 3, .9,40,37, -14, 1, 0,0,0],
    [.70,   3, 3, .9,40,37, -14, 1, 0,0,0],
    [.83,   4, 4, 1, 40,46,  18, 1, 0,0,0],
    [1.01,  2, 2, .5,30,48,  59,.34,0,0,0],
    [1.18, -3, 3,-1, 14,44, 173,.2, 0,0,0],
    [1.24, -4, 3,-1, 12,44, 177,.2, 0,0,0],
    [1.32,  0, 2,-.3,25,42,  96,.23,0,0,0],
    [1.38,  3, 1, 1, 40,43,   0,.3, 0,0,0],
    [1.48,  3, 1, 1, 40,43,   0,.3, 0,0,0],
    [1.62,  4, 0, .8,43,39, -28,.95,0,0,0],
    [1.82, -1, 1,-.2,27,37, -83, 1, 0,0,.7],
    [2.05, -4, 2,-.8, 8,22,-154, 1, 0,0,1],
    [2.21, -4, 0,-1, 13,10,-172, 1, 0,0,1],
    [2.31, -3,-1,-.9,18, 9,-174, 1, 1,2,1],
    [2.40,  0,-2,-.1,29,25,-103, 1, 6,5,1],
    [2.50,  6, 6, 1, 44,40, -35, 1,10,0,1],
    [2.66,  6, 6, 1, 44,40, -35, 1,10,0,1],
    [2.78,  6, 6, 1, 44,49,  19, 1,10,0,1],
    [2.92,  4, 3, .5,40,48, -12, 1, 8,1,.4],
    [3.07,  1, 1, .2,37,44, -54, 1, 3,3,0],
    [3.20,  0, 0, 0, 35,52, -64, 1, 0,0,0]
  ];
  const guards=[
    [0,    0,0,0,35,52,-64,1,0,0,0],
    [.22,  0,0,.2,36,45,-78,1,0,0,0],
    [.49,  1,1,.6,39,44,-27,1,0,0,.6],
    [.60,  1,1,.6,39,44,-27,1,0,0,1],
    [.70, -2,3,.4,39,44,-27,1,0,0,1],
    [.93, -3,2,.1,29,46,-64,1,0,0,.6],
    [1.10,-1,1,.3,35,37,-51,1,0,0,0],
    [1.30, 0,0,.7,40,26, 35,1,0,0,0],
    [1.38, 1,1,.8,40,26, 35,1,0,0,0],
    [1.48,-2,3,.4,40,26, 35,1,0,0,0],
    [1.77,-3,2,.2,33,39,-36,1,0,0,.4],
    [2.01,-1,1,.4,36,40,-54,1,0,0,.6],
    [2.30, 0,0,.6,39,34,-26,1,0,0,1],
    [2.46, 1,1,.8,39,30, -9,1,0,0,1],
    [2.50, 1,1,.8,39,30, -9,1,0,0,1],
    [2.66,-3,5,.3,39,30, -9,1,0,0,1],
    [2.87,-5,4,.1,29,43,-55,1,-2,0,.7],
    [3.05,-2,1,.3,36,46,-60,1,-1,1,.1],
    [3.20, 0,0,0,35,52,-64,1,0,0,0]
  ];
  function interpolate(frames,t){
    let j=1;
    while(j<frames.length-1 && frames[j][0]<t)j++;
    const a=frames[j-1],b=frames[j];
    const v=ease((t-a[0])/(b[0]-a[0]));
    return a.map((value,i)=>mix(value,b[i],v));
  }
  function bladeAt(guard,t,paired){
    const [,hip,knee,yaw,x,y,angle,depth,step,lift,grip]=interpolate(guard?guards:cuts,t);
    const radians=angle*TAU/360;
    let vx=31*cos(radians), vy=31*sin(radians)*depth;
    const event=strikeTimes.findIndex((when,i)=>t>=when&&t<when+[.1,.1,.16][i]);
    if(paired&&event!==-1){
      // The defender's local x axis already points back towards the attacker.
      // Both blades must cross the very same pixel, independent of host order.
      const ax=duelGap/2+24-x,ay=contacts[event]-y;
      const length=31/Math.hypot(ax,ay);
      vx=ax*length;vy=ay*length;
    }
    const length=ease((t-.03)/.16)*(1-ease((t-2.99)/.19));
    return {hip,knee,yaw,x,y,vx:vx*length,vy:vy*length,grip,step,lift,length};
  }
  function setBladePose(p,blade,ready,guard){
    const {hip,knee,yaw,x,y,step,lift,grip}=blade;
    const heavy=clamp(step/9);
    const tension=abs(yaw);
    p.dx=hip;
    p.dy=knee;
    p.hx=hip+.9*yaw+ready;
    p.hy=knee*(guard?.8:.76)-tension*.75;
    p.blink=false;
    const norm=Math.hypot(blade.vx,blade.vy)||1;
    const ux=blade.vx/norm, uy=blade.vy/norm;
    for(const limb of p.legs){
      const s=limb.side,lead=s>0;
      const stance=rigs[p.id].stance;
      const heel=24+s*stance+(lead?step:0);
      limb.x=heel;limb.y=62-(lead?lift:0);
      limb.hipX=24+hip+s*(stance-2*tension);limb.hipY=51+knee;
      limb.kneeX=mix(limb.hipX,heel,.5)+(lead?1:-.8)*knee+heavy*1.5;
      limb.kneeY=54+knee*.64-(lead?lift*.45:0);
    }
    for(const arm of p.arms){
      const s=arm.side, right=s>0;
      const backX=13+hip-yaw*4;
      arm.x=right?x:mix(backX,x-ux*6,grip);
      arm.y=right?y:mix(52+knee-tension*5,y-uy*6,grip);
      arm.sx=24+hip+s*(10-abs(yaw)*6)+yaw*2.7;
      arm.sy=43+knee+s*yaw*2.5;
      const reach=Math.hypot(arm.x-arm.sx,arm.y-arm.sy);
      const bend=clamp((20-reach)/12);
      arm.ex=mix(arm.sx,arm.x,.52)+s*(2+3*bend)-hip*.33;
      arm.ey=mix(arm.sy,arm.y,.52)+(arm.y<arm.sy?3:1.5)*bend;
      if(!guard && grip>.72 && y<28){
        const raised=ease((28-y)/12);
        arm.sx=mix(arm.sx,24+hip-s*9,raised);
        arm.ex=mix(arm.ex,right?0:40,raised);
        arm.ey=mix(arm.ey,25,raised);
      }
    }
  }
  // Solo Darksaber form: unclip, draw low, step through a rising cut,
  // catch the pommel, reverse the edge and collapse it back to the belt.
  // The supporting foot is pinned until the other boot has taken the weight.
  const darkForm=[
    [0,    0,0, 0, 35,52, -5,1, 0,0,0],
    [.16, -2,2,-.4,22,49,  8,1, 0,0,0],
    [.34, -4,4,-.9,14,49, 12,1, 0,0,0],
    [.45, -2,4,-.6,22,48, 21,1, 2,3,0],
    [.57,  3,3, .7,38,47, 21,1, 8,4,0],
    [.63,  5,4,  1,42,45, 28,1,10,0,0],
    [.72,  6,1,  1,43,38, -7,1,10,0,0],
    [.82,  6,-2,.8,37,29,-67,1,10,0,0],
    [.93,  6,-2,.8,37,29,-67,1,10,0,0],
    [1.08, 3,0, .1,29,30,-93,1, 8,2,.5],
    [1.24, 0,1,-.8,14,32,-145,1,3,3,1],
    [1.36,-2,2,-1, 11,34,-163,1,0,0,1],
    [1.45,-1,0,-.4,20,28,-111,1,1,2,1],
    [1.57, 3,1,.65,36,33,-29,1, 6,3,1],
    [1.66, 5,4,  1,42,42, 17,1, 8,0,.8],
    [1.78, 5,4,  1,42,42, 17,1, 8,0,.8],
    [1.88, 3,2, .3,36,45, 48,.36,8,0,.3],
    [2.02,-1,1,-.8,15,42,163,.22,6,2,0],
    [2.14,-2,1,-.9,12,43,184,.8,0,0,0],
    [2.29,-1,0,-.3,18,43,248,1, 0,0,0],
    [2.45, 1,1, .6,37,44,298,1, 0,0,0],
    [2.57, 1,1, .6,37,44,298,1, 0,0,0],
    [2.77,-1,1,-.4,18,49,344,1, 0,0,0],
    [2.90, 0,0,  0,35,52,355,1, 0,0,0]
  ];
  function thrust(aim){
    // Project the contact into the actor's local space. The screen point
    // remains fixed even as the legs step out and the shoulders lean forward.
    const tx=aim.x,ty=aim.y;
    const gx=max(10,tx-18),gy=max(27,min(44,ty*.36+27));
    const ax=tx-gx,ay=ty-gy;
    const angle=Math.atan2(ay,ax)*360/TAU;
    const reach=Math.hypot(ax,ay);
    return {reach,keys:[
      [0,    0,0,0,35,52,-74,1,0,0,0],
      [.13, -2,3,-.6,17,46,-111,1,0,0,0],
      [.27, -5,5,-1,12,50,-146,1,0,0,0],
      [.36, -4,4,-.7,14,49,-137,1,3,3,0],
      [.47,  0,1, .1,16,42,mix(-90,angle,.4),1,7,5,0],
      [.56,  5,ty<31?0:4,.96,gx,gy,angle,1,10,0,0],
      [.67,  5,ty<31?0:4,.96,gx,gy,angle,1,10,0,0],
      [.83,  2,3,.6,25,48,-12,.6,9,0,0],
      [.98, -1,2,.1,37,42,-55,1,6,3,.65],
      [1.12,-4,1,-.7,18,34,-118,1,2,4,.9],
      [1.28,-2,0,-.9,15,41,-157,1,0,0,.7],
      [1.47, 0,1, .2,28,45,-96,1,0,0,0],
      [1.70, 0,0,0,35,52,-45,1,0,0,0]
    ]};
  }
  function darkStyle(p,aim){
    const target=p.action==="is-mando-attack-cursor";
    const t=p.reduced?(target?.6:.86):p.age;
    const goal=aim||{x:64,y:32};
    const shot=target?thrust(goal):null;
    function frame(time){
      const [,hip,knee,yaw,x,y,angle,depth,step,lift,grip]=interpolate(shot?shot.keys:darkForm,time);
      const radians=angle*TAU/360;
      const length=target?ease(time/.16)*(1-ease((time-1.39)/.19)):
        ease((time-.235)/.27)*(1-ease((time-2.54)/.18));
      const extend=target?ease((time-.42)/.14)*(1-ease((time-.67)/.17)):0;
      const radius=length*(target?mix(28,shot.reach,extend):30);
      return {hip,knee,yaw,x,y,step,lift,grip,length,
              vx:radius*cos(radians),vy:radius*sin(radians)*depth};
    }
    const blade=frame(t);
    const ready=ease(t/.18)*(1-ease((t-(target?1.44:2.66))/.22));
    const lag=frame(t-.105);
    const trail=clamp(ready)*(-6+min(3,(lag.hip-blade.hip)*1.1+(lag.yaw-blade.yaw)*4));
    setBladePose(p,blade,ready,true);
    const tails=[];
    if(!p.reduced && (target?(t>.38&&t<.67)||(t>.89&&t<1.26):
      (t>.58&&t<.93)||(t>1.36&&t<1.78)||(t>1.88&&t<2.2))){
      for(const dt of [.084,.055,.029]){
        const past=frame(t-dt);
        if(Math.hypot(blade.x+blade.vx-past.x-past.vx,blade.y+blade.vy-past.y-past.vy)>3)tails.push(past);
      }
    }
    const times=target?[.56]:[.82,1.66,2.1];
    const contact=times.findIndex(time=>t>=time&&t<time+.11)+1;
    const flash=target && !p.reduced && t>=.56&&t<.72
      ?{x:goal.x,y:goal.y,f:(t-.56)/.16,large:false}:null;
    // A compact recoil of the trailing boot, then a firm two-foot stop.
    const back=p.legs[0];
    const slide=target?ease((t-.58)/.24)*(1-ease((t-.9)/.27)):
      ease((t-.63)/.21)*(1-ease((t-1.12)/.15));
    back.x+=3*slide;back.y-=sin(Math.PI*slide)*2;
    // Let the cradle dip behind the cloak during the backswing.
    const cover=target?ease(t/.18)*(1-ease((t-.36)/.2)):
      ease((t-1.74)/.18)*(1-ease((t-2.22)/.23));
    p.blade={...blade,guard:true,solo:true,ready,tails,flash,trail,contact,cover};
    return p;
  }
  function fight(p){
    const guard=p.id==="mando", paired=p.duel;
    const t=p.reduced?.65:p.age;
    const blade=bladeAt(guard,t,paired);
    const {hip,yaw,x,y,step}=blade;
    const lag=bladeAt(guard,t-.135,paired);
    const ready=ease(t/.18)*(1-ease((t-2.98)/.2));
    const heavy=clamp(step/9);
    setBladePose(p,blade,ready,guard);
    const tails=[];
    if(!guard&&!p.reduced){
      for(const dt of [.10,.068,.035]){
        const past=bladeAt(false,t-dt,paired);
        const speed=Math.hypot(x+blade.vx-past.x-past.vx,y+blade.vy-past.y-past.vy);
        if(speed>4&&((t>.43&&t<.84)||(t>1.18&&t<1.6)||(t>2.32&&t<2.84)))tails.push(past);
      }
    }
    const hit=strikeTimes.findIndex((when,i)=>t>=when&&t<when+[.17,.16,.22][i]);
    let flash=null;
    if(hit!==-1&&!p.reduced){
      const moment=bladeAt(guard,strikeTimes[hit],paired);
      const f=clamp((t-strikeTimes[hit])/[.17,.16,.22][hit]);
      flash={x:paired?24+duelGap/2:moment.x+moment.vx*.93,
             y:paired?contacts[hit]:moment.y+moment.vy*.93,f,large:hit===2};
    }
    let bolt=null;
    if(p.action==="is-vader-deflect"&&!p.reduced){
      for(const [index,impact] of strikeTimes.entries()){
        const dt=t-impact;
        if(dt<-.34||dt>.31)continue;
        const impactFrame=bladeAt(false,impact,false);
        const cx=impactFrame.x+impactFrame.vx*.93,cy=impactFrame.y+impactFrame.vy*.93;
        const u=clamp(abs(dt)/(dt<0?.34:.31));
        const slope=dt<0?[14,-23,18][index]:[-28,13,-24][index];
        const ahead=min(1,u+.19);
        bolt=[mix(cx,77,u),cy+slope*u,mix(cx,77,ahead),cy+slope*ahead];
      }
    }
    const contact=strikeTimes.findIndex((when,i)=>t>=when&&t<when+[.1,.1,.16][i]);
    p.blade={...blade,guard,ready,tails,flash,bolt,contact:contact+1,
      trail:(lag.hip-hip)*1.3+(lag.yaw-yaw)*5-heavy*4};
    return p;
  }

  const knightKills=[2.55,3.35,4.15,4.95];
  // 4-Act dynamic duel choreography: parry -> sprint slam -> uppercut -> dash cleave -> leaping Captain finisher
  const knightSlayKeys=[
    // [t, hip, knee, yaw, gx, gy, angleDeg, depth, step, lift, grip]
    [0.00,  0, 0, .15, 27,29, 202, 1,  0, 0, .4],
    [0.55,  0, 1, .25, 32,40, 318, 1,  1, 0, .6],
    [1.10,  1, 1, .35, 34,40, 324, 1,  2, 0, .7],
    // Parry Purple Clot #1 (@ 1.55s)
    [1.38,  2, 2, .45, 36,33, 286, 1,  3, 0, .8],
    [1.55,  3, 2, .55, 38,38, 320, 1,  4, 0, .8],
    [1.76,  2, 2, .40, 33,42, 260, 1,  3, 0, .8],
    // Low sprint drag -> overhead slam Kill #1 (@ 2.55s)
    [2.05,  1, 4, .30, 22,47, 152, 1,  3, 0, .9],
    [2.28,  4, 2, .60, 18,38, 198, 1,  6, 2,  1],
    [2.42,  6,-2, .82, 25,22, 288, 1,  8, 5,  1],
    [2.55,  9, 5, 1.0, 38,44, 382, 1, 10, 0,  1],
    [2.82,  8, 5, .88, 38,46, 392, 1,  9, 0,  1],
    // Rising uppercut Kill #2 (@ 3.35s)
    [3.08,  7, 4, .75, 36,48, 394, 1,  8, 0,  1],
    [3.24,  8, 1, .68, 37,30, 310, 1,  9, 2,  1],
    [3.35, 10,-2, .48, 31,19, 236, 1, 10, 5,  1],
    [3.56,  8, 2, .32, 20,30, 196, 1,  7, 1,  1],
    // Forward dash cleave Kill #3 + Clot #3 (@ 4.15s)
    [3.78,  6, 4, .36, 18,46, 164, 1,  6, 0,  1],
    [3.98,  9,-1, .68, 24,26, 242, 1,  9, 3,  1],
    [4.15, 12, 4, .98, 39,42, 378, 1, 11, 0,  1],
    [4.42, 10, 3, .72, 32,36, 300, 1,  9, 0,  1],
    // High leaping execution slam vs Tall Skeleton Captain Kill #4 (@ 4.95s)
    [4.62,  9,-7, .60, 19,19, 222, 1,  9, 8,  1],
    [4.80, 13,-5, .85, 29,18, 294, 1, 11, 6,  1],
    [4.95, 15, 6, 1.0, 40,45, 385, 1, 12, 0,  1],
    [5.35, 14, 5, .85, 39,46, 385, 1, 10, 0,  1],
    // Calm weary finish: sword back over shoulder as Plague Doctor flees
    [5.80,  7, 2, .30, 31,34, 260, 1,  5, 0, .7],
    [6.25,  2, 0, .14, 27,29, 202, 1,  1, 0, .4],
    [6.80,  0, 0, .05, 27,29, 202, 1,  0, 0, .3]
  ];
  function knightSlay(p){
    const t=p.reduced?4.95:clamp(p.age/6.80)*6.80;
    function frame(time){
      const [,hip,knee,yaw,x,y,angle,depth,step,lift,grip]=interpolate(knightSlayKeys,time);
      const rad=angle*TAU/360;
      const len=46;
      return {hip,knee,yaw,x,y,step,lift,grip,length:1,vx:len*cos(rad),vy:len*sin(rad)*depth};
    }
    const blade=frame(t);
    const lag=frame(max(0,t-.10));
    const ready=ease(t/.20)*(1-ease((t-6.30)/.40));
    const fast=(t>=1.40&&t<=1.62)||(t>=2.36&&t<=2.66)||(t>=3.16&&t<=3.46)||(t>=3.96&&t<=4.26)||(t>=4.76&&t<=5.08);
    const tails=[];
    if(!p.reduced&&fast){
      for(const dt of [.09,.06,.03])tails.push(frame(max(0,t-dt)));
    }
    let crescent=null;
    if(!p.reduced){
      if(t>=2.38&&t<2.74)crescent={mode:"slam",f:clamp((t-2.38)/.36),cx:32,cy:44,r:39,tipX:75,tipY:61};
      else if(t>=3.18&&t<3.52)crescent={mode:"rise",f:clamp((t-3.18)/.34),cx:36,cy:36,r:37,tipX:62,tipY:8};
      else if(t>=3.98&&t<4.34)crescent={mode:"slam",f:clamp((t-3.98)/.36),cx:34,cy:43,r:40,tipX:77,tipY:61};
      else if(t>=4.76&&t<5.22)crescent={mode:"slam",f:clamp((t-4.76)/.46),cx:36,cy:41,r:43,tipX:80,tipY:61};
    }
    const hitIdx=knightKills.findIndex(k=>t>=k&&t<k+.22);
    const aura=t>=5.30?ease((t-5.30)/.40)*(1-ease((t-6.50)/.30)):t>=2.35&&t<5.25?.28:0;
    const flash=!p.reduced&&hitIdx!==-1
      ?{x:blade.x+blade.vx*.88,y:min(61,max(12,blade.y+blade.vy*.88)),f:(t-knightKills[hitIdx])/.22,large:hitIdx===3}
      :!p.reduced&&t>=1.50&&t<1.70
        ?{x:blade.x+blade.vx*.65,y:blade.y+blade.vy*.65,f:(t-1.50)/.20,large:false}:null;
    setBladePose(p,blade,ready,false);
    // Stride synchronized to the 3 real world-space forward glides
    const sprint=max(
      ease((t-2.08)/.12)*(1-ease((t-2.46)/.12)),
      ease((t-3.62)/.12)*(1-ease((t-4.02)/.12)),
      ease((t-4.42)/.12)*(1-ease((t-4.82)/.12))
    );
    if(sprint>.01&&!p.reduced){
      for(const limb of p.legs){
        const ph=t*13+(limb.side>0?0:Math.PI);
        limb.x+=sin(ph)*5.5*sprint;
        limb.y-=max(0,cos(ph))*3.8*sprint;
      }
    }
    p.blade={...blade,guard:false,solo:false,knight:true,ready,crescent,tails,flash,bolt:null,
      contact:hitIdx!==-1&&t<knightKills[hitIdx]+.12?hitIdx+1:0,
      trail:(lag.hip-blade.hip)*1.4+(lag.yaw-blade.yaw)*5-clamp(blade.step/10)*4};
    p.aura=max(p.aura||0,aura);
    p.cape=t>=2.05&&t<6.20;
    return p;
  }

  const knightLoseKeys=[
    [0.00,  0, 0, .15, 27,29, 202, 1,  0,0,.4],
    [0.75,  0, 1, .28, 33,40, 320, 1,  2,0,.7],
    [1.30,  2, 3, .38, 22,46, 152, 1,  4,0,.9],
    [1.66,  5,-1, .72, 23,24, 260, 1,  7,3, 1],
    [1.95,  8, 5, 1.0, 37,44, 382, 1,  9,0, 1], // kills Skeleton #1
    [2.32,  7, 4, .82, 35,46, 360, 1,  8,0,.9],
    [2.78,  4, 2, .45, 34,38, 310, 1,  5,0,.8],
    [3.00, -5, 6,-.45, 28,46, 265, 1,  1,0,.6], // giant blight blast impact!
    [3.28, -3, 7,-.25, 30,50, 225, 1,  1,0,.4],
    [3.65,  0, 8,  0,  34,54, 202, 1,  0,0,.1],
    [5.40,  0, 8,  0,  34,54, 202, 1,  0,0,.1]
  ];
  function knightLose(p){
    const t=p.reduced?3.65:clamp(p.age/5.40)*5.40;
    const exhausted=ease((t-3.22)/.42);
    const pain=t>=2.96&&t<3.62?ease((t-2.96)/.07)*(1-ease((t-3.36)/.26)):0;
    p.pain=pain;
    p.exhaust=exhausted;
    p.aura=exhausted*.32;
    if(t>=3.38){
      // Exhausted sword-planted rest (matching reddit2.gif)
      const br=sin((t-3.38)*3.0);
      p.dx=pain*sin(t*32)*1.6;
      p.dy=8.2+br*1.1;
      p.hx=3.0;p.hy=4.0+br*.9;
      for(const limb of p.legs){
        const right=limb.side===1;
        limb.x=right?33:10;limb.y=62;
        limb.hipX=24+limb.side*7;limb.hipY=52+p.dy;
        limb.kneeX=right?37:16;limb.kneeY=right?53:58;
      }
      for(const arm of p.arms){
        const right=arm.side===1;
        arm.sx=24+arm.side*10;arm.sy=43+p.dy;
        arm.x=right?37:15;arm.y=right?24+br*.7:55;
        arm.ex=mix(arm.sx,arm.x,.5)+(right?2:-2);
        arm.ey=mix(arm.sy,arm.y,.5)+1.5;
      }
      p.cape=false;
      return p;
    }
    function frame(time){
      const [,hip,knee,yaw,x,y,angle,depth,step,lift,grip]=interpolate(knightLoseKeys,time);
      const rad=angle*TAU/360;
      return {hip,knee,yaw,x,y,step,lift,grip,length:1,vx:46*cos(rad),vy:46*sin(rad)*depth};
    }
    const blade=frame(t);
    const lag=frame(max(0,t-.10));
    const ready=ease(t/.16)*(1-ease((t-3.10)/.26));
    const crescent=!p.reduced&&t>=1.70&&t<2.08?{mode:"slam",f:clamp((t-1.70)/.38),cx:32,cy:44,r:38,tipX:74,tipY:61}:null;
    const tails=!p.reduced&&t>=1.70&&t<=2.00?[.09,.06,.03].map(dt=>frame(max(0,t-dt))):[];
    const flash=!p.reduced&&t>=1.95&&t<2.14?{x:blade.x+blade.vx*.88,y:min(61,blade.y+blade.vy*.88),f:(t-1.95)/.19,large:false}:null;
    setBladePose(p,blade,ready,false);
    if(pain>.01)p.dx+=sin(t*32)*1.8*pain;
    p.blade={...blade,guard:false,solo:false,knight:true,ready,crescent,tails,flash,bolt:null,
      contact:t>=1.95&&t<2.06?1:0,
      trail:(lag.hip-blade.hip)*1.4+(lag.yaw-blade.yaw)*5};
    p.cape=t>=1.35&&t<3.05;
    return p;
  }

  const knightBanditKeys=[
    // [t, hip, knee, yaw, gx, gy, angleDeg, depth, step, lift, grip]
    [0.00,  0, 0, .15, 27,29, 202, 1,  0,0,.4],
    [0.65,  0, 1, .28, 33,38, 312, 1,  1,0,.7],
    // Clash #1 (@ 1.15s): Knight snaps greatsword up to parry Bandit's opening slash
    [0.95,  2, 2, .42, 35,32, 288, 1,  3,0,.8],
    [1.15,  3, 2, .62, 38,37, 326, 1,  4,0,.9],
    [1.42,  1, 2, .35, 32,40, 272, 1,  2,0,.8],
    // Clash #2 (@ 2.15s): Heavy diagonal greatsword cleave (Bandit desperately parries!)
    [1.72,  0, 4, .18, 21,46, 162, 1,  2,0,.9],
    [1.96,  4,-1, .64, 24,25, 252, 1,  6,3, 1],
    [2.15,  7, 4, .98, 38,42, 374, 1,  8,0, 1],
    [2.42,  5, 3, .75, 35,44, 366, 1,  6,0,.9],
    // Clash #3 (@ 2.85s): Rising cross-parry against Bandit's leaping counter-slash
    [2.68,  4, 1, .60, 36,34, 322, 1,  5,1, 1],
    [2.85,  6,-1, .52, 33,22, 278, 1,  7,2, 1],
    [3.08,  4, 2, .40, 30,30, 262, 1,  4,0,.9],
    // Clash #4 (@ 3.45s): Blade-lock guard break overpowering Bandit's final charge
    [3.28,  5, 2, .58, 34,32, 294, 1,  6,0, 1],
    [3.45,  8, 3, .88, 40,36, 336, 1,  8,0, 1],
    // Decisive Finisher (@ 4.10s): Coil back -> full-power sweeping decapitation cleave!
    [3.78,  3, 4, .18, 20,46, 160, 1,  4,0,.9],
    [3.96,  7, 1, .72, 25,33, 258, 1,  8,2, 1],
    [4.10, 12, 4, 1.0, 41,38, 374, 1, 11,0, 1],
    [4.55, 11, 4, .90, 40,39, 376, 1,  9,0, 1],
    // Calm weary finish: sword back over shoulder
    [5.05,  6, 2, .42, 33,34, 282, 1,  4,0,.7],
    [5.50,  2, 0, .18, 27,29, 202, 1,  1,0,.4],
    [6.00,  0, 0, .05, 27,29, 202, 1,  0,0,.3]
  ];
  function knightBandit(p){
    const t=p.reduced?4.10:clamp(p.age/6.00)*6.00;
    function frame(time){
      const [,hip,knee,yaw,x,y,angle,depth,step,lift,grip]=interpolate(knightBanditKeys,time);
      const rad=angle*TAU/360;
      return {hip,knee,yaw,x,y,step,lift,grip,length:1,vx:46*cos(rad),vy:46*sin(rad)*depth};
    }
    const blade=frame(t);
    const lag=frame(max(0,t-.10));
    const ready=ease(t/.16)*(1-ease((t-5.50)/.40));
    const fast=(t>=1.00&&t<=1.24)||(t>=1.94&&t<=2.26)||(t>=2.70&&t<=2.96)||(t>=3.30&&t<=3.56)||(t>=3.88&&t<=4.22);
    const tails=!p.reduced&&fast?[.09,.06,.03].map(dt=>frame(max(0,t-dt))):[];
    let crescent=null;
    if(!p.reduced){
      if(t>=1.96&&t<2.30)crescent={mode:"slam",f:clamp((t-1.96)/.34),cx:32,cy:42,r:37,tipX:74,tipY:54};
      else if(t>=2.70&&t<3.00)crescent={mode:"rise",f:clamp((t-2.70)/.30),cx:35,cy:34,r:33,tipX:62,tipY:14};
      else if(t>=3.90&&t<4.30)crescent={mode:"slam",f:clamp((t-3.90)/.40),cx:34,cy:40,r:40,tipX:78,tipY:40};
    }
    let flash=null;
    if(!p.reduced){
      if(t>=1.12&&t<1.30)flash={x:66,y:34,f:(t-1.12)/.18,large:false};
      else if(t>=2.12&&t<2.34)flash={x:68,y:40,f:(t-2.12)/.22,large:false};
      else if(t>=2.82&&t<3.02)flash={x:64,y:28,f:(t-2.82)/.20,large:false};
      else if(t>=3.42&&t<3.66)flash={x:68,y:35,f:(t-3.42)/.24,large:true};
      else if(t>=4.08&&t<4.34)flash={x:72,y:38,f:(t-4.08)/.26,large:true};
    }
    setBladePose(p,blade,ready,false);
    p.blade={...blade,guard:false,solo:false,knight:true,ready,crescent,tails,flash,bolt:null,
      contact:(t>=1.12&&t<1.22)?1:(t>=2.12&&t<2.24)?2:(t>=2.82&&t<2.92)?3:(t>=3.42&&t<3.54)?4:(t>=4.08&&t<4.24)?5:0,
      trail:(lag.hip-blade.hip)*1.4+(lag.yaw-blade.yaw)*5};
    p.aura=t>=4.18?ease((t-4.18)/.32)*(1-ease((t-5.55)/.35))*.58:t>=1.95&&t<4.15?.24:0;
    p.cape=t>=0.90&&t<5.30;
    return p;
  }

  // Exact Artorias 2-hit overhead crescent slam + rising reverse slash (pinimg_12.png)
  // Smooth continuous momentum with unwrapped angles (152..392 deg) & zero treadmill snap!
  const knightComboKeys=[
    [0.00,  0, 0, .20, 27,29, 202, 1,  0,0,.4],
    [0.36, -1, 2, .12, 26,35, 184, 1,  0,0,.5],
    [0.62,  0, 4, .18, 22,46, 152, 1,  1,0,.6],
    [0.88,  2, 4, .42, 20,48, 155, 1,  3,0,.7],
    [1.12,  4, 2, .62, 18,44, 178, 1,  5,2,.8],
    [1.28,  5,-2, .76, 16,32, 226, 1,  7,5, 1],
    [1.40,  6, 1, .90, 28,22, 300, 1,  8,3, 1],
    [1.52,  8, 5, 1.0, 35,45, 381, 1,  9,0, 1],
    [1.78,  8, 5, .90, 35,46, 381, 1,  9,0, 1],
    [1.98,  7, 4, .80, 37,46, 392, 1,  8,0, 1],
    [2.18,  5, 1, .60, 34,28, 306, 1,  7,2, 1],
    [2.42,  3, 0, .30, 30,22, 242, 1,  4,1,.8],
    [2.74,  1, 0, .18, 27,29, 202, 1,  1,0,.5],
    [3.15,  0, 0,  .0, 27,29, 202, 1,  0,0,.3]
  ];
  function knightCombo(p,aim){
    const target=p.action==="is-knight-attack-cursor";
    const t=p.reduced?1.52:target?clamp(p.age/2.25)*3.15:clamp(p.age/3.15)*3.15;
    const tx=max(36,min(74,aim?.x??58));
    const ty=max(14,min(61,aim?.y??42));
    const aimGx=max(18,min(42,tx-38));
    const aimGy=max(24,min(48,ty*.5+20));
    let aimAng=Math.atan2(ty-aimGy,tx-aimGx)*360/TAU;
    while(aimAng<270)aimAng+=360;
    const aimLen=min(48,max(36,Math.hypot(tx-aimGx,ty-aimGy)));
    function frame(time){
      let [,hip,knee,yaw,x,y,angle,depth,step,lift,grip]=interpolate(knightComboKeys,time);
      let len=45;
      if(target){
        const aimW=ease((time-1.26)/.24)*(1-ease((time-1.82)/.28));
        x=mix(x,aimGx,aimW);
        y=mix(y,aimGy,aimW);
        angle=mix(angle,aimAng,aimW);
        len=mix(len,aimLen,aimW);
      }
      const rad=angle*TAU/360;
      return {hip,knee,yaw,x,y,step,lift,grip,length:1,vx:len*cos(rad),vy:len*sin(rad)*depth};
    }
    const blade=frame(t);
    const lag=frame(max(0,t-.11));
    const ready=ease(t/.14)*(1-ease((t-2.88)/.24));
    const tails=[];
    if(!p.reduced&&((t>=1.28&&t<=1.58)||(t>=2.04&&t<=2.30))){
      for(const dt of [.09,.06,.03]){
        const past=frame(max(0,t-dt));
        tails.push(past);
      }
    }
    let crescent=null;
    if(!p.reduced){
      if(t>=1.32&&t<1.72){
        crescent={mode:"slam",f:clamp((t-1.32)/.40),
          cx:target?(tx+24)*.5-12:28,
          cy:target?(ty+32)*.5:46,
          r:39,tipX:target?tx:74,tipY:target?ty:61};
      }else if(t>=2.06&&t<2.38){
        crescent={mode:"rise",f:clamp((t-2.06)/.32),cx:34,cy:36,r:34,tipX:54,tipY:10};
      }
    }
    const flash=!p.reduced&&t>=1.50&&t<1.72
      ?{x:target?tx:74,y:target?ty:61,f:clamp((t-1.50)/.22),large:true}
      :target&&!p.reduced&&t>=2.14&&t<2.32
        ?{x:tx,y:ty,f:clamp((t-2.14)/.18),large:false}:null;
    setBladePose(p,blade,ready,false);
    // Stride synchronized to actual forward sprint on #pet-track (no treadmill churn!)
    const run=ease((t-.50)/.18)*(1-ease((t-1.08)/.20));
    if(run>.01&&!p.reduced){
      for(const limb of p.legs){
        const ph=(t-.50)*13+(limb.side>0?0:Math.PI);
        limb.x+=sin(ph)*6.0*run;
        limb.y-=max(0,cos(ph))*4.0*run;
        limb.kneeX+=sin(ph)*3.5*run;
        limb.kneeY-=max(0,cos(ph))*2.2*run;
      }
    }
    p.blade={...blade,guard:false,solo:false,knight:true,ready,tails,crescent,flash,bolt:null,
      contact:t>=1.50&&t<1.64?1:t>=2.14&&t<2.28?2:0,
      trail:(lag.hip-blade.hip)*1.4+(lag.yaw-blade.yaw)*5-clamp(blade.step/10)*5};
    p.cape=t>=.56&&t<2.45;
    p.aura=t>=1.28&&t<1.90?.35*(1-ease((t-1.58)/.32)):0;
    return p;
  }

  function pose(id, input={}) {
    const rig=input.stride?{...rigs[id],stride:input.stride}:rigs[id];
    const {action="", reduced=false, asleep=false, waiting=false, portrait=false}=input;
    const time=reduced||portrait ? 0 : input.time||0;
    const age=reduced ? 1.05 : input.age||0;
    const phase=reduced ? 0 : input.phase||0;
    const walk=reduced||asleep ? 0 : input.walk||0;
    const aspect=reduced||asleep||portrait ? 0 : input.aspect??(walk>.85?2:walk>.1?1:0);
    const direction=input.direction===-1?-1:1;
    const gain=reduced ? 1 : ease(age/.17);
    const stopAge=input.stopAge??20;
    const beat=TAU*phase;
    const step=abs(sin(beat));
    const breath=portrait||reduced ? 0 : sin(time*rig.breath);
    const rest=1-walk;
    const hit=action==="is-bonked" || action==="is-drag-land";
    const pet=action==="is-petted";
    const angry=action==="is-annoyed";
    const dizzy=action==="is-dizzy";
    const drag=action==="is-dragged" || action==="is-drag-struggle";
    const wave=action==="is-waving" || action==="is-idle-wave";
    const attack=action.endsWith("-attack-cursor") || action==="is-drag-struggle";
    const plagueRangedAtk = action === "is-plague-attack-cursor";
    const isRangedAtk = RANGED_CURSOR_ACTIONS.has(action);
    const banditLunge = action === "is-bandit-lunge";
    const banditDuel = action === "is-bandit-duel";
    const banditHeadless = action === "is-bandit-headless";
    const patientCough = action === "is-patient-cough";
    const patientPanic = action === "is-patient-panic";
    const banditSlump = banditHeadless ? ease((age-.14)/.55) : 0;
    const coughPulse = patientCough ? max(0, sin(age*8.5)) : 0;
    const duel=action==="is-duel-vader" || action==="is-duel-mando";
    const study=action==="is-idle-study";
    const blink=!portrait&&!reduced && fract((time+id.length*.31)/4.3)>.968;
    const vanish=asleep && !pet && action!=="is-stirring";
    const cape=action==="is-vader-cape"||action==="is-knight-aura";
    const meditate=action==="is-vader-meditate";
    const kneel=action==="is-knight-kneel"?(reduced?1:ease(age/.38)*(1-ease((age-3.35)/.44))):0;
    const arrowAura=action==="is-knight-arrow-aura";
    const exhaust=arrowAura?(reduced?.9:ease((age-2.38)/.45)*(1-ease((age-5.15)/.42))):0;
    const pain=arrowAura&&!reduced&&age>=.72&&age<1.58?ease((age-.72)/.08)*(1-ease((age-1.36)/.22)):0;
    let aura=0;
    if(action==="is-knight-aura") aura=reduced?1:ease(age/.3)*(1-ease((age-2.5)/.38));
    if(arrowAura) aura=exhaust*.55;
    const cleave=action==="is-knight-cleave";
    const jet=action==="is-boba-jetpack";
    const leap=action==="is-idle-hop" ? sin(Math.PI*clamp((age-.05)/.55)) : 0;
    const engine=jet ? ease(age/.45)*(1-ease((age-2.1)/.7)) : 0;
    const float=meditate ? ease(age/.6)*(1-ease((age-2.1)/.65)) : 0;
    const raised=action==="is-choked";
    const dropped=action==="is-dropped";
    const pointing=action==="is-sam-point";
    const point=pointing?gain*(1-ease((age-3.31)/.32)):0;
    const struggle=raised?ease(age/.42):0;
    const fall=dropped?clamp(age/.2):0;
    const land=dropped&&age>.2?exp(-(age-.2)*6)*cos((age-.2)*23):0;
    const banditLeap = banditDuel && age>=2.45 && age<2.98 ? sin(Math.PI*clamp((age-2.45)/.53))*9.5 : 0;
    const air=9*leap+engine*(12+sin(age*8)*2)+float*(6+sin(age*4))+
      struggle*(10.8+.67*sin(age*12))+(dropped?10.8*(1-fall*fall):0)+banditLeap;
    const impact=hit?5*exp(-age*4)*sin(age*17):0;
    const stomp=(id==="vader"||id==="knight")?walk*1.35*exp(-Math.pow((fract(phase*2)-.08)/.14,2)):0;
    const strideLift=rig.rise*step*walk;
    const bob=rest*breath*.58-strideLift+stomp-air+impact;
    const exBreath=exhaust>.05?sin((age-2.38)*3.0):0;
    const sitBreath=kneel>.05?sin(age*2.8):0;
    let dx=walk*(1+cos(beat)*.85)+point*1.9+struggle*sin(14*age);
    let dy=bob+(vanish?2:0)+land*3+kneel*(10.5+sitBreath*.9)+exhaust*(8.2+exBreath*1.2)+pain*5.0;
    if(pain>.01)dx+=pain*(2.5+sin((age-.72)*34)*1.9*exp(-(age-.72)*1.6));
    if(arrowAura&&age>=1.55&&age<1.90)dx+=sin(age*28)*.6;
    if(action==="is-plague-duel-cast"){
      if(age>=4.95&&age<5.65)dx-=4*ease((age-4.95)/.35);
      if(age>=5.65)dx+=sin(age*28)*1.6;
    }
    if(action==="is-plague-duel-win"&&age>=3.65){
      dy-=1.5*abs(sin((age-3.65)*3.4));
    }
    if(cleave&&age>.7&&age<1.1)dy+=4*exp(-(age-.7)*6);
    if(pet)dy-=abs(sin(age*7))*2;
    if(angry||action==="is-stirring"||action==="is-drag-struggle")dx+=sin(age*30)*1.8;
    if(dizzy)dx+=sin(age*10)*3;
    if(attack&&!isRangedAtk)dx+=gain*(1+sin(age*13))*2.2;
    if(plagueRangedAtk)dx-=gain*1.2;
    if(action==="is-bandit-taunt")dy+=sin(age*5)*.7;
    if(banditLunge){dx+=ease(age/.28)*5.5;dy+=ease(age/.28)*2.5;}
    if(banditDuel){
      if(age<.75){dy+=sin(age*5)*.8;}
      else if(age<1.32){const f1=ease((age-.75)/.28)*(1-ease((age-1.18)/.14));dx+=f1*6.0;dy+=f1*2.2;}
      else if(age>=1.85&&age<2.40){
        const p2=ease((age-1.85)/.20)*(1-ease((age-2.26)/.14));
        dy+=p2*5.0;dx-=p2*3.5;
        if(age>=2.12&&age<2.32)dx+=sin(age*46)*1.8;
      }else if(age>=2.45&&age<3.05){
        const f3=ease((age-2.45)/.26)*(1-ease((age-2.88)/.17));dx+=f3*6.5;
      }else if(age>=3.15&&age<3.55){
        const f4=ease((age-3.15)/.22);dx+=f4*5.0;dy+=f4*1.8;
      }else if(age>=3.55){
        const st=ease((age-3.55)/.22);dx-=st*4.5;dy+=st*2.4;
      }
    }
    if(banditHeadless){dx-=ease(age/.25)*4.5;dy+=banditSlump*13;}
    if(patientCough){dy+=3.2+coughPulse*2.6;}
    if(patientPanic){dy-=abs(sin(age*14))*3.2;}
    if(duel)dx+=1.2*sin(age*TAU/.72);
    if(cape)dx+=sin(age*3)*2;
    const sway=id==="chewie"?1.5:id==="eiffel_bot"?.35:.6;
    let hx=dx+walk*(1+sin(beat)*sway)+kneel*2.0+exhaust*3.0+pain*2.2;
    let hy=dy+(vanish?2:0)+(study?1:0)+kneel*(3.2+sitBreath*.8)+exhaust*(4.0+exBreath*1.0)+pain*3.0+aura*1.0;
    if(!portrait && !reduced) {
      hy+=.52*rest*sin(time*rig.breath-.55);
      hx+=.65*rest*sin(time*1.35);
      if(waiting && !action)hy+=1.2*max(0,sin(time*3));
    }
    if(dizzy) {hx+=2*sin(10*age); hy+=2*cos(10*age);}
    if(action==="is-mando-nod" || action==="is-vader-inspect")hy+=gain*3*max(0,sin(age*5));
    if(action==="is-mando-grogu") {hx+=gain*2;hy+=gain*1.5;}
    if(action==="is-chewie-roar")hy-=gain*(3+sin(age*17));
    if(action==="is-eiffel-hattip")hy+=2*gain*sin(age*1.8);
    if(hit)hy+=impact*.62;
    if(banditLunge)hx+=ease(age/.28)*4;
    if(banditDuel){
      if(age>=.75&&age<1.32)hx+=ease((age-.75)/.28)*(1-ease((age-1.18)/.14))*3.5;
      else if(age>=2.45&&age<3.05)hx+=ease((age-2.45)/.26)*(1-ease((age-2.88)/.17))*4;
      else if(age>=3.55)hx-=ease((age-3.55)/.22)*2.5;
    }
    if(patientCough){hx+=2.2+coughPulse*1.4;hy+=3.6+coughPulse*2.4;}
    if(patientPanic)hy-=abs(sin(age*14))*2.0;
    if(pointing){hx+=point*1.4;hy+=point*(1+cos(age*5.61));}
    if(raised){hx+=sin(age*13)*1.25;hy-=struggle;}
    if(dropped){hx+=sin(age*20)*1.5;hy+=abs(sin(age*13))*2;}
    if(id==="eiffel" && walk>0)hx+=1.1*walk;
    const legs=[], arms=[];
    const clickPhase=sin(age*TAU/.48);
    const caneStep=gait(phase,-1,rig);
    const eiffelCaneMode = id !== "eiffel" ? ""
      : (action === "is-eiffel-attack-cursor" || action === "is-drag-struggle") ? "strike"
      : action === "is-dragged" ? "drag"
      : (action === "is-eiffel-blueprint" || study || pet) ? "ground"
      : (["is-eiffel-watch", "is-eiffel-tower", "is-eiffel-rivet"].includes(action) || wave || angry) ? "left"
      : "right";
    const cane = eiffelCaneMode === "left"
      ? { x: 8 + dx, y: 62 - air, gripX: 10 + dx, gripY: 45 + dy }
      : {
          x: (id==="plague"?40:38)+walk*caneStep.x,
          y: 62-air-walk*caneStep.height,
          gripX: (id==="plague"?39:38)+dx+walk*(caneStep.x*.55-3),
          gripY: (id==="plague"?43:45)+dy+walk*(2-caneStep.height*.45)
        };
    for(const side of [-1,1]){
      const stride=gait(phase,side,rig);
      const base=24+side*rig.stance;
      const tread=walk*stride.x;
      let footX=base-walk*side*rig.stance+tread;
      let footY=62-air-walk*stride.height;
      if(drag) {
        footX+=side*2+sin(age*16)*side*3;
        footY-=2+2.5*sin(age*15)*side;
      }
      if(meditate) {footX-=side*float*5;footY-=float*4;}
      if(jet) {footX-=engine*(side===1?2:5);footY-=engine*(side===1?1:3);}
      if((duel||attack)&&!isRangedAtk)footX+=side*1.7*gain;
      if(banditHeadless)footX+=side*banditSlump*4;
      if(aura>.05)footX+=side*2.6*aura;
      if(exhaust>.05){
        footX=mix(footX,side===1?33:10,exhaust);
        footY=mix(footY,62,exhaust);
      }
      if(kneel>.05){
        footX=mix(footX,side===1?35:25,kneel);
        footY=mix(footY,62,kneel);
      }
      if(raised){
        footX+=side*struggle*(1.9+3*sin(age*26));
        footY-=struggle*3.1*(1+side*cos(age*26));
      }
      const hipX=base+dx+walk*side*(.6-rig.stance);
      let kneeX=mix(hipX,footX,.48)+walk*(1+stride.bend);
      let kneeY=mix(52+dy,footY-3,.48);
      if(exhaust>.05){
        kneeX=mix(kneeX,side===1?37:16,exhaust);
        kneeY=mix(kneeY,side===1?53:58,exhaust);
      }
      if(kneel>.05){
        kneeX=mix(kneeX,side===1?36:21,kneel);
        kneeY=mix(kneeY,side===1?49:51,kneel);
      }
      if(banditHeadless)kneeY+=banditSlump*5;
      legs.push({
        side, x:footX,y:footY,hipX,hipY:52+dy,
        kneeX,kneeY,
        toe:walk*stride.toe,width:rig.width,planted:stride.planted
      });

      const right=side===1;
      const robot=id==="eiffel_bot";
      const sx=24+dx+side*mix(robot?6.5:10,.35,walk);
      const sy=43+dy-(id==="general"?1:0);
      const swing=walk*stride.hand;
      let x=sx+side*(robot?2:1)*rest+swing+walk*1.6;
      let y=sy+9-abs(swing)*.47;
      let targetX=x, targetY=y;
      let elbow=mix(side*1.1,-2,walk);
      const lift=(a,b,bend=side*2)=>{targetX=a+dx;targetY=b+dy;elbow=bend;};
      if(drag)lift(24+side*17,38+side*3*sin(age*15));
      if(pet)lift(24+side*19,38+2*sin(9*age));
      if((wave||angry) && right)lift(45+sin(age*(angry?19:10))*3,32+cos(age*10)*2,2);
      if(study)lift(24+side*7,48+(right?sin(age*9)*2:1));
      if(attack&&!isRangedAtk)lift(right?44+2*clickPhase:10,right?37+6*clickPhase:49);
      if(isRangedAtk&&!plagueRangedAtk&&!right)lift(14,48,-2);
      if(plagueRangedAtk)lift(right?40:14,right?34+sin(age*5)*2:42+sin(age*4),right?2:-2);
      if(action==="is-bandit-taunt")lift(right?42+sin(age*6)*2:12,right?36+cos(age*6)*2:47,right?2:-2);
      if(banditLunge)lift(right?46:10,right?39:46,right?1:-3);
      if(banditDuel){
        if(age<.75)lift(right?41+sin(age*6)*2:14,right?36+cos(age*6)*2:46,right?2:-2);
        else if(age<1.32){const sw=ease((age-.92)/.22);lift(right?mix(32,47,sw):11,right?mix(28,40,sw):45,right?1:-3);}
        else if(age<1.85)lift(right?40:15,right?37:44,right?2:-2);
        else if(age<2.40)lift(right?44:36,right?31:37,2);
        else if(age<3.05){const sw3=ease((age-2.62)/.22);lift(right?mix(28,47,sw3):12,right?mix(20,37,sw3):42,right?2:-2);}
        else if(age<3.55){const sw4=ease((age-3.25)/.20);lift(right?mix(34,47,sw4):14,right?mix(30,39,sw4):45,right?1:-2);}
        else lift(right?18:12,right?32:44,side*3);
      }
      if(banditHeadless)lift(24+side*12,54+banditSlump*5,side*2);
      if(patientCough)lift(right?31:16,right?35+coughPulse*2:49,side*2);
      if(patientPanic)lift(24+side*14,21+sin(age*18+side)*3,side*2);
      if(duel)lift(right?40+sin(age*TAU/.72)*1.5:14,right?39:45);
      if(raised||dropped){
        const shake=raised?1.15*sin(age*26):0;
        const clutch=raised?1:1-ease((age-.51)/.39);
        lift(mix(x-dx,24+side*3,clutch),mix(y-dy,39+shake+side*.5,clutch),side*4);
      }
      if(pointing && right)lift(mix(35,44+2*sin(age*5.61),point),mix(52,41,point),3);
      if(meditate)lift(24+side*10,48-float*4);
      if(action==="is-chewie-roar")lift(24+side*18,32+sin(age*14)*2);
      if(action==="is-chewie-chess")lift(right?28+4*sin(age*4):14,right?44+cos(age*6):49);
      if(action==="is-eiffel-blueprint")lift(24+side*10,48);
      if(action==="is-eiffel-hattip"&&!right)lift(6,30+2*sin(age*4),-2);
      if(action==="is-uge-formulas")lift(24+side*15,36+sin(age*5+side)*2);
      if(kneel>.05){
        if(right)lift(37,25,2);
        else lift(22,48,-2);
      }
      if(arrowAura){
        if(age>=.72&&age<1.55){
          if(right)lift(35,51,2);
          else lift(20,35,-3);
        }else if(age>=1.55&&age<1.90){
          const reach=ease((age-1.55)/.32);
          if(right)lift(mix(35,17,reach),mix(51,30,reach),4);
          else lift(20,36,-3);
        }else if(age>=1.90&&age<2.38){
          const pull=ease((age-1.90)/.34);
          if(right)lift(mix(17,42,pull),mix(30,45,pull),3);
          else lift(mix(20,14,pull),mix(36,50,pull),-2);
        }else if(age>=2.38){
          if(right)lift(37,24+sin((age-2.38)*3.0)*.8,2);
          else lift(15,55,-2);
        }
      }
      if(action==="is-knight-aura")lift(right?39:11,right?46:48,side*2);
      if(action==="is-plague-summon")lift(right?41:12,right?27+2*sin(age*5):41+2*sin(age*6),side*2);
      if(action==="is-plague-ledger")lift(right?32:16,right?46+sin(age*7):47,side*2);
      if(action==="is-plague-duel-cast"){
        if(age<1.40)lift(right?41:12,right?25+2*sin(age*7):39+2*sin(age*6),side*2);
        else if(age<4.95)lift(right?43:30,right?37+sin(age*7):42,2);
        else if(age<5.65)lift(right?34:14,right?42:40,side*2);
        else lift(right?41:9,right?25+sin(age*22)*4:27+cos(age*22)*4,side*3);
      }
      if(action==="is-plague-patient"){
        if(age<1.35)lift(right?38:12,right?40:46,side*2);
        else if(age<2.05)lift(right?36:14,right?35+sin(age*5)*2:44,side*2);
        else if(age<2.55)lift(right?44:14,right?38:42,2);
        else lift(right?41:12,right?30+sin(age*6)*2:42,side*2);
      }
      if(action==="is-plague-duel-win"){
        if(age<1.20)lift(right?41:12,right?25+2*sin(age*7):39+2*sin(age*6),side*2);
        else if(age<3.65)lift(right?43:30,right?35+sin(age*9)*2:41,2);
        else lift(right?42:12,right?22+sin(age*5)*2:24+cos(age*5)*2,side*2);
      }
      if(right) {
        switch(action){
          case "is-vader-deflect": case "is-vader-duel-deflect":
            lift(41+sin(age*8),41+2*sin(age*9));break;
          case "is-vader-choke":lift(44,34+sin(age*4));break;
          case "is-vader-holo":case "is-chewie-porg":case "is-uge-tower":
          case "is-eiffel-tower":case "is-uge-flask":lift(43,42+sin(age*4));break;
          case "is-vader-inspect":case "is-mando-nod":lift(30,46);break;
          case "is-vader-cape":lift(42,43+4*cos(age*3));break;
          case "is-chewie-bowcaster":case "is-chewie-duel-shoot":case "is-mando-rifle":
            lift(41-2*max(0,sin(age*8)),43);break;
          case "is-chewie-wrench":case "is-eiffel-rivet":lift(42,41+4*sin(age*8));break;
          case "is-uge-captoss":lift(42,32+10*ease(age/.6));break;
          case "is-uge-coffee":lift(39-9*sin(clamp(age/2.3)*Math.PI),45-8*sin(clamp(age/2.3)*Math.PI));break;
          case "is-eiffel-watch":lift(43,36+sin(age*4));break;
          case "is-mando-darksaber":lift(41,40+sin(age*5)*4);break;
          case "is-mando-grogu":case "is-mando-frog":lift(38,42);break;
          case "is-mando-birds":case "is-boba-target":case "is-boba-flamer":
          case "is-boba-whipcord":lift(44,41+sin(age*5));break;
          case "is-boba-brief":lift(38,32,5);break;
          case "is-boba-rocket":case "is-boba-jetpack":lift(36,49);break;
          case "is-knight-cleave":
            if(age<.68)lift(36,16,3);
            else if(age<.95)lift(44,49,2);
            else lift(42,48,2);
            break;
          case "is-plague-blight":
            lift(43,38+sin(age*6),2);break;
          case "is-plague-attack-cursor":
            lift(40,34+sin(age*5)*2,2);break;
          case "is-plague-censer":
            lift(41+4*sin(age*6),40+2*cos(age*6),2);break;
          case "is-plague-alchemy":
            lift(36,36+sin(age*4),2);break;
        }
      }
      if(eiffelCaneMode==="strike"){
        const sw=sin(age*TAU/.54);
        if(right)lift(38+6*sw,36-8*sw,2);
        else lift(12,46,-2);
      }
      if(eiffelCaneMode==="left"&&!right){
        x=targetX=cane.gripX;y=targetY=cane.gripY;elbow=-1.5;
      }
      if(((id==="eiffel" && eiffelCaneMode==="right") ||
          (id==="plague" && !attack && !drag && !study && !wave && !pet && !angry &&
           !["is-plague-summon","is-plague-blight","is-plague-censer","is-plague-alchemy","is-plague-ledger","is-plague-duel-cast","is-plague-duel-win","is-plague-patient"].includes(action))) && right) {
        x=targetX=cane.gripX; y=targetY=cane.gripY; elbow=1.5;
      }
      x=mix(x,targetX,gain); y=mix(y,targetY,gain);
      // These two grips line up with the shared bolt trajectory.
      if(right&&action==="is-vader-duel-deflect"){x=mix(x,44,gain);y=mix(y,41,gain);}
      if(right&&action==="is-chewie-duel-shoot"){x=mix(x,41,gain);y=mix(y,43,gain);}
      const reach=Math.hypot(x-sx,y-sy);
      const fold=clamp((14-reach)/7);
      arms.push({side,sx,sy,x,y,ex:mix(sx,x,.48)+elbow*fold,ey:mix(sy,y,.48)+fold*(y<sy?3:1.4)});
    }
    const aimAngle=isRangedAtk?computeAimAngle(action,dx,dy,input.aim):0;
    const aca=cos(aimAngle),asa=sin(aimAngle);
    if(shots[action]){
      const kick=reduced?0:shots[action].reduce((value,cue)=>{
        const dt=age-cue;
        return dt>0&&dt<.19 ? max(value,ease(dt/.045)*(1-ease((dt-.045)/.145))) : value;
      },0);
      if(action==="is-chewie-attack-cursor"){
        const hold=ease(age/.14);
        const hand=arms[1],support=arms[0],pv=aimPivot(action,dx,dy);
        hand.x=mix(hand.x,pv.x+aca*(8-3*kick),hold);
        hand.y=mix(hand.y,pv.y+asa*(8-3*kick),hold);
        support.x=mix(support.x,hand.x-aca*5-asa*1.5,hold);
        support.y=mix(support.y,hand.y-asa*5+aca*1.5,hold);
        support.ex=mix(support.ex,18+dx,hold);
        support.ey=mix(support.ey,49+dy,hold);
        hx-=aca*kick*1.3;hy-=asa*kick*1.0;
      }else if(action==="is-boba-attack-cursor"){
        const hold=ease(age/.14);
        const hand=arms[1],pv=aimPivot(action,dx,dy);
        hand.x=mix(hand.x,pv.x+aca*11,hold);
        hand.y=mix(hand.y,pv.y+asa*11,hold);
        hand.ex=mix(hand.sx,hand.x,.5);
        hand.ey=mix(hand.sy,hand.y,.5);
      }else if(action==="is-uge-attack-cursor"){
        const hold=ease(age/.14);
        const hand=arms[1],pv=aimPivot(action,dx,dy);
        hand.x=mix(hand.x,pv.x+aca*(10+1.5*kick),hold);
        hand.y=mix(hand.y,pv.y+asa*(10+1.5*kick),hold);
        hand.ex=mix(hand.sx,hand.x,.5);
        hand.ey=mix(hand.sy,hand.y,.5);
      }else if(["is-chewie-bowcaster","is-mando-rifle","is-boba-target"].includes(action)){
        const rifle=action==="is-mando-rifle", bow=id==="chewie";
        const hold=ease(age/.16);
        const hand=arms[1], support=arms[0];
        hand.x=mix(hand.x,41-(rifle?5:3)*kick,hold);
        hand.y=mix(hand.y,(bow?43:44)-kick,hold);
        hand.ey+=kick*1.7;
        support.x=mix(support.x,hand.x-(bow?7:9),hold);
        support.y=mix(support.y,hand.y+1,hold);
        support.ex=mix(support.ex,18,hold);
        support.ey=mix(support.ey,50,hold);
        hx-=kick*1.3;hy-=kick*.7;
      }else if(action==="is-mando-birds"){
        arms[1].x-=kick*1.5;
      }else if(action==="is-chewie-duel-shoot"){
        hx-=kick*1.5;
      }else if(action==="is-plague-attack-cursor"){
        const hold=ease(age/.14);
        const hand=arms[1],pv=aimPivot(action,dx,dy);
        hand.x=mix(hand.x,pv.x+aca*(10-2.2*kick),hold);
        hand.y=mix(hand.y,pv.y+asa*(10-2.2*kick),hold);
        hand.ex=mix(hand.sx,hand.x,.5);
        hand.ey=mix(hand.sy,hand.y,.5);
        hx-=aca*kick*.9;hy-=asa*kick*.7;
      }else if(action==="is-plague-blight"||action==="is-plague-duel-cast"||action==="is-plague-duel-win"){
        arms[1].x-=kick*2.2;hx-=kick*.9;
      }
    }
    const spring=reduced||stopAge>1?0:4.2*sin(stopAge*21)*exp(-4.2*stopAge);
    const state={id,time,age,phase,walk,aspect,direction,action,gain,dx,dy,hx,hy,air,arms,legs,cane,caneMode:eiffelCaneMode,aim:input.aim,aimAngle,
      asleep:vanish,blink:blink||hit||vanish,drag,hit,attack,duel,study,wave,angry,dizzy,pet,
      cape,engine,leap,float,breath,waiting,reduced,portrait,spring,point,raised,dropped,kneel,aura,cleave,arrowAura,pain,exhaust};
    if(action==="is-mando-darksaber"||action==="is-mando-attack-cursor")return darkStyle(state,input.aim);
    if(action==="is-knight-duel-slay")return knightSlay(state);
    if(action==="is-knight-duel-lose")return knightLose(state);
    if(action==="is-knight-bandit")return knightBandit(state);
    if(action==="is-knight-greatsword"||action==="is-knight-attack-cursor")return knightCombo(state,input.aim);
    return duel||action==="is-vader-attack-cursor"||action==="is-vader-deflect"?fight(state):state;
  }
  return {rigs,gait,journey,progress,pose,clamp,ease,mix,fract,TAU,duelGap,strikeTimes,knightKills,contacts,shots,muzzle};
})();
