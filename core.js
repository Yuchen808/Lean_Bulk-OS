/* Lean Bulk OS 核心：食物表、营养计算、同步合并引擎。
   index.html 和 agent 写入工具 tools/lb.mjs 共用这一份，保证两边算出来的一样。 */
// 每 100g 生重
const SRC={
  cb:{n:'鸡胸',p:24,f:1.5,k:110,A:130,B:165},
  ct:{n:'去皮鸡腿',p:20,f:5,k:125,A:152,B:192},
  pm5:{n:'猪肉末 5%',p:21,f:5,k:130,A:140,B:180},
  pm10:{n:'猪肉末 10%',p:19.5,f:10,k:175,A:152,B:192},
  pt:{n:'猪里脊',p:22,f:3,k:120,A:138,B:178},
  sal:{n:'三文鱼',p:20,f:13,k:200,A:142,B:182,fish:1,oily:1},
  basa:{n:'巴沙鱼',p:15,f:3,k:90,A:182,B:230,fish:1},
  beef:{n:'牛肉（瘦）',p:22,f:5,k:135,A:140,B:180},
  lamb:{n:'羊肉（腿肉）',p:20,f:9,k:160,A:155,B:195},
  tky:{n:'火鸡胸',p:24,f:1,k:105,A:130,B:165},
  pork:{n:'猪肉（肩）',p:19,f:10,k:170,A:160,B:205}
};
// 220g 熟米饭 + 200g 蔬菜 + 10ml 油
const BASE={p:8.9,c:72,f:10.1,k:427,fib:6.9};
const FIXED={
  snack:{n:'Skyr',time:'15:00',d:'150g Skyr',p:16,c:6,f:0.3,k:95,fib:0,fol:15,b12:.75,ca:195,fe:.15,pot:225,mg:18,zn:.75}
};
const EXTRAS=[
  {n:'香蕉',p:1.3,c:27,f:.4,k:105,fib:3,vc:10,va:4,fol:24,ca:6,fe:.3,pot:420,mg:32,zn:.2},
  {n:'苹果',p:.4,c:25,f:.3,k:95,fib:4,vc:8,va:5,fol:5,ca:11,fe:.2,pot:190,mg:9,zn:.1},
  {n:'梨',p:.6,c:24,f:.2,k:91,fib:5,vc:7,fol:11,ca:14,fe:.3,pot:186,mg:11,zn:.2},
  {n:'奇异果',p:.8,c:11,f:.4,k:46,fib:2.3,vc:56,va:3,fol:19,ca:26,fe:.2,pot:233,mg:13,zn:.1},
  {n:'30g 杏仁',p:6.3,c:6.5,f:15,k:175,fib:3.7,fol:15,ca:80,fe:1.1,pot:220,mg:80,zn:.9},
  {n:'贝果',p:10,c:50,f:1.5,k:260,fib:2.5,fol:50,ca:20,fe:3,pot:100,mg:25,zn:.8},
  {n:'150g 米饭',p:4,c:42,f:.4,k:195,fib:.6,fol:4,ca:15,fe:.3,pot:50,mg:18,zn:.75},
  {n:'全麦吐司',p:2.5,c:9.1,f:.6,k:54,fib:1.5,fol:10,ca:24,fe:.6,pot:60,mg:18,zn:.4},
  {n:'Sultana scone',p:5.3,c:39.3,f:8.1,k:253,fib:1.1},
  {n:'Skyr 碗',p:28,c:55,f:6,k:400,fib:6,vc:15,fol:30,b12:1,ca:300,fe:1.5,pot:450,mg:60,zn:2,snack:1},
  {n:'三文鱼 bagel',p:24,c:50,f:13,k:420,fib:2.5,va:60,fol:50,b12:1.8,vd:4,ca:60,fe:3,pot:250,mg:35,zn:1.2,snack:1,oily:1},
  {n:'鹰嘴豆泥+皮塔',p:13,c:55,f:15,k:400,fib:10,vc:5,fol:90,ca:80,fe:3,pot:350,mg:70,zn:1.8,snack:1},
  {n:'Malt loaf+香蕉',p:6,c:65,f:2,k:300,fib:5,vc:10,fol:25,ca:60,fe:1.5,pot:500,mg:45,zn:.6,snack:1}
];
// 早餐食材：每 100g / 100ml；按个 / 根计的用 per = 每个的克数
const FOOD={
  egg:{n:'全蛋',unit:'个',per:50,step:1,def:1,p:12.6,c:.7,f:9.5,k:143,fib:0},
  ew:{n:'蛋白液',unit:'ml',step:50,def:150,p:10.9,c:.7,f:.2,k:52,fib:0},
  oat:{n:'燕麦',unit:'g',step:10,def:40,p:13,c:60,f:7,k:379,fib:10},
  milk:{n:'全脂牛奶',unit:'ml',step:50,def:200,p:3.4,c:4.7,f:3.6,k:64,fib:0},
  sd:{n:'Sourdough',unit:'g',step:25,def:50,p:9,c:50,f:1.5,k:260,fib:3},
  ban:{n:'香蕉',unit:'根',per:120,step:.5,def:1,p:1.1,c:23,f:.3,k:89,fib:2.6},
  pb:{n:'花生酱',unit:'g',step:5,def:15,p:25,c:13,f:50,k:600,fib:6},
  honey:{n:'蜂蜜',unit:'g',step:5,def:10,p:.3,c:82,f:0,k:304,fib:0},
  oil:{n:'油',unit:'ml',step:5,def:5,p:0,c:0,f:91,k:820,fib:0},
  skyr:{n:'Skyr',unit:'g',step:50,def:150,p:11,c:4,f:.2,k:63,fib:0},
  bagel:{n:'贝果',unit:'个',per:95,step:.5,def:1,p:10.5,c:52.6,f:1.6,k:274,fib:2.6},
  wt:{n:'全麦吐司',unit:'片',per:24,step:.5,def:1,p:10.6,c:37.8,f:2.3,k:227,fib:6.4}
};
for(const id in SRC){const x=SRC[id];FOOD[id]={n:x.n,unit:'g',step:10,def:x.A,p:x.p,c:0,f:x.f,k:x.k,fib:0,raw:1}}
Object.assign(FOOD,{
  rice:{n:'米饭',unit:'g',step:20,def:220,p:2.7,c:28,f:.3,k:130,fib:.4,cooked:1},
  veg:{n:'混合蔬菜',unit:'g',step:50,def:200,p:1.5,c:5,f:.2,k:25,fib:3,veg:1},
  v_broc:{n:'西兰花',unit:'g',step:50,def:200,p:2.8,c:4,f:.4,k:34,fib:2.6,veg:1},
  v_spin:{n:'菠菜',unit:'g',step:50,def:150,p:2.9,c:1.4,f:.4,k:23,fib:2.2,veg:1},
  v_carr:{n:'胡萝卜',unit:'g',step:50,def:100,p:.9,c:7,f:.2,k:41,fib:2.8,veg:1},
  v_pep:{n:'甜椒',unit:'g',step:50,def:100,p:1,c:4.7,f:.3,k:31,fib:2.1,veg:1},
  v_tom:{n:'番茄',unit:'g',step:50,def:150,p:.9,c:2.7,f:.2,k:18,fib:1.2,veg:1},
  v_cuc:{n:'黄瓜',unit:'g',step:50,def:150,p:.7,c:3,f:.1,k:15,fib:.5,veg:1},
  v_let:{n:'生菜',unit:'g',step:50,def:100,p:1.2,c:1.2,f:.3,k:17,fib:2.1,veg:1},
  v_cab:{n:'卷心菜',unit:'g',step:50,def:200,p:1.3,c:3.3,f:.1,k:25,fib:2.5,veg:1},
  v_bean:{n:'四季豆',unit:'g',step:50,def:150,p:1.8,c:4.3,f:.2,k:31,fib:2.7,veg:1},
  v_mush:{n:'蘑菇',unit:'g',step:50,def:150,p:3.1,c:2.3,f:.3,k:22,fib:1,veg:1},
  v_cour:{n:'西葫芦',unit:'g',step:50,def:150,p:1.2,c:2.1,f:.3,k:17,fib:1,veg:1},
  v_bok:{n:'小白菜',unit:'g',step:50,def:200,p:1.5,c:1.2,f:.2,k:13,fib:1,veg:1},
  v_frz:{n:'冷冻混合蔬菜',unit:'g',step:50,def:200,p:3,c:10,f:.5,k:60,fib:4,veg:1},
  v_asp:{n:'芦笋',unit:'g',step:50,def:150,p:2.2,c:3.9,f:.1,k:20,fib:2.1,veg:1},
  tato:{n:'土豆',unit:'g',step:50,def:250,p:2,c:17,f:.1,k:77,fib:1.8,cooked:1},
  swp:{n:'红薯',unit:'g',step:50,def:250,p:1.6,c:20,f:.1,k:86,fib:3,cooked:1}
});
const VEG_IDS=Object.keys(FOOD).filter(id=>FOOD[id].veg);
// 微量营养，每 100g / 100ml（USDA / 英国食物成分表的近似值，只作趋势参考）
const MICRO={
  egg:{va:160,fol:47,b12:.9,vd:2.5,ca:56,fe:1.75,pot:138,mg:12,zn:1.3},
  ew:{fol:4,b12:.09,ca:7,fe:.08,pot:163,mg:11},
  oat:{fol:32,ca:52,fe:4.3,pot:362,mg:138,zn:3.6},
  milk:{va:20,fol:5,b12:.45,ca:120,pot:150,mg:11,zn:.4},
  sd:{fol:30,ca:60,fe:1.5,pot:120,mg:25,zn:.8},
  wt:{fol:42,ca:100,fe:2.5,pot:250,mg:75,zn:1.75},
  ban:{vc:8.7,va:3,fol:20,ca:5,fe:.26,pot:358,mg:27,zn:.15},
  pb:{fol:87,ca:49,fe:1.9,pot:560,mg:170,zn:2.8},
  skyr:{fol:10,b12:.5,ca:130,fe:.1,pot:150,mg:12,zn:.5},
  cb:{va:9,fol:4,b12:.2,vd:.1,ca:5,fe:.4,pot:330,mg:28,zn:.7},
  ct:{va:20,fol:8,b12:.4,vd:.1,ca:8,fe:.8,pot:260,mg:23,zn:1.8},
  pm5:{fol:3,b12:.7,vd:.5,ca:10,fe:.9,pot:350,mg:24,zn:2.5},
  pm10:{fol:3,b12:.7,vd:.6,ca:12,fe:.9,pot:300,mg:21,zn:2.4},
  pt:{b12:.5,vd:.5,ca:5,fe:1,pot:400,mg:27,zn:1.9},
  sal:{va:58,fol:26,b12:3.2,vd:7,ca:9,fe:.34,pot:360,mg:27,zn:.4},
  basa:{va:10,b12:1,vd:1,ca:10,fe:.3,pot:200,mg:20,zn:.3},
  beef:{fol:6,b12:2,vd:.1,ca:6,fe:2.2,pot:340,mg:22,zn:4.5},
  lamb:{fol:5,b12:2.2,vd:.1,ca:10,fe:1.8,pot:300,mg:22,zn:4},
  tky:{fol:7,b12:.5,vd:.2,ca:8,fe:.7,pot:300,mg:28,zn:1.2},
  pork:{fol:4,b12:.7,vd:.6,ca:12,fe:1,pot:320,mg:21,zn:3},
  rice:{fol:3,ca:10,fe:.2,pot:35,mg:12,zn:.5},
  veg:{vc:15,va:200,fol:40,ca:30,fe:.6,pot:250,mg:18,zn:.4},
  v_broc:{vc:89,va:31,fol:63,ca:47,fe:.7,pot:316,mg:21,zn:.4},
  v_spin:{vc:28,va:469,fol:194,ca:99,fe:2.7,pot:558,mg:79,zn:.5},
  v_carr:{vc:6,va:835,fol:19,ca:33,fe:.3,pot:320,mg:12,zn:.2},
  v_pep:{vc:128,va:157,fol:46,ca:7,fe:.4,pot:211,mg:12,zn:.25},
  v_tom:{vc:14,va:42,fol:15,ca:10,fe:.3,pot:237,mg:11,zn:.17},
  v_cuc:{vc:3,va:5,fol:7,ca:16,fe:.3,pot:147,mg:13,zn:.2},
  v_let:{vc:4,va:436,fol:136,ca:33,fe:1,pot:247,mg:14,zn:.2},
  v_cab:{vc:37,va:5,fol:43,ca:40,fe:.5,pot:170,mg:12,zn:.2},
  v_bean:{vc:12,va:35,fol:33,ca:37,fe:1,pot:211,mg:25,zn:.24},
  v_mush:{vc:2,fol:17,b12:.04,vd:.2,ca:3,fe:.5,pot:318,mg:9,zn:.5},
  v_cour:{vc:18,va:10,fol:24,ca:16,fe:.4,pot:261,mg:18,zn:.3},
  v_bok:{vc:45,va:223,fol:66,ca:105,fe:.8,pot:252,mg:19,zn:.2},
  v_frz:{vc:10,va:300,fol:40,ca:25,fe:.8,pot:200,mg:20,zn:.5},
  v_asp:{vc:5.6,va:38,fol:52,ca:24,fe:2.1,pot:202,mg:14,zn:.5},
  tato:{vc:10,fol:10,ca:5,fe:.3,pot:420,mg:23,zn:.3},
  swp:{vc:20,va:960,fol:6,ca:30,fe:.6,pot:475,mg:27,zn:.3}
};
for(const id in MICRO)Object.assign(FOOD[id],MICRO[id]);
// 熟重版：meal prep 之后只能称熟重。生→熟的出品率（肉约 75%，鱼约 80%），营养按 生重值 ÷ 出品率 换算
const YIELD={cb:.75,ct:.75,pm5:.75,pm10:.75,pt:.75,sal:.8,basa:.8,beef:.72,lamb:.7,tky:.75,pork:.72};
for(const id in SRC){const R=FOOD[id],y=YIELD[id],C={n:R.n,unit:'g',step:10,def:Math.round(R.def*y/10)*10,cooked:1,rawOf:id};
  for(const x of ['p','c','f','k','fib','vc','va','fol','b12','vd','ca','fe','pot','mg','zn'])if(R[x]!=null)C[x]=+(R[x]/y).toFixed(2);
  FOOD[id+'_ck']=C;R.ckOf=id+'_ck'}
