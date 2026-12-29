/* One painter for the original reference portraits, the walking host and
   all six guests. The only difference between them is the joint pose. */
const Portraits=(()=>{
  const {sin,cos,abs,round,min,max,PI}=Math;
  const {clamp,ease,mix,fract,TAU}=PetMotion;
  const ink="#0a0911",deep="#171722",slate="#383a50",steel="#666c86",silver="#b1bed1",white="#edf6ff";
  const rust="#80372a",red="#d74738",gold="#ffc96b",leather="#673923",sand="#cea073";
  const skin="#e9a874",lit="#ffda9d",hair="#e6d9c6",beard="#a99281";
  const fur="#95502c",warm="#bb733c",tip="#efad68",shade="#492734";
  const navy="#171c8f",ice="#22d3ee",crimson="#d2213c",teal="#0095a8",cobalt="#303cc1";
  const palette={
    vader:[deep,steel,deep],chewie:[fur,warm,leather],eiffel:[slate,steel,deep],
    mando:[steel,silver,slate],boba:["#375441","#67854f",rust],eiffel_bot:[navy,white,"#bfd0f4"],
    sam:["#24489a","#658acb","#20448b"],general:["#68707e","#a7afba","#57606e"],
    knight:["#26242d","#9ba3b4","#28161d"],plague:["#1c1921","#544c5e","#231e29"],
    bandit:["#3b2418","#69442e","#291911"],patient:["#464c3f","#6a7260","#363b31"]
  };
  const knightRed="#631822",knightRedLit="#8c2b36",knightRedGlow="#b04a56",knightRedDeep="#2b090e";
  const blight="#7c2ae8",blightLit="#c77dff",blightCore="#f0d9ff",rot="#50c848";
  const bone="#e2dac8",boneShade="#9e9686",bronze="#9e825a";

  function painter(c,direction){
    let ox=0,oy=0;
    function origin(x=0,y=0){ox=round(x);oy=round(y);}
    function px(x,y,w,h,color){
      if(w<=0||h<=0)return;
      c.fillStyle=color;
      const start=ox+round(x);
      c.fillRect(direction===-1?48-start-round(w):start,oy+round(y),round(w),round(h));
    }
    function line(x,y,a,b,color,width=1){
      const n=max(abs(round(x)-round(a)),abs(round(y)-round(b)),1);
      for(let i=0;i<=n;i++)px(x+(a-x)*i/n,y+(b-y)*i/n,width,width,color);
    }
    function stroke(x,y,a,b,color,width=1){
      const d=(width-1)/2;
      line(x-d,y-d,a-d,b-d,color,width);
    }
    function sym(x,y,w,h,color){px(x,y,w,h,color);px(48-x-w,y,w,h,color);}
    function rows(y,color,...data){
      for(const [x,h] of data){px(x,y,48-x*2,h,color);y+=h;}
    }
    function panel(x,y,w,h,col,light,edge=ink){
      px(x+1,y,w-2,h,edge);px(x,y+1,w,h-2,edge);
      px(x+1,y+1,w-2,h-2,col);px(x+1,y+1,w-3,1,light);
    }
    function stamp(x,y,art,colors){
      art.forEach((s,j)=>{for(let i=0;i<s.length;i++)if(colors[s[i]])px(x+i,y+j,1,1,colors[s[i]]);});
    }
    function sparkle(x,y,col,size=2){
      px(x-size,y,2*size+1,1,col);px(x,y-size,1,2*size+1,col);px(x,y,1,1,white);
    }
    return {origin,px,line,stroke,sym,rows,panel,stamp,sparkle};
  }

  function paint(c,p){
    const {id,time:t,age:a,action:act,walk,phase,legs,arms,dx,dy,hx,hy,cane}=p;
    const {origin,px,line,stroke,sym,rows,panel,stamp,sparkle}=painter(c,p.direction);
    const [main,light,sleeve]=palette[id];
    const sam=id==="sam",general=id==="general";
    const vader=id==="vader",chewie=id==="chewie",scholar=id==="eiffel",bot=id==="eiffel_bot",green=id==="boba";
    const knight=id==="knight",plague=id==="plague";
    const bandit=id==="bandit",patient=id==="patient";
    const headless=bandit&&act==="is-bandit-headless";
    const hand=arms[1],other=arms[0];
    const {x:rx,y:ry}=hand;
    const {x:lx,y:ly}=other;
    const kick=sin(phase*TAU);
    const swing=sin(a*8);
    const settled=p.portrait||p.reduced;
    function withAim(lx,ly,ang,drawFn){
      if(!ang){drawFn();return;}
      const sx=p.direction===-1?48-lx:lx;
      c.save();
      c.translate(sx,ly);
      c.rotate(p.direction*ang);
      c.translate(-sx,-ly);
      drawFn();
      c.restore();
    }
    const pulse=settled?0:sin(t*3);
    const hatTip=act==="is-eiffel-hattip"?p.gain*max(0,sin(PI*clamp(a/2.2))):0;
    const capeWidth=p.cape?ease(a/.48)*(1-ease((a-1.6)/.87)):0;
    const quick=act.endsWith("attack-cursor")||act==="is-drag-struggle";
    const shine=settled?0:clamp((t%5-3.85)/.88);
    function leg(joint){
      const {x,y,hipX,hipY,kneeX,kneeY,width,side,toe}=joint;
      const weight=vader?8:bot?5:6;
      const low=side<0&&walk>.25;
      const shade=low?deep:main;
      const upper=bot?"#577596":sam?low?silver:white:shade;
      for(const [size,col] of [[weight,ink],[weight-2,upper]]){
        stroke(hipX,hipY,kneeX,kneeY,col,size);
        stroke(kneeX,kneeY,x,y-2,col,size);
      }
      px(kneeX-weight/2+1,kneeY-1,2,2,low?slate:light);
      if(sam){
        for(const offset of [-1,1]){
          stroke(hipX+offset,hipY,kneeX+offset,kneeY,crimson);
          stroke(kneeX+offset,kneeY,x+offset,y-3,crimson);
        }
      }
      if(general){
        panel(x-3,y-6,7,5,"#10121b","#373e4c");
        px(x-2,y-5,1,3,"#464d59");
      }
      if(p.aspect){sideShoe(joint);return;}
      const left=x-width/2+walk;
      panel(left,y-4,width,5,chewie?leather:bot?"#0f273b":deep,low?steel:light);
      if(!chewie&&!bot)px(left+1,y-2,2,1,steel);
      if(vader)px(left+2,y-3,3,1,silver);
      if(chewie){
        px(left+1,y-2,2,1,tip);px(left+width-3,y-2,2,1,sand);
      }
      if(bot)px(left+2,y-1,3,1,ice);
      if(abs(toe)>.6){
        const edge=toe>0?left:left+width-3;
        px(edge,y-4-abs(toe),3,2,ink);px(edge+1,y-3-abs(toe),2,1,light);
      }
    }

    function arm(joint){
      const {side,x,y,sx,sy,ex,ey}=joint;
      const far=side<0&&walk>.25;
      const size=chewie?7:bot?5:6;
      const mid=bot?white:far&&!chewie?deep:sleeve;
      const cuff=bot?teal:scholar||sam?white:general?"#39404c":chewie?warm:green?"#a04232":slate;
      for(const [w,col] of [[size,ink],[size-2,mid]]){
        stroke(sx,sy,ex,ey,col,w);stroke(ex,ey,x,y,col,w);
      }
      if(chewie){
        for(let i=0;i<4;i++){
          const u=i*.24;
          const tx=mix(sx,x,u),ty=mix(sy,y,u);
          line(tx-2,ty,tx-3+side,ty+3,i%2?warm:fur,2);
          px(tx+1,ty+1,1,3,tip);
        }
      } else {
        panel(sx-3,sy-2,7,5,green?"#b77625":bot?white:main,green?gold:light);
        px(ex-2,ey,5,2,cuff);
        if(vader)px(sx-2,sy-1,4,1,silver);
        if(general){px(sx-2,sy-1,5,1,"#81899a");px(ex-1,ey-2,1,2,light);}
      }
      const handColor=scholar||sam?skin:general?"#ab6a43":bot?"#9fb5de":chewie?leather:vader?slate:bandit?"#2a1a12":patient?"#c6cfba":deep;
      panel(x-3,y-3,6,6,handColor,scholar?lit:bot?white:chewie?warm:bandit?"#69442e":patient?"#e0e7d6":steel);
      if(bot)px(x-1,y,2,1,teal);
      if(vader)px(x-1,y-2,2,1,silver);
      if(chewie)px(x-2,y+1,3,1,fur);
      if(scholar||sam)px(x-2,y-3,4,1,white);
      if(general)px(x-2,y-2,4,1,"#d69261");
      if((p.wave||p.angry)&&side>0) {
        px(x-4,y-2,2,3,ink);px(x-3,y-1,1,2,handColor);
      }
    }

    function cape(){
      // Fold lines lag behind the shoulders. The hem stays weighted at rest.
      for(let j=0;j<21;j++){
        const f=j/20;
        const trail=f*f*(walk*(6+2*sin(phase*TAU*2-j*.15))+capeWidth*(11+3*sin(a*5-j*.1)));
        const start=13-Math.floor(j*.35)-trail;
        const end=35+Math.floor(j*.35)-trail*.5+capeWidth*5*f;
        const y=39+dy+j;
        px(start,y,end-start,1,ink);
        for(let k=1;k<=4;k++){
          const band=mix(start,end,k/5)+2*sin(j*.1+a*3)*capeWidth;
          px(band-2,y,3,1,deep);px(band,y,1,1,slate);
        }
        if(j>2 && j<18)px(start+1,y,1,1,slate);
      }
    }
    function strap(){
      for(let j=0;j<14;j++){
        const x=29-j;
        px(x-2,39+j,6,1,ink);px(x-1,39+j,4,1,leather);
        if(j%4<2){px(x-1,39+j,4,1,j%4?steel:silver);px(x,39+j,1,1,white)}
      }
    }
    function torso(){
      if(sam||general){guestCoat();return;}
      origin(dx,dy);
      if(bot){
        rows(38,ink,[18,3],[17,5],[16,5],[15,4],[14,2]);
        rows(39,navy,[19,3],[18,5],[17,5],[16,3],[15,1]);
        px(18,42,3,11,cobalt);
        rows(41,white,[19,2],[20,1],[21,1],[22,1],[23,1]);
        for(const side of [-1,1]){
          px(23+side*5,42,3,13,crimson);
          line(23+side*4,43,23,48,crimson,2);
        }
        px(23,50,3,3,gold);px(23,50,1,1,white);
        origin();
        return;
      }
      px(14,40,20,14,ink);px(16,41,16,12,main);px(17,41,3,10,light);
      px(21,42,2,9,light);px(16,51,16,3,deep);panel(21,51,6,4,steel,silver);
      if(vader){
        sym(12,41,6,2,silver);sym(15,43,3,2,steel);
        panel(19,43,10,8,slate,silver);
        px(20,45,2,2,red);px(23,45,2,2,"#5ccfff");px(26,45,2,2,white);
        for(const x of [20,23,26])px(x,48,2,2,x===26?red:silver);
        sym(17,52,2,2,p.asleep?steel:"#8cff9b");
        if(!settled && !p.asleep && t%3>2.65)px(23,45,2,2,white);
      }else if(knight){
        sym(12,41,5,3,silver);sym(14,43,3,2,steel);
        panel(18,42,12,7,main,silver);px(20,43,8,1,white);
        px(21,45,6,8,knightRed);px(22,45,2,7,knightRedLit);
        px(20,52,8,2,ink);px(22,52,4,2,bronze);
      }else if(plague){
        px(12,41,24,14,ink);px(13,42,22,12,"#18151d");
        px(14,42,3,11,"#2f2938");px(31,42,3,11,"#2f2938");
        px(16,42,16,3,"#362f40");
        // Bandolier with glowing blight/rot vials
        line(16,43,32,52,leather,2);
        px(19,45,2,3,blightLit);px(24,48,2,3,rot);px(28,50,2,3,blight);
        px(22,51,4,3,bronze);
      }else if(bandit){
        // Studded dark leather brigandine vest, crimson collar scarf & thief strap
        px(14,40,20,14,ink);px(15,41,18,12,"#3b2418");
        px(16,41,4,10,"#543624");px(29,41,3,10,"#291911");
        sym(12,41,5,3,"#291911");sym(14,42,1,1,bronze);
        px(17,40,14,3,"#5c1c22");px(19,40,10,1,"#7d2932");
        line(16,42,31,52,leather,2);px(23,46,2,2,bronze);
        px(15,51,18,3,"#21140d");panel(21,50,6,4,"#2a1a12",bronze);
      }else if(patient){
        // Tattered olive peasant tunic, cloth patches, rope belt & coin pouch
        px(15,40,18,14,ink);px(16,41,16,12,"#464c3f");
        px(17,41,4,10,"#5f6656");px(26,43,5,4,"#32362d");px(18,48,4,3,"#32362d");
        px(15,51,18,2,"#8a795d");px(23,51,3,3,"#8a795d");
        if(act!=="is-patient-panic"){
          panel(28,50,6,6,"#6b4c32","#9e825a");px(30,52,2,2,"#ffd269");
        }
      }else if(chewie){
        for(const x of [16,20,24,28,31])line(x,42,x-1,51,warm);
        strap();
      }else if(scholar){
        for(let i=0;i<9;i++)px(20+Math.floor(i/2),42+i,8-2*Math.floor(i/2),1,white);
        sym(20,44,3,2,rust);px(23,44,2,2,red);px(29,47,2,2,gold);
      }else{
        sym(17,43,6,5,main);sym(17,43,6,1,light);
        if(!green)strap();
        else {px(17,47,4,1,red);px(27,46,2,2,gold);px(16,52,15,2,leather);}
      }
      origin();
    }

function universityBot(){
      // UGE's ceramic shell, teal earpieces, glass visor and academic colours.
      const rim="#0f273b",shell="#d4e0f2",glass="#091a2c";
      const cap=act==="is-uge-captoss"?sin(PI*clamp(a/2.2)):0;
      const bend=round(p.spring-2*walk+(settled?0:.65*pulse));
      const wire=[[12,19],[8,15],[7,10],[9,6],[12+bend,5],[14+bend,8]];
      for(const [w,col] of [[3,rim],[1,silver]]){
        for(let i=1;i<wire.length;i++)stroke(...wire[i-1],...wire[i],col,w);
      }
      panel(12+bend,6,5,5,teal,ice,rim);
      sym(6,23,5,11,rim);sym(7,24,3,9,navy);sym(8,26,2,4,ice);
      rows(15,rim,[15,1],[12,1],[10,2],[9,2],[8,16],[9,2],[11,2],[14,2]);
      rows(16,navy,[15,1],[12,1],[11,2],[10,2],[9,13],[10,3],[12,2],[14,1]);
      rows(17,shell,[14,1],[12,2],[11,2],[10,14],[11,2],[13,2],[15,1]);
      rows(18,white,[14,2],[12,2],[11,11],[12,3],[14,2]);
      rows(21,rim,[15,1],[13,2],[12,10],[14,2],[16,1]);
      rows(22,glass,[15,2],[13,8],[15,2],[17,1]);
      px(15,23,17,1,"#1d4063");line(17,24,14,28,"#274662",2);
      for(const side of [-1,1]){
        const x=24+side*5;
        if(p.asleep) {px(x-2,30,4,1,"#8199ac");continue;}
        if(p.hit||p.dizzy) {
          line(x-2,27,x+1,30,ice);line(x-2,30,x+1,27,ice);continue;
        }
        if(p.blink) {px(x-2,29,5,1,ice);continue;}
        if(p.angry||p.attack){
          line(x-side*2,29,x+side*2,26,"#ff637c",2);continue;
        }
        if(p.wave||p.pet||act.startsWith("is-uge-")){
          px(x-2,27,4,2,ice);px(x-3,29,2,2,ice);px(x+1,29,2,2,ice);
        }else{
          px(x-3,26,6,5,"#105d78");px(x-2,25,4,7,"#105d78");
          px(x-2,27,4,4,ice);px(x-1,26,2,6,ice);px(x-1,27,2,2,white);
        }
      }
      px(22,33,4,1,teal);
      sym(13,36,3,1,"#acc4e7");
      const capY=round(-cap*21);
      const capX=round(cap*(4+4*cos(a*3)));
      origin(hx+capX,hy+capY);
      panel(14,12,21,9,navy,cobalt,rim);
      for(let j=0;j<=11;j++){
        const w=2+min(j,11-j)*3;
        px(24-w,6+j,w*2,1,rim);
        if(w>2)px(26-w,6+j,w*2-4,1,j<10?cobalt:navy);
      }
      line(11,11,22,7,"#5860ef");
      line(24,11,38,13,crimson,2);
      line(38,13,38+bend,20,crimson,2);
      px(37+bend,20,4,4,crimson);px(38+bend,20,1,3,"#ff8b89");
      px(23,10,3,3,gold);px(23,10,1,1,white);
    }
    function topHat(){
      origin(hx-3*hatTip,hy-8*hatTip);
      panel(12,4,24,15,deep,steel);px(14,6,5,10,slate);px(15,6,2,5,steel);
      px(13,14,22,3,rust);px(13,14,22,1,gold);panel(6,17,36,4,slate,silver);
      if(hatTip>.15){
        stroke(8,20,lx-hx+3*hatTip,ly-hy+8*hatTip,ink,5);
        stroke(8,20,lx-hx+3*hatTip,ly-hy+8*hatTip,slate,3);
        panel(5,18,6,5,skin,lit);
      }
    }
    function walkingStick(flipHook=1){
      const x=cane.x, y=cane.y, gx=cane.gripX,gy=cane.gripY;
      stroke(gx,gy+1,x,y-1,ink,4);stroke(gx,gy+1,x,y-1,"#b86c2e",2);
      stroke(gx,gy+3,x,y-1,"#e7a650");
      panel(gx-(flipHook>0?4:6),gy-1,10,5,"#b86c2e",gold);
      const hx0=flipHook>0?gx+3:gx-6;
      px(hx0,gy+2,3,4,ink);px(hx0+1,gy+2,1,3,gold);
      px(x-2,y-2,4,3,ink);px(x-1,y-2,3,2,gold);
    }
    function groundCane(){
      const y=61;
      stroke(8,y,29,y,ink,4);stroke(8,y,29,y,"#b86c2e",2);
      stroke(9,y-1,28,y-1,"#e7a650",1);
      panel(3,y-3,7,5,"#b86c2e",gold);
      px(2,y-2,3,4,ink);px(3,y-1,1,2,gold);
      px(28,y-1,3,3,ink);px(29,y,2,1,gold);
    }
    function dragCane(){
      const tx=rx+11,ty=ry+15;
      stroke(rx,ry,tx,ty,ink,4);stroke(rx,ry,tx,ty,"#b86c2e",2);
      stroke(rx+1,ry+2,tx,ty,"#e7a650",1);
      panel(rx-4,ry-2,9,5,"#b86c2e",gold);
      px(tx-1,ty-1,3,3,ink);px(tx,ty,2,2,gold);
      panel(rx-3,ry-2,6,5,skin,lit);
    }
    function caneStrike(){
      const txGoal=p.aim?clamp((p.aim.x-24)/24,-1,1.6)*20+38:56;
      const tyGoal=p.aim?max(14,min(56,p.aim.y)):38;
      const baseAng=Math.atan2(tyGoal-ry,max(6,txGoal-rx));
      const sw=sin(a*TAU/.54);
      const ang=baseAng-0.25+sw*0.92;
      const len=25;
      const tipX=rx+cos(ang)*len, tipY=ry+sin(ang)*len;
      const buttX=rx-cos(ang)*5, buttY=ry-sin(ang)*5;
      if(!p.reduced&&sw>.25){
        const prevAng=ang-0.55;
        const p1x=rx+cos(prevAng)*len,p1y=ry+sin(prevAng)*len;
        line(p1x,p1y,tipX,tipY,gold,2);
        line(rx+cos(prevAng)*(len*.82),ry+sin(prevAng)*(len*.82),rx+cos(ang)*(len*.82),ry+sin(ang)*(len*.82),white,1);
      }
      stroke(buttX,buttY,tipX,tipY,ink,5);
      stroke(buttX,buttY,tipX,tipY,"#b86c2e",3);
      stroke(rx,ry,tipX,tipY,"#e7a650",1);
      px(tipX-1,tipY-1,3,3,ink);px(tipX,tipY,2,2,gold);
      panel(buttX-3,buttY-2,7,5,"#b86c2e",gold);
      panel(rx-3,ry-2,6,5,skin,lit);
      if(!p.reduced&&sw>.68)sparkFan(tipX,tipY,gold,.34);
    }

    function dome(base,light,shine){
      rows(10,ink,[18,1],[15,1],[13,2],[11,2],[9,4],[8,17],[10,2],[14,2],[18,2]);
      rows(11,base,[18,1],[15,1],[13,2],[11,2],[10,4],[9,15],[11,2],[14,2],[19,2]);
      rows(12,light,[18,1],[15,2],[13,2],[11,4],[10,3]);
      px(27,14,5,2,base);px(31,16,4,3,base);px(34,18,3,6,base);
      px(16,14,7,2,shine);px(14,16,4,2,shine);px(13,18,2,4,shine);
      px(16,15,3,1,white);px(19,14,2,1,white);
    }
    // Unselectable calendar visitors share the same scale and joint grid.
    function visitorHead(){
      const full=p.aspect===2, angled=p.aspect===1;
      const front=full?38:angled?37:35;
      const cheek=full?25:angled?17:11;
      const ivory="#f8f2e4", pale="#cfdae9", blue="#24489a", ribbon="#c52d42";
      const tan=general?"#ab6a43":skin, blush=general?"#d69261":"#ffd197";
      const hairColor=general?"#403338":ivory;
      // Rounded cheeks, swept temples and ears.
      origin(hx,hy);
      rows(17,ink,[14,2],[11,3],[9,9],[10,4],[12,3],[15,2],[19,2]);
      rows(18,tan,[14,2],[11,3],[10,8],[11,4],[13,3],[16,2],[19,1]);
      px(cheek,21,front-cheek,13,blush);
      px(cheek+2,33,front-cheek-3,4,blush);
      if(full||angled){
        panel(front-1,29,5,5,tan,blush);
        px(14,32,8,4,tan);
      }
      const ear=full?20:angled?14:10;
      px(10,20,ear-6,9,hairColor);
      px(11,26,ear-8,6,general?"#79503a":pale);
      panel(ear-2,28,5,7,tan,blush);
      if(!full&&!angled){
        px(34,20,4,9,hairColor);
        panel(35,28,5,7,tan,blush);
      }
      if(sam){
        for(const x of (p.aspect?[ear-4,ear,ear+3]:[9,12,34,37])){
          px(x,21,3,7,ivory);px(x-1,26,2,5,pale);
          px(x-2,30,4,3,ivory);px(x-1,33,4,3,pale);
        }
        px(14,20,20,2,ivory);
      }else{
        px(ear+1,22,3,6,hairColor);
        if(!p.aspect)px(34,22,2,6,hairColor);
      }
      const eyes=full?[[30,7]]:angled?[[20,7],[32,5]]:[[14,7],[27,7]];
      for(const [x,w] of eyes){
        const d=full||x<24?1:-1;
        if(p.blink||p.dropped){
          line(x,29,x+w-1,29,deep,1);
          px(x+1,28,2,1,deep);
        }else{
          panel(x,25,w,7,ink,ink);
          const pupil=x+(p.aspect?w-4:2);
          px(pupil,27,3,4,p.raised?white:sam?"#4279b6":leather);
          px(pupil+1,27,2,2,white);
          if(p.raised)px(pupil+1,28,2,2,ink);
        }
        const lift=p.raised?-2:0;
        line(x,23-d+lift,x+w-2,23+d+lift,sam?white:hairColor,2);
        px(x+1,32,w-2,1,tan);
      }
      const center=full?36:angled?30:24;
      px(center-1,30,3,4,tan);
      px(center-2,32,4,1,blush);
      if(sam){
        // Narrow, pointed goatee, separated from the white sideburns.
        px(center-5,35,9,2,leather);
        px(center-4,37,8,3,ivory);
        px(center-3,40,6,2,pale);
        px(center-2,42,4,2,ivory);px(center-1,44,2,1,white);
        px(center-3,38,2,2,white);px(center+2,39,1,2,silver);
        px(center-4,34,7,1,tan);
        const shift=full?1:0;
        // A broad striped cylinder with a four-star blue ribbon.
        panel(11+shift,2,26,18,white,pale);
        for(let i=0;i<4;i++){
          const x=12+shift+i*6;
          px(x,3,3,11,ribbon);px(x,3,1,10,i===0?"#982535":"#fa5c60");
        }
        px(12+shift,4,1,10,deep);px(34+shift,4,1,10,silver);
        px(12+shift,13,24,7,blue);px(12+shift,13,24,1,"#517ed2");
        for(let j=0;j<4;j++){
          stamp(12+shift+j*6,14,["00100","11111","01110","01010"],{1:white});
        }
        panel(6+shift,19,36,4,blue,white);
        px(10+shift,20,28,1,white);px(32+shift,20,5,1,silver);
      }else{
        if(p.raised){
          panel(center-3,34,6,6,deep,white);px(center-1,38,2,1,red);
        }else if(p.dropped){
          panel(center-3,35,6,4,deep,steel);
        }else{
          px(center-4,35,7,1,leather);px(center+2,36,2,1,leather);
        }
        // Closed service cap, silver code disk, dark projecting visor.
        rows(9,ink,[14,1],[11,1],[10,2],[9,8],[10,2]);
        rows(10,main,[14,1],[11,2],[10,8],[11,1]);
        px(13,11,18,1,light);px(11,13,4,5,"#828b9b");
        px(10,18,28,3,"#515865");px(10,17,28,1,"#414856");
        px(34,12,2,5,"#4f5867");
        const badge=full?34:angled?30:24;
        stamp(badge-2,13,[".aaa.","abwba","acsca","abcca",".aaa."],
          {a:"#333b48",b:"#ced6df",w:white,s:steel,c:"#97a4b8"});
        const brim=full?24:angled?16:11;
        panel(brim,20,(p.aspect?44:37)-brim,4,"#151924","#434d60");
        px(brim+3,21,5,1,silver);
        if(p.dropped&&a>.27&&a<.83){
          const f=fract((a-.27)/.28);
          for(let j=0;j<3;j++)px(38+f*7+j,36+j*3,3,1,pale);
        }
      }
      origin();
    }
    function guestCoat(){
      origin(dx,dy);
      const profile=p.aspect===2;
      const l=p.aspect?16:14,r=p.aspect?32:34;
      const center=profile?29:p.aspect?27:24;
      panel(l,39,r-l,16,main,light);
      px(l+1,43,3,9,sam?"#132762":"#48505d");
      if(sam){
        px(l-1,53,4,4,main);px(l+1,54,1,3,light);
        px(center-3,41,6,11,white);
        px(center-4,44,3,3,crimson);px(center+1,44,3,3,crimson);px(center-1,45,2,2,red);
        line(center-5,42,center-2,51,light);
        px(center-5,48,2,2,gold);px(center-5,52,2,2,gold);
        px(center+2,49,1,2,deep);
      }else{
        px(center-5,40,9,4,"#363d49");px(center-4,41,7,2,main);
        px(center-1,42,1,8,"#48515f");px(center-2,43,1,7,light);
        px(l+1,44,1,6,"#868fa1");
        const rank=profile?r-5:r-9;
        px(rank,44,9,6,"#29313e");px(rank+1,45,7,4,silver);
        for(let j=0;j<3;j++){
          px(rank+1+j*2,45,2,2,j===2?"#ef4440":"#d62838");
          px(rank+1+j*2,47,2,2,j===2?"#48acff":"#2387ee");
        }
        px(rank+3,45,1,4,"#7b8390");px(rank+5,45,1,4,"#7b8390");
        // The belt wraps around the entire waist and stays below both arms.
        px(l-1,50,r-l+2,5,"#070a12");px(l,51,r-l,1,"#222633");
        px(l+1,55,r-l-2,1,"#555e6f");
        const buckle=profile?r-3:center-3;
        px(buckle,50,6,5,"#202532");
        px(buckle+1,50,5,4,"#b7c1d0");px(buckle+1,50,5,1,white);
        px(buckle+2,51,2,2,"#697888");px(buckle+2,51,1,1,white);
      }
      origin();
    }
    function pointFinger(){
      const f=p.point;
      if(f<.05)return;
      const tip=rx+10*f;
      panel(rx-4,ry-3,9,8,skin,lit);
      stroke(rx+2,ry-2,tip,ry-2,ink,5);
      stroke(rx+2,ry-2,tip,ry-2,skin,3);
      px(tip-1,ry-3,2,1,lit);px(rx-2,ry-4,4,2,lit);
      px(rx+1,ry+1,3,1,leather);px(rx+2,ry+3,2,1,leather);
      if(f>.8){
        const burst=2+2*sin(5.61*a);
        for(const j of [-1,0,1]){
          line(tip+4,ry-2+j*3,tip+7+burst,ry-2+j*6,j?gold:white);
        }
      }
    }
    function head(){
      if(sam||general){visitorHead();return;}
      origin(hx,hy);
      if(vader){
        dome(deep,slate,steel);
        for(let j=0;j<15;j++){
          const x=8-Math.floor(j/3);
          sym(x,24+j,8,1,ink);sym(x+1,24+j,4,1,slate);sym(x+1,24+j,1,1,steel);
        }
        sym(4,38,10,2,ink);sym(6,38,6,1,steel);
        px(22,11,4,11,ink);px(23,11,2,10,steel);px(23,12,1,4,silver);
        rows(21,ink,[15,1],[12,2],[10,10],[13,4],[16,3],[20,3]);
        sym(12,22,9,1,steel);sym(10,24,3,2,slate);
        sym(12,25,7,4,deep);sym(14,26,6,2,"#582937");sym(14,26,4,1,"#e68172");
        sym(13,29,6,1,steel);sym(17,30,4,2,slate);
        line(11,31,16,36,steel);line(36,31,31,36,steel);
        sym(20,24,2,5,slate);sym(21,29,2,3,silver);
        for(let j=0;j<8;j++){
          const a=22-Math.floor(j*.8);sym(a,31+j,2,1,steel);
          if(j>2)for(let k=a+2;k<24;k+=2)sym(k,31+j,1,1,slate);
        }
        px(17,38,14,1,steel);sym(15,37,2,2,silver);px(23,40,2,1,white);
        if(p.asleep) sym(13,25,7,4,deep);
        if(p.attack||p.angry||act.includes("deflect"))sym(14,26,4,2,red);
        if(shine>0&&shine<1)px(14+round(shine*18),19,2,2,silver);
      }else if(chewie){
        rows(9,ink,[21,1],[17,1],[14,2],[11,3],[9,5],[8,12],[7,5],[9,4],[12,3],[17,3]);
        rows(10,leather,[20,1],[17,1],[14,2],[12,2],[10,6],[9,12],[8,4],[10,3],[13,3],[18,3]);
        for(let j=0;j<5;j++)for(let i=0;i<8;i++){
          const x=10+i*4+(j%2)+round((j/4)*walk*kick*1.35),y=15+j*6+((i*7+j)%3);
          if((i===0||i===7)&&(j===0||j===4))continue;
          const d=i>3?1:-1;
          line(x,y,x+d*2,y+5,(i+j)%3?fur:warm,2);
          line(x,y,x+d,y+3,(i*2+j)%3?warm:tip);
        }
        for(let i=0;i<5;i++){
          const x=16+i*4,y=10+Math.abs(i-2);
          line(x+1,y,x-2,y+8,fur,2);line(x+1,y+1,x,y+4,tip);
        }
        sym(12,24,9,7,leather);sym(14,25,6,5,ink);sym(15,24,4,7,ink);
        sym(15,25,2,2,white);sym(17,29,2,1,gold);
        line(12,23,20,21,tip,2);line(34,23,26,21,tip,2);
        rows(28,warm,[21,2],[19,2],[17,6],[19,3],[21,3]);
        rows(29,ink,[21,1],[20,2],[22,2]);px(21,30,4,1,steel);
        px(17,35,14,3,shade);px(19,34,10,4,ink);sym(19,34,2,2,white);sym(21,37,2,1,white);
        px(22,36,4,1,"#da8167");sym(15,31,2,5,tip);
        for(let i=0;i<5;i++)line(18+i*3,39,17+i*3,43+i%2,tip);
        if(p.blink||p.pet){
          sym(13,24,7,7,fur);sym(14,27,5,2,ink);
          sym(13,p.pet?29:26,2,1,ink);sym(18,p.pet?29:26,2,1,ink);
        }
        if(act==="is-chewie-roar"||act==="is-drag-struggle"){
          panel(17,33,14,7+round(2*swing),ink,shade);
          sym(19,34,2,3,white);px(21,38+2*swing,6,2,red);
        }
      }else if(scholar){
        rows(17,ink,[11,3],[9,6],[8,7],[10,4],[13,3],[17,3],[20,2]);
        rows(18,skin,[12,3],[10,6],[9,5],[11,4],[14,3],[18,3]);
        px(13,20,21,14,lit);sym(10,21,3,8,hair);sym(12,30,2,5,beard);
        sym(13,23,8,2,beard);sym(14,23,5,1,white);
        for(const x of [12,26]){
          panel(x,25,10,8,lit,beard);px(x+3,27,4,4,deep);px(x+4,27,1,1,white);
          px(x+1,26,2,1,white);
        }
        px(22,27,4,1,ink);px(23,30,3,3,skin);
        rows(35,beard,[14,2],[16,3],[19,2],[21,2]);
        rows(37,hair,[17,2],[19,2],[22,2]);
        px(21,35,6,2,leather);sym(18,33,6,2,white);sym(16,35,5,2,hair);
        if(p.blink||p.pet){
          sym(14,27,6,4,lit);sym(15,29,4,1,ink);
        }
        if(p.angry||p.attack){line(13,22,20,24,leather,2);line(33,22,26,24,leather,2);}
        topHat();
      }else if(bot){
        universityBot();
      }else if(knight){
        const waveP=settled?0:sin(t*4.2);
        // Flowing crimson crest plume
        for(let i=0;i<11;i++){
          const f=i/10;
          const px0=22-i*1.6;
          const py0=8+f*f*5+waveP*f*2.6+sin(t*3-i*.45)*f*1.8;
          px(px0,py0,3,2,ink);px(px0,py0,2,1,i<4?knightRedLit:knightRed);
        }
        // Tall pointed bascinet helm & gorget
        rows(10,ink,[22,1],[19,1],[16,2],[14,2],[13,12],[14,5],[16,4],[18,3]);
        rows(11,main,[22,1],[19,1],[17,2],[15,2],[14,10],[15,5],[17,3]);
        px(16,13,3,10,silver);px(17,12,2,4,white);
        px(22,11,3,17,steel);px(23,11,1,15,silver);
        // Dark visor recess & glowing crimson eye slit
        px(16,22,16,6,ink);px(18,24,12,2,deep);
        const eyeCol=(p.aura>.1||p.attack||p.angry)?knightRedGlow:p.asleep?slate:knightRedLit;
        if(!p.asleep){px(18,24,5,1,eyeCol);px(25,24,5,1,eyeCol);if(p.aura>.3||p.pain>.2){px(19,24,3,1,white);px(26,24,3,1,white);}}
        // Cheekplates & crimson gorget drape
        px(15,28,18,5,steel);px(17,29,14,3,main);px(16,33,16,3,knightRed);
        for(let k=0;k<4;k++)px(18+k*4,27,1,4,ink);
        px(17,37,14,2,bronze);
      }else if(plague){
        // Dark wide-brimmed hat with bronze band
        panel(12,6,24,11,"#18151d","#3b3446");
        px(12,13,24,2,bronze);px(22,13,4,2,gold);
        panel(5,15,38,4,"#121018","#383142");
        // Dark hood around mask
        rows(19,ink,[13,2],[11,13],[13,4],[16,3]);
        rows(20,"#1c1922",[14,2],[12,11],[14,3]);
        // Ivory crow-beak mask (front)
        px(20,27,8,6,bone);px(21,33,6,5,bone);px(22,38,4,4,boneShade);px(23,42,2,2,ink);
        line(20,27,22,42,ink);line(27,27,25,42,ink);
        px(23,28,2,10,white);
        // Glowing goggle lenses
        const lens=p.asleep?slate:(act==="is-plague-blight"||act==="is-plague-duel-cast"||act==="is-plague-duel-win"||act==="is-plague-patient"||p.attack)?blightLit:rot;
        for(const x of [15,27]){
          panel(x,22,7,6,bronze,gold);
          px(x+1,23,5,4,ink);px(x+2,24,3,2,lens);if(!p.asleep)px(x+2,24,1,1,white);
        }
      }else if(bandit){
        if(headless){
          // Ragged torn crimson collar & neck stump with rising ash sparks
          px(16,37,16,3,ink);px(17,37,14,2,"#5c1c22");px(20,38,8,2,"#2b090e");
          for(let i=0;i<3;i++)px(19+i*4+sin(a*9+i)*2,35-fract(a*2.2+i*.33)*8,2,2,i%2?"#3a3538":knightRedLit);
          origin();return;
        }
        // Full adult-size pointed dark leather hood & crimson bandit bandana mask
        rows(9,ink,[20,1],[16,1],[13,2],[11,3],[10,16],[12,4],[15,3]);
        rows(10,"#1d1719",[20,1],[17,1],[14,2],[12,3],[11,14],[13,3],[16,2]);
        rows(11,"#34282b",[20,1],[17,1],[14,2],[12,4],[11,6]);
        px(14,13,6,2,"#4a3a3e");px(16,12,4,1,"#665055");
        // Inner face opening + pale weathered brow + fierce angled eyes
        px(15,20,18,15,ink);px(16,22,16,6,"#d6b194");
        const lungeEye=act==="is-bandit-lunge"||act==="is-bandit-duel";
        line(17,23,22,24,ink,1);line(30,23,25,24,ink,1);
        px(18,24,4,2,lungeEye?knightRedGlow:ink);px(26,24,4,2,lungeEye?knightRedGlow:ink);
        px(19,24,1,1,white);px(27,24,1,1,white);
        // Signature muted oxblood-crimson bandana mask
        px(15,28,18,8,ink);px(16,28,16,6,"#5c1c22");
        px(16,28,16,2,"#7d2932");px(16,32,16,2,"#2b090e");
        px(20,30,8,1,"#7d2932");
      }else if(patient){
        // Full adult-size sick medieval pilgrim head (disheveled hair/cap, pale face, cough/panic expressions)
        const panic=act==="is-patient-panic",cough=act==="is-patient-cough";
        rows(10,ink,[19,1],[15,2],[12,3],[11,18],[13,4],[16,3]);
        rows(11,"#2f241d",[19,1],[16,2],[13,3],[12,15],[14,3]);
        rows(12,"#4b3a2f",[19,1],[16,2],[13,3],[12,6]);
        px(13,19,22,17,ink);px(14,19,20,16,"#c6cfba");
        px(14,20,20,3,"#2f241d");px(16,22,4,2,"#4b3a2f");px(25,22,6,2,"#2f241d");
        px(14,31,4,4,"#a4b098");px(30,31,4,4,"#a4b098");
        if(panic){
          // Terrified wide-open white eyes + screaming O-mouth
          px(16,24,4,5,white);px(28,24,4,5,white);
          px(17,26,2,2,ink);px(29,26,2,2,ink);
          panel(21,30,6,5,ink,"#6e2c26");
        }else{
          // Heavy-lidded sick eyes with dark bags underneath
          for(const ex of [16,27]){
            px(ex,25,5,2,ink);px(ex+1,25,2,1,"#e0e7d6");px(ex,27,5,1,"#5c6252");
          }
          if(cough){px(21,31,6,3,ink);px(22,32,4,2,rot);}
          else px(21,32,6,1,"#5c6252");
        }
        // Frayed wool neck wrap
        px(15,36,18,3,ink);px(16,36,16,2,"#363b31");
      }else{
        dome(main,light,green?"#b3bb79":white);
        sym(7,22,4,13,ink);sym(8,23,2,11,green?gold:steel);
        const frame=green?rust:slate;
        px(10,22,28,8,frame);px(19,27,10,14,frame);
        sym(10,23,12,2,green?red:white);sym(19,29,2,10,green?red:silver);
        px(11,25,26,4,ink);px(20,26,8,5,ink);px(21,29,6,13,ink);
        px(13,25,11,1,"#344156");px(23,27,1,12,deep);
        for(let j=0;j<8;j++){
          sym(11+j,30+j,2,1,ink);
          sym(11+j,31+j,1,1,light);
        }
        sym(13,36,3,1,light);sym(16,38,2,1,light);
        if(green){
          panel(36,21,5,13,leather,gold);px(38,7,3,17,ink);px(39,8,1,15,silver);
          panel(32,5,10,6,slate,silver);px(33,8,2,1,red);
          panel(27,15,5,4,slate,steel);
          for(let i=0;i<4;i++)px(12+i*2,19,1,3,gold);
        }else{
          px(20,12,2,10,white);px(22,13,1,9,steel);px(32,19,2,3,white);
        }
        if(!p.asleep&&shine>0&&shine<1) {
          line(12+shine*21,27,14+shine*21,25,green?"#928767":"#749eb4",2);
        }
        if(green && act==="is-boba-target") {
          px(37,6,3,17,main);stroke(38,22,33,26,ink,3);panel(26,23,9,6,deep,steel);
          px(27,25,5,2,red);
        }
      }
      origin();
    }
    function child(){
      // The cradle follows the torso with its own offset. It stays visible
      // behind the off hand when the weapon arm is extended.
      const combat=quick||p.duel||/rifle|birds|darksaber/.test(act);
      const force=act==="is-mando-grogu"||act==="is-drag-struggle";
      const frog=act==="is-mando-frog";
      const hover=settled?0:1.55*sin(t*3.1)+walk*cos(phase*TAU-.75);
      const side=p.childSide??(p.aspect||combat||p.study||p.wave?-1:1);
      const cover=p.blade?.solo?p.blade.cover:0;
      const retreat=p.blade?.solo?13*p.blade.ready+7*cover:0;
      const gx=dx+((14+walk*8+(force||frog?7:0)+retreat)*side-14);
      const gy=hover+(dy*.45)-(force?5+3*sin(a*4):0)-(frog?4:0)+cover*8;
      origin(gx,gy);
        // Grogu in a small floating cradle.
        const leaf="#85b778";
        panel(29,43,16,14,leather,sand);
        panel(31,39,12,10,leaf,"#c6df92");
        for(let i=0;i<6;i++) {
          px(26+i,39+Math.floor(i/2),1,i+1,ink);
          px(47-i,39+Math.floor(i/2),1,i+1,ink);
          px(26+i,39+Math.floor(i/2),1,Math.max(i,1),leaf);
          px(47-i,39+Math.floor(i/2),1,Math.max(i,1),leaf);
        }
        px(33,43,3,3,ink);px(38,43,3,3,ink);px(33,43,1,1,white);px(38,43,1,1,white);
        px(31,48,12,3,"#f1cd91");panel(28,51,18,5,steel,silver);panel(31,55,12,4,slate,steel);
        px(36,53,2,1,gold);
        if(p.asleep||(!settled&&(t%3.8>3.64||cover>.85||p.blade?.solo&&p.blade.contact))){
          px(33,43,8,3,leaf);px(33,44,3,1,ink);px(38,44,3,1,ink);
        }
        if(force){
          for(let j=0;j<3;j++)sparkle(48+j*3,40+sin(a*5+j)*5,ice,1);
          px(44,46,3,3,leaf);
        }
        if(frog){
          const u=clamp(a/2.1);
          const fx=round(53-14*ease(u)),fy=round(48-11*sin(PI*u));
          panel(fx,fy,7,5,"#79aa3b","#cbf268");
          px(fx+1,fy-1,2,2,ink);px(fx+5,fy-1,2,2,ink);
          if(u>.6)line(37,46,fx+1,fy+2,"#f39193");
        }
      origin();
    }
// Dedicated three-quarter and right-profile drawing. Local x increases 
    // toward the nose. The painter reverses pixel addresses for left travel.
    function sideHead(view=p.aspect){
      if(sam||general){visitorHead();return;}
      const full=view===2;
      origin(hx,hy);
      // An asymmetric stepped silhouette, inclusive left and right edges.
      function contour(y,color,...runs){
        for(const [l,r,h] of runs){px(l,y,r-l+1,h,color);y+=h;}
      }
      function domeSide(base,mid,glint){
        contour(10,ink,[18,27,1],[15,30,1],[13,32,2],[11,34,2],[10,36,3],[8,37,4],
          [8,38,10],[9,37,4],[12,35,3],[16,33,2]);
        contour(11,base,[18,27,1],[15,30,1],[13,32,2],[11,34,2],[10,35,3],
          [9,36,4],[9,37,9],[10,36,3],[13,34,3],[17,32,2]);
        contour(12,mid,[18,27,1],[15,30,2],[13,32,2],[11,34,2],[10,31,3]);
        px(14,15,8,2,glint);px(12,17,5,2,glint);px(11,19,3,3,glint);
        px(16,14,5,1,white);px(14,16,2,1,white);
        px(30,15,3,2,base);px(33,17,2,3,base);
      }
      if(vader){
        domeSide(deep,slate,steel);
        // Flaring neck guard behind the masked face, heavy dome and ridge.
        const temple=full?25:17, brow=full?35:30;
        for(let j=0;j<18;j++){
          const l=9-Math.floor(j*.35),r=temple+Math.floor(j*.16);
          px(l-1,21+j,r-l+1,1,ink);px(l,21+j,r-l-1,1,deep);
          px(l,21+j,2,1,steel);px(l+2,21+j,3,1,slate);
          px(r-3,21+j,1,1,slate);
        }
        px(3,38,temple-1,2,ink);px(5,38,temple-4,1,steel);
        line(brow-5,12,brow,18,ink,3);px(brow,19,3,6,ink);
        line(brow-5,12,brow,18,steel);px(brow,18,1,5,silver);
        contour(22,ink,[temple-2,38,5],[temple,39,4],[temple+1,41,3],
          [temple+2,42,4],[temple+3,40,2],[temple+5,37,2]);
        px(temple,23,brow-temple,1,steel);px(temple+1,24,brow-temple-2,1,slate);
        px(temple+2,26,brow-temple-3,3,"#582937");
        px(temple+3,26,brow-temple-5,1,"#e68172");
        px(temple+1,29,brow-temple-2,1,steel);
        if(!full){px(34,25,4,4,deep);px(34,26,4,2,"#582937");px(34,26,3,1,"#e68172");}
        line(temple,31,temple+5,36,steel);line(temple+4,30,brow+1,32,slate,2);
        px(brow,26,2,4,slate);line(brow+1,30,brow+4,33,silver);
        line(brow,32,brow-4,38,steel);line(brow,32,40,37,steel);
        for(let x=brow-1;x<40;x+=2)px(x,35,1,4,slate);
        px(brow-5,38,46-brow,1,steel);px(brow-7,37,2,2,silver);
        px(40,36,2,2,silver);px(brow,40,2,1,white);
      }else if(chewie){
        // Combed-back mane and a projecting muzzle, with individual tips.
        contour(9,ink,[20,26,1],[16,29,2],[13,32,2],[11,34,4],[9,36,7],[8,37,6],
          [6,39,8],[7,36,5],[10,31,3],[15,26,2]);
        contour(10,leather,[20,26,1],[16,29,2],[13,32,2],[11,34,4],[10,35,6],
          [9,36,6],[7,38,6],[8,35,5],[11,30,3],[16,25,2]);
        for(let j=0;j<5;j++)for(let i=0;i<7;i++){
          if((i===0||i===6)&&j===0)continue;
          const x=12+i*4+(j%2), y=14+j*6+(i+2*j)%3;
          const lean= j<3?2:round(3+kick*1.45*walk);
          line(x,y,x-lean,y+6,(i+j)%3?fur:warm,2);
          line(x,y+1,x-1,y+4,(2*i+j)%3?warm:tip);
        }
        for(let i=0;i<5;i++){
          const x=17+i*3;
          line(x+1,11+abs(i-2),x-2,18,fur,2);line(x,12+abs(i-2),x-1,16,tip);
        }
        const eye=(x,w)=>{
          px(x-1,23,w+2,9,leather);
          panel(x,24,w,7,ink,ink);
          px(x+w-4,25,3,2,white);px(x+2,29,1,1,tip);
          if(p.blink){px(x,24,w,7,fur);px(x,28,w,1,ink);}
          line(x-2,22,x+w-2,23,warm);px(x-1,32,w,1,tip);
        };
        eye(full?26:19,8);
        if(!full)eye(33,5);
        const nose=full?37:30;
        panel(nose-5,30,12,10,leather,fur);
        panel(nose-2,29,9,5,deep,steel);
        px(nose-3,34,9,3,ink);px(nose-4,37,9,2,sand);
        px(nose-3,35,2,2,white);px(nose+3,35,2,2,white);
        px(nose,36,3,1,red);px(nose+3,31,2,1,slate);
        line(nose-6,32,nose-8,39,sand,2);px(nose-2,39,4,2,warm);
      }else if(scholar){
        const glasses=full?28:20, nose=full?38:31;
        contour(17,ink,[13,33,2],[10,35,3],[9,37,11],[12,37,4],[16,36,3],[20,34,3],[24,32,2]);
        contour(18,skin,[13,33,2],[10,35,3],[10,36,10],[12,36,4],[16,35,3],[20,33,3],[24,31,1]);
        px(17,20,19,13,lit);
        // Hair, ear and the side arm of the spectacles.
        const ear=full?20:14;
        px(10,20,ear-8,13,hair);px(10,28,ear-8,6,beard);
        px(11,21,3,6,white);px(ear-2,21,5,4,white);
        panel(ear-3,27,6,7,skin,lit);px(ear-2,29,2,2,beard);
        line(ear,26,glasses,27,deep,2);
        px(glasses,23,9,2,hair);px(glasses+1,23,6,1,white);
        const lens=(x,w)=>{
          panel(x,25,w,8,lit,slate);px(x+1,26,w-2,1,white);
          if(p.blink)px(x+2,30,w-3,1,ink);
          else{px(x+w-5,27,4,4,ink);px(x+w-4,27,1,1,white);}
        };
        lens(glasses,10);
        if(!full){px(29,27,6,1,ink);lens(33,6);}
        panel(nose-1,30,5,5,skin,lit);
        if(!full)px(nose-2,30,3,4,lit);
        for(let i=0;i<8;i++){
          const start=ear+1+i, end=nose+1-Math.floor(i*.55);
          px(start,35+i,end-start+1,1,i<3?beard:hair);
          px(start,35+i,2,1,beard);
        }
        px(ear+1,32,3,5,hair);px(nose-7,34,9,2,white);
        px(nose-5,36,5,2,leather);px(nose-4,39,3,2,white);
        panel(12,4,24,15,deep,steel);px(14,6,5,10,slate);px(15,6,2,5,steel);
        px(13,14,22,3,rust);px(13,14,22,1,gold);panel(7,17,36,4,slate,silver);
        px(31,7,3,7,"#232433");
      }else if(bot){
        const rim="#0f273b",shell="#d4e0f2",glass="#091a2c";
        const bend=round(p.spring-2*walk+kick*.8);
        const wire=[[15,18],[8,15],[7,10],[9,6],[12+bend,5],[14+bend,8]];
        for(const [w,col] of [[3,rim],[1,silver]]){
          for(let i=1;i<wire.length;i++)stroke(...wire[i-1],...wire[i],col,w);
        }
        panel(12+bend,6,5,5,teal,ice,rim);
        panel(9,16,31,26,navy,white,rim);
        panel(10,17,29,24,shell,white,navy);
        px(13,20,24,18,white);px(14,38,20,2,shell);
        const ear=full?16:12,edge=full?25:18;
        panel(ear-5,23,10,13,navy,cobalt,rim);panel(ear-3,25,6,9,teal,white,rim);
        px(ear-1,27,2,4,ice);px(ear+5,23,1,13,silver);px(ear+6,30,1,5,steel);
        panel(edge,21,41-edge,16,glass,"#295972",rim);
        line(edge+4,23,edge+1,27,"#204868");
        for(const x of (full?[34]:[25,36])){
          if(p.blink){px(x-2,29,5,1,ice);continue;}
          px(x-3,26,6,5,"#105d78");px(x-2,25,4,7,"#105d78");
          px(x-2,27,4,4,ice);px(x-1,26,2,6,ice);px(x-1,27,2,2,white);
        }
        if(!full)px(30,33,4,1,teal);
        panel(15,12,21,9,navy,cobalt,rim);
        for(let j=0;j<=11;j++){
          const w=2+min(j,11-j)*3;
          px(25-w,6+j,w*2,1,rim);
          if(w>2)px(27-w,6+j,w*2-4,1,j<10?cobalt:navy);
        }
        line(12,11,23,7,"#5860ef");
        line(25,11,14,14,crimson,2);line(14,14,12+bend,21,crimson,2);
        px(11+bend,21,4,4,crimson);px(12+bend,21,1,3,"#ff8b89");
        px(24,10,3,3,gold);px(24,10,1,1,white);
      }else if(knight){
        const waveP=settled?0:sin(t*4.2+phase*TAU);
        const back=full?14:12,front=full?36:34;
        for(let i=0;i<12;i++){
          const f=i/11;
          px(21-i*1.7,8+f*f*6+waveP*f*2.5,3,2,ink);
          px(21-i*1.7,8+f*f*6+waveP*f*2.5,2,1,i<4?knightRedLit:knightRed);
        }
        contour(10,ink,[20,28,1],[17,31,1],[15,33,2],[13,35,3],[11,36,12],[12,35,5],[14,32,3]);
        contour(11,main,[20,28,1],[17,31,1],[15,33,2],[14,34,3],[12,35,10],[13,34,4]);
        px(16,13,6,2,silver);px(17,13,3,1,white);
        px(front-10,22,12,6,ink);
        const eyeCol=(p.aura>.1||p.attack||p.angry)?knightRedGlow:knightRedLit;
        px(front-7,24,6,1,eyeCol);
        if(p.aura>.3||p.pain>.2)px(front-5,24,3,1,white);
        px(back+2,28,front-back-2,5,steel);px(back+2,33,front-back-3,3,knightRed);
      }else if(plague){
        panel(12,6,24,11,"#18151d","#3b3446");px(12,13,24,2,bronze);
        panel(5,15,38,4,"#121018","#383142");
        contour(19,ink,[13,31,13],[14,29,6]);
        contour(20,"#1c1922",[14,30,11],[15,28,4]);
        // Protruding curved crow beak
        const bx=full?30:27;
        for(let j=0;j<12;j++){
          const w=max(2,6-Math.floor(j/2));
          px(bx+j*.8,26+j*.9,w+2,2,ink);
          px(bx+j*.8,26+j*.9,w,1,j<7?bone:boneShade);
        }
        px(bx+1,27,3,1,white);
        const lens=(act==="is-plague-blight"||act==="is-plague-duel-cast"||act==="is-plague-duel-win"||p.attack)?blightLit:rot;
        panel(full?25:21,22,7,6,bronze,gold);px((full?25:21)+1,23,5,4,ink);px((full?25:21)+2,24,3,2,lens);
      }else if(bandit){
        if(headless){
          px(15,37,17,3,ink);px(16,37,15,2,"#5c1c22");px(19,38,8,2,"#2b090e");
          for(let i=0;i<3;i++)px(18+i*4+sin(a*9+i)*2,35-fract(a*2.2+i*.33)*8,2,2,i%2?"#3a3538":knightRedLit);
          origin();return;
        }
        // Full adult-size profile pointed hood + trailing bandana knot + crimson mask
        contour(9,ink,[18,29,1],[15,32,1],[12,34,2],[10,36,3],[9,37,12],[11,36,6],[14,33,3]);
        contour(10,"#1d1719",[18,29,1],[15,32,1],[13,34,2],[11,35,3],[10,36,10],[12,35,5]);
        contour(11,"#34282b",[18,28,1],[15,31,1],[13,33,3],[11,26,4]);
        px(13,14,6,2,"#4a3a3e");
        // Trailing hood point / knot behind head
        px(7,19,5,3,ink);px(8,20,3,2,"#5c1c22");
        const front=full?35:32;
        px(front-11,22,12,6,"#d6b194");
        px(front-7,24,4,2,(act==="is-bandit-lunge"||act==="is-bandit-duel")?knightRedGlow:ink);px(front-6,24,1,1,white);
        line(front-9,22,front-3,24,ink,1);
        // Crimson bandit bandana across nose/chin
        px(front-12,27,14,9,ink);px(front-11,28,12,6,"#5c1c22");
        px(front-11,28,12,2,"#7d2932");px(front-10,32,10,2,"#2b090e");
      }else if(patient){
        const panic=act==="is-patient-panic",cough=act==="is-patient-cough";
        contour(10,ink,[17,29,1],[14,32,2],[11,34,3],[10,36,14],[12,35,4],[15,32,2]);
        contour(11,"#2f241d",[17,29,1],[14,32,2],[12,34,3],[11,35,4]);
        px(13,14,8,3,"#4b3a2f");
        const front=full?35:33;
        px(16,19,front-15,17,"#c6cfba");px(16,19,front-15,3,"#2f241d");
        px(16,30,4,5,"#a4b098");
        if(panic){
          px(front-8,24,4,5,white);px(front-6,26,2,2,ink);
          panel(front-6,30,5,5,ink,"#6e2c26");
        }else{
          px(front-8,25,5,2,ink);px(front-7,25,2,1,"#e0e7d6");px(front-8,27,5,1,"#5c6252");
          if(cough){px(front-5,31,5,3,ink);px(front-4,32,3,2,rot);}
          else px(front-6,32,5,1,"#5c6252");
        }
        px(15,36,front-13,3,ink);px(16,36,front-15,2,"#363b31");
      }else{
        const trim=green?red:silver, plane=green?"#456438":steel;
        domeSide(main,light,green?"#b0c578":white);
        const ear=full?16:11,visor=full?23:15,tipX=full?36:30;
        // Curved cheek plate and visor edge, independent of the ear assembly.
        contour(22,ink,[visor,39,11],[visor+1,38,5],[visor+3,37,3],[visor+6,36,2]);
        px(visor,22,40-visor,2,trim);px(visor+1,25,38-visor,4,ink);
        px(visor+1,29,tipX-visor-2,1,trim);
        px(tipX-2,27,5,14,ink);
        for(let i=0;i<11;i++){
          const x=visor+1+Math.floor(i*.62);
          px(x,30+i,tipX-x-1,1,plane);
          px(x,30+i,2,1,green?deep:slate);
          px(tipX-2,30+i,1,1,trim);
        }
        if(!full){
          px(34,30,4,8,plane);px(33,29,5,1,trim);px(33,30,1,10,trim);
          line(34,37,37,32,deep);
        }
        line(visor+4,32,tipX-4,39,trim);
        px(visor+2,23,7,1,green?"#ff8a53":white);
        panel(ear-3,21,8,16,green?leather:slate,trim);
        px(ear,24,3,10,green?rust:steel);px(ear+1,25,1,6,trim);
        px(ear-3,36,9,2,deep);
        if(green){
          panel(ear-1,8,4,16,steel,silver);panel(ear-4,5,10,6,slate,silver);
          px(ear+3,8,2,1,red);
          for(let i=0;i<3;i++)px(visor+1+2*i,18,1,3,gold);
          panel(29,14,5,4,deep,steel);
        }else{
          line(24,12,26,21,white,2);px(26,18,1,4,silver);
        }
      }
      origin();
    }

    function sideCape(){
      // The leading edge follows the shoulder. The trailing edge follows
      // the previous step, and the folds widen at the hem.
      const rear=p.aspect===2;
      for(let j=0;j<20;j++){
        const f=j/19;
        const lag=walk*f*f*(2+2.7*sin(phase*TAU*2-j*.11));
        const l=16-f*(rear?12:9)-lag;
        const r=(rear?25:32)-f*(rear?4:1)-lag*.4;
        const y=39+dy+j;
        px(l,y,r-l,1,ink);px(l+1,y,r-l-2,1,deep);
        px(l+1,y,1,1,slate);px(mix(l,r,.43),y,1,1,slate);
        if(j>2&&j<18)px(mix(l,r,.73),y,1,1,slate);
      }
    }
    function sideSuit(){
      if(sam||general){guestCoat();return;}
      origin(dx,dy);
      const full=p.aspect===2, front=full?32:34, back=full?17:15;
      const breadth=front-back;
      if(bot){
        for(let j=0;j<17;j++){
          const inset=Math.floor(j/5);
          px(back+2-inset,39+j,breadth-3+2*inset,1,ink);
          px(back+3-inset,39+j,breadth-5+2*inset,1,navy);
        }
        px(front-5,41,4,5,white);
        px(front-7,41,3,14,crimson);px(front-4,46,3,2,crimson);
        px(front-4,49,3,3,gold);px(front-4,49,1,1,white);
        if(!full)px(front-1,42,2,12,crimson);
        px(back+1,43,2,10,cobalt);
      }else{
        panel(back,39,breadth,16,main,light);
        px(back+1,43,3,9,chewie?leather:deep);
        px(front-4,42,3,10,chewie?warm:light);
        px(back+1,51,breadth-2,3,green?leather:deep);
        panel(front-4,51,5,4,steel,silver);
        if(vader){
          panel(front-4,42,7,9,slate,silver);
          px(front-3,45,2,2,red);px(front,45,2,2,"#5ccfff");
          px(front-2,48,3,1,silver);px(front-5,52,2,2,"#8cff9b");
        }else if(knight){
          panel(front-6,42,9,7,steel,silver);
          px(front-5,49,6,6,knightRed);px(front-3,50,2,4,knightRedLit);
        }else if(plague){
          px(front-5,42,4,10,"#2f2938");
          px(front-3,46,2,3,blightLit);px(front-1,49,2,3,rot);
        }else if(bandit){
          px(back,39,breadth,16,"#3b2418");px(front-4,42,3,10,"#543624");
          px(back+1,40,breadth-2,3,"#5c1c22");px(front-6,40,5,1,"#7d2932");
          line(back+2,41,front-1,51,leather,2);
          px(back,51,breadth,3,"#21140d");panel(front-5,50,6,4,"#2a1a12",bronze);
        }else if(patient){
          px(back,39,breadth,16,"#464c3f");px(front-4,42,3,9,"#5f6656");
          px(back+2,45,5,4,"#32362d");
          px(back,51,breadth,2,"#8a795d");
          if(act!=="is-patient-panic"){
            panel(front-7,50,6,6,"#6b4c32","#9e825a");px(front-5,52,2,2,"#ffd269");
          }
        }else if(scholar){
          px(front-5,42,4,6,white);px(front-6,43,6,2,rust);
          px(front-4,43,2,2,red);px(front-8,46,2,2,gold);
          px(back-2,53,6,3,slate);
        }else if(green){
          px(front-4,45,3,2,red);px(front-4,48,2,1,gold);
        }else{
          if(chewie)for(let j=0;j<5;j++)line(back+2+j*3,45,back+j*3,53,warm);
          for(let j=0;j<13;j++){
            const x=front-2-Math.floor(j*.62);
            px(x-2,40+j,5,1,ink);px(x-1,40+j,3,1,j%4<2?silver:leather);
            if(j%4===0)px(x-1,40+j,1,1,white);
          }
        }
      }
      origin();
    }
    function pack(){
      origin(dx,dy);
      if(green) {
        panel(9,39,10,15,"#344356",steel);
        panel(9,38,5,17,green?main:steel,light);
        px(10,38,3,3,gold);px(10,47,3,3,rust);px(10,54,4,2,steel);
        px(14,41,4,9,slate);px(14,44,4,3,"#809a7c");
      }else if(id==="mando"){
        panel(11,39,7,15,slate,silver);px(12,44,3,6,steel);px(12,51,4,2,deep);
        px(12,54,4,2,steel);
      }
      origin();
    }
    function sideShoe(joint) {
      // The far leg is shaded. During toe-off, raise only the heel, and on
      // heel strike raise the toe. The planted sole stays at y = 62.
      const {x,y,width,side,toe}=joint;
      const far=side<0;
      const w=width+(bot?1:2),l=round(x-w*.38),u=round(y);
      const top=far?steel:chewie?warm:bot?white:general?"#424a5a":light;
      const heel=max(0,round(toe)), tipLift=max(0,round(-toe));
      for(let j=0;j<w;j++){
        const f=j/(w-1), sole=u-round(heel*(1-f)+tipLift*f);
        const h=j<w*.58?6:j<w*.84?5:4;
        px(l+j,sole-h+1,1,h,ink);
        if(j>0&&j<w-1){
          px(l+j,sole-h+2,1,h-3,chewie?leather:bot?navy:far?deep:slate);
          px(l+j,sole-h+2,1,1,top);
          if(bot)px(l+j,sole-1,1,1,far?teal:ice);
          else if(!far&&j===w-3)px(l+j,sole-2,2,1,chewie?tip:white);
        }
      }
    }
    function knightCape(){
      const flare=p.aura?p.aura*8:0;
      const sway=settled?0:sin(t*3.2)*2;
      for(let j=0;j<23;j++){
        const f=j/22;
        const jag=((j*7)%5)-2;
        const trail=f*f*(walk*(7+2*sin(phase*TAU*2-j*.15))+capeWidth*(12+3*sin(a*5-j*.1))+flare);
        const start=12-Math.floor(j*.4)-trail+(j>17?jag:0);
        const end=36+Math.floor(j*.4)-trail*.4+flare*.55+sway*f;
        const y=38+dy+j;
        if(j>19&&(j%3===0))continue;
        px(start,y,end-start,1,ink);
        px(start+1,y,end-start-2,1,j>15?knightRedDeep:knightRed);
        for(let k=1;k<=3;k++){
          const band=mix(start,end,k/4)+sin(j*.18+t*3)*f*2;
          px(band,y,2,1,knightRedLit);
        }
      }
    }
    function sideKnightCape(){
      const rear=p.aspect===2;
      for(let j=0;j<22;j++){
        const f=j/21;
        const lag=walk*f*f*(4+2.8*sin(phase*TAU*2-j*.13));
        const l=15-f*(rear?13:10)-lag;
        const r=(rear?25:31)-f*(rear?3:1)-lag*.35;
        const y=38+dy+j;
        if(j>18&&(j%3===0))continue;
        px(l,y,r-l,1,ink);px(l+1,y,r-l-2,1,j>14?knightRedDeep:knightRed);
        px(l+1,y,2,1,knightRedLit);
      }
    }
    function knightArrowArt(){
      if(p.reduced)return;
      if(p.arrowAura){
        if(a>=.72&&a<1.90){
          // 45° arrow embedded in Knight's back/shoulder armor
          const ax=19+dx,ay=36+dy;
          line(ax-10,ay-10,ax,ay,"#593822",2);
          line(ax-13,ay-13,ax-9,ay-11,"#d7cec2",1);
          line(ax-11,ay-13,ax-9,ay-9,knightRedLit,1);
          if(a<1.48){
            // Visible severe pain jolts & droplets around shoulder & helm
            for(const [ox,oy,dx1,dy1] of [[-5,-4,-10,-9],[4,-6,9,-11],[-6,2,-12,4]]){
              line(ax+ox,ay+oy,ax+dx1,ay+dy1,a<1.05?white:knightRedGlow,1);
            }
            const df=clamp((a-.72)/.48);
            for(let d=0;d<3;d++){
              const vx=[-8,4,-3][d],vy=-7-d*2;
              px(ax+vx*df,ay+vy*df+18*df*df,2,2,d%2?knightRedLit:knightRedGlow);
            }
            if(a<.96)sparkle(ax,ay,silver,3);
          }
        }else if(a>=1.90&&a<2.45){
          // Arrow ripped out in right hand, then dropped downward
          const drop=max(0,(a-2.16)/.29)*16;
          line(rx-6,ry-6+drop,rx+6,ry+6+drop,"#593822",2);
          px(rx+5,ry+5+drop,3,3,silver);
          px(rx-8,ry-8+drop,3,2,"#d7cec2");
          if(a<2.08)sparkle(19+dx,36+dy,knightRedGlow,2);
        }else if(a>=2.60&&a<5.20){
          // Heavy exhausted breath vapor rising softly from visor
          const br=fract((a-2.6)/1.3);
          if(br<.55)px(26+hx+br*6,28+hy-br*4,2,1,"#b9b5c4");
        }
      }
      if(p.kneel>.25||p.exhaust>.25){
        // Bonfire ash & flickering ember glow near boots + slow exhausted breath
        if(p.kneel>.25){px(12,60,3,2,knightRedLit);px(13,59-fract(t*1.2)*7,1,1,gold);}
        const br=fract(t*.48);
        if(br<.52)px(27+hx+br*5,28+hy-br*4,2,1,"#b9b5c4");
      }
    }
    function knightAuraFx(){
      const f=p.aura||0;
      if(f<=.05)return;
      // Blood-crimson & shadow ground ring + rising dark tendrils & scarlet embers
      px(24-18*f,61,36*f,3,"#3a0712");
      px(24-13*f,61,26*f,2,knightRedLit);
      for(let i=0;i<8;i++){
        const u=fract(t*(1.0+(i%3)*.2)+i*.17);
        const x=24+sin(i*1.9+t*2.4)*(11+i%4);
        const y=61-u*52;
        const h=5+round((1-u)*6);
        px(x-1,y,3,h,i%3===0?knightRedLit:i%2?knightRed:"#210912");
        if(u<.65)px(x,y-2,2,2,i%2?knightRedGlow:knightRedLit);
      }
    }
    function drawKnightGreatsword(gx,gy,tx,ty,gripLen=10,opts={}){
      const dxB=tx-gx,dyB=ty-gy,L=Math.hypot(dxB,dyB)||1;
      const ux=dxB/L,uy=dyB/L,nx=-uy,ny=ux;
      const halfW=opts.halfW??3.1,guardHalf=opts.guardHalf??7.2,sweep=opts.sweep??2.4,planted=!!opts.planted;
      const widthAt=s=>{
        if(s<3.5)return halfW*.82;
        if(s>=4.2&&s<=6.2&&L>=24)return halfW*1.45;
        const bodyEnd=L*(planted?.92:.77);
        if(s<=bodyEnd)return halfW*(1-.22*((s-3.5)/max(1,bodyEnd-3.5)));
        if(planted)return halfW*(.78-.18*((s-bodyEnd)/max(1,L-bodyEnd)));
        return halfW*.78*max(0,1-(s-bodyEnd)/max(1,L-bodyEnd));
      };
      // Pass 1: crisp dark ink silhouette
      for(let s=0;s<=L+(planted?0:1);s+=.5){
        const hw=widthAt(min(s,L))+1;
        for(let w=-hw;w<=hw;w+=.5)px(gx+ux*s+nx*w,gy+uy*s+ny*w,1,1,ink);
      }
      // Pass 2: beveled double-edged steel blade, central fuller & battle notches
      for(let s=.5;s<=L-(planted?0:.4);s+=.5){
        const hw=widthAt(s);
        for(let w=-hw;w<=hw;w+=.5){
          const side=w/max(.45,hw);
          if(L>=28&&((abs(s-L*.38)<.55&&side>.78)||(abs(s-L*.62)<.55&&side<-.78))){
            px(gx+ux*s+nx*w,gy+uy*s+ny*w,1,1,ink);continue;
          }
          let col;
          if(side<=-.32)col=side<=-.68&&s>3&&s<L-1.5?white:silver;
          else if(side>=.32)col=side>=.7?slate:steel;
          else if(s>=2&&s<=L*.66)col=side<-.05?white:deep;
          else col=s>L*.86?white:silver;
          px(gx+ux*s+nx*w,gy+uy*s+ny*w,1,1,col);
        }
      }
      if(!planted)px(tx,ty,1,1,white);
      // Pass 3: crimson leather-wrapped two-handed grip
      const px0=gx-ux*gripLen,py0=gy-uy*gripLen;
      stroke(gx-ux,gy-uy,px0,py0,ink,4);
      stroke(gx-ux,gy-uy,px0,py0,knightRedDeep,2);
      for(let s=2;s<gripLen-1.5;s+=2.5){
        const rx0=gx-ux*s,ry0=gy-uy*s;
        px(rx0-nx*.8,ry0-ny*.8,1,1,knightRedLit);
        px(rx0+nx*.7,ry0+ny*.7,1,1,knightRed);
      }
      // Pass 4: faceted bronze/gold gothic pommel
      px(px0-2,py0-1,5,3,ink);px(px0-1,py0-2,3,5,ink);
      px(px0-1,py0-1,3,3,bronze);px(px0-1,py0-1,1,1,gold);
      px(px0-ux*2.2,py0-uy*2.2,1,1,knightRedLit);
      // Pass 5: swept winged gothic crossguard & crimson center shield
      const q1x=gx-nx*guardHalf+ux*sweep,q1y=gy-ny*guardHalf+uy*sweep;
      const q2x=gx+nx*guardHalf+ux*sweep,q2y=gy+ny*guardHalf+uy*sweep;
      stroke(gx,gy,q1x,q1y,ink,4);stroke(gx,gy,q2x,q2y,ink,4);
      stroke(gx,gy,q1x,q1y,"#6e563b",2);stroke(gx,gy,q2x,q2y,"#6e563b",2);
      line(gx-ux*.4,gy-uy*.4,q1x,q1y,bronze,1);
      line(gx-ux*.4,gy-uy*.4,q2x,q2y,gold,1);
      px(q1x,q1y,1,1,gold);px(q2x,q2y,1,1,gold);
      px(gx-1,gy-1,3,3,ink);px(gx,gy,1,1,knightRedLit);
    }
    function drawKnightSheathedBack(){
      if(p.kneel||p.exhaust||p.cleave||p.blade)return;
      origin(dx,dy);
      drawKnightGreatsword(38,30,6,59,8.5,{halfW:3.1,guardHalf:6.4,sweep:2.2});
      origin();
    }
    function drawKnightSheathedSide(){
      if(p.kneel||p.exhaust||p.cleave||p.blade)return;
      origin(dx,dy);
      const sway=walk*sin(phase*TAU)*.6;
      drawKnightGreatsword(11+sway*.4,32,21,60,8.5,{halfW:2.8,guardHalf:5.6,sweep:2.0});
      origin();
    }
    function knightPlantedSword(){
      drawKnightGreatsword(37,25,37,62,10,{halfW:3.1,guardHalf:7.5,sweep:2.5,planted:true});
      px(33,61,9,2,ink);px(34,61,7,1,slate);px(35,61,3,1,steel);
    }
    function plagueStaff(){
      const x=cane.x,y=cane.y,gx=cane.gripX,gy=cane.gripY;
      stroke(gx,gy-12,x,y-1,ink,4);stroke(gx,gy-12,x,y-1,"#463322",2);
      // Brass censer lantern at staff tip
      panel(gx-4,gy-18,8,7,bronze,gold);
      const glow=(act==="is-plague-blight"||act==="is-plague-duel-cast"||act==="is-plague-duel-win"||act==="is-plague-patient"||act==="is-plague-summon"||p.attack)?blightLit:rot;
      px(gx-2,gy-16,4,3,glow);
      if(!settled){
        const u=fract(t*.9);
        px(gx+sin(t*5)*3,gy-20-u*8,2,2,glow,.7*(1-u));
      }
    }
    function plagueProps(){
      if(act==="is-plague-summon"){
        // Necromantic rune circle (plus mini-skeleton fallback when viewport canvas is off)
        px(2,60,44,3,blight,.65);px(6,61,36,2,rot,.5);
        for(let i=0;i<5;i++){const u=fract(a*.9+i/5);px(10+i*7,58-u*22,2,2,i%2?blightLit:rot);}
        if(!p.ranged){
          const r=p.reduced?1:ease(a/.55)*(1-ease((a-2.55)/.55));
          for(const sx of [6,42]){
            const top=round(62-22*r);
            if(r<.2)continue;
            px(sx-3,top,6,5,bone);px(sx-2,top+2,1,1,rot);px(sx+1,top+2,1,1,rot);
            px(sx-1,top+5,2,6,boneShade);px(sx-3,top+7,6,1,bone);px(sx-3,top+9,6,1,bone);
            line(sx+3,top+7,sx+5,top+2,steel,2);
          }
        }
      }else if(act==="is-plague-blight"||act==="is-plague-duel-cast"||act==="is-plague-duel-win"||act==="is-plague-attack-cursor"){
        const m=act==="is-plague-attack-cursor"?PetMotion.muzzle(p):{x:rx+3,y:ry-9};
        const orb=4+round(sin(a*14));
        px(m.x-orb,m.y-orb,orb*2+1,orb*2+1,blight);
        px(m.x+1-orb,m.y+1-orb,orb*2-1,orb*2-1,blightLit);
        px(m.x-1,m.y-1,2,2,blightCore);
        px(m.x+2,m.y+3,2,2,rot);
      }else if(act==="is-plague-censer"){
        const sway=round(sin(a*6)*5);
        line(rx,ry,rx+sway,ry+9,bronze,1);
        panel(rx+sway-3,ry+8,7,6,bronze,gold);px(rx+sway-1,ry+10,3,2,rot);
        for(let i=0;i<3;i++){const u=fract(a*1.1+i/3);px(rx+sway+sin(u*8+i)*3,ry+6-u*16,2,2,i%2?blightLit:rot);}
      }else if(act==="is-plague-patient"&&a<2.15){
        panel(rx-3,ry-10,6,7,white,rot);px(rx-2,ry-6,4,3,rot);
      }else if(act==="is-plague-alchemy"){
        panel(rx-3,ry-12,6,8,white,blightLit);px(rx-2,ry-7,4,3,blight);
        px(rx-1+sin(a*6)*2,ry-16-fract(a)*8,2,2,rot);
      }else if(act==="is-plague-ledger"){
        panel(14,45,20,11,bone,white);px(18,48,10,1,ink);px(18,51,12,1,ink);px(30,52,3,3,crimson);
      }
    }
    function banditCloak(){
      const sway=settled?0:sin(t*3.0)*1.6;
      for(let j=0;j<20;j++){
        const f=j/19;
        const jag=((j*5)%4)-1;
        const start=12-Math.floor(j*.35)+(j>15?jag:0);
        const end=36+Math.floor(j*.35)+sway*f;
        const y=38+dy+j;
        if(j>16&&j%3===0)continue;
        px(start,y,end-start,1,ink);
        px(start+1,y,end-start-2,1,j>13?"#291911":"#362116");
        px(start+2,y,2,1,"#543624");px(end-4,y,2,1,"#543624");
      }
    }
    function sideBanditCloak(){
      const rear=p.aspect===2;
      for(let j=0;j<19;j++){
        const f=j/18;
        const lag=walk*f*f*(3.5+2.2*sin(phase*TAU*2-j*.13));
        const l=15-f*(rear?12:9)-lag;
        const r=(rear?25:31)-f*(rear?3:1)-lag*.35;
        const y=38+dy+j;
        if(j>15&&j%3===0)continue;
        px(l,y,r-l,1,ink);px(l+1,y,r-l-2,1,j>12?"#291911":"#362116");
        px(l+1,y,2,1,"#543624");
      }
    }
    function banditDagger(){
      const duel=act==="is-bandit-duel";
      const parry=duel&&a>=1.85&&a<2.40;
      const slash=duel&&((a>=.88&&a<1.24)||(a>=2.62&&a<2.96)||(a>=3.24&&a<3.52));
      const broken=duel&&a>=3.55;
      const lunge=act==="is-bandit-lunge";
      const tx=rx+(broken?-6:parry?6:(slash?16:lunge?15:11));
      const ty=ry+(broken?-12:parry?-15:(slash||lunge?-1:-8));
      if(slash)line(rx+4,ry-8,tx,ty,white,1);
      stroke(rx,ry,tx,ty,ink,5);
      stroke(rx,ry,tx,ty,steel,3);
      stroke(rx+1,ry-1,tx,ty,silver,2);
      px(tx,ty,1,1,white);
      stroke(rx-2,ry-3,rx+2,ry+2,ink,4);
      stroke(rx-2,ry-3,rx+2,ry+2,bronze,2);
      stroke(rx-3,ry+2,rx,ry,ink,3);
      stroke(rx-3,ry+2,rx,ry,"#3b2418",2);
    }
    function patientCoughFx(){
      if(settled)return;
      for(let i=0;i<3;i++){
        const cf=fract(a*1.8+i*.33);
        px(29+hx+cf*12,33+hy-cf*5+sin(cf*6+i)*2,2,2,i%2?rot:"#7be06c");
      }
    }
    function walkArt(){
      if(vader)sideCape();
      if(knight){sideKnightCape();drawKnightSheathedSide();}
      if(bandit)sideBanditCloak();
      if(id==="mando"&&(p.childSide??-1)<0)child();
      if(green||id==="mando")pack();
      arm(other);
      leg(legs[0]);
      leg(legs[1]);
      sideSuit();
      if(scholar)walkingStick();
      if(plague)plagueStaff();
      arm(hand);
      sideHead();
      if(bandit&&!headless)banditDagger();
      if(scholar)panel(rx-3,ry-2,6,5,skin,lit);
      if(id==="mando"&&p.childSide>=0)child();
    }

function sparkFan(x,y,color,period=.65){
      for(let j=0;j<6;j++){
        const f=fract(a/period+j/6),ang=j*2.39;
        const r=3+f*10;
        px(x+cos(ang)*r,y+sin(ang)*r,2,f<.65?2:1,j%2?white:color);
      }
    }
    function armorInMotion(){
      const b=p.blade;
      const twist=b.yaw;
      // Anchor the belt at the hips. Shoulders and chest rotate farther than
      // the hips, pulling the cape in the opposite direction one beat later.
      for(let j=0;j<14;j++){
        const f=j/13;
        const center=24+dx+twist*3.2*(1-f);
        const w=10-f*1.6-abs(twist)*(1-f)*1.5;
        const y=40+dy+j;
        px(center-w,y,2*w,1,ink);
        px(center-w+1,y,2*w-2,1,main);
        px(center-w+2,y,2,1,slate);
        px(center+w-4,y,2,1,light);
      }
      const chest=24+dx+twist*4;
      panel(chest-5,43+dy,10,8,vader?slate:main,vader?steel:silver);
      if(vader){
        for(const [j,color] of [red,"#50bfff",white].entries()){
          px(chest-4+j*3,45+dy,2,2,color);px(chest-4+j*3,48+dy,2,1,silver);
        }
      }else if(knight){
        px(chest-4,44+dy,8,8,knightRed);
        px(chest-3,44+dy,3,7,knightRedLit);
      }else{
        stroke(chest+4,41+dy,17+dx,52+dy,leather,3);
        stroke(chest+4,41+dy,17+dx,52+dy,silver);
      }
      panel(20+dx,51+dy,8,4,steel,silver);
      px(17+dx,52+dy,2,2,vader?"#8cff9b":slate);
    }
    function combatCape(){
      const b=p.blade;
      for(let j=0;j<21;j++){
        const f=j/20;
        const forward=max(0,b.trail);
        const lag=b.trail*f*f;
        const hem=6*f+abs(lag)*.31;
        const l=12+dx-hem+min(0,lag)-forward*.15;
        const r=35+dx+hem+lag*.45;
        const y=39+(1-f)*dy+j-round(abs(lag)*.26);
        const last=39+(1-(j-1)/20)*dy+j-1-round(abs(b.trail)*((j-1)/20)**2*.26);
        const stripe=max(1,round(y)-round(last));
        px(l,y,r-l,stripe,ink);
        for(let k=1;k<6;k++){
          const fold=mix(l,r,k/6);
          px(fold-2,y,3,stripe,deep);px(fold,y,1,stripe,slate);
        }
        px(l+1,y,1,stripe,steel);
        if(f>.75)px(l-1,y,1,stripe,slate);
      }
    }
    function beskarCape(){
      const b=p.blade;
      let prev=39+dy;
      for(let j=0;j<=18;j++){
        const f=j/18, lag=b.trail*f*f;
        const y=round(40+dy*(1-f)+j-abs(lag)*.23);
        const l=round(14+dx-5*f+lag), r=round(24+dx-2*f+lag*.3);
        const h=max(1,y-prev);
        px(l,prev,r-l,h,ink);px(l+1,prev,r-l-2,h,deep);
        px(l+1,prev,1,h,steel);px(l+3,prev,2,h,slate);
        px(l+(r-l)*.68,prev,2,h,slate);
        if(j===18)px(l+2,y,r-l-2,1,ink);
        prev=y;
      }
    }
    function drawKnightCrescent(cr){
      const {mode,f,cx,cy,r,tipX,tipY}=cr;
      const slam=mode==="slam";
      const segs=slam?26:18;
      const startA=slam?-PI*.92:PI*.24;
      const endA=slam?PI*.06:-PI*.64;
      const headU=min(1,.28+f*1.45);
      const tailU=max(0,(f-.58)*1.65);
      const fade=1-max(0,(f-.55)/.45)*.55;
      const maxW=(slam?8.5:7.0)*fade;
      for(let i=0;i<segs;i++){
        const u0=i/segs,u1=(i+1)/segs;
        if(u1<=tailU||u0>=headU)continue;
        const u=(u0+u1)*.5;
        const a0=mix(startA,endA,u0),a1=mix(startA,endA,u1);
        const w=max(1,round(sin(u*PI)*maxW*(slam?(.45+.55*u):(.5+.5*(1-u)))));
        const x0=cx+cos(a0)*r,y0=cy+sin(a0)*r;
        const x1=cx+cos(a1)*r,y1=cy+sin(a1)*r;
        stroke(x0,y0,x1,y1,knightRedDeep,w+3);
        stroke(x0,y0,x1,y1,knightRed,w+1);
        stroke(x0,y0,x1,y1,knightRedLit,max(2,round(w*.68)));
        if(u>.48)stroke(x0,y0,x1,y1,u>.76?white:knightRedGlow,max(1,round(w*.32)));
      }
      if(slam&&f>=.42){
        const sf=clamp((f-.42)/.58);
        const rxS=6+sf*13,ryS=2+sf*2.5;
        for(let i=0;i<16;i++){
          const a0=i*TAU/16,a1=(i+1)*TAU/16;
          line(tipX+cos(a0)*rxS,tipY+sin(a0)*ryS,tipX+cos(a1)*rxS,tipY+sin(a1)*ryS,i%2?knightRedLit:silver,1);
        }
        for(let s=0;s<6;s++){
          const sx=tipX+cos(s*1.05+.3)*(4+sf*16);
          const sy=tipY-abs(sin(s*1.7))*(4+sf*14)+sf*sf*8;
          px(sx,sy,2,2,s%2?knightRedGlow:white);
        }
      }
    }
    function sweepingBlade(){
      const b=p.blade;
      if(b.length<=0)return;
      const {x,y,vx,vy,guard,tails,flash}=b;
      if(b.bolt&&!p.ranged){
        stroke(...b.bolt,"#069d70",3);stroke(...b.bolt,"#b2ffb6");
      }
      if(b.knight&&b.crescent)drawKnightCrescent(b.crescent);
      const value=tail=>[tail.x+tail.vx,tail.y+tail.vy];
      // Only the fast part of each cut leaves a broken rim of light.
      if(tails.length){
        const points=[...tails,b];
        for(let i=1;i<points.length;i++){
          const prev=points[i-1],next=points[i];
          const shade=b.knight?(i===points.length-1?knightRedGlow:i>1?knightRedLit:knightRed):
            b.solo?(i===points.length-1?"#b8f3ff":i>1?"#54a7ca":"#315475"):
            i===points.length-1?"#ea364b":i>1?"#9c203c":"#652035";
          const ax=prev.x+prev.vx,ay=prev.y+prev.vy;
          const bx=next.x+next.vx,by=next.y+next.vy;
          const d=Math.hypot(ax-bx,ay-by);
          const bulge=clamp(d/30)*.16;
          let last=[ax,ay];
          for(let j=1;j<=6;j++){
            const f=j/6, k=1+bulge*sin(f*PI);
            const pt=[mix(prev.x,next.x,f)+mix(prev.vx,next.vx,f)*k,
                      mix(prev.y,next.y,f)+mix(prev.vy,next.vy,f)*k];
            stroke(...last,...pt,shade,i===points.length-1?2:1);
            last=pt;
          }
          if(d>6)line(prev.x+prev.vx*.8,prev.y+prev.vy*.8,next.x+next.vx*.8,next.y+next.vy*.8,b.knight?knightRedLit:b.solo?"#487996":"#9c203c");
        }
      }
      const len=Math.hypot(vx,vy)||1,ux=vx/len,uy=vy/len;
      const tip=value(b);
      if(b.knight){
        const base=min(3.5,len*.2);
        drawKnightGreatsword(x+ux*base,y+uy*base,tip[0],tip[1],9.5+4*b.grip,{halfW:3.2,guardHalf:7.5,sweep:2.6});
      }else{
        stroke(x,y,...tip,guard?"#264857":"#861428",6);
        stroke(x,y,...tip,guard?"#79daff":"#ff2138",4);
        stroke(x,y,...tip,guard?white:"#ffbdc7",3);
        stroke(x,y,...tip,guard?ink:white,2);
        const h=5+4*b.grip;
        stroke(x-ux*h,y-uy*h,x+ux*4,y+uy*4,ink,5);
        stroke(x-ux*h,y-uy*h,x+ux*4,y+uy*4,steel,3);
        stroke(x+ux*2,y+uy*2,x+ux*4,y+uy*4,silver,3);
      }
      // The left glove closes around the pommel on the high guard.
      const glove=(tx,ty)=>{
        panel(tx-3,ty-2,6,6,slate,steel);px(tx-2,ty,3,1,deep);
        px(tx+1,ty+1,1,1,silver);
      };
      if(b.grip>.72)glove(lx,ly);
      glove(x,y);
      if(flash){
        const {x:cx,y:cy,f,large}=flash;
        const radius=(large?16:11)*(.23+.77*ease(f));
        for(let i=0;i<8;i++){
          const angle=TAU*(i+.35)/8;
          const dist=radius*(i%2?.82:1);
          const start=dist*(.28+f*.69);
          const ray=d=>[cx+cos(angle)*d,cy+sin(angle)*d+f*f*3];
          stroke(...ray(start),...ray(dist),f<.45?white:i%2?gold:b.solo?ice:red,large&&f<.5?2:1);
        }
        if(f<.6)sparkle(cx,cy,gold,max(2,round((large?7:5)*(1-f))));
      }
    }
    function combat(){
      const b=p.blade;
      if(vader)combatCape();
      if(knight){knightAuraFx();knightCape();drawKnightSheathedBack();}
      if(b.solo)beskarCape();
      if(b.guard)child();
      leg(legs[0]);leg(legs[1]);
      arm(other);
      armorInMotion();
      if(b.ready>.45&&b.yaw>-.7)sideHead(b.yaw>.92?2:1);
      else head();
      if(b.grip>.05)arm(other);
      arm(hand);
      sweepingBlade();
    }

    function sword(){
      const clash=act==="is-vader-duel-deflect";
      const dark=id==="mando";
      const struggle=act==="is-drag-struggle";
      const duration=quick?1.7:clash?3.15:dark?2.75:3.45;
      const length=struggle?ease(a/.23):ease(a/.23)*(1-ease((a-duration+.32)/.32));
      const beat=sin(a*TAU/(quick?.48:.98));
      let vx=11+10*beat, vy=-24+8*beat;
      if(clash){
        vx=0;vy=-29;
      }else if(quick || dark) {
        const angle=(quick?1.2:.95)*beat+.6;
        vx=28*sin(angle);vy=-28*cos(angle);
      }
      const bx=rx+vx*length,by=ry+vy*length;
      const glow=dark?"#80dfff":"#ff394b";
      stroke(rx,ry,bx,by,dark?white:"#a31839",5);
      stroke(rx,ry,bx,by,glow,3);
      stroke(rx,ry,bx,by,dark?ink:white,dark?2:1);
      stroke(rx-vx*.15,ry-vy*.15,rx+vx*.12,ry+vy*.12,ink,5);
      stroke(rx-vx*.15,ry-vy*.15,rx+vx*.12,ry+vy*.12,steel,3);
      px(rx,ry-1,2,2,gold);
      if(quick && abs(beat)<.6) {
        for(let i=0;i<4;i++)px(rx+vx*.85-i*2,ry+vy*.9+i*2,2,1,glow);
      }
    }
    function roar(){
      for(const s of [-1,1]) for(let j=0;j<2;j++){
        const x=24+s*(19+fract(a*2+j*.5)*7);
        line(x,30,x+s*3,34,gold,2);line(x+s*3,34,x,39,gold,2);
      }
    }
    function bow(){
      const duel=act==="is-chewie-duel-shoot";
      withAim(rx,ry,p.aimAngle||0,()=>{
        panel(rx-7,ry-3,19,6,slate,silver);
        stroke(rx+11,ry-8,rx+6,ry,ink,3);stroke(rx+6,ry,rx+11,ry+8,ink,3);
        for(const side of [-1,1]){
          line(rx+11,ry+side*8,rx+6,ry,steel);
          panel(rx+9,ry+side*8-2,5,5,steel,silver);
          px(rx+10,ry+side*8-1,2,2,red);
        }
        px(rx+11,ry-1,3,2,red);
        if(!duel&&!p.ranged&&!p.reduced){
          const f=fract(a/.52);
          stroke(rx+13+f*15,ry,rx+19+f*15,ry,"#ff4a30",3);
          stroke(rx+13+f*15,ry,rx+18+f*15,ry,gold);
          if(f<.25)sparkle(rx+14,ry,red,4);
        }
      });
    }
    function wrench(){
      const x=rx+5*swing,y=ry-10;
      stroke(rx,ry,x,y,ink,5);stroke(rx,ry,x,y,silver,3);
      panel(x-4,y-4,9,7,steel,white);px(x-1,y-4,3,4,ink);
      panel(rx-4,50,12,8,slate,steel);px(rx,52,4,3,gold);
      if(swing>.45)sparkFan(rx+3,49,ice);
    }
    function porg(){
      const x=rx-5, y=ry-13-abs(sin(a*6))*2;
      panel(x,y,11,14,white,silver);
      panel(x,y,11,8,sand,tip);
      for(const d of [1,7]){
        px(x+d,y+2,3,4,ink);px(x+d,y+2,1,1,white);
      }
      const flap=sin(a*15)*3;
      stroke(x,y+8,x-3,y+8+flap,steel,3);stroke(x+10,y+8,x+13,y+8+flap,steel,3);
      px(x+4,y+6,3,2,leather);px(x+4,y+8,3,1,gold);
    }
    function chess(){
      panel(8,50,32,8,slate,steel);
      for(let i=0;i<6;i++)for(let j=0;j<2;j++)px(12+i*4,51+j*3,4,3,(i+j)%2?"#4492ab":"#183a50");
      for(let j=0;j<3;j++){
        const x=14+j*8, y=48-2*abs(sin(a*4+j));
        const col=j===1?gold:ice;
        px(x-2,y,5,2,col);px(x-1,y-5,3,5,col);px(x-2,y-6,5,2,col);
        px(x-1,y-5,1,1,white);
      }
    }
    function flask(){
      const aimed=act==="is-uge-attack-cursor";
      const ang=aimed?(p.aimAngle||0)+PI/2:0;
      withAim(rx,ry,ang,()=>{
        const x=rx,y=ry-(aimed?14:15);
        panel(x-2,y,5,8,white,ice,navy);
        for(let j=0;j<8;j++){
          const w=2+Math.floor(j*.65);
          px(x-w,y+6+j,2*w+1,1,navy);
          px(x-w+1,y+6+j,2*w-1,1,j>2?"#02bdd5":white);
        }
        px(x-6,y+14,13,1,navy);
        if(!aimed)for(let j=0;j<4;j++)px(x+sin(a*5+j)*3,y-fract(a+j*.25)*13,2,2,j%2?ice:crimson);
        if(act==="is-drag-struggle")sparkFan(x,y,ice,.38);
        if(aimed&&!p.ranged&&!p.reduced){
          for(let i=0;i<6;i++){
            const u=fract(a*2+i*.14);
            px(x+sin(i*2.1)*2,y-u*24,3,3,i%2?teal:ice);
          }
        }
      });
    }
    function formulas(){
      const symbols=[
        ["0111","1100","0100","0100","0100","1100"],
        ["11111","01010","01010","01010","10011"],
        ["11000","01000","00100","01010","10001"],
        ["00100","01010","01010","10001","11111"]
      ];
      symbols.forEach((s,i)=>{
        const x=[2,41,10,35][i], y=[19,20,3,2][i]+2*sin(4*a+i);
        const col=i%2?crimson:teal;
        stamp(x+1,y+1,s,{1:deep});stamp(x,y,s,{1:i===0?ice:col});
      });
    }
    function tower(){
      const x=rx+2,y=ry-1;
      const color=bot?ice:gold;
      const height=26*ease(a/.57);
      for(const s of [-1,1]){
        stroke(x,y-height,x+2*s,y-height*.36,deep,3);
        line(x,y-height,x+2*s,y-height*.36,color);
        stroke(x+2*s,y-height*.36,x+s*7,y,deep,3);
        line(x+2*s,y-height*.36,x+s*7,y,color);
      }
      for(const [w,k] of [[2,.57],[4,.3],[6,.14]])px(x-w,y-height*k,2*w+1,2,color);
      if(height>20)sparkle(x,y-height-2,crimson,sin(10*a)>0?3:1);
    }
    function coffee(){
      const x=rx-4,y=ry-7;
      panel(x+6,y+1,7,6,deep,white);panel(x,y,10,9,white,sand,navy);
      px(x+2,y+1,6,2,leather);px(x+1,y+5,8,2,crimson);
      for(let i=0;i<3;i++)px(x+2+2*i+sin(i+5*a),y-2-fract(a+i/3)*9,1,3,silver);
    }
    function blueprint(){
      const y=45+dy;
      panel(10,y-2,28,14,"#2b65b8",ice);
      for(const x of [10,35])panel(x,y-3,4,17,silver,white);
      px(15,y,15,1,white);px(15,y+3,6,1,ice);px(15,y+6,4,1,ice);
      line(24,y+9,28,y,white);line(32,y+9,28,y,white);px(24,y+6,9,1,white);
      for(const x of [10,34])panel(x,y+4,5,5,skin,lit);
    }
    function hammer(){
      const down=quick?sin(13*a):swing;
      const x=rx+6+4*down,y=ry-5+9*down;
      stroke(rx,ry,x,y,ink,5);stroke(rx,ry,x,y,leather,3);
      panel(x-5,y-3,11,7,steel,white);
      panel(40,50,19,5,slate,silver);px(49,48,4,3,gold);
      if(down>.72)sparkFan(51,48,gold,.35);
    }
    function watch(){
      const x=rx+5*sin(a*5), y=ry+14-abs(2*sin(a*5));
      line(rx,ry,x,y,gold);
      panel(x-5,y-4,11,11,gold,white);px(x-3,y-2,7,7,lit);
      line(x,y+1,x,y-2,deep);line(x,y+1,x+2*sin(5*a),y+cos(5*a),ink);
    }
    function blaster(){
      const x=rx+(green?20:24),y=ry-2;
      withAim(rx,ry,p.aimAngle||0,()=>{
        // The EE-3 carbine has a ribbed shroud, the long rifle a forked tip.
        const stock=green?rust:leather;
        panel(rx-17,y-2,12,7,stock,sand);
        px(rx-15,y,6,2,leather);
        panel(rx-10,y-3,17,7,slate,steel);
        panel(rx-7,y-6,12,4,deep,silver);
        px(rx+3,y-5,1,2,green?red:ice);
        panel(rx-5,y+2,5,7,stock,steel);
        panel(rx-2,y+2,6,5,main,silver);
        px(rx-5,y-1,4,2,gold);
        if(green){
          panel(rx+5,y-3,16,7,slate,silver);
          for(let i=0;i<5;i++)px(rx+7+2*i,y-2,1,5,deep);
          panel(x-3,y-3,5,7,ink,steel);
          px(x,y-1,1,3,red);
        }else{
          panel(rx+5,y-2,14,5,steel,white);
          for(const s of [-1,1]){
            stroke(x-7,y,x-5,y+s*3,ink,3);stroke(x-5,y+s*3,x,y+s*3,ink,3);
            line(x-7,y,x-5,y+s*3,silver);line(x-5,y+s*3,x,y+s*3,gold);
          }
          px(x-6,y-1,3,3,ice);px(x-4,y,2,1,white);
        }
        if(!p.ranged&&!p.reduced&&PetMotion.shots[act].some(t=>a>=t&&a<t+.09))sparkle(x,y,green?red:ice,4);
      });
    }
    function birds(){
      panel(rx-4,ry-3,9,7,steel,silver);
      for(let j=0;j<3;j++)px(rx+1,ry-2+j*2,3,1,gold);
      if(p.ranged||p.reduced)return;
      for(let i=0;i<5;i++){
        const u=fract(a*.62+i*.17),x=rx+25*u,y=ry-(6+i*7)*sin(2.5*u);
        line(x-4,y+4,x,y,steel);px(x,y,2,2,gold);px(x+1,y,1,1,white);
      }
    }
    function fuel(){
      for(const x of [11,33]){
        panel(x-2,39+dy,6,16,main,gold);
        const h=round((act==="is-drag-struggle" ? .64 : p.engine)*(10+sin(40*a+x)*3));
        if(h){
          px(x-2,54+dy,6,h,red);px(x-1,55+dy,4,h+2,gold);px(x,55+dy,2,h-1,white);
        }
      }
    }
    function rocket(){
      const u=ease((a-.3)/1.55),x=7+26*u*u,y=39-58*u;
      panel(4+dx,38+dy,7,17,main,light);
      if(p.ranged||p.reduced){
        const m=PetMotion.muzzle(p);
        if(p.reduced||a<.32){
          panel(m.x-2,m.y-6,6,11,silver,white);
          px(m.x-1,m.y-9,4,4,red);px(m.x,m.y-11,2,2,red);
        }
        return;
      }
      panel(x-2,y-7,6,11,silver,white);px(x-1,y-10,4,4,red);px(x,y-12,2,3,red);
      px(x-1,y+4,4,6,gold);px(x,y+6,2,5,red);
      if(u>.02)for(let i=0;i<3;i++)px(x+sin(9*a+i)*3,y+11+4*i,3,2,steel);
    }
    function wrist(){
      withAim(rx,ry,p.aimAngle||0,()=>{
        panel(rx-5,ry-4,11,7,rust,gold);
        if(p.ranged||p.reduced){
          panel(rx+2,ry-2,5,5,slate,steel);
          px(rx+5,ry-1,1,3,act==="is-boba-whipcord"?silver:gold);
          return;
        }
        const target=act==="is-boba-target";
        if(target){
          const x=rx+18,y=ry-7+sin(a*5)*4;
          for(const s of [-1,1]){
            px(x+s*6,y-3,1,7,red);px(x-3,y+s*6,7,1,red);
          }
          px(x-2,y,5,1,white);px(x,y-2,1,5,white);
          line(rx+6,ry,x,y,"#ee5047");
        }else if(act==="is-boba-whipcord"){
          const u=sin(PI*clamp(a/2.2));
          for(let j=0;j<26*u;j++)px(rx+4+j,ry-3*sin(a*8+j*.32)*u,1,2,silver);
          panel(rx+4+26*u,ry-2-3*sin(a*8+26*u*.32)*u,4,5,steel,gold);
        }else{
          const len=21+4*sin(23*a);
          for(let i=0;i<len;i++){
            const k=i/len,y=ry-6*k+sin(28*a+i*.35)*2*k;
            const h=round(1+5*sin(PI*k));
            px(rx+5+i,y-h,1,h*2,red);px(rx+5+i,y-h/2,1,h+1,gold);
            if(i<10)px(rx+5+i,y,1,2,white);
          }
        }
      });
    }
    function holo(){
      const x=rx,y=ry-14+2*sin(5*a);
      panel(rx-5,ry-2,11,4,slate,silver);
      line(rx-2,ry-3,x-7,y,teal);line(rx+2,ry-3,x+7,y,teal);
      for(let j=-7;j<=7;j++){
        const w=round(Math.sqrt(49-j*j));
        px(x-w,y+j,2*w+1,1,j%2?"#1595ca":"#153c75");
      }
      line(x-6,y+1,x+6,y-1,ice);
      px(x+sin(a*4)*4,y-5,1,11,white);
    }
    function studyBook(){
      const y=48+dy;
      panel(11,y-1,26,10,white,silver);px(23,y,2,8,slate);
      for(let i=0;i<3;i++){
        px(14,y+1+2*i,7,1,steel);px(26,y+1+2*i,4+i,1,teal);
      }
      stroke(rx+sin(7*a)*2,ry-4,rx-2,ry+4,gold,2);
    }

function reactions(){
      if(p.asleep){
        for(let i=0;i<3;i++){
          const y=20-i*6-3*fract(t*.48+i/3),x=42+i*4;
          stamp(x,y,["1111","0010","0100","1111"],{1:steel});
        }
      } else if(p.pet) {
        for(let i=0;i<3;i++){
          const u=fract(a*.73+i/3);
          stamp(4+16*i+sin(t*3)*2,22-u*25,["0110110","1111111","1111111","0111110","0011100","0001000"],{1:i===1?crimson:"#ff839b"});
        }
      }else if(p.hit||p.angry){
        for(const s of [-1,1]) {
          line(24+s*13,14,24+s*18,9,red,2);
          sparkle(24+s*19,5,gold,2);
        }
      }else if(p.dizzy){
        for(let j=0;j<3;j++){
          const b=a*8+j*TAU/3;
          sparkle(24+15*cos(b),4+4*sin(b),gold,2);
        }
      }else if(p.wave||p.leap>0||p.waiting&&!act){
        sparkle(5,16+pulse,bot?teal:gold);sparkle(43,8-pulse,bot?crimson:white,1);
      }
    }

    if(headless) c.globalAlpha = clamp((1.05 - a) / .45);
    if(p.blade){combat();c.globalAlpha=1;return;}
    if(p.aspect) {walkArt();reactions();c.globalAlpha=1;return;}
    if(vader)cape();
    if(knight){knightAuraFx();knightCape();drawKnightSheathedBack();}
    if(bandit)banditCloak();
    if(green&&(act==="is-boba-jetpack"||act==="is-drag-struggle"))fuel();
    if(green&&act==="is-boba-rocket")rocket();
    leg(legs[0]);leg(legs[1]);
    arm(other);
    torso();
    if(scholar) {
      if(p.caneMode==="ground") groundCane();
      else if(p.caneMode==="left") walkingStick(-1);
      else if(p.caneMode==="right") walkingStick(1);
    }
    if(plague&&!["is-plague-ledger","is-plague-alchemy","is-plague-censer"].includes(act)){
      if(abs(rx-cane.gripX)>6||abs(ry-cane.gripY)>6){cane.gripX=34+dx;cane.gripY=45+dy;}
      plagueStaff();
    }
    if(knight&&(p.kneel>.15||p.exhaust>.15))knightPlantedSword();
    if(knight&&p.cleave){
      const slam=a>.68;
      if(slam&&a<1.15)drawKnightCrescent({mode:"slam",f:clamp((a-.68)/.47),cx:26,cy:40,r:34,tipX:54,tipY:61});
      const tx=slam?54:34,ty=slam?62:-6,dl=Math.hypot(tx-rx,ty-ry)||1;
      drawKnightGreatsword(rx+(tx-rx)/dl*3.5,ry+(ty-ry)/dl*3.5,tx,ty,10,{halfW:3.3,guardHalf:7.5,sweep:2.6});
      if(slam&&a<1.1)sparkFan(54,61,knightRedLit,.4);
    }
    arm(hand);
    if(bandit&&!headless)banditDagger();
    head();
    if(patient&&act==="is-patient-cough")patientCoughFx();
    if(knight)knightArrowArt();
    if(plague)plagueProps();
    if(sam&&p.point)pointFinger();
    if(general&&(p.raised||p.dropped)){arm(other);arm(hand);}
    if(chewie) {origin(dx,dy); strap(); origin();}
    if(p.wave||p.angry||p.pet||p.drag||act==="is-chewie-roar"||act==="is-uge-formulas")arm(hand);
    if(p.pet||p.drag||act==="is-chewie-roar"||act==="is-uge-formulas")arm(other);
    if(scholar && p.caneMode==="right" && abs(rx-cane.gripX)<5 && abs(ry-cane.gripY)<6){
      panel(rx-3,ry-2,6,5,skin,lit);
    }
    if(scholar && p.caneMode==="left" && abs(lx-cane.gripX)<5 && abs(ly-cane.gripY)<6){
      panel(lx-3,ly-2,6,5,skin,lit);
    }
    if(scholar && p.caneMode==="drag") dragCane();
    if(id==="mando")child();
    if((chewie&&/bowcaster|attack-cursor/.test(act))||act==="is-mando-rifle"||act==="is-boba-target"){
      arm(other);arm(hand);
    }
    if(p.study)studyBook();
    if(p.attack) {
      if(vader||id==="mando")sword();
      if(chewie){if(p.drag)roar();else bow();}
      if(scholar)caneStrike();
      if(bot)flask();
      if(green)wrist();
    }else{
      switch(act){
        case "is-vader-duel-deflect":case "is-mando-darksaber":sword();break;
        case "is-vader-choke":
          px(rx-2,ry-6,2,5,steel);px(rx+2,ry-5,3,2,silver);
          for(let i=0;i<3;i++)px(rx+6+i*3,ry-i+sin(t*7+i),1,3,"#a4a4dc");
          break;
        case "is-vader-holo":holo();break;
        case "is-vader-meditate":
          for(let i=0;i<4;i++)px(12+i*8,54-22*fract(a*.7+i/4),2,2,red);
          break;
        case "is-chewie-bowcaster":case "is-chewie-duel-shoot":bow();break;
        case "is-chewie-wrench":wrench();break;
        case "is-chewie-roar":roar();break;
        case "is-chewie-porg":porg();break;
        case "is-chewie-chess":chess();break;
        case "is-uge-flask":flask();break;
        case "is-uge-formulas":formulas();break;
        case "is-uge-tower":case "is-eiffel-tower":tower();break;
        case "is-uge-captoss":sparkle(rx,ry-6,teal);break;
        case "is-uge-coffee":coffee();break;
        case "is-eiffel-blueprint":blueprint();break;
        case "is-eiffel-rivet":hammer();break;
        case "is-eiffel-watch":watch();break;
        case "is-mando-birds":birds();break;
        case "is-mando-rifle":case "is-boba-target":blaster();break;
        case "is-boba-flamer":case "is-boba-whipcord":wrist();break;
        case "is-boba-brief":line(rx-3,ry-3,rx+4,ry-4,main,3);break;
      }
    }
    reactions();
    c.globalAlpha=1;
  }

  function make(id){
    const el=document.createElement("canvas");
    el.width=48; el.height=64; el.className="portrait";
    el.setAttribute("aria-hidden","true");
    paint(el.getContext("2d"),PetMotion.pose(id,{portrait:true}));
    return el;
  }
  return {make,paint};
})();

