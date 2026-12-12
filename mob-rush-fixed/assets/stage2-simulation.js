// Gameplay recovered from the supplied distribution; graphics/audio stay separate.
import { laneStep, moveToLane } from './lane-controls.js';
const O = 1 / 60;
const pt = x => x * x * (3 - 2 * x);
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const EPS = 1e-8;
const RULES = Object.freeze({ marchSec: .8, deathSec: .2, maxLives: 3, breachZ: 6.8,
  playerRadius: .45, reactionSec: .2, safetyMargin: .1, keyboardSpeed: 8,
  invincibleSec: .8, desertLimitSec: 75, bossLimitSec: 75, finalLimitSec: 90 });
const st = [[0,0,0,-292],[.7,1,9,-244],[1.7,-.7,12,-174],[2.55,1.2,10,-109],[3.7,-1,7,-41],[4.7,0,0,8]];
const E = [
  { name:'紅の術者',model:'mage_crimson',anchor:-85,local:-24,base:1370,factor:0,width:5.2,scale:2,
    period:2.6,warn:.8,band:1.1,color:4972287,first:0,approach:1.8,stop:-9,hold:.3,pattern:['targeted','split','targeted'],attackName:'魔弾',splitName:'双水柱' },
  { name:'緑のドラゴン',model:'dragon_green',anchor:-150,local:-24,base:1360,factor:0,width:4.8,scale:3,
    period:2.55,warn:.85,band:1.50,color:0xbf66ff,first:0,approach:2.5,stop:-6,hold:.3,pattern:['targeted','split','split'],attackName:'火炎放射',splitName:'二連ブレス' },
  { name:'赤巨人',model:'hero_red_titan',anchor:-220,local:-24,base:1680,factor:0,width:7.2,scale:2,
    period:2.4,warn:.9,band:1.65,color:0xffac3b,first:0,approach:3.1,stop:-3,hold:.3,pattern:['targeted','targeted','split'],attackName:'地割れ',splitName:'双衝撃波' },
  { name:'巨骸骨',model:'boss_skeleton',anchor:-300,local:-30,base:3700,factor:0,width:10.2,scale:2.5,
    period:2.3,warn:.85,band:1.6,color:0xff702e,first:0,approach:.6,stop:-24,hold:.3,pattern:['targeted','split','targeted','split','split'],attackName:'叩きつけ',splitName:'双炎の薙ぎ払い' }
];
const D = (id,kind,x,z,width,hp,value=0,speed=0) => ({ id,kind,x,previousX:x,z,previousZ:z,width,hp,max:hp,value,speed,flash:0 });
function ct() {
  // Preserve this app's real upgrade/gate geometry; materialize all six threats.
  const targets = [D('wood','wood',-4,-10,3.2,5),D('silver','silver',4,-12,3.2,99),D('gold','gold',4,-24,3.2,599),
    D('g3','gate',0,-2,3.4,1,3),D('g4','gate',1.8,-15,7.2,1,4),D('g100','gate',0,-34,12,1,100),
    D('front','crowd',0,-18,3.6,285,0,2.25),D('middle','crowd',0,-28,3.8,490,0,1.45),D('rear','crowd',0,-46,7.2,2850,0,1.05),
    D('brute0','brute',-3.35,-39,2.45,140,0,1.75),D('brute1','brute',3.35,-46,2.45,185,0,1.85),D('brute2','brute',0,-60,4,3000,0,1.6)];
  for (const [x,count,z,value,needs] of [[-4,8,-14,1,'wood'],[4,3,-28,99,'gold']]) {
    for (let i=0;i<count;i++) targets.push({...D(needs+i,'pickup',x,z-i*2,2.4,1,value),needs});
  }
  return targets;
}
function lt() { return [D('bonus','add',-3.5,-12,3.6,1,99),D('triple','gate',3.5,-12,3.6,1,3)]; }
const ut = target => ['crowd','brute','boss'].includes(target.kind);
function dt(targets,seconds) {
  for (const target of targets) {
    target.previousX=target.x; target.previousZ=target.z; target.flash=Math.max(0,target.flash-seconds);
    if (target.hp<=0 || target.movementPaused) continue;
    target.z+=target.speed*seconds;
    if (Number.isFinite(target.stopZ)) target.z=Math.min(target.z,target.stopZ);
    if (target.kind==='boss' && target.z>=target.stopZ-EPS) {
      target.strafeDirection??=1; target.x+=target.strafeDirection*.6*seconds;
      if(target.x>=.85){target.x=.85;target.strafeDirection=-1;}
      if(target.x<=-.85){target.x=-.85;target.strafeDirection=1;}
    }
    if(target.kind!=='brute') continue;
    for(const gate of targets) if(gate.kind==='gate' && gate.hp>0 && target.previousZ<gate.z && gate.z<=target.z
      && Math.abs(gate.x-target.x)<=(target.width+gate.width)/2) gate.hp=0;
  }
}
function ft(packet,nextX,nextZ,targets,party,feedback) {
  const crossings=[];
  for(const target of targets){
    if(target.hp<=0 || packet.passed.has(target.id) || (target.needs && targets.some(t=>t.id===target.needs && t.hp>0))) continue;
    const before=packet.z-target.previousZ,after=nextZ-target.z;
    if(before<0 || after>0 || before===after) continue;
    const fraction=before/(before-after),shotX=packet.x+(nextX-packet.x)*fraction;
    const oldX=target.previousX??target.x,targetX=oldX+(target.x-oldX)*fraction;
    if(Math.abs(shotX-targetX)<=target.width/2) crossings.push({target,fraction});
  }
  crossings.sort((a,b)=>a.fraction-b.fraction || a.target.id.localeCompare(b.target.id));
  for(const {target} of crossings){
    if(!packet.units) break;
    if(target.hp<=0) continue;
    target.flash=.12;
    if(target.kind==='gate' || target.kind==='add'){
      packet.passed.add(target.id);
      if(target.kind==='gate') packet.units*=target.value; else {packet.units+=target.value;target.hp=0;}
      if(!Number.isSafeInteger(packet.units)||packet.units>1e9) throw Error('Packet unit limit exceeded');
      feedback.push({cue:'gate',x:packet.x,z:target.z,color:0xd48aff});
    }else if(ut(target)){
      if (target.armored) {
        // Only a narrow part of a mass volley can strike through the boss's armor.
        const force = packet.units * packet.power;
        const core = Math.min(16, force);
        const penetrating = core + Math.floor(.55 * Math.sqrt(force - core));
        const damage = penetrating * (target.exposed ? 2 : 1);
        target.hp = Math.max(0, target.hp - damage);
        packet.units = 0;
      } else {
        const spent = Math.min(packet.units, Math.ceil(target.hp / packet.power));
        target.hp = Math.max(0, target.hp - spent * packet.power);
        packet.units -= spent;
      }
      feedback.push({cue:'hit',x:packet.x,z:target.z,color:0xffd76b,targetId:target.id,defeated:target.hp===0});
    }else{
      target.hp=Math.max(0,target.hp-packet.units*packet.power);packet.units=0;
      if(target.hp>0) continue;
      if(target.kind==='silver') party.gold=true;
      if(target.kind==='gold') party.power++;
      if(target.kind==='wood'||target.kind==='pickup') party.shots=Math.min(9999,party.shots+(target.value||1));
      feedback.push({cue:'upgrade',x:target.x,z:target.z,color:7798773});
    }
  }
  packet.previousX=packet.x;packet.previousZ=packet.z;packet.x=nextX;packet.z=nextZ;
}
// Compatibility export: there is no delayed spawn queue anymore.
const mt=[0,0,0];
const ht=()=>({shots:1,power:1,gold:false});
class gt {
  phase='intro';tick=0;elapsed=0;x=0;y=0;z=-292;anchor=-300;
  party={...ht(),shots:3};index=3;lives=3;reason='';targets=[];packets=[];feedback=[];events=[];
  nextSpawn=0;attack=null;invincible=0;nextAttack=0;attackSequence=0;shotId=0;entryX=0;marchZ=0;
  marchSec=RULES.marchSec;deathSec=RULES.deathSec;radius=RULES.playerRadius;targetX=0;runId=1;
  defeatedBosses={};checkpoint;
  constructor(){this.enterCombat('intro');}
  get time(){return this.tick*O;}
  get combat(){return ['intro','battle','desert'].includes(this.phase);}
  get controllable(){return this.combat||this.phase==='march'||this.phase==='death';}
  get boss(){return this.targets.find(target=>target.kind==='boss');}
  get timeLimit(){return this.phase==='desert'?RULES.desertLimitSec:this.index===3?RULES.finalLimitSec:RULES.bossLimitSec;}
  record(type,details={}){this.events.push({type,at:this.elapsed,phase:this.phase,index:this.index,...details});}
  change(phase){this.phase=phase;this.tick=0;this.packets=[];this.attack=null;this.record('phase',{next:phase});}
  enterCombat(phase){
    this.change(phase);this.invincible=0;this.y=0;this.attackSequence=0;this.nextAttack=E[this.index].first;
    this.nextSpawn=phase==='desert'?3:0;
    const config=E[this.index];this.anchor=phase==='desert'?0:config.anchor;this.z=this.anchor+8;
    if(phase==='intro'){this.x=this.targetX=0;this.lives=3;}
    this.targets=phase==='desert'?ct():[...(this.index===3?lt():[]),D('boss','boss',0,config.local,config.width,phase==='intro'?1000:config.base)];
    if(phase==='battle'){
      this.boss.armored = true;
      this.boss.speed=config.approach;this.boss.stopZ=config.stop;
      const final=this.index===3;
      for(const [side,x,z] of [['left',-2.6,final?-20:-18],['right',2.6,final?-25:-23]])
        this.targets.push({...D('escort-'+side,'crowd',x,z,2,final?60:40,0,1.1),escort:true});
      this.beginAttack(0);
    }
    if(phase!=='intro') this.checkpoint={phase,index:this.index,party:{...this.party},lives:this.lives,x:this.x,
      targetX:this.targetX,elapsed:this.elapsed,defeatedBosses:structuredClone(this.defeatedBosses)};
    this.record('combat_enter',{enemies:this.targets.filter(ut).length,lives:this.lives});
  }
  retry(){
    const entry=this.checkpoint;this.feedback=[];this.events=[];this.reason='';this.shotId=0;this.runId++;
    this.elapsed=entry?.elapsed??0;this.index=entry?.index??3;this.party=entry?{...entry.party}:{...ht(),shots:3};
    this.lives=entry?.lives??3;this.x=entry?.x??0;this.targetX=entry?.targetX??this.x;
    this.defeatedBosses=structuredClone(entry?.defeatedBosses??{});this.enterCombat(entry?.phase??'intro');
  }
  steer(x){
    this.targetX=clamp(x,-4.9,4.9);
    const boss=this.phase==='battle'||this.phase==='intro';
    this.x=moveToLane(this.x,this.targetX,laneStep(4,boss));
  }
  march(index){this.entryX=this.x;this.marchZ=this.z;this.index=index;this.targets=[];this.change('march');}
  fly(){
    const next=st.findIndex(point=>point[0]>=this.time),[start,x0,y0,z0]=st[Math.max(0,next-1)];
    const [end,x1,y1,z1]=st[next<0?st.length-1:next],alpha=Math.min(1,(this.time-start)/(end-start||1));
    this.x=x0+(x1-x0)*alpha+this.entryX*(1-pt(Math.min(1,this.time/.7)));
    this.y=y0+(y1-y0)*alpha;this.z=z0+(z1-z0)*alpha;
    const event=[42,102,153,222,282].indexOf(this.tick);
    if(event>=0)this.feedback.push({cue:'impact',x:this.x,z:this.z,color:[0xffd34a,0xd052ff,5433855,0xffab4c,0xffdc42][event]});
    if(this.tick>=282)this.change('landing');
  }
  beginAttack(at){
    const config = E[this.index];
    const sequence = this.attackSequence;
    const split = config.pattern[sequence % config.pattern.length] === 'split';
    const opposite = this.x >= 0 ? -4 : 4;
    const safeX = sequence % 3 === 2 && Math.abs(this.x) >= 2.5 ? 0 : opposite;
    this.attack={id:`${this.runId}:${this.index}:${this.attackSequence++}`,kind:split?'split':'targeted',x:this.x,safeX,
      originZ:this.boss.z,startedAt:at,age:Math.max(0,this.time-at),warn:split?1.35:config.warn,
      hold:config.hold,band:config.band,safeHalfWidth:1.6,color:config.color,
      attackName:split?config.splitName:config.attackName,hit:false,activeStarted:false};
    const enraged = this.boss.hp <= this.boss.max * 0.4;
    this.nextAttack = at + config.period * (enraged ? .88 : 1);
    this.record('attack_windup',{attackId:this.attack.id,kind:this.attack.kind,aimX:this.attack.x,safeX,warn:this.attack.warn});
  }
  hitPlayer(source){
    if(this.invincible>EPS||this.lives<=0)return false;
    this.lives=Math.max(0,this.lives-1);this.invincible=RULES.invincibleSec;
    this.record('player_hit',{source,lives:this.lives});return true;
  }
  bossAttack(){
    if(!this.boss||this.boss.hp<=0)return;
    if(!this.attack&&this.time+EPS>=this.nextAttack)this.beginAttack(this.nextAttack);
    const attack=this.attack;if(!attack)return;attack.age=this.time-attack.startedAt;
    if(attack.age+EPS>=attack.warn&&!attack.activeStarted){
      attack.activeStarted=true;this.feedback.push({cue:'impact',x:attack.kind==='split'?0:attack.x,z:this.z-1,color:attack.color});
      this.record('attack_active',{attackId:attack.id,kind:attack.kind});
    }
    if(attack.age+EPS>=attack.warn&&attack.age<attack.warn+attack.hold-EPS&&!attack.hit){
      const danger=attack.kind==='split'?Math.abs(this.x-attack.safeX)+this.radius>attack.safeHalfWidth+EPS:
        Math.abs(this.x-attack.x)<=attack.band+this.radius+EPS;
      if(danger&&this.hitPlayer(attack.id))attack.hit=true;
    }
    if(attack.age>=attack.warn+attack.hold+.35-EPS)this.attack=null;
  }
  defeatedBoss(){
    this.defeatedBosses[this.index]={at:this.elapsed,x:this.boss.x,worldZ:this.anchor+this.boss.z};
    this.feedback.push({cue:"bossDefeat",x:this.boss.x,z:this.anchor+this.boss.z});
    for(const target of this.targets)if(target.escort&&target.hp>0){target.hp=0;this.record('escort_retreat',{targetId:target.id});}
    // Damage carries through the whole return route. Clearing a boss does not
    // refund a hit; otherwise a maximum-power player can tank every opening.
    this.attack=null;this.nextAttack=Infinity;
    this.record('boss_defeated',{lives:this.lives});this.change('death');
  }
  lose(reason){this.reason=reason;this.change('lost');}
  step(targetX=this.targetX){
    if(this.phase==='won'||this.phase==='lost')return;
    this.tick++;this.elapsed+=O;
    if(this.phase==='flight'){this.fly();return;}
    if(this.phase==='landing'){
      if(this.tick>=12){this.party=ht();this.lives=3;this.x=this.targetX=0;this.enterCombat('desert');}return;
    }
    if(this.controllable)this.steer(targetX);
    if(this.phase==='march'){
      const alpha=pt(Math.min(1,this.time/this.marchSec));
      this.z=this.marchZ+(E[this.index].anchor+8-this.marchZ)*alpha;
      if(this.time+EPS>=this.marchSec)this.enterCombat('battle');return;
    }
    if(this.phase==='death'){
      if(this.time+EPS>=this.deathSec){if(this.index===3){this.change('won');this.feedback.push({cue:'victory',x:this.x,z:this.z,color:0xffdf56});}
        else this.march(this.index+1);}return;
    }
    this.invincible=Math.max(0,this.invincible-O);
    if(this.attack)this.attack.age=this.time-this.attack.startedAt;
    if (this.boss && this.phase === 'battle') {
      const casting = this.attack && this.attack.age < this.attack.warn + this.attack.hold;
      this.boss.movementPaused = Boolean(casting);
      this.boss.exposed = !casting;
    }
    dt(this.targets,O);
    if((this.tick-1)%12===0){
      if(this.packets.length>=1024)throw Error('Packet budget exceeded');
      this.packets.push({id:++this.shotId,x:this.x,previousX:this.x,z:7,previousZ:7,units:this.party.shots,
        power:this.party.power,gold:this.party.gold,passed:new Set()});
      this.feedback.push({cue:'shot',x:this.x,z:this.z-1,color:8450047});
    }
    for(const packet of this.packets){
      const before=this.feedback.length;ft(packet,packet.x,packet.z-(packet.gold?24:16)*O,this.targets,this.party,this.feedback);
      for(let i=before;i<this.feedback.length;i++){const effect=this.feedback[i];effect.z+=this.anchor;
        if(effect.defeated)this.record('enemy_defeated',{targetId:effect.targetId});}
    }
    this.packets=this.packets.filter(packet=>packet.units>0&&packet.z>-68);
    if(this.phase==='intro'){
      // Scripted opening: allow HP zero, but never skip the scheduled final slam.
      // Ordinary boss fights below have no HP floor or minimum duration.
      if(this.tick>=648){this.entryX=this.x;this.change('flight');this.targets=[];
        this.feedback.push({cue:'impact',x:0,z:-321,color:0xffac35});}return;
    }
    if(this.phase==='desert'){
      const alive=this.targets.filter(target=>ut(target)&&target.hp>0);
      if(!alive.length)this.march(0);else if(alive.some(target=>target.z>=RULES.breachZ))this.lose('敵が防衛線を突破しました');
      else if(this.time>=RULES.desertLimitSec)this.lose('防衛時間が終了しました');return;
    }
    // A lethal friendly hit cancels all boss/escort damage in the same tick.
    if(this.boss?.hp===0){this.defeatedBoss();return;}
    this.bossAttack();
    for(const target of this.targets){if(!target.escort||target.hp<=0||target.z<RULES.breachZ)continue;
      this.hitPlayer(target.id);target.hp=0;this.record('escort_breach',{targetId:target.id});}
    if(this.lives<=0)this.lose('砲台の耐久が尽きました');else if(this.time>=this.timeLimit)this.lose('戦闘時間が終了しました');
  }
}
export {st,E,D,ct,lt,ut,dt,ft,O,pt,mt,ht,gt,RULES};