// NHS / 英国 RNI，成年男性每天
const NUT=[
  ['fib','膳食纤维','g',30],['vc','维生素 C','mg',40],['va','维生素 A','µg',700],['fol','叶酸','µg',200],
  ['b12','维生素 B12','µg',1.5],['vd','维生素 D','µg',10],['ca','钙','mg',700],['fe','铁','mg',8.7],
  ['pot','钾','mg',3500],['mg','镁','mg',300],['zn','锌','mg',9.5]
];
const ZERO=()=>{const t={p:0,c:0,f:0,k:0};for(const[x]of NUT)t[x]=0;return t};
const BF_IDS=['egg','ew','oat','milk','sd','ban','pb','oil','skyr'];
// 自定义加餐能直接选的食材
const SNACK_IDS=['sd','bagel','pb','honey','ban','skyr','oat','milk','egg','rice'];
function sumItems(items){const t=ZERO();for(const it of items){const F=food(it);if(!F)continue;const g=it[1]*(F.per||1);for(const x in t)t[x]+=(F[x]||0)*g/100}return t}
const descItems=items=>items.map(it=>{const F=food(it);return `${F.n} ${fmtAmt(F,it[1])}`}).join(' · ');
// 自定义加餐 → 记进某天的「额外」：存当时算好的营养 + 配方
function snackEntry(sn){const t=sumItems(sn.items);for(const x in t)t[x]=Math.round(t[x]*10)/10;return {n:sn.n,...t,snack:1,items:sn.items.map(x=>x.slice())}}
const MEAT_IDS=Object.keys(SRC),SIDE_IDS=['rice','tato','swp','veg','oil','egg'];
const BF_PRESETS=[
  {n:'yw香蕉奶昔',items:[['milk',350],['oat',75],['cx',15,{n:'奇亚籽',p:16.5,c:42,f:30.7,k:486,fib:34,ca:631,mg:335,zn:4.6,est:1}],['ban',1]]},
  {n:'燕麦蛋白',items:[['egg',1],['ew',250],['oat',60],['milk',200]]},
  {n:'3 全蛋',items:[['egg',3],['oil',5]]},
  {n:'Sourdough + 香蕉 + 花生酱',items:[['sd',100],['ban',1],['pb',20]]}
];
// 练前 / 早餐：默认都是 yw香蕉奶昔（2026-12-13 起不加花生酱：牛奶 350 + 燕麦 75 + 奇亚籽 15 + 香蕉 1），可以按天改
const PRE_PRESETS=[
  {n:'yw香蕉奶昔',items:[['milk',350],['oat',75],['cx',15,{n:'奇亚籽',p:16.5,c:42,f:30.7,k:486,fib:34,ca:631,mg:335,zn:4.6,est:1}],['ban',1]]},
  {n:'香蕉 + 全麦吐司',items:[['ban',1],['wt',1]]},
  {n:'Sourdough + 香蕉 + 花生酱',items:[['sd',50],['ban',1],['pb',15]]}
];
const PRE_IDS=['ban','wt','sd','pb','honey','bagel','oat','milk','skyr'];
const WEEK_ROT={1:['cb','pm5'],2:['cb','sal'],3:['pm5','cb'],4:['cb','cb'],5:['pm5','cb'],6:['cb','basa'],0:['cb','pm5']};
// 训练课表（double progression：最后一组次数到上限 → 下次加重）
// [id, 名字, 次数下限, 上限, 加重步长, 组数, 超级组标签]；2026-11-23 改版，同一动作在两天里共用一个 id（进度连着记）
const PLAN_FROM='2026-11-23';
const PLAN={
  // 2026-12-13 起 5 天轮换（D1–D5）。D1 加背：下拉 4 组 + 单臂划船 3 组/侧；
  // 砍掉器械推胸和侧平举（侧平举 D3/D4/D5 都有，三头 D2/D4/D5 都有）
  D1:{n:'全身 A',ex:[
    ['d1b','高位下拉',8,10,2.5,4],['d1k','坐地单臂绳索下拉',8,12,1.25,3],['d1a','平板哑铃卧推',6,8,2,3],
    ['d1c','史密斯深蹲 / 腿举',8,10,2.5,3],['d1h','绳索单臂臂屈伸',8,12,1.25,3,'A1'],['d1m','坐地绳索弯举（手肘撑膝）',10,12,1.25,3,'A2'],['d1d','哑铃侧平举',12,15,1,3]]},
  D2:{n:'全身 B',ex:[
    ['d2a','高倾角史密斯推举',8,10,2.5,3],['d2b_scr','坐姿宽握绳索划船',8,12,2.5,4],['d2c_bb','杠铃 RDL',6,10,2.5,3],['d2e_lp','腿举',8,12,5,3],
    ['d2f','绳索反向飞鸟',12,15,1.25,2],['d2g_ez','反握 EZ 杆仰卧臂屈伸',8,12,2.5,3,'A1'],['d2h','背向绳索单臂弯举',10,12,1.25,3,'A2']]},
  D3:{n:'全身 C',ex:[
    ['d3a','史密斯平推',8,10,2.5,3],['d3b','反握高位下拉',8,10,2.5,3],['d3h','保加利亚分腿蹲',8,10,2,3],['d2e','腿举机提踵',12,15,5,3],
    ['d3d','绳索面拉',12,15,2.5,3],['d3g','绳索站姿单臂 Y 举',12,15,1.25,4],['d3e','绳索卷腹',12,15,2.5,2]]},
  D4:{n:'全身 D',ex:[
    ['d4a','器械推肩',8,10,2.5,3],['d1k','坐地单臂绳索下拉',8,12,1.25,3],['dlc','坐姿绳索单腿弯举',10,12,1.25,3],['d4g','哑铃行走箭步蹲',10,10,2,3],
    ['d2f','绳索反向飞鸟',12,15,1.25,3,'A1'],['d1d','哑铃侧平举',12,15,1,4,'A2'],['d4e','直杆三头下压',10,12,2.5,2,'B1'],['d4d','交叉锤式弯举',10,12,1,3,'B2']]},
  // 2026-12-13 新增：第五天只打他说的三个弱项 —— 上胸、腿（股四为主）、肩臂
  // 没有哈克机，股四就用史密斯：脚往前站 + 脚跟垫高，膝盖过脚尖，全程不靠腰
  D5:{n:'全身 E · 弱项',ex:[
    ['d5a','上斜哑铃卧推',6,8,2,4],['d3c','哑铃箭步蹲',8,10,2,4],['dlc','坐姿绳索单腿弯举',10,12,1.25,3],
    ['d3f','单臂绳索侧平举',12,15,1.25,3],['d5e','站姿提踵（前脚掌踩杠铃片）',15,20,2,3],
    ['d5f','单臂绳索下压（直接抓绳球）',10,12,1.25,3,'A1'],['d5c','站姿 EZ 杆弯举',10,12,2.5,3,'A2']]}
};
// 可替换动作：同一个位置换成别的动作，各自记各自的进度（旧课表的动作也放这里）
const ALT={
  d2b_scr:[['d2b','哑铃单臂划船',8,10,2]],
  // 2026-12-13：D2 三头换成自由重量的反握 EZ 杆仰卧臂屈伸（他说的），绳索版留作替换
  d2g_ez:[['d2g','绳索 EZ 杆仰卧臂屈伸',8,12,2.5]],
  d2c_bb:[['d2c','哑铃 RDL',8,12,2.5]],
  d2h:[['d2d','绳索 EZ 杆弯举',10,12,2.5],['d2d_uc','单臂绳索弯举',10,12,1.25],['d2d_db','哑铃弯举',10,12,1]],
  d1a:[['d1f','器械推胸',8,10,5]],
  // 2026-12-13：D1 第二个从单臂划船改成坐在地上的单臂绳索下拉（他说的；12/12 跟练谭成义的版本背阔感觉最强）
  d1k:[['d4b','单臂划船（哑铃 / 绳索）',8,10,2]],
  // 2026-12-13：D1 的弯举也换成站姿 EZ 杆（他说今天 EZ 杆感觉不错），和 D5 共用进度；上斜哑铃弯举留作替换
  d5c:[['d1g','上斜哑铃弯举',10,12,1]],
  // 2026-12-13：D3 第三个从登箱 / 箭步蹲改成保加利亚分腿蹲（他说的）；箭步蹲现在归 D5
  d3h:[['d3c','哑铃箭步蹲',8,10,2]],
  // 2026-12-13：D4 / D5 的腿弯举他实际做的是坐着的绳索单腿弯举，统一成一个动作 dlc；站姿、俯卧、早安式留作替换
  // 2026-12-13：D5 提踵改成站姿自重提踵，前脚掌踩杠铃片、脚跟悬空（他说的）。次数做到 20 以上就手拿哑铃加重；腿举机提踵留作替换
  // 2026-12-13：D5 三头改成单臂绳索下压，什么都不挂，直接抓绳子末端的小球（他说的）；直杆下压留作替换。06、07 都是 3 组
  d5f:[['d4e','直杆三头下压',10,12,2.5]],
  // 2026-12-13：D1 弯举再改成坐在龙门架前的地上、手肘撑在膝盖上的绳索弯举（他说的），类似牧师凳；EZ 杆和上斜弯举留作替换
  d1m:[['d5c','站姿 EZ 杆弯举',10,12,2.5],['d1g','上斜哑铃弯举',10,12,1]],
  d5e:[['d2e','腿举机提踵',12,15,5]],
  dlc:[['d4f','绳索站姿单腿弯举',10,12,1.25],['d5d','俯卧绳索腿弯举',10,12,1.25],['d5d_sc','坐姿腿弯举（器械）',10,12,5],['d4c','早安式',10,12,2]],
  // 2026-12-13：D5 第二个从史密斯深蹲改成箭步蹲（他说的）；箭步蹲用 d3c（以前 D3 的登箱 / 箭步蹲），进度连着算。深蹲留作替换
  d3c:[['d5b','史密斯深蹲（脚前伸 + 垫脚跟）',8,10,2.5],['d5b_le','坐姿腿屈伸',10,12,5]],  // 不放 d2e_lp：它是 D2 的主项，最近一直在练，会把这个位置默认顶成腿举（12/13 D5 就是这样）

};
// 换了主项的位置：这一天之前练的替换动作不再顶掉新主项（否则旧动作最近练过，位置默认还是旧的）
// d4a：他一直用的是推肩器械（12/13 说的），只改名，历史就是器械的数
const SLOT_SINCE={d1m:'2026-12-13',d5f:'2026-12-13',d5e:'2026-12-13',dlc:'2026-12-13',d3h:'2026-12-13',d1k:'2026-12-13',d5c:'2026-12-13',d3c:'2026-12-13',d2g_ez:'2026-12-13'};
// 单侧动作：左右各记一组
const UNI=new Set(['d2b','d2d_uc','d2h','d4b','d4f','d3f','d3g','d5d','d1h','d1k','d3h','dlc','d4d','d5f']);
const ALL_EX=[];for(const k in PLAN)for(const e of PLAN[k].ex)for(const x of[e,...(ALT[e[0]]||[])])if(!ALL_EX.some(y=>y[0]===x[0]))ALL_EX.push(x);
const OLD=[['杠铃深蹲',71.3,6],['卧推',61.3,9],['硬拉',81.3,8]];

