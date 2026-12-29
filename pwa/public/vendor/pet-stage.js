/* The planner owns the scene timeline and gesture handlers. This renderer
   paints the same two actors through turns, walks, handoffs and reactions. */
const PetStage = (() => {
  const {mix,ease,pose,journey,progress} = PetMotion;
  const active = new WeakMap(), trips = new WeakMap(), targets = new WeakMap();
  const skip = new Set(["is-facing-left","is-fading","is-walking"]);
  let stage, track, reduced, flight, frameId=0, nextPaint=0;
  let isWaiting=()=>false;
  function paint(canvas,state){
    const c=canvas.getContext("2d");
    c.clearRect(0,0,canvas.width,canvas.height);
    c.save();
    c.translate(32,32);
    Portraits.paint(c, state);
    c.restore();
    // Expose the actual displayed angle, including the two stationary turns.
    const view=state.aspect===0?"front":(state.aspect===1?"quarter-":"profile-")+
      (state.direction<0?"left":"right");
    if(canvas.dataset.view!==view)canvas.dataset.view=view;
    if(state.blade?.contact)canvas.dataset.contact=String(state.blade.contact);
    else if(canvas.dataset.contact)delete canvas.dataset.contact;
  }

  function make(id){
    const canvas=document.createElement("canvas");
    canvas.className="live-pet";
    canvas.dataset.actor=id;
    canvas.width=112;canvas.height=104;
    canvas.setAttribute("aria-hidden","true");
    paint(canvas,pose(id,{portrait:true}));
    return canvas;
  }

  const place=(el,x)=>{el.style.transform="translate3d("+x.toFixed(2)+"px,0,0)";};
  function move(el,from,to,requestedMs,fixedTime=false){
    const canvas=el.querySelector("canvas.live-pet");
    el.style.transition="transform 0ms, opacity 220ms ease";
    el.classList.toggle("is-facing-left",to<from);
    if(!canvas||reduced.matches||Math.abs(to-from)<1){
      trips.delete(el);
      place(el,to);
      return 0;
    }
    const id=canvas.dataset.actor;
    const path=journey(id,from,to,requestedMs,fixedTime);
    path.started=performance.now();
    place(el,from);
    trips.set(el,path);
    wake();
    return path.total;
  }
  function stop(el){
    trips.delete(el);targets.delete(el);
    if(el.id==="pet-walker"||el.id==="pet-guest")flight?.clear();
  }
  function aim(el,x,y,faceLeft){
    const canvas=el.querySelector("canvas.live-pet");
    if(!canvas||!Number.isFinite(x)||!Number.isFinite(y))return;
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const localX=24+(x-r.left-r.width/2)*(faceLeft?-1:1)*canvas.width/r.width;
    const localY=(y-r.top)*canvas.height/r.height-32;
    // Melee uses a reachable location on the actor. A ranged attack can
    // also target the release point of a drag far outside that rectangle.
    // Neither position is kept beyond the end of the reaction.
    targets.set(el,{
      x:Math.min(65,Math.max(24,localX)),
      y:Math.min(63,Math.max(0,localY)),
      rawX:localX,
      rawY:localY,
      client:{x,y}
    });
  }
  function draw(canvas,ms,cast){
    const walker=canvas.closest(".pet-walker,.pet-general");
    const id=canvas.dataset.actor, now=ms/1000;
    const cls=walker.classList;
    const paused=reduced.matches;
    const sleep=walker.id==="pet-walker" && stage.classList.contains("is-sleeping");
    const action=cls.contains("is-drag-struggle")?"is-drag-struggle":
      Array.from(cls).find(k=>k.startsWith("is-")&&!skip.has(k))||"";
    const facing=cls.contains("is-facing-left")?-1:1;
    const look=action==="is-looking";
    const path=trips.get(walker);
    let motion={direction:action?facing:1,aspect:look&&!paused?1:0};
    let s=active.get(canvas);
    if(!s){
      s={time:now,action:"",since:now,stop:-10,follow:1,previous:null,releasing:null};
      active.set(canvas,s);
    }
    const dt=Math.max(0,Math.min(.1,now-s.time));
    if(s.action!==action){
      s.releasing=s.previous;
      s.since=now;
      s.action=action;
    }
    if(path){
      const elapsed=ms-path.started;
      if(paused||!(cls.contains("is-walking")||cls.contains("is-entering")||cls.contains("is-leaving"))||elapsed>=path.total){
        place(walker,path.to);
        stop(walker);
      }else{
        motion=progress(path,elapsed);
        place(walker,Math.round(motion.x));
        if(!motion.aspect)motion.direction=1;
        s.stop=(path.started+path.lead+path.duration)/1000;
      }
    }
    const age=now-s.since;
    if(!action.endsWith("-attack-cursor"))targets.delete(walker);
    const p=pose(id,{...motion,time:now,action,age,aim:targets.get(walker),
      stopAge:now<s.stop?20:now-s.stop,asleep:sleep,reduced:paused,
      waiting:walker.id==="pet-walker"&&isWaiting()});
    if(!paused&&!sleep&&flight&&(PetFlight.supported(action,id)||action==="is-vader-duel-deflect"||action==="is-knight-duel-slay"||action==="is-knight-duel-lose"||action==="is-bandit-taunt"||action==="is-bandit-lunge"||action==="is-bandit-duel"||action==="is-bandit-headless"||action==="is-patient-cough"||action==="is-patient-panic")){
      p.ranged=true;
      p.aim=targets.get(walker);
      cast.push({canvas,p});
    }
    // Track the cradle in world space so the child does not teleport when
    // the helmet turns. Move it behind the body when the weapon comes out.
    if(id==="mando"){
      const returnHome=p.blade?.solo&&p.age>(p.attack?1.54:2.72);
      const away=p.aspect||p.attack||p.duel||p.study||p.wave||/rifle|birds|darksaber/.test(action);
      const side=returnHome?1:p.direction*(away?-1:1);
      s.follow=paused?side:mix(s.follow,side,1-Math.exp(-dt*(p.blade?.solo?15:9)));
      p.childSide=p.direction*s.follow;
    }
    const releaseTime=PetMotion.shots[action]?.[0]<.22 ? .14 : .22;
    if(!paused && s.releasing && age<releaseTime){
      const blend=ease(age/releaseTime);
      for(let i=0;i<2;i++){
        for(const key of ["x","y","ex","ey"]){
          const reverse=s.releasing.direction!==p.direction;
          let prev=s.releasing.arms[reverse?1-i:i][key];
          if(reverse&&key.endsWith("x"))prev=48-prev;
          p.arms[i][key]=mix(prev,p.arms[i][key],blend);
        }
      }
      for(const key of ["hx","hy"]) p[key]=mix(s.releasing[key],p[key],blend);
    }else s.releasing=null;
    s.previous=p; s.time=now;
    paint(canvas,p);
    return !!path||!!action||now-s.since<.5||now-s.stop<1;
  }
  function request(){
    if(!frameId && !document.hidden)frameId=requestAnimationFrame(render);
  }
  function wake(){
    nextPaint=0;
    request();
  }
  function render(ms){
    frameId=0;
    if(document.hidden){flight?.clear();return;}
    if(ms<nextPaint&&!reduced.matches){request();return;}
    const actors=track.querySelectorAll("canvas.live-pet");
    if(!actors.length){flight?.clear();return;}
    const cast=[];
    let busy=false;
    for(const canvas of actors)busy=draw(canvas,ms,cast)||busy;
    flight?.paint(cast);
    nextPaint=ms+(busy?14:64);
    if(!reduced.matches)request();
  }
  function start(zone,waiting,preference){
    stage=zone;
    track=zone.querySelector("#pet-track");
    if(typeof PetFlight!=="undefined")flight=PetFlight.create(document);
    isWaiting=waiting;
    reduced=preference;
    // With reduced motion a single repaint is sufficient for each new state.
    new MutationObserver(wake).observe(stage,{
      attributes:true,attributeFilter:["class","data-pet"],subtree:true,childList:true
    });
    reduced.addEventListener("change",()=>{flight?.clear();wake();});
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden)flight?.clear();
      else wake();
    });
    wake();
  }
  return {start,make,move,stop,aim};
})();