/* ---------- 跑步：Ranelagh Half 21 周（2026-12-14 周一起，2027-05-09 周日比赛） ----------
   2026-12-16 改：4×4 挪到周三（健身改成周二、四、五、六、日）。
   2026-12-13 改：周四一律改 4×4；原来周四的稳跑 / 目标配速挪进周日长跑的后半段。
   减量周（4、8、12、18）和赛前（20）周四减成 3×4 / 2×4；测试周（14）和比赛周（21）周四照原计划轻松跑。
   一周三跑：[周一, 周三, 周日]（12/16 改）。'N×4' = 间歇，其余按文字。 */
const RUN_FROM='2026-12-14',RUN_RACE='2027-05-09';
const RUN_WEEKS=[
  ['25 分钟轻松','4×4','35 分钟轻松'],
  ['25–30 分钟轻松','4×4','40 分钟轻松'],
  ['30 分钟轻松','4×4','45 分钟轻松'],
  ['25 分钟轻松','3×4','35–40 分钟轻松（减量）'],
  ['30 分钟轻松','4×4','50 分钟轻松'],
  ['30 分钟轻松','4×4','55 分钟轻松'],
  ['30 分钟轻松','4×4','60 分钟轻松'],
  ['25–30 分钟轻松','3×4','45–50 分钟轻松（减量）'],
  ['30–35 分钟轻松','4×4','65 分钟，后半段含 2×6 分钟稳跑'],
  ['30–35 分钟轻松','4×4','70 分钟，后半段含 2×8 分钟稳跑'],
  ['35 分钟轻松','4×4','75 分钟，后半段含 3×6 分钟稳跑'],
  ['30 分钟轻松','3×4','60 分钟轻松（减量）'],
  ['35 分钟轻松','4×4','80 分钟，后半段含 2×10 分钟稳跑'],
  ['25–35 分钟轻松','25–35 分钟轻松','10 km 测试（没状态就轻松跑 60–75 分钟）'],
  ['30–35 分钟轻松','4×4','80–85 分钟，可含 2×6 分钟稳跑'],
  ['35 分钟轻松','4×4','90 分钟，后半段含 2×10 分钟目标配速'],
  ['30–35 分钟轻松','4×4','95 分钟，含 3×8 分钟目标配速，练补给'],
  ['30–35 分钟轻松','3×4','100–110 分钟轻松，最长跑（约 16–18 km）'],
  ['30 分钟轻松','4×4','75–80 分钟，含 2×8 分钟目标配速'],
  ['25–30 分钟轻松','2×4','50–60 分钟，含 2×5 分钟目标配速'],
  ['25 分钟轻松','20 分钟轻松（腿累可省掉）','08:30 Ranelagh Half · 21.1 km']
];
const RUN_PHASE=[[1,'打底'],[6,'延长周末那一跑'],[11,'半马专项与 10 km 检查'],[17,'最长跑、减量、比赛']];
const RUN_SLOT={1:0,3:1,0:2};
const INT_TXT=n=>`热身 10 分钟 → ${n} 次 × 4 分钟快跑（85–95% 最大心率）/ 中间 3 分钟慢跑 → 放松 5 分钟`;
// 某一天的计划跑：{w 第几周, i 0 周一 / 1 周三 / 2 周日, t 文字, kind easy|int|long|test|race, reps 间歇次数}；那天没跑步就 null
function runPlan(s){
  const k=Math.round((parse(s)-parse(RUN_FROM))/864e5);if(k<0)return null;
  const w=Math.floor(k/7);if(w>=RUN_WEEKS.length)return null;
  const i=RUN_SLOT[parse(s).getDay()];if(i==null)return null;
  const t=RUN_WEEKS[w][i],m=t.match(/^(\d)×4$/);
  const kind=m?'int':/Ranelagh/.test(t)?'race':/10 km 测试/.test(t)?'test':i===2?'long':'easy';
  return {w:w+1,i,t,kind,reps:m?+m[1]:0};
}
const runPhase=w=>{let p='';for(const[a,n]of RUN_PHASE)if(w>=a)p=n;return p};
// 有氧效率：每次心跳跑多少米（同样心率跑得更快 = 数字变大）
const metersPerBeat=r=>r&&r.km&&r.hr&&r.min?r.km*1000/(r.hr*r.min):null;
const paceStr=(min,km)=>{if(!min||!km)return'';const p=min/km,mm=Math.floor(p),ss=Math.round((p-mm)*60);return ss===60?`${mm+1}:00`:`${mm}:${pad(ss)}`};

const DEF=()=>({v:1,days:{},sessions:[],runs:[],custom:[],settings:{prot:165,kcal:2500,fat:65,trainDays:[1,2,4,5]}});

/* ---------- 日期 ---------- */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const TODAY=()=>iso(new Date());
const WD='日一二三四五六';
const monday=s=>{const d=parse(s);const k=(d.getDay()+6)%7;d.setDate(d.getDate()-k);return iso(d)};

/* ---------- 计算 ---------- */
const clone=a=>a.map(x=>x.slice());
const food=it=>it[2]?Object.assign({unit:'g',step:10},it[2]):FOOD[it[0]];
const fmtAmt=(F,a)=>{const v=+(+a).toFixed(1);return F.unit==='g'||F.unit==='ml'?`${v}${F.unit}`:`${v} ${F.unit}`};
const NAME={pre:'练前',bfast:'早餐',lunch:'午餐',dinner:'晚餐'},TIME={pre:'05:40',bfast:'07:30',lunch:'12:30',dinner:'19:00'};
function defMain(D,k){const m=D.meals[k];return [[m.src,m.g!=null?m.g:SRC[m.src][D.tpl]],['rice',220],['veg',200],['oil',10]]}
function getItems(D,k){if(k==='pre')return D.pre||PRE_PRESETS[0].items;if(k==='bfast')return D.bf||S.lastBf||BF_PRESETS[0].items;return D.meals[k].items||defMain(D,k)}
function meal(D,k){
  const items=getItems(D,k),t=ZERO();
  for(const it of items){const F=food(it),a=it[1];if(!F)continue;const g=a*(F.per||1);for(const x in t)t[x]+=(F[x]||0)*g/100}
  const d=items.length?items.map(it=>{const F=food(it);return `${F.n} ${fmtAmt(F,it[1])}${F.raw?' 生':F.cooked?' 熟':''}`}).join(' · '):'还没选';
  return {n:NAME[k],time:TIME[k],d,...t};
}
function slots(D){
  const out=[];
  if(D.train)out.push(['pre',meal(D,'pre')]);
  out.push(['bfast',meal(D,'bfast')]);
  out.push(['lunch',meal(D,'lunch')]);
  if(D.tpl==='A')out.push(['snack',FIXED.snack]);
  out.push(['dinner',meal(D,'dinner')]);
  return out;
}
function totals(D){
  const t=ZERO(),plan={p:0,k:0};
  for(const[k,m]of slots(D)){plan.p+=m.p;plan.k+=m.k;if(D.done[k])for(const x in t)t[x]+=m[x]||0}
  for(const e of D.extras)for(const x in t)t[x]+=e[x]||0;
  if(D.vitd)t.vd+=10;
  return {t,plan};
}

/* ---------- 某天的默认值（day() 和合并时的「虚拟基线」共用） ---------- */
function defaultDay(s,settings){
  const wd=parse(s).getDay();const [l,d]=WEEK_ROT[wd];
  const td=(settings&&Array.isArray(settings.trainDays))?settings.trainDays:[1,2,4,5];
  return {tpl:(wd===0||wd===6)?'B':'A',train:td.includes(wd),meals:{lunch:{src:l},dinner:{src:d}},done:{},extras:[]};
}

/* ---------- 同步引擎：云端 data.json 是唯一主数据 ----------
   合并 = 三方合并（基线 B = 上次和云端对齐的那份，L = 本机，R = 云端）：
   - 只有一边改了 → 用改了的那边；两边都没改 → 不动；两边改成一样 → 一样。
   - 两边都改了同一个字段 → prefer 那边赢（平时是本机，第一次迁移按 updatedAt 新的那边）。
   - 删除也是改动：基线有、一边删了、另一边没动 → 删掉（不会复活），所以不需要墓碑。
   - 对象逐字段递归；带 id 的数组（加餐 extras、训练 sessions、常用加餐 custom、候选 myFoods）按 id 合并；
     其他数组（食材 items 等）整体当一个值。
   - 不看设备时钟，只比内容；updatedAt 只是给旧版本 app 看的标记。 */
const LOCAL_ONLY=['born','bornFresh','cloudAt','updatedAt','_lid'];
const KEYED_PATHS=[/^days\.[^.]+\.extras$/,/^sessions$/,/^runs$/,/^custom$/,/^myFoods$/];
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function deq(a,b){
  if(a===b)return true;
  if(typeof a!==typeof b||a===null||b===null||typeof a!=='object')return a!==a&&b!==b;
  if(Array.isArray(a)!==Array.isArray(b))return false;
  if(Array.isArray(a)){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(!deq(a[i],b[i]))return false;return true}
  const ka=Object.keys(a).filter(k=>a[k]!==undefined),kb=Object.keys(b).filter(k=>b[k]!==undefined);
  if(ka.length!==kb.length)return false;for(const k of ka)if(!deq(a[k],b[k]))return false;return true;
}
const jclone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
const rid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
// 给数组元素补稳定 id。旧数据（没有 id）按内容 + 同内容第几个算，两台设备算出来一样；新加的用随机 id。
function ensureIds(arr,prefix,keyOf,fresh){
  if(!Array.isArray(arr))return;const seen={};
  for(const x of arr){if(!isObj(x)||x.id)continue;
    if(fresh){x.id=rid(prefix);continue}
    const k=keyOf(x);seen[k]=(seen[k]||0)+1;x.id=prefix+hashStr(k)+'.'+seen[k]}
  const used=new Set();for(const x of arr)if(isObj(x)){if(used.has(x.id))x.id=x.id+'~'+hashStr(JSON.stringify(x));used.add(x.id)}
}
const sessKey=x=>x.date+'|'+(x.ts||x.day||'');
const runKey=x=>x.date+'|'+(x.ts||x.kind||'');
// 补齐结构和 id（不改已有的值）。fresh=true：没 id 的都是刚加的，给随机 id。
function normalizeDoc(doc,fresh){
  if(!isObj(doc))return doc;
  if(!isObj(doc.days))doc.days={};
  if(!Array.isArray(doc.sessions))doc.sessions=[];
  if(!Array.isArray(doc.runs))doc.runs=[];
  if(!Array.isArray(doc.custom))doc.custom=[];
  if(!isObj(doc.settings))doc.settings={prot:165,kcal:2500,fat:65,trainDays:[1,2,4,5]};
  if(!Array.isArray(doc.settings.trainDays))doc.settings.trainDays=[1,2,4,5];
  if(doc.v==null)doc.v=1;
  for(const k in doc.days){const D=doc.days[k];if(!isObj(D)){delete doc.days[k];continue}
    const def=defaultDay(k,doc.settings);
    if(D.tpl==null)D.tpl=def.tpl;if(D.train==null)D.train=def.train;
    if(!isObj(D.meals))D.meals={};for(const m of['lunch','dinner'])if(!isObj(D.meals[m]))D.meals[m]={src:def.meals[m].src};else if(!D.meals[m].src)D.meals[m].src=def.meals[m].src;
    if(!isObj(D.done))D.done={};
    if(!Array.isArray(D.extras))D.extras=[];
    ensureIds(D.extras,'x',x=>JSON.stringify(x),fresh)}
  ensureIds(doc.sessions,'s',sessKey,fresh);
  ensureIds(doc.runs,'r',runKey,fresh);
  ensureIds(doc.custom,'c',x=>x.n||JSON.stringify(x),fresh);
  if(Array.isArray(doc.myFoods))ensureIds(doc.myFoods,'f',x=>x.n||JSON.stringify(x),fresh);
  sortSessions(doc.sessions);sortSessions(doc.runs);
  return doc;
}
function sortSessions(a){a.sort((x,y)=>{const p=x.date+(x.ts||''),q=y.date+(y.ts||'');return p<q?-1:p>q?1:0})}
// 云端文件能不能用：结构不对就绝不拿本机去覆盖它
function validateDoc(doc){
  if(!isObj(doc))return '不是 JSON 对象';
  if(!isObj(doc.days))return '没有 days';
  if(doc.sessions!=null&&!Array.isArray(doc.sessions))return 'sessions 不是数组';
  if(doc.runs!=null&&!Array.isArray(doc.runs))return 'runs 不是数组';
  if(doc.settings!=null&&!isObj(doc.settings))return 'settings 不对';
  for(const k in doc.days){if(!/^\d{4}-\d{2}-\d{2}$/.test(k))return '日期 key 不对：'+k;const D=doc.days[k];
    if(!isObj(D))return k+' 不是对象';
    if(D.extras!=null&&!Array.isArray(D.extras))return k+' extras 不是数组';
    if(D.meals!=null&&!isObj(D.meals))return k+' meals 不对';
    if(D.done!=null&&!isObj(D.done))return k+' done 不对'}
  for(const x of doc.sessions||[])if(!isObj(x)||!/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')||!isObj(x.sets))return '有一条训练格式不对';
  for(const x of doc.runs||[])if(!isObj(x)||!/^\d{4}-\d{2}-\d{2}$/.test(x.date||''))return '有一条跑步格式不对';
  return '';
}
function stripLocal(doc){const o={};for(const k in doc)if(!LOCAL_ONLY.includes(k))o[k]=doc[k];return o}
// 基线里没有的天，用这天的默认值当基线：本机只是「打开看过」生成的默认天不算改动
function baseFor(path,b,l,r,ctx){
  if(b!==undefined)return b;
  const m=path.match(/^days\.(\d{4}-\d{2}-\d{2})$/);
  if(m&&isObj(l)&&isObj(r))return defaultDay(m[1],ctx.settings);
  return undefined;
}
function merge3(b,l,r,prefer,path,ctx){
  path=path||'';ctx=ctx||{settings:(isObj(l)&&l.settings)||(isObj(r)&&r.settings)};
  b=baseFor(path,b,l,r,ctx);
  if(deq(l,r))return jclone(l);
  if(deq(l,b))return jclone(r);
  if(deq(r,b))return jclone(l);
  // 两边都改了
  if(isObj(l)&&isObj(r)){
    const bb=isObj(b)?b:{},out={};const keys=new Set([...Object.keys(r),...Object.keys(l)]);
    for(const k of keys){if(!path&&LOCAL_ONLY.includes(k))continue;
      const v=merge3(bb[k],l[k],r[k],prefer,path?path+'.'+k:k,ctx);if(v!==undefined)out[k]=v}
    return out}
  if(Array.isArray(l)&&Array.isArray(r)&&KEYED_PATHS.some(re=>re.test(path))){
    const bb=Array.isArray(b)?b:[],by=a=>{const m=new Map();for(const x of a)if(isObj(x)&&x.id)m.set(x.id,x);return m};
    const B=by(bb),L=by(l),R=by(r),order=[];
    for(const x of r)if(isObj(x)&&x.id&&!order.includes(x.id))order.push(x.id);
    // 本机新加的放在它在本机里前一个元素后面
    let prev=null;for(const x of l){if(!isObj(x)||!x.id)continue;if(!order.includes(x.id)){const i=prev?order.indexOf(prev):-1;order.splice(i+1,0,x.id)}prev=x.id}
    const out=[];for(const id of order){const v=merge3(B.get(id),L.get(id),R.get(id),prefer,path+'[]',ctx);if(v!==undefined)out.push(v)}
    if(path==='sessions'||path==='runs')sortSessions(out);
    return out}
  return jclone(prefer==='r'?r:l);
}
// 把 target 原地改成和 src 一样（保留对象身份：界面里拿着的 D、正在编辑的引用不会失效）
function patchInPlace(target,src,skip){
  for(const k of Object.keys(target))if(!(k in src)&&!(skip&&skip.includes(k)))delete target[k];
  for(const k of Object.keys(src)){const a=target[k],b=src[k];
    if(isObj(a)&&isObj(b))patchInPlace(a,b);
    else if(Array.isArray(a)&&Array.isArray(b)&&b.every(isObj)&&b.some(x=>x.id)){
      const m=new Map();for(const x of a)if(isObj(x)&&x.id)m.set(x.id,x);
      const nv=b.map(x=>{const o=x.id&&m.get(x.id);if(o){patchInPlace(o,x);return o}return jclone(x)});
      a.length=0;a.push(...nv)}
    else if(!deq(a,b))target[k]=jclone(b)}
  return target;
}
// 去掉「只是打开看过」的默认天：不推噪音上云端
// 别处（keep 里的文档）已经有的天不动，只去掉本机凭空生成的默认天
function pruneDefaultDays(doc,...keep){for(const k in doc.days)if(!keep.some(o=>o&&o.days&&o.days[k])&&deq(doc.days[k],defaultDay(k,doc.settings)))delete doc.days[k];return doc}
// 有没有真数据（不是只有默认值）
function hasRealData(doc){
  if(!isObj(doc)||!isObj(doc.days))return false;
  if((doc.sessions||[]).length||(doc.runs||[]).length)return true;
  for(const k in doc.days){const D=doc.days[k];if(!isObj(D))continue;
    if(D.w||D.water||D.creatine||D.vitd||(D.extras||[]).length||Object.values(D.done||{}).some(Boolean)||D.bf||D.pre)return true;
    if(D.meals&&Object.values(D.meals).some(m=>isObj(m)&&m.items))return true}
  return false;
}
// 逐天摘要：用来对比备份，确认没丢东西
function daySummary(doc){
  const o={};for(const k of Object.keys(doc.days||{}).sort()){const D=doc.days[k];
    o[k]={w:D.w??null,water:D.water??null,creatine:!!D.creatine,vitd:!!D.vitd,
      done:Object.keys(D.done||{}).filter(x=>D.done[x]).sort().join(','),
      extras:(D.extras||[]).map(e=>e.n).sort().join('|'),
      meals:['lunch','dinner'].map(m=>JSON.stringify((D.meals&&D.meals[m]&&D.meals[m].items)||null)).join(' / '),
      bf:JSON.stringify(D.bf||null),pre:JSON.stringify(D.pre||null)}}
  const s={};for(const x of doc.sessions||[]){s[x.date]=(s[x.date]||[]);s[x.date].push(x.day+':'+Object.keys(x.sets||{}).sort().join(','))}
  const r={};for(const x of doc.runs||[]){r[x.date]=(r[x.date]||[]);r[x.date].push((x.kind||'')+':'+(x.min||'')+':'+(x.km||'')+':'+(x.hr||''))}
  return {days:o,sessions:s,runs:r};
}
if(typeof module!=='undefined'&&module.exports)module.exports={};
