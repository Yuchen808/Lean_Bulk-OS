/* 冻结的旧 seed（2026-11-07 – 12-09 记饮食 / 训练的写法）。
   2026-12-10 起 app 不再加载这个文件：这些数据都已经在云端 data.json 里，启动时重跑旧 seed 会让加餐重复、把手改的值改回去（审计第 4 条）。
   只给 tests 用：在干净页面上跑一遍，造一份和线上同构的测试数据。以后记饮食走 tools/lb.mjs，不要再往这里加。 */
var SEED_1107=`Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,RPE\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Incline Bench Press (Smith Machine)",W,10.3,10.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Incline Bench Press (Smith Machine)",W,31.3,5.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Incline Bench Press (Smith Machine)",W,41.3,3.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Incline Bench Press (Smith Machine)",1,41.3,7.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Incline Bench Press (Smith Machine)",2,41.3,6.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Incline Bench Press (Smith Machine)",3,41.3,4.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Seated Wide-Grip Row (Cable)",1,24.9,12.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Seated Wide-Grip Row (Cable)",2,27.2,12.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Seated Wide-Grip Row (Cable)",3,29.5,7.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Romanian Deadlift (Dumbbell)",1,36.0,10.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Romanian Deadlift (Dumbbell)",2,45.0,11.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Romanian Deadlift (Dumbbell)",3,45.0,13.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Bicep Curl (Dumbbell)",1,6.8,10.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Bicep Curl (Dumbbell)",2,6.8,7.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Bicep Curl (Dumbbell)",3,6.8,8.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Bicep Curl (Dumbbell)",4,6.8,5.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Bicep Curl (Dumbbell)",D,6.8,7.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Bicep Curl (Dumbbell)",D,4.5,6.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Leg Press",W,91.0,8.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Leg Press",W,114.0,5.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Leg Press",1,125.0,8.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Leg Press",2,120.0,7.0,0,0.0,\n2026-11-07 12:39:17,"Whole Body_1B",49m,"Leg Press",3,114.0,10.0,0,0.0,`;
function runLegacySeeds(){
// 旧版 restoreRemote(merge=true) 的行为：云端为准，本机多的天 / 训练留下
function restoreRemote(r){const old=S;S=Object.assign(DEF(),JSON.parse(JSON.stringify(r)),{_lid:old._lid,born:old.born});
  for(const k in old)if(/^seed/.test(k)&&old[k]&&!S[k])S[k]=old[k];
  for(const k in old.days)if(!S.days[k])S.days[k]=old.days[k];
  for(const x of old.sessions||[])if(!S.sessions.some(y=>y.date===x.date))S.sessions.push(x);
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);normalizeDoc(S,false)}
if(!S.sessions.some(x=>x.ts==='2026-11-07 12:39:17')){try{importStrong(SEED_1107)}catch(e){}}
// 11/8 下午加餐：存成常用加餐，并记进 11/8（只跑一次）
if(!S.seed1108){const rec={n:'Sourdough 蜂蜜花生酱',items:[['sd',75],['honey',7],['pb',30]],snack:1};
  if(!S.custom.some(c=>c.n===rec.n))S.custom.push(rec);day('2026-11-08').extras.push(snackEntry(rec));S.seed1108=1;save()}
// 链接写入：#add=<base64url JSON {d:'YYYY-MM-DD',k:'dinner',items:[[名称,克数,{p,c,f,k}]]}>，整顿覆盖（重复打开不会加两遍）并标记吃了
// 11/8 晚餐（朋友做的）：整顿覆盖并打勾（只跑一次）
if(!S.seed1108d){const D=day('2026-11-08');setItems(D,'dinner',[
  ['cx',105,{n:'橄榄油蒜香鳕鱼',p:22,c:1,f:5.7,k:143,fib:0,est:1}],
  ['cx',455,{n:'番茄虾 gnocchi',p:4.8,c:23,f:2.9,k:133,fib:0,est:1}],
  ['cx',90,{n:'Padrón 青椒（橄榄油）',p:1.1,c:4.4,f:11,k:128,fib:0,est:1}],
  ['cx',250,{n:'chorizo pancetta 炖豆子',p:6,c:10,f:8,k:132,fib:0,est:1}]]);
  D.done.dinner=true;S.seed1108d=1;save()}
// 11/9 加餐：New York 芝麻贝果 + sour cream 30g（只跑一次，同时存成常用）
if(!S.seed1109s){const rec={n:'Sour cream 芝麻贝果',snack:1,items:[['bagel',1],['cx',30,{n:'Sour cream',p:2.5,c:3.5,f:20,k:200,ca:100,est:1}]]};
  day('2026-11-09').extras.push(snackEntry(rec));if(!S.custom.some(c=>c.n===rec.n))S.custom.push(rec);S.seed1109s=1;save()}
// 11/9 晚餐：lamb shawarma wrap + 2 个馕 + hummus + 大份沙拉 + 芝士饺子（覆盖并打勾，只跑一次）
if(!S.seed1109d){const D=day('2026-11-09');setItems(D,'dinner',[
  ['cx',350,{n:'Lamb shawarma wrap',p:11,c:22,f:10,k:220,fib:1.5,fe:1.2,zn:2,est:1}],
  ['cx',180,{n:'馕 ×2',p:8,c:50,f:6,k:300,fib:2.5,est:1}],
  ['cx',60,{n:'Hummus',p:7,c:14,f:18,k:250,fib:6,est:1}],
  ['cx',250,{n:'大份沙拉（带酱）',p:2,c:5,f:5,k:70,fib:2,vc:15,va:150,est:1}],
  ['cx',80,{n:'芝士饺子',p:9,c:28,f:12,k:260,fib:1,ca:120,est:1}]]);
  D.done.dinner=true;S.seed1109d=1;save()}
// 11/10 加班外卖 Casa Crunchy：午 Kensington High St、晚 King Cross（覆盖并打勾，只跑一次）
if(!S.seed1110){const D=day('2026-11-10');
  setItems(D,'lunch',[['cx',330,{n:'Casa Crunchy · Kensington High St',p:12,c:30,f:12,k:280,fib:1.5,ca:120,est:1}]]);
  setItems(D,'dinner',[['cx',310,{n:'Casa Crunchy · King Cross',p:14,c:31,f:17,k:330,fib:1.5,ca:150,est:1}]]);
  D.done.lunch=true;D.done.dinner=true;S.seed1110=1;save()}
// 11/11 全天：没吃早餐；午 年糕炒猪肉末、加餐 sourdough 花生酱香蕉、晚 乌冬炒蛋鸡胸猪肉白菜；肌酸 + 维生素（覆盖并打勾，只跑一次）
if(!S.seed1111){const D=day('2026-11-11');
  setItems(D,'lunch',[['cx',400,{n:'年糕',p:4,c:48,f:.5,k:215,fib:.5,est:1}],['pm5',180],['oil',10]]);
  setItems(D,'dinner',[['cx',300,{n:'乌冬面（包装净重）',p:3.5,c:28,f:.6,k:135,fib:1.2,est:1}],['egg',2],['cb',80],['pm5',120],
    ['cx',150,{n:'白菜',p:1.2,c:3.2,f:.2,k:16,fib:1.2,vc:27,ca:77,veg:1,est:1}],['cx',10,{n:'香油',p:0,c:0,f:100,k:884,est:1}]]);
  D.done={lunch:true,dinner:true};D.creatine=true;D.vitd=true;
  D.extras.push(snackEntry({n:'Sourdough 花生酱 + 香蕉',snack:1,items:[['sd',60],['pb',25],['ban',1]]}));
  S.seed1111=1;save()}
// 11/12 午 meal deal：鸡肉沙拉三明治 + For Goodness Shakes Protein 35g + 牛排味薯片（照包装标签，只覆盖午餐并打勾，只跑一次）
if(!S.seed1112){const D=day('2026-11-12');
  setItems(D,'lunch',[['cx',240,{n:'鸡肉沙拉三明治（malted bread）',p:12.6,c:18.7,f:4,k:166,fib:2.6}],
    ['cx',330,{n:'For Goodness Shakes Protein 35g 草莓',p:10.6,c:5.4,f:.2,k:66,ca:290}],
    ['cx',45,{n:'Flame Grilled Steak 薯片',p:6.9,c:53,f:31,k:524,fib:4}]]);
  D.done.lunch=true;S.seed1112=1;save()}
// 11/12 晚：乌冬面 300g 炒 2 个蛋 + 熟鸡胸 220g（lean）+ 白菜 150g + 油 10g + 一把洋葱碎（只覆盖晚餐并打勾，只跑一次）
if(!S.seed1112d){const D=day('2026-11-12');
  setItems(D,'dinner',[['cx',300,{n:'乌冬面（包装净重）',p:3.5,c:28,f:.6,k:135,fib:1.2,est:1}],['egg',2],
    ['cx',220,{n:'熟鸡胸肉（lean）',p:31,c:0,f:3.6,k:165,b12:.3,zn:1,est:1}],
    ['cx',150,{n:'白菜',p:1.2,c:3.2,f:.2,k:16,fib:1.2,vc:27,ca:77,veg:1,est:1}],
    ['cx',10,{n:'食用油',p:0,c:0,f:100,k:884,est:1}],
    ['cx',40,{n:'洋葱碎（一把）',p:1.1,c:9.3,f:.1,k:40,fib:1.7,vc:7,veg:1,est:1}]]);
  D.done.dinner=true;S.seed1112d=1;save()}
// 11/13 早餐：蛋白液 250ml + 燕麦 70g + 牛奶 200ml + 奇亚籽 15g + 蜂蜜 10g + 油 5ml（只覆盖早餐并打勾，只跑一次）
if(!S.seed1113b){const D=day('2026-11-13');
  setItems(D,'bfast',[['ew',250],['oat',70],['milk',200],
    ['cx',15,{n:'奇亚籽',p:16.5,c:42,f:30.7,k:486,fib:34,ca:631,mg:335,zn:4.6,est:1}],
    ['honey',10],['oil',5]]);
  D.done.bfast=true;S.seed1113b=1;save()}
// 11/13 午：生面条 150g（干重）+ 猪肉末 5% 250g + 蔬菜 100g + 全脂牛奶 200ml + 橄榄油 5ml（只覆盖午餐并打勾，只跑一次）
if(!S.seed1113l){const D=day('2026-11-13');
  setItems(D,'lunch',[['cx',150,{n:'生面条（干重）',p:12,c:72,f:1.3,k:350,fib:3,est:1}],['pm5',250],['veg',100],['milk',200],['oil',5]]);
  D.done.lunch=true;S.seed1113l=1;save()}
// 11/13 晚：熟米饭 320g + 鸡胸 200g 生 + 香肠 50g + 番茄 100g + 蔬菜 200g + sourdough 30g + 橄榄油 5ml（只覆盖晚餐并打勾，只跑一次）
if(!S.seed1113d){const D=day('2026-11-13');
  setItems(D,'dinner',[['rice',320],['cb',200],['cx',50,{n:'香肠',p:14,c:9,f:18,k:250,est:1}],['v_tom',100],['veg',200],['sd',30],['oil',5]]);
  D.done.dinner=true;S.seed1113d=1;save()}
// 11/13 D4 训练（Strong Whole Body_2B，正式组平均重量 × 平均次数；当天已有记录就不写，只跑一次）
if(!S.seed1113t){if(!S.sessions.some(x=>x.date==='2026-11-13')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  const L=st([[14,12],[14,10],[14,12]]),R=st([[14,11],[14,11],[14,8]]);
  S.sessions.push({date:'2026-11-13',day:'D4',src:'seed',sets:{
    d4a:st([[24,16],[28,7],[28,4],[16,4]]),
    d4b:{w:L.w,r:L.r,wR:R.w,rR:R.r},
    d4c:st([[51.3,12],[51.3,12],[51.3,16]]),
    d4d:st([[16,13],[16,8],[16,8]]),
    d4e:st([[9.1,12],[9.1,12],[9.1,12]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-13').train=true}
  S.seed1113t=1;save()}
// 11/14 午：鸡胸 215g 是 meal prep 后称的熟重，改成熟重版（只跑一次）
if(!S.seed1114l){const D=day('2026-11-14'),m=D.meals.lunch;
  if(m.items&&m.items.some(x=>x[0]==='cb'))m.items=m.items.map(x=>x[0]==='cb'?['cb_ck',x[1]]:x);
  else if(!m.items)m.items=[['cb_ck',215],['rice',280],['oil',5],['veg',200]];
  S.seed1114l=1;save()}
// 11/14 加餐：Conference 梨 1 个带皮 ~160g（只跑一次）
if(!S.seed1114s){const D=day('2026-11-14');
  D.extras.push(snackEntry({n:'Conference 梨（带皮）',snack:1,items:[['cx',160,{n:'Conference 梨（带皮）',p:.4,c:15.2,f:.1,k:57,fib:3.1,vc:4.3,fol:7,ca:9,fe:.2,pot:116,mg:7,zn:.1,est:1}]]}));
  S.seed1114s=1;save()}
// 11/14 加餐：绿猕猴桃 1 个 ~75g 果肉（只跑一次）
if(!S.seed1114s2){const D=day('2026-11-14');
  D.extras.push(snackEntry({n:'猕猴桃（绿）',snack:1,items:[['cx',75,{n:'猕猴桃（绿）',p:1.1,c:14.7,f:.5,k:61,fib:3,vc:92.7,fol:25,ca:34,fe:.3,pot:312,mg:17,zn:.1,est:1}]]}));
  S.seed1114s2=1;save()}
// 11/14 晚：西兰花 200g + 熟猪肉香肠 150g + 洋葱番茄 100g + 猪肉末 5% 生 100g + 熟米饭 280g + 油 5g（只覆盖晚餐并打勾，只跑一次）
if(!S.seed1114d){const D=day('2026-11-14');
  setItems(D,'dinner',[['v_broc',200],['cx',150,{n:'熟猪肉香肠',p:17,c:3,f:23,k:290,fib:0,est:1}],['cx',100,{n:'洋葱+番茄',p:1,c:5,f:.2,k:25,fib:1.3,est:1}],['pm5',100],['rice',280],['oil',5]]);
  D.done.dinner=true;S.seed1114d=1;save()}
// 11/15 早餐（打成糊）：蛋白液 250ml + 全蛋 1 + 全脂牛奶 300ml + 花生酱 25g + 香蕉 1 + 燕麦 70g + 奇亚籽 15g（只覆盖早餐并打勾，只跑一次）
if(!S.seed1115b){const D=day('2026-11-15');
  setItems(D,'bfast',[['ew',250],['egg',1],['milk',300],['pb',25],['ban',1],['oat',70],
    ['cx',15,{n:'奇亚籽',p:16.5,c:42,f:30.7,k:486,fib:34,ca:631,mg:335,zn:4.6,est:1}]]);
  D.done.bfast=true;S.seed1115b=1;save()}
// 11/15 午餐：三文鱼 120g + 橄榄油 10ml + 熟猪肉香肠 1 根 ~50g（5ml 油煎）+ 大白菜 200g + 米饭 280g（只覆盖午餐并打勾，只跑一次）
if(!S.seed1115l){const D=day('2026-11-15');
  setItems(D,'lunch',[['sal',120],['oil',15],
    ['cx',50,{n:'熟猪肉香肠（1 根估 50g）',p:17,c:3,f:23,k:290,fib:0,est:1}],
    ['cx',200,{n:'大白菜',p:1.2,c:3.2,f:.2,k:16,fib:1.2,vc:27,ca:50,est:1}],
    ['rice',280]]);
  D.done.lunch=true;S.seed1115l=1;save()}
// 11/15 晚餐：鸡胸 200g（生）+ 番茄 150g + 鹰嘴豆 65g（罐头沥干）+ 西兰花 165g + 米饭 290g（只覆盖晚餐并打勾，只跑一次）
if(!S.seed1115d){const D=day('2026-11-15');
  setItems(D,'dinner',[['cb',200],['v_tom',150],
    ['cx',65,{n:'鹰嘴豆（罐头沥干）',p:7,c:17,f:2.4,k:120,fib:6,fe:2,est:1}],
    ['v_broc',165],['rice',290]]);
  D.done.dinner=true;S.seed1115d=1;save()}
// 11/15 D1 训练（Strong Whole Body_1A，21:11 起 42 分钟；正式组平均重量 × 平均次数，热身组和递减组不算；当天已有记录就不写，只跑一次）
if(!S.seed1115t){if(!S.sessions.some(x=>x.date==='2026-11-15')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  S.sessions.push({date:'2026-11-15',day:'D1',src:'seed',sets:{
    d1a:st([[36,10],[36,8],[36,10]]),
    d1b:st([[48,10],[48,10],[48,10]]),
    d1c:st([[41.3,10],[41.3,11],[41.3,8]]),
    d1d:st([[12,16],[16,8]]),
    d1e:st([[9.1,13],[9.1,6]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-15').train=true}
  S.seed1115t=1;save()}
// 11/16 午餐：熟鸡胸 130g + 西兰花 100g + 洋葱番茄 100g + 米饭 280g + 橄榄油 5g（只覆盖午餐并打勾，只跑一次）
if(!S.seed1116l){const D=day('2026-11-16');
  setItems(D,'lunch',[['cb_ck',130],['v_broc',100],
    ['cx',100,{n:'洋葱+番茄',p:1,c:5,f:.2,k:25,fib:1.3,est:1}],
    ['rice',280],['oil',5]]);
  D.done.lunch=true;S.seed1116l=1;save()}
// 11/16 加餐：梨 1 个带皮 ~160g（只跑一次）
if(!S.seed1116s){const D=day('2026-11-16');
  D.extras.push(snackEntry({n:'梨（带皮）',snack:1,items:[['cx',160,{n:'梨（带皮）',p:.4,c:15.2,f:.1,k:57,fib:3.1,vc:4.3,fol:7,ca:9,fe:.2,pot:116,mg:7,zn:.1,est:1}]]}));
  S.seed1116s=1;save()}
// 11/16 晚餐：三文鱼 120g + 蛋白液 220ml + 全蛋 1 个 + mature cheddar 35g + 米饭 280g + 大白菜 200g + 橄榄油 5g（只覆盖晚餐并打勾，只跑一次）
if(!S.seed1116d){const D=day('2026-11-16');
  setItems(D,'dinner',[['sal',120],['ew',220],['egg',1],
    ['cx',35,{n:'Mature cheddar',p:25,c:.1,f:34,k:410,fib:0,ca:720,zn:3.6,est:1}],
    ['rice',280],
    ['cx',200,{n:'大白菜',p:1.2,c:3.2,f:.2,k:16,fib:1.2,vc:27,ca:50,est:1}],
    ['oil',5]]);
  D.done.dinner=true;S.seed1116d=1;save()}
// 11/17 Whole Body_1B（Strong 结算页只有最佳组，按最佳组近似；只跑一次）
if(!S.seed1117t){if(!S.sessions.some(x=>x.date==='2026-11-17')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a,est:1}};
  S.sessions.push({date:'2026-11-17',day:'D2',src:'seed',sets:{
    d2a:st([[41.3,8],[41.3,8],[41.3,8]]),
    d2b_scr:st([[29.5,12],[29.5,12],[29.5,12],[29.5,12]]),
    d2c:st([[50,14],[50,14],[50,14]]),
    d2d_db:st([[6.8,11],[6.8,11],[6.8,11]]),
    d2e_lp:st([[125,13],[125,13],[125,13]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-17').train=true}
  S.seed1117t=1;save()}
// 11/17 加餐：Waitrose sultana scone 1 个（包装标签：每个 253 kcal，约 75g；只跑一次）
if(!S.seed1117s){const D=day('2026-11-17');
  D.extras.push(snackEntry({n:'Sultana scone（Waitrose）',snack:1,items:[['cx',75,{n:'Sultana scone（Waitrose）',p:7,c:52.4,f:10.8,k:338,fib:1.5}]]}));
  S.seed1117s=1;save()}
// 11/17 加餐：sultana scone 再记 2 个（第 1 个被误删 + 又吃了 1 个；只跑一次）
if(!S.seed1117s2){const D=day('2026-11-17');
  for(let i=0;i<2;i++)D.extras.push({n:'Sultana scone',p:5.3,c:39.3,f:8.1,k:253,fib:1.1});
  S.seed1117s2=1;save()}
// 11/17 午餐：熟米饭 280 + 熟巴沙鱼 120 + 熟猪肉末 100 + 大白菜 200 + 橄榄油 10（只跑一次）
if(!S.seed1117l){const D=day('2026-11-17');
  setItems(D,'lunch',[['rice',280],['basa_ck',120],['pm5_ck',100],['cx',200,{n:'大白菜',p:1.2,c:2.2,f:.2,k:13,fib:1.2,vc:27,fol:79,ca:77,fe:.3,pot:238,mg:13,zn:.2,est:1}],['oil',10]]);
  D.done.lunch=true;S.seed1117l=1;save()}
// 11/17 晚餐：ribeye 225g 生（估）+ 干面 135g + 西兰花 200g + 橄榄油 5ml（只跑一次）
if(!S.seed1117d){const D=day('2026-11-17');
  setItems(D,'dinner',[['cx',225,{n:'Ribeye 牛扒（生重）',p:20,c:0,f:20,k:260,b12:2,fe:2,zn:4.5,pot:300,mg:20,est:1}],['cx',135,{n:'干面条',p:12,c:72,f:1.5,k:350,fib:3,fe:1.3,mg:30,zn:1,pot:180,est:1}],['v_broc',200],['oil',5]]);
  D.done.dinner=true;S.seed1117d=1;save()}
// 11/18 午餐：鸡胸黑胡椒蛋黄酱三明治 1 盒（240g）+ Goodness 巧克力蛋白奶昔 330ml + 牛排味薯片 45g（标签值，只跑一次）
if(!S.seed1118l){const D=day('2026-11-18');
  setItems(D,'lunch',[['cx',240,{n:'鸡胸黑胡椒蛋黄酱三明治',p:12.6,c:18.7,f:4,k:166,fib:2.6}],['cx',330,{n:'Goodness 巧克力蛋白奶昔',p:10.6,c:5,f:.3,k:66,ca:290,pot:240,b12:.17}],['cx',45,{n:'牛排味薯片',p:6.9,c:53,f:31,k:524,fib:4}]]);
  D.done.lunch=true;S.seed1118l=1;save()}
// 11/18 晚餐：熟鸡胸 170g + 干面 100g + 西兰花 140g + 橄榄油 10g（只跑一次）
if(!S.seed1118d){const D=day('2026-11-18');
  setItems(D,'dinner',[['cb_ck',170],['cx',100,{n:'干面条',p:12,c:72,f:1.5,k:350,fib:3,fe:1.3,mg:30,zn:1,pot:180,est:1}],['v_broc',140],['oil',11]]);
  D.done.dinner=true;S.seed1118d=1;save()}
// 11/19：浏览器数据被清后补回——11/07–11/18 每天水 3.5L + 肌酸 + 维生素 D（Yuchen 口述每天都满），只跑一次
if(!S.seedRestore1118){for(let d='2026-11-07';d<='2026-11-18';d=addD(d,1)){const D=day(d);D.water=Math.max(D.water||0,3500);D.creatine=true;D.vitd=true}
  S.seedRestore1118=1;save()}
// 11/19 晨重 70.1 kg，只跑一次
if(!S.seed1119w){const D=day('2026-11-19');if(!D.w)D.w=70.1;S.seed1119w=1;save()}
// 11/19：补回 11/07–11/18 晨重（估算，Yuchen 同意「大概就行」）。锚点：11/08 饮食方案 68.5、11/12 实称 69.1、「上周涨 0.68」、11/19 实称 70.1。只跑一次，已有的不覆盖
if(!S.seedW1118){const W={'2026-11-07':68.4,'2026-11-08':68.6,'2026-11-09':68.8,'2026-11-10':68.9,'2026-11-11':69.0,'2026-11-12':69.1,'2026-11-13':69.3,'2026-11-14':69.4,'2026-11-15':69.5,'2026-11-16':69.6,'2026-11-17':69.7,'2026-11-18':69.9};
  for(const d in W){const D=day(d);if(!D.w){D.w=W[d];D.wEst=1}}S.seedW1118=1;save()}
// 11/19：iOS 更新清掉本地数据后，按 Strong 截图补回 11/01、11/05、11/12 三次训练（只算正式组，热身 W / 递减 D 不算），只跑一次
if(!S.seedT1112){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  S.exNames=S.exNames||{};S.exNames['sx:Incline Bench Press (Dumbbell)']='Incline Bench Press (Dumbbell)';S.exNames['sx:Hammer Curl (Cable)']='Hammer Curl (Cable)';
  const add=(date,dayk,sets,name)=>{if(S.sessions.some(x=>x.date===date))return;S.sessions.push({date,day:dayk,src:'seed',name,sets});day(date).train=true};
  const L=st([[12,12],[12,12],[12,12]]),R=st([[12,11],[12,8],[12,9]]);
  add('2026-11-01','D1',{
    d1c:st([[41.3,8],[41.3,8],[41.3,6]]),
    d2b:{w:L.w,r:L.r,wR:R.w,rR:R.r},
    'sx:Incline Bench Press (Dumbbell)':st([[36,8],[32,8],[32,8]]),
    d1d:st([[12,8],[12,9],[8,12]]),
    'sx:Hammer Curl (Cable)':st([[6.8,8],[2.3,10],[4.5,10],[2.3,10],[4.5,8],[2.3,10]])},'Full Body Workout A');
  add('2026-11-05','D1',{
    d1a:st([[36,8],[36,6],[36,9]]),
    d1b:st([[48,8],[43,8],[43,6]]),
    d1c:st([[41.3,6],[41.3,9],[41.3,10]]),
    d1d:st([[12,13],[12,11]]),
    d1e:st([[6.8,14],[6.8,6]])},'Full Body_1A');
  add('2026-11-12','D3',{
    d3a:st([[41.3,7],[41.3,7],[41.3,8]]),
    d3b:st([[43,10],[43,10],[43,8]]),
    d3c:st([[36,10],[36,10],[36,10],[36,10]]),
    d3d:st([[13.6,20],[15.9,12],[13.6,15]]),
    d3e:st([[27.2,12]])},'Full Body_2A');
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);S.seedT1112=1;save()}
// 11/19 D3 训练（Whole Body_2A，Strong 截图；热身 / 递减组不算；绳索侧平举 6 组按前 3 左后 3 右），只跑一次
if(!S.seed1119t){if(!S.sessions.some(x=>x.date==='2026-11-19')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  const L=st([[2.3,12],[2.3,15],[2.3,10]]),R=st([[2.3,13],[2.3,12],[2.3,12]]);
  S.sessions.push({date:'2026-11-19',day:'D3',src:'seed',name:'Whole Body_2A',sets:{
    d3a:st([[41.3,9],[41.3,10],[41.3,14]]),
    d3b:st([[50,9],[50,9],[50,8]]),
    d3c:st([[40,12],[40,12],[40,12],[40,15]]),
    d3d:st([[15.9,18],[15.9,18],[15.9,16]]),
    d3e:st([[29.5,15]]),
    d3f:{w:L.w,r:L.r,wR:R.w,rR:R.r}}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-19').train=true}
  S.seed1119t=1;save()}
// 11/20 午：熟面条 320g（≈干重 140g，按熟重估）+ 熟鸡肉 140g（≈生鸡胸 187g）+ 西兰花 160g + 油 10g，只跑一次
if(!S.seed1120l){const D=day('2026-11-20');
  setItems(D,'lunch',[['cx',320,{n:'面条（熟）',p:4.5,c:25,f:0.6,k:130,fib:1.2,est:1}],['cb',187],['v_broc',160],['oil',10]]);
  D.done.lunch=true;S.seed1120l=1;save()}
// 11/20 下午加餐：plain bagel 1 个 + sour cream 25g，只跑一次
if(!S.seed1120s){const D=day('2026-11-20');
  D.extras.push(snackEntry({n:'Bagel + sour cream',snack:1,items:[['bagel',1],['cx',25,{n:'Sour cream',p:2.4,c:4.6,f:19,k:198,est:1}]]}));
  S.seed1120s=1;save()}
// 11/20 晚：Sols wine bar 外食（每道油都多，全部估算）：aioli 酸种吐司 + 煎蛋、熟牛排 180g + 彩椒酱、白金枪鱼 + 凤尾鱼 50g、pulled beef 意面 3/4 碟 + 帕玛森、额外用油约 15g，只跑一次
if(!S.seed1120d){const D=day('2026-11-20');
  setItems(D,'dinner',[['sd',70],['egg',1],['cx',20,{n:'Aioli',p:1,c:1,f:75,k:680,est:1}],
    ['cx',180,{n:'牛排（熟）',p:28,c:0,f:12,k:225,est:1}],['cx',40,{n:'彩椒酱',p:2,c:8,f:12,k:150,est:1}],
    ['cx',50,{n:'白金枪鱼 + 凤尾鱼（油浸）',p:25,c:0,f:10,k:190,est:1}],['v_pep',30],
    ['cx',260,{n:'Pulled beef 意面 + 帕玛森（3/4 碟）',p:10,c:20,f:9,k:205,est:1}],['oil',15]]);
  D.done.dinner=true;S.seed1120d=1;save()}
// 11/21 D4 训练（Whole Body_2B，Strong 截图；热身 / 递减组不算；单臂划船 6 组按前 3 左后 3 右；侧平举是新加的 2 组），只跑一次
if(!S.seed1121t){if(!S.sessions.some(x=>x.date==='2026-11-21')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  const L=st([[16,14],[16,12],[16,12]]),R=st([[16,10],[16,12],[16,12]]);
  S.sessions.push({date:'2026-11-21',day:'D4',src:'seed',name:'Whole Body_2B',sets:{
    d4a:st([[28,12],[28,12],[28,11]]),
    d1d:st([[16,14],[16,10]]),
    d4b:{w:L.w,r:L.r,wR:R.w,rR:R.r},
    d4c:st([[61.3,11],[61.3,12],[61.3,12]]),
    d4d:st([[20,12]]),
    d4e:st([[15.9,14],[15.9,8],[15.9,7]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-21').train=true}
  S.seed1121t=1;save()}
// 11/21 加：老干妈 25g（油辣椒，按每 100g 约 650 kcal 估），只跑一次
if(!S.seed1121x){const D=day('2026-11-21');
  D.extras.push(snackEntry({n:'老干妈',snack:1,items:[['cx',25,{n:'老干妈（油辣椒）',p:10,c:12,f:60,k:650,est:1}]]}));
  S.seed1121x=1;save()}
// 11/22 D1 训练（Whole Body_1A，19:41 起 1h5m，Strong 截图；热身 / 递减组不算；器械推胸是课表外加的，按 Strong 名字记），只跑一次
if(!S.seed1122t){if(!S.sessions.some(x=>x.date==='2026-11-22')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  S.sessions.push({date:'2026-11-22',day:'D1',src:'seed',name:'Whole Body_1A',sets:{
    d1a:st([[40,10],[40,10],[40,6]]),
    d1f:st([[43,9],[43,9],[43,9]]),
    d1b:st([[50,12],[50,12],[50,8]]),
    d1c:st([[51.3,10],[51.3,9],[51.3,9]]),
    d1d:st([[16,14],[16,12]]),
    d1e:st([[6.8,12],[6.8,10]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-22').train=true}
  S.seed1122t=1;save()}
// 11/23 晚饭前半顿：液体蛋白 250 + 油 5（另一半还没吃，之后再补），只跑一次
if(!S.seed1123d){const D=day('2026-11-23');
  if(!D.done.dinner){setItems(D,'dinner',[['ew',250],['oil',5]]);D.done.dinner=true}
  S.seed1123d=1;save()}
// 11/24 D2 训练（Whole Body_1B，06:15 起 1h8m，Strong 截图；热身组不算；RDL 第 1 组哑铃、后 2 组杠铃；背向弯举 4 组按前 2 左后 2 右），只跑一次
if(!S.seed1124t){if(!S.sessions.some(x=>x.date==='2026-11-24')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  const L=st([[9.6,10],[6.8,6]]),R=st([[6.8,10],[6.8,6]]);
  S.sessions.push({date:'2026-11-24',day:'D2',src:'seed',name:'Whole Body_1B',sets:{
    d2a:st([[41.3,10],[41.3,10],[41.3,10]]),
    d2b_scr:st([[31.8,12],[31.8,11],[31.8,10]]),
    d2f:st([[4.6,13],[4.6,13],[4.6,15]]),
    d2c:st([[50,16]]),
    d2c_bb:st([[61.3,12],[61.3,14]]),
    d2e_lp:st([[125,12],[125,11],[120,10]]),
    d2g:st([[12,10],[12,10]]),
    d2h:{w:L.w,r:L.r,wR:R.w,rR:R.r}}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-24').train=true}
  S.seed1124t=1;save()}
// 11/25 午：itsu Korean spicy noodles（官网 631 kcal）+ 鸡肉一份（按双份减单份照烧鸡估），只在午餐为空时写，只跑一次
if(!S.seed1125l){const D=day('2026-11-25');const m=D.meals&&D.meals.lunch;
  if(!m||!m.items||!m.items.length){setItems(D,'lunch',[
    ['cx',100,{n:'itsu Korean spicy noodles（1 份）',p:21.2,c:79.6,f:21.2,k:631,fib:12.2}],
    ['cx',100,{n:'itsu 加鸡肉（1 份）',p:18.3,c:0,f:2.7,k:98,est:1}]]);D.done.lunch=true}
  S.seed1125l=1;save()}
// 11/25 加：双份热巧克力 + 很多奶油、啤酒 2 pint（按 4.5–5% lager）、热红酒 1 杯（按 175ml）；都是估算，酒精热量算在 kcal 里，只跑一次
if(!S.seed1125x){const D=day('2026-11-25');
  D.extras.push(snackEntry({n:'双份热巧克力 + 奶油',snack:1,items:[['cx',100,{n:'双份热巧克力 + 很多奶油（估）',p:12,c:50,f:24,k:470,ca:350,est:1}]]}));
  D.extras.push(snackEntry({n:'啤酒 2 pint',snack:1,items:[['cx',100,{n:'Lager 2 pint（估）',p:3,c:36,f:0,k:460,est:1}]]}));
  D.extras.push(snackEntry({n:'热红酒 1 杯',snack:1,items:[['cx',100,{n:'Mulled wine 175ml（估）',p:0,c:25,f:0,k:230,est:1}]]}));
  S.seed1125x=1;save()}
// 11/25 加：德国长香肠热狗配洋葱（按约 150g 香肠 + 面包 + 炒洋葱和酱估），只跑一次
if(!S.seed1125h){const D=day('2026-11-25');
  D.extras.push(snackEntry({n:'德国长香肠热狗 + 洋葱',snack:1,items:[['cx',100,{n:'German sausage hotdog + 洋葱（估）',p:26,c:56,f:47,k:760,fib:3,est:1}]]}));
  S.seed1125h=1;save()}
// 11/26 D3 训练（Whole Body_2A，21:08 起 53 分钟，Strong 截图；热身 / 递减组不算；痔疮没做登箱 / 箭步蹲；下拉是反握（Strong 里名字是 Lat Pulldown (Machine)）；侧平举用哑铃；Y 举 4 组按前 2 左后 2 右），只跑一次
if(!S.seed1126t){if(!S.sessions.some(x=>x.date==='2026-11-26')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  const L=st([[2.3,16],[2.3,14]]),R=st([[2.3,14],[2.3,14]]);
  S.sessions.push({date:'2026-11-26',day:'D3',src:'seed',name:'Whole Body_2A',sets:{
    d3a:st([[51.3,10],[51.3,9],[51.3,8]]),
    d3b:st([[55,10],[55,10],[55,10]]),
    d3d:st([[15.9,18],[13.5,19],[13.5,18]]),
    d1d:st([[16,16],[16,12]]),
    d2e:st([[86,18],[97,15],[97,15]]),
    d3g:{w:L.w,r:L.r,wR:R.w,rR:R.r},
    d3e:st([[29.5,16]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-26').train=true}
  S.seed1126t=1;save()}
// 11/27 晚：Satay House 马来餐（两人份吃约 3/4，估算；只覆盖晚餐并打勾，只跑一次）
if(!S.seed1127d){const D=day('2026-11-27');
  setItems(D,'dinner',[['rice',188],
    ['cx',225,{n:'Teh Tarik 拉茶',p:1.3,c:9.3,f:1.7,k:60,est:1}],
    ['cx',488,{n:'Kari Laksa 咖喱叻沙',p:5.4,c:10.8,f:5.4,k:115,est:1}],
    ['cx',188,{n:'Sambal 臭豆炒虾',p:11.2,c:8,f:9.6,k:160,est:1}],
    ['cx',165,{n:'Rendang 仁当牛肉',p:18.2,c:5.5,f:17.3,k:250,est:1}]]);
  D.done.dinner=true;S.seed1127d=1;save()}
// 11/27 晚修正：仁当按整份 300g 牛肉估（吃 3/4 = 225g），只跑一次
if(!S.seed1127d2){const D=day('2026-11-27');
  setItems(D,'dinner',[['rice',188],
    ['cx',225,{n:'Teh Tarik 拉茶',p:1.3,c:9.3,f:1.7,k:60,est:1}],
    ['cx',488,{n:'Kari Laksa 咖喱叻沙',p:5.4,c:10.8,f:5.4,k:115,est:1}],
    ['cx',188,{n:'Sambal 臭豆炒虾',p:11.2,c:8,f:9.6,k:160,est:1}],
    ['cx',225,{n:'Rendang 仁当牛肉',p:22,c:5,f:14,k:230,est:1}]]);
  D.done.dinner=true;S.seed1127d2=1;save()}
// 11/27 晚修正：白饭一整碗 250g 都是他吃的，只跑一次
if(!S.seed1127d3){const D=day('2026-11-27');
  setItems(D,'dinner',[['rice',250],
    ['cx',225,{n:'Teh Tarik 拉茶',p:1.3,c:9.3,f:1.7,k:60,est:1}],
    ['cx',488,{n:'Kari Laksa 咖喱叻沙',p:5.4,c:10.8,f:5.4,k:115,est:1}],
    ['cx',188,{n:'Sambal 臭豆炒虾',p:11.2,c:8,f:9.6,k:160,est:1}],
    ['cx',225,{n:'Rendang 仁当牛肉',p:22,c:5,f:14,k:230,est:1}]]);
  D.done.dinner=true;S.seed1127d3=1;save()}
// 11/28 D4 训练（Whole Body_2B，16:56 起 1h15m，11140 kg，11 PR，第 126 次；Strong 截图；递减组不算；单臂划船和单腿弯举 6 组按前 3 左后 3 右；过头伸展已移到周日），只跑一次
if(!S.seed1128t){if(!S.sessions.some(x=>x.date==='2026-11-28')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  const rowL=st([[18,12],[18,10],[18,10]]),rowR=st([[18,8],[18,10],[18,9]]);
  const lcL=st([[6.8,16],[9.1,15],[11.3,12]]),lcR=st([[11.3,12],[11.3,12],[6.8,16]]);
  S.sessions.push({date:'2026-11-28',day:'D4',src:'seed',name:'Whole Body_2B',sets:{
    d4a:st([[28,12],[34,10],[34,7]]),
    d4b:{w:rowL.w,r:rowL.r,wR:rowR.w,rR:rowR.r},
    d4f:{w:lcL.w,r:lcL.r,wR:lcR.w,rR:lcR.r},
    d4g:st([[36,16],[36,14],[36,18]]),
    d2f:st([[4.6,16],[4.6,14],[4.6,14]]),
    d1d:st([[16,14],[16,12]]),
    d4e:st([[15.9,12],[15.9,10],[15.9,7]]),
    d4d:st([[10,12],[10,16],[10,8],[10,11],[10,6],[10,8]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-28').train=true}
  S.seed1128t=1;save()}
// 11/29 D1 训练（Whole Body_1A，19:49 起 1h15m，9377 kg，7 PR，Strong 截图；热身 / 递减组不算），只跑一次
if(!S.seed1129t){if(!S.sessions.some(x=>x.date==='2026-11-29')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  S.sessions.push({date:'2026-11-29',day:'D1',src:'seed',name:'Whole Body_1A',sets:{
    d1a:st([[45,10],[45,8],[45,7]]),
    d1f:st([[48,11],[48,10],[48,8]]),
    d1b:st([[55,11],[55,11],[55,11]]),
    d1d:st([[16,18],[16,10]]),
    d1c:st([[51.3,8],[51.3,11],[51.3,11]]),
    d1e:st([[6.8,15],[6.8,18],[6.8,16]]),
    d1g:st([[12,12],[16,10],[16,8]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-11-29').train=true}
  S.seed1129t=1;save()}
// 11/30 午 + 晚 + 水 2L（只跑一次）
if(!S.seed1130l){const D=day('2026-11-30');
  setItems(D,'lunch',[['rice',330],['pm5_ck',140],['veg',100],['oil',15],
    ['cx',230,{n:'干炒牛河（1/3 份）',p:6,c:20,f:7,k:165,fib:1,est:1}],
    ['cx',120,{n:'豆腐（4 块）',p:8,c:1.9,f:4.8,k:76,ca:350,fe:1.5,est:1}],
    ['cx',110,{n:'叉烧肠粉（1 条）',p:5,c:21,f:3.5,k:135,est:1}],
    ['cx',30,{n:'虾饺（1 个）',p:6.7,c:20,f:5,k:150,est:1}]]);
  D.done.lunch=true;D.water=Math.max(D.water||0,2000);S.seed1130l=1;save()}
if(!S.seed1130d){const D=day('2026-11-30');
  setItems(D,'dinner',[['ct_ck',220],['rice',330],['v_broc',220],['pt_ck',40],['oil',5]]);
  D.done.dinner=true;S.seed1130d=1;save()}
// 12/01 午饭：Sainsbury's 鸡翅 6 只 + 薯片 + Brie 培根三明治 + Goodness 蛋白奶昔（按包装标签，只跑一次）
if(!S.seed1201l){const D=day('2026-12-01');
  setItems(D,'lunch',[
    ['cx',138,{n:'烤鸡翅 6 只（可食部分）',p:22,c:2,f:13,k:209,est:1}],
    ['cx',50,{n:'辣椒粉味薯片',p:6.2,c:54,f:29,k:508,fib:4.7}],
    ['cx',223,{n:'Brie 培根辣椒酱三明治',p:12.6,c:26,f:11.5,k:264,fib:2.7}],
    ['cx',330,{n:'Goodness 蛋白奶昔',p:10.6,c:5,f:.3,k:66,ca:290,pot:240,b12:.17}]]);
  D.done.lunch=true;S.seed1201l=1;save()}
// 12/01 D2 训练（Whole Body_1B，20:28 起 1h11m，10661 kg，11 PR，Strong 截图；热身组不算；背向弯举 4 组按前 2 左后 2 右），只跑一次
if(!S.seed1201t){if(!S.sessions.some(x=>x.date==='2026-12-01')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  const L=st([[9.6,9],[9.6,5]]),R=st([[6.8,10],[6.8,8]]);
  S.sessions.push({date:'2026-12-01',day:'D2',src:'seed',name:'Whole Body_1B',sets:{
    d2a:st([[41.3,10],[51.3,10],[51.3,7]]),
    d2b_scr:st([[34,14],[34,10],[34,10]]),
    d2f:st([[9,5],[4.6,16],[4.6,18],[4.6,20]]),
    d2c_bb:st([[51.3,10],[71.3,10],[71.3,8]]),
    d2e_lp:st([[131,14],[131,12],[131,17]]),
    d2g:st([[12,9],[12,11]]),
    d2h:{w:L.w,r:L.r,wR:R.w,rR:R.r}}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-12-01').train=true}
  S.seed1201t=1;save()}
// 12/01 晚：叉烧肠粉 2 条（按约 200g 含酱估）、玉子豆腐金针菇肉末半盘（按约 200g 估）、熟米饭 250g（只覆盖晚餐并打勾，只跑一次）
if(!S.seed1201d){const D=day('2026-12-01');
  setItems(D,'dinner',[['cx',200,{n:'叉烧肠粉 2 条（估）',p:5.5,c:23,f:4,k:150,fib:.5,est:1}],
    ['cx',200,{n:'玉子豆腐金针菇肉末 半盘（估）',p:7.5,c:5,f:10,k:140,fib:1,est:1}],['rice',250]]);
  D.done.dinner=true;S.seed1201d=1;save()}
// 12/02 恢复：手机数据又被清掉（云端最后一次同步是 11/30 23:59）。本机没有 11/20 这天就说明被清过，用云端那份恢复，本机多出来的天（12/01 seed）留下；只跑一次
const CLOUD_1130={"v":1,"days":{"2026-11-08":{"tpl":"B","train":false,"meals":{"lunch":{"src":"cb"},"dinner":{"src":"pm5","items":[["cx",105,{"n":"橄榄油蒜香鳕鱼","p":22,"c":1,"f":5.7,"k":143,"fib":0,"est":1}],["cx",455,{"n":"番茄虾 gnocchi","p":4.8,"c":23,"f":2.9,"k":133,"fib":0,"est":1}],["cx",90,{"n":"Padrón 青椒（橄榄油）","p":1.1,"c":4.4,"f":11,"k":128,"fib":0,"est":1}],["cx",250,{"n":"chorizo pancetta 炖豆子","p":6,"c":10,"f":8,"k":132,"fib":0,"est":1}]]}},"done":{"dinner":true},"extras":[{"n":"Sourdough 蜂蜜花生酱","p":14.3,"c":47.1,"f":16.1,"k":396.3,"fib":4.1,"vc":0,"va":0,"fol":48.6,"b12":0,"vd":0,"ca":59.7,"fe":1.7,"pot":258,"mg":69.8,"zn":1.4,"snack":1,"items":[["sd",75],["honey",7],["pb",30]]}],"water":3500,"creatine":true,"vitd":true,"w":68.6,"wEst":1},"2026-11-09":{"tpl":"A","train":true,"meals":{"lunch":{"src":"cb"},"dinner":{"src":"pm5","items":[["cx",350,{"n":"Lamb shawarma wrap","p":11,"c":22,"f":10,"k":220,"fib":1.5,"fe":1.2,"zn":2,"est":1}],["cx",180,{"n":"馕 ×2","p":8,"c":50,"f":6,"k":300,"fib":2.5,"est":1}],["cx",60,{"n":"Hummus","p":7,"c":14,"f":18,"k":250,"fib":6,"est":1}],["cx",250,{"n":"大份沙拉（带酱）","p":2,"c":5,"f":5,"k":70,"fib":2,"vc":15,"va":150,"est":1}],["cx",80,{"n":"芝士饺子","p":9,"c":28,"f":12,"k":260,"fib":1,"ca":120,"est":1}]]}},"done":{"dinner":true},"extras":[{"n":"Sour cream 芝麻贝果","p":10.7,"c":51,"f":7.5,"k":320.3,"fib":2.5,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":30,"fe":0,"pot":0,"mg":0,"zn":0,"snack":1,"items":[["bagel",1],["cx",30,{"n":"Sour cream","p":2.5,"c":3.5,"f":20,"k":200,"ca":100,"est":1}]]}],"water":3500,"creatine":true,"vitd":true,"w":68.8,"wEst":1},"2026-11-10":{"tpl":"A","train":true,"meals":{"lunch":{"src":"cb","items":[["cx",330,{"n":"Casa Crunchy · Kensington High St","p":12,"c":30,"f":12,"k":280,"fib":1.5,"ca":120,"est":1}]]},"dinner":{"src":"sal","items":[["cx",310,{"n":"Casa Crunchy · King Cross","p":14,"c":31,"f":17,"k":330,"fib":1.5,"ca":150,"est":1}]]}},"done":{"lunch":true,"dinner":true},"extras":[],"water":3500,"creatine":true,"vitd":true,"w":68.9,"wEst":1},"2026-11-11":{"tpl":"A","train":false,"meals":{"lunch":{"src":"pm5","items":[["cx",400,{"n":"年糕","p":4,"c":48,"f":0.5,"k":215,"fib":0.5,"est":1}],["pm5",180],["oil",10]]},"dinner":{"src":"cb","items":[["cx",300,{"n":"乌冬面（包装净重）","p":3.5,"c":28,"f":0.6,"k":135,"fib":1.2,"est":1}],["egg",2],["cb",80],["pm5",120],["cx",150,{"n":"白菜","p":1.2,"c":3.2,"f":0.2,"k":16,"fib":1.2,"vc":27,"ca":77,"veg":1,"est":1}],["cx",10,{"n":"香油","p":0,"c":0,"f":100,"k":884,"est":1}]]}},"done":{"lunch":true,"dinner":true},"extras":[{"n":"Sourdough 花生酱 + 香蕉","p":13,"c":60.9,"f":13.8,"k":412.8,"fib":6.4,"vc":10.4,"va":3.6,"fol":63.8,"b12":0,"vd":0,"ca":54.3,"fe":1.7,"pot":641.6,"mg":89.9,"zn":1.4,"snack":1,"items":[["sd",60],["pb",25],["ban",1]]}],"creatine":true,"vitd":true,"water":3500,"w":69,"wEst":1},"2026-11-12":{"tpl":"A","train":true,"meals":{"lunch":{"src":"cb","items":[["cx",240,{"n":"鸡肉沙拉三明治（malted bread）","p":12.6,"c":18.7,"f":4,"k":166,"fib":2.6}],["cx",330,{"n":"For Goodness Shakes Protein 35g 草莓","p":10.6,"c":5.4,"f":0.2,"k":66,"ca":290}],["cx",45,{"n":"Flame Grilled Steak 薯片","p":6.9,"c":53,"f":31,"k":524,"fib":4}]]},"dinner":{"src":"cb","items":[["cx",300,{"n":"乌冬面（包装净重）","p":3.5,"c":28,"f":0.6,"k":135,"fib":1.2,"est":1}],["egg",2],["cx",220,{"n":"熟鸡胸肉（lean）","p":31,"c":0,"f":3.6,"k":165,"b12":0.3,"zn":1,"est":1}],["cx",150,{"n":"白菜","p":1.2,"c":3.2,"f":0.2,"k":16,"fib":1.2,"vc":27,"ca":77,"veg":1,"est":1}],["cx",10,{"n":"食用油","p":0,"c":0,"f":100,"k":884,"est":1}],["cx",40,{"n":"洋葱碎（一把）","p":1.1,"c":9.3,"f":0.1,"k":40,"fib":1.7,"vc":7,"veg":1,"est":1}]]}},"done":{"lunch":true,"dinner":true},"extras":[],"water":3500,"creatine":true,"vitd":true,"w":69.1,"wEst":1},"2026-11-13":{"tpl":"A","train":true,"meals":{"lunch":{"src":"pm5","items":[["cx",150,{"n":"生面条（干重）","p":12,"c":72,"f":1.3,"k":350,"fib":3,"est":1}],["pm5",250],["veg",100],["milk",200],["oil",5]]},"dinner":{"src":"cb","items":[["rice",320],["cb",200],["cx",50,{"n":"香肠","p":14,"c":9,"f":18,"k":250,"est":1}],["v_tom",100],["veg",200],["sd",30],["oil",5]]}},"done":{"bfast":true,"lunch":true,"dinner":true},"extras":[],"bf":[["ew",250],["oat",70],["milk",200],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["honey",10],["oil",5]],"water":3500,"creatine":true,"vitd":true,"w":69.3,"wEst":1},"2026-11-14":{"tpl":"B","train":false,"meals":{"lunch":{"src":"cb","items":[["cb_ck",215],["rice",280],["oil",5],["veg",200]]},"dinner":{"src":"basa","items":[["v_broc",200],["cx",150,{"n":"熟猪肉香肠","p":17,"c":3,"f":23,"k":290,"fib":0,"est":1}],["cx",100,{"n":"洋葱+番茄","p":1,"c":5,"f":0.2,"k":25,"fib":1.3,"est":1}],["pm5",100],["rice",280],["oil",5]]}},"done":{"dinner":true},"extras":[{"n":"Conference 梨（带皮）","p":0.6,"c":24.3,"f":0.2,"k":91.2,"fib":5,"vc":6.9,"va":0,"fol":11.2,"b12":0,"vd":0,"ca":14.4,"fe":0.3,"pot":185.6,"mg":11.2,"zn":0.2,"snack":1,"items":[["cx",160,{"n":"Conference 梨（带皮）","p":0.4,"c":15.2,"f":0.1,"k":57,"fib":3.1,"vc":4.3,"fol":7,"ca":9,"fe":0.2,"pot":116,"mg":7,"zn":0.1,"est":1}]]},{"n":"猕猴桃（绿）","p":0.8,"c":11,"f":0.4,"k":45.8,"fib":2.3,"vc":69.5,"va":0,"fol":18.8,"b12":0,"vd":0,"ca":25.5,"fe":0.2,"pot":234,"mg":12.8,"zn":0.1,"snack":1,"items":[["cx",75,{"n":"猕猴桃（绿）","p":1.1,"c":14.7,"f":0.5,"k":61,"fib":3,"vc":92.7,"fol":25,"ca":34,"fe":0.3,"pot":312,"mg":17,"zn":0.1,"est":1}]]}],"water":3500,"creatine":true,"vitd":true,"w":69.4,"wEst":1},"2026-11-15":{"tpl":"B","train":true,"meals":{"lunch":{"src":"cb","items":[["sal",120],["oil",15],["cx",50,{"n":"熟猪肉香肠（1 根估 50g）","p":17,"c":3,"f":23,"k":290,"fib":0,"est":1}],["cx",200,{"n":"大白菜","p":1.2,"c":3.2,"f":0.2,"k":16,"fib":1.2,"vc":27,"ca":50,"est":1}],["rice",280]]},"dinner":{"src":"pm5","items":[["cb",200],["v_tom",150],["cx",65,{"n":"鹰嘴豆（罐头沥干）","p":7,"c":17,"f":2.4,"k":120,"fib":6,"fe":2,"est":1}],["v_broc",165],["rice",290]]}},"done":{"bfast":true,"lunch":true,"dinner":true},"extras":[],"bf":[["ew",250],["egg",1],["milk",300],["pb",25],["ban",1],["oat",70],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}]],"water":3500,"creatine":true,"vitd":true,"w":69.5,"wEst":1},"2026-11-16":{"tpl":"A","train":true,"meals":{"lunch":{"src":"cb","items":[["cb_ck",130],["v_broc",100],["cx",100,{"n":"洋葱+番茄","p":1,"c":5,"f":0.2,"k":25,"fib":1.3,"est":1}],["rice",280],["oil",5]]},"dinner":{"src":"pm5","items":[["sal",120],["ew",220],["egg",1],["cx",35,{"n":"Mature cheddar","p":25,"c":0.1,"f":34,"k":410,"fib":0,"ca":720,"zn":3.6,"est":1}],["rice",280],["cx",200,{"n":"大白菜","p":1.2,"c":3.2,"f":0.2,"k":16,"fib":1.2,"vc":27,"ca":50,"est":1}],["oil",5]]}},"done":{"lunch":true,"dinner":true},"extras":[{"n":"梨（带皮）","p":0.6,"c":24.3,"f":0.2,"k":91.2,"fib":5,"vc":6.9,"va":0,"fol":11.2,"b12":0,"vd":0,"ca":14.4,"fe":0.3,"pot":185.6,"mg":11.2,"zn":0.2,"snack":1,"items":[["cx",160,{"n":"梨（带皮）","p":0.4,"c":15.2,"f":0.1,"k":57,"fib":3.1,"vc":4.3,"fol":7,"ca":9,"fe":0.2,"pot":116,"mg":7,"zn":0.1,"est":1}]]}],"water":3500,"creatine":true,"vitd":true,"w":69.6,"wEst":1},"2026-11-17":{"tpl":"A","train":true,"meals":{"lunch":{"src":"cb","items":[["rice",280],["basa_ck",120],["pm5_ck",100],["cx",200,{"n":"大白菜","p":1.2,"c":2.2,"f":0.2,"k":13,"fib":1.2,"vc":27,"fol":79,"ca":77,"fe":0.3,"pot":238,"mg":13,"zn":0.2,"est":1}],["oil",10]]},"dinner":{"src":"sal","items":[["cx",225,{"n":"Ribeye 牛扒（生重）","p":20,"c":0,"f":20,"k":260,"b12":2,"fe":2,"zn":4.5,"pot":300,"mg":20,"est":1}],["cx",135,{"n":"干面条","p":12,"c":72,"f":1.5,"k":350,"fib":3,"fe":1.3,"mg":30,"zn":1,"pot":180,"est":1}],["v_broc",200],["oil",5]]}},"done":{"lunch":true,"dinner":true},"extras":[{"n":"Sultana scone（Waitrose）","p":5.3,"c":39.3,"f":8.1,"k":253.5,"fib":1.1,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":0,"fe":0,"pot":0,"mg":0,"zn":0,"snack":1,"items":[["cx",75,{"n":"Sultana scone（Waitrose）","p":7,"c":52.4,"f":10.8,"k":338,"fib":1.5}]]},{"n":"Sultana scone","p":5.3,"c":39.3,"f":8.1,"k":253,"fib":1.1},{"n":"Sultana scone","p":5.3,"c":39.3,"f":8.1,"k":253,"fib":1.1}],"water":3500,"creatine":true,"vitd":true,"w":69.7,"wEst":1},"2026-11-18":{"tpl":"A","train":false,"meals":{"lunch":{"src":"pm5","items":[["cx",240,{"n":"鸡胸黑胡椒蛋黄酱三明治","p":12.6,"c":18.7,"f":4,"k":166,"fib":2.6}],["cx",330,{"n":"Goodness 巧克力蛋白奶昔","p":10.6,"c":5,"f":0.3,"k":66,"ca":290,"pot":240,"b12":0.17}],["cx",45,{"n":"牛排味薯片","p":6.9,"c":53,"f":31,"k":524,"fib":4}]]},"dinner":{"src":"cb","items":[["cb_ck",170],["cx",100,{"n":"干面条","p":12,"c":72,"f":1.5,"k":350,"fib":3,"fe":1.3,"mg":30,"zn":1,"pot":180,"est":1}],["v_broc",140],["oil",11]]}},"done":{"lunch":true,"dinner":true,"bfast":true},"extras":[{"n":"Sultana scone","p":5.3,"c":39.3,"f":8.1,"k":253,"fib":1.1}],"water":3500,"creatine":true,"vitd":true,"bf":[["milk",300],["pb",25],["ban",1],["oat",70],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}]],"w":69.9,"wEst":1},"2026-11-07":{"tpl":"B","train":false,"meals":{"lunch":{"src":"cb"},"dinner":{"src":"basa"}},"done":{},"extras":[],"water":3500,"creatine":true,"vitd":true,"w":68.4,"wEst":1},"2026-11-19":{"tpl":"B","train":true,"meals":{"lunch":{"src":"cb","items":[["cb_ck",170],["veg",200],["oil",10],["cx",100,{"n":"韩国面","p":9.6,"c":65.6,"f":1.2,"k":317,"fib":2.7}],["v_broc",100]]},"dinner":{"src":"cb","items":[["cb_ck",105],["veg",200],["oil",5],["cx",100,{"n":"韩国面","p":9.6,"c":65.6,"f":1.2,"k":317,"fib":2.7}],["cx",10,{"n":"Mature cheddar","p":25,"c":0.1,"f":34,"k":410,"fib":0,"ca":720,"zn":3.6,"est":1}]]}},"done":{"pre":true,"bfast":true,"lunch":true,"dinner":true},"extras":[{"n":"Sultana scone","p":5.3,"c":39.3,"f":8.1,"k":253,"fib":1.1}],"w":70.1,"water":3500,"creatine":true,"pre":[["ban",1],["oat",70],["pb",20],["milk",330]],"bf":[["ew",250],["egg",1],["oil",5]],"vitd":true},"2026-11-01":{"tpl":"B","train":true,"meals":{"lunch":{"src":"cb"},"dinner":{"src":"pm5"}},"done":{},"extras":[]},"2026-11-05":{"tpl":"A","train":true,"meals":{"lunch":{"src":"cb"},"dinner":{"src":"cb"}},"done":{},"extras":[]},"2026-11-20":{"tpl":"B","train":false,"meals":{"lunch":{"src":"pm5","items":[["cx",320,{"n":"面条（熟）","p":4.5,"c":25,"f":0.6,"k":130,"fib":1.2,"est":1}],["cb",187],["v_broc",160],["oil",10]]},"dinner":{"src":"cb","items":[["sd",70],["egg",1],["cx",20,{"n":"Aioli","p":1,"c":1,"f":75,"k":680,"est":1}],["cx",180,{"n":"牛排（熟）","p":28,"c":0,"f":12,"k":225,"est":1}],["cx",40,{"n":"彩椒酱","p":2,"c":8,"f":12,"k":150,"est":1}],["cx",50,{"n":"白金枪鱼 + 凤尾鱼（油浸）","p":25,"c":0,"f":10,"k":190,"est":1}],["v_pep",30],["cx",260,{"n":"Pulled beef 意面 + 帕玛森（3/4 碟）","p":10,"c":20,"f":9,"k":205,"est":1}],["oil",15]]}},"done":{"bfast":true,"lunch":true,"dinner":true},"extras":[{"n":"Bagel + sour cream","p":10.6,"c":51.1,"f":6.3,"k":309.8,"fib":2.5,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":0,"fe":0,"pot":0,"mg":0,"zn":0,"snack":1,"items":[["bagel",1],["cx",25,{"n":"Sour cream","p":2.4,"c":4.6,"f":19,"k":198,"est":1}]]}],"water":2500,"w":69.55,"bf":[["ew",250],["egg",1],["oil",5],["cx",15,{"n":"Mature cheddar","p":25,"c":0.1,"f":34,"k":410,"fib":0,"ca":720,"zn":3.6,"est":1}],["ban",1],["oat",70],["pb",15]],"creatine":true,"vitd":true},"2026-11-21":{"tpl":"B","train":true,"meals":{"lunch":{"src":"cb","items":[["cb_ck",188],["rice",300],["v_broc",160],["oil",5]]},"dinner":{"src":"basa","items":[["rice",310],["v_broc",70],["oil",5],["cb_ck",170]]}},"done":{"pre":true,"bfast":true,"lunch":true,"dinner":true},"extras":[{"n":"梨","p":0.6,"c":24,"f":0.2,"k":91,"fib":5,"vc":7,"fol":11,"ca":14,"fe":0.3,"pot":186,"mg":11,"zn":0.2},{"n":"奇异果","p":0.8,"c":11,"f":0.4,"k":46,"fib":2.3,"vc":56,"va":3,"fol":19,"ca":26,"fe":0.2,"pot":233,"mg":13,"zn":0.1},{"n":"老干妈","p":2.5,"c":3,"f":15,"k":162.5,"fib":0,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":0,"fe":0,"pot":0,"mg":0,"zn":0,"snack":1,"items":[["cx",25,{"n":"老干妈（油辣椒）","p":10,"c":12,"f":60,"k":650,"est":1}]]}],"water":2500,"creatine":true,"w":70.4,"pre":[["ban",1],["oat",70],["pb",25],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}]],"bf":[["ew",250],["egg",1],["oil",5],["cx",15,{"n":"Mature cheddar","p":25,"c":0.1,"f":34,"k":410,"fib":0,"ca":720,"zn":3.6,"est":1}]],"vitd":true},"2026-11-22":{"tpl":"B","train":true,"meals":{"lunch":{"src":"cb","items":[["cb_ck",80],["rice",320],["v_carr",100],["oil",5],["lamb_ck",110]]},"dinner":{"src":"pm5","items":[["pm5_ck",200],["oil",10],["rice",320]]}},"done":{"bfast":true,"lunch":true,"dinner":true},"extras":[{"n":"全麦吐司","p":2.5,"c":9.1,"f":0.6,"k":54,"fib":1.5,"fol":10,"ca":24,"fe":0.6,"pot":60,"mg":18,"zn":0.4},{"n":"全麦吐司","p":2.5,"c":9.1,"f":0.6,"k":54,"fib":1.5,"fol":10,"ca":24,"fe":0.6,"pot":60,"mg":18,"zn":0.4},{"n":"香蕉","p":1.3,"c":27,"f":0.4,"k":105,"fib":3,"vc":10,"va":4,"fol":24,"ca":6,"fe":0.3,"pot":420,"mg":32,"zn":0.2},{"n":"花生酱 10g","p":2.5,"c":1.3,"f":5,"k":60,"fib":0.6,"vc":0,"va":0,"fol":8.7,"b12":0,"vd":0,"ca":4.9,"fe":0.2,"pot":56,"mg":17,"zn":0.3,"snack":1,"items":[["pb",10]]},{"n":"开心果味哈根达斯 50g","p":10,"c":10,"f":25,"k":300,"fib":4,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":75,"fe":0,"pot":0,"mg":125,"zn":1.5,"snack":1,"items":[["cx",50,{"n":"开心果味哈根达斯","p":20,"c":20,"f":50,"k":600,"fib":8,"mg":250,"zn":3,"ca":150,"est":1}]]}],"w":69.6,"water":3500,"bf":[["milk",300],["pb",20],["oat",70],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["ban",1]],"creatine":true,"vitd":true},"2026-11-23":{"tpl":"B","train":false,"meals":{"lunch":{"src":"cb","items":[["rice",320],["oil",10],["pm5_ck",210]]},"dinner":{"src":"pm5","items":[["ew",250],["oil",5],["ct_ck",135],["rice",300]]}},"done":{"bfast":true,"lunch":true,"dinner":true},"extras":[{"n":"全麦吐司","p":2.5,"c":9.1,"f":0.6,"k":54,"fib":1.5,"fol":10,"ca":24,"fe":0.6,"pot":60,"mg":18,"zn":0.4},{"n":"全麦吐司","p":2.5,"c":9.1,"f":0.6,"k":54,"fib":1.5,"fol":10,"ca":24,"fe":0.6,"pot":60,"mg":18,"zn":0.4},{"n":"花生酱 10g","p":2.5,"c":1.3,"f":5,"k":60,"fib":0.6,"vc":0,"va":0,"fol":8.7,"b12":0,"vd":0,"ca":4.9,"fe":0.2,"pot":56,"mg":17,"zn":0.3,"snack":1,"items":[["pb",10]]}],"w":70.2,"water":3250,"creatine":true,"bf":[["milk",300],["oat",70],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["ban",1]],"vitd":true},"2026-11-24":{"tpl":"A","train":true,"meals":{"lunch":{"src":"cb","items":[["rice",300],["oil",10],["ct_ck",120]]},"dinner":{"src":"sal","items":[["rice",320],["veg",200],["oil",10],["pm5_ck",200]]}},"done":{"pre":true,"bfast":true,"lunch":true,"dinner":true},"extras":[{"n":"开心果味哈根达斯 50g","p":10,"c":10,"f":25,"k":300,"fib":4,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":75,"fe":0,"pot":0,"mg":125,"zn":1.5,"snack":1,"items":[["cx",50,{"n":"开心果味哈根达斯","p":20,"c":20,"f":50,"k":600,"fib":8,"mg":250,"zn":3,"ca":150,"est":1}]]}],"w":70.55,"water":3000,"creatine":true,"pre":[["milk",300],["oat",70],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["ban",1]],"bf":[["ew",250],["oil",5]],"vitd":true},"2026-11-25":{"tpl":"A","train":false,"meals":{"lunch":{"src":"pm5","items":[["cx",100,{"n":"itsu Korean spicy noodles（1 份）","p":21.2,"c":79.6,"f":21.2,"k":631,"fib":12.2}],["cx",100,{"n":"itsu 加鸡肉（1 份）","p":18.3,"c":0,"f":2.7,"k":98,"est":1}]]},"dinner":{"src":"cb","items":[["cx",330,{"n":"Goodness 巧克力蛋白奶昔","p":10.6,"c":5,"f":0.3,"k":66,"ca":290,"pot":240,"b12":0.17}],["cx",240,{"n":"鸡胸黑胡椒蛋黄酱三明治","p":12.6,"c":18.7,"f":4,"k":166,"fib":2.6}],["cx",45,{"n":"牛排味薯片","p":6.9,"c":53,"f":31,"k":524,"fib":4}]]}},"done":{"bfast":true,"lunch":true,"dinner":true},"extras":[{"n":"双份热巧克力 + 奶油","p":12,"c":50,"f":24,"k":470,"fib":0,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":350,"fe":0,"pot":0,"mg":0,"zn":0,"snack":1,"items":[["cx",100,{"n":"双份热巧克力 + 很多奶油（估）","p":12,"c":50,"f":24,"k":470,"ca":350,"est":1}]]},{"n":"啤酒 2 pint","p":3,"c":36,"f":0,"k":460,"fib":0,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":0,"fe":0,"pot":0,"mg":0,"zn":0,"snack":1,"items":[["cx",100,{"n":"Lager 2 pint（估）","p":3,"c":36,"f":0,"k":460,"est":1}]]},{"n":"热红酒 1 杯","p":0,"c":25,"f":0,"k":230,"fib":0,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":0,"fe":0,"pot":0,"mg":0,"zn":0,"snack":1,"items":[["cx",100,{"n":"Mulled wine 175ml（估）","p":0,"c":25,"f":0,"k":230,"est":1}]]},{"n":"德国长香肠热狗 + 洋葱","p":26,"c":56,"f":47,"k":760,"fib":3,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":0,"fe":0,"pot":0,"mg":0,"zn":0,"snack":1,"items":[["cx",100,{"n":"German sausage hotdog + 洋葱（估）","p":26,"c":56,"f":47,"k":760,"fib":3,"est":1}]]}],"w":70.45,"water":250,"creatine":true,"vitd":true,"bf":[["milk",300],["oat",70],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["ban",1]]},"2026-11-26":{"tpl":"A","train":true,"meals":{"lunch":{"src":"cb","items":[["oil",5],["cx",200,{"n":"乌冬面（包装净重）","p":3.5,"c":28,"f":0.6,"k":135,"fib":1.2,"est":1}],["pm5_ck",120],["egg",1],["ew",250]]},"dinner":{"src":"cb","items":[["veg",200],["oil",15],["cx",225,{"n":"Ribeye 牛扒（生重）","p":20,"c":0,"f":20,"k":260,"b12":2,"fe":2,"zn":4.5,"pot":300,"mg":20,"est":1}],["cx",50,{"n":"干面条","p":12,"c":72,"f":1.5,"k":350,"fib":3,"fe":1.3,"mg":30,"zn":1,"pot":180,"est":1}],["rice",100],["pm10",50]]}},"done":{"bfast":true,"lunch":true,"dinner":true},"extras":[{"n":"开心果味哈根达斯 50g","p":10,"c":10,"f":25,"k":300,"fib":4,"vc":0,"va":0,"fol":0,"b12":0,"vd":0,"ca":75,"fe":0,"pot":0,"mg":125,"zn":1.5,"snack":1,"items":[["cx",50,{"n":"开心果味哈根达斯","p":20,"c":20,"f":50,"k":600,"fib":8,"mg":250,"zn":3,"ca":150,"est":1}]]}],"w":71.05,"creatine":true,"water":3500,"vitd":true,"bf":[["milk",500]]},"2026-11-27":{"tpl":"A","train":true,"meals":{"lunch":{"src":"pm5","items":[["rice",300],["oil",15],["ct",200]]},"dinner":{"src":"cb","items":[["rice",250],["cx",225,{"n":"Teh Tarik 拉茶","p":1.3,"c":9.3,"f":1.7,"k":60,"est":1}],["cx",488,{"n":"Kari Laksa 咖喱叻沙","p":5.4,"c":10.8,"f":5.4,"k":115,"est":1}],["cx",188,{"n":"Sambal 臭豆炒虾","p":11.2,"c":8,"f":9.6,"k":160,"est":1}],["cx",225,{"n":"Rendang 仁当牛肉","p":22,"c":5,"f":14,"k":230,"est":1}]]}},"done":{"dinner":true,"bfast":true,"lunch":true},"extras":[],"w":70.8,"water":2500,"creatine":true,"vitd":true,"bf":[["milk",325],["oat",70],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["ban",1]]},"2026-11-28":{"tpl":"B","train":true,"meals":{"lunch":{"src":"cb","items":[["cb_ck",125],["rice",300],["veg",200],["oil",5],["sal",110]]},"dinner":{"src":"basa","items":[["rice",360],["v_cour",200],["oil",5],["ct_ck",225]]}},"done":{"bfast":true,"lunch":true,"dinner":true},"extras":[{"n":"梨","p":0.6,"c":24,"f":0.2,"k":91,"fib":5,"vc":7,"fol":11,"ca":14,"fe":0.3,"pot":186,"mg":11,"zn":0.2}],"w":71.05,"water":3250,"creatine":true,"bf":[["milk",300],["pb",20],["oat",75],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["ban",1]],"vitd":true},"2026-11-29":{"tpl":"B","train":true,"meals":{"lunch":{"src":"cb","items":[["rice",350],["v_cour",200],["oil",5],["ct_ck",200]]},"dinner":{"src":"pm5","items":[["rice",320],["oil",5],["ct_ck",220],["veg",200]]}},"done":{"bfast":true,"lunch":true,"dinner":true},"extras":[],"w":70.4,"water":3500,"creatine":true,"bf":[["milk",425],["oat",80],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["ban",1]],"vitd":true},"2026-11-30":{"tpl":"A","train":true,"meals":{"lunch":{"src":"cb","items":[["rice",330],["pm5_ck",140],["veg",100],["oil",15],["cx",230,{"n":"干炒牛河（1/3 份）","p":6,"c":20,"f":7,"k":165,"fib":1,"est":1}],["cx",120,{"n":"豆腐（4 块）","p":8,"c":1.9,"f":4.8,"k":76,"ca":350,"fe":1.5,"est":1}],["cx",110,{"n":"叉烧肠粉（1 条）","p":5,"c":21,"f":3.5,"k":135,"est":1}],["cx",30,{"n":"虾饺（1 个）","p":6.7,"c":20,"f":5,"k":150,"est":1}]]},"dinner":{"src":"pm5","items":[["ct_ck",220],["rice",330],["v_broc",220],["pt_ck",40],["oil",5]]}},"done":{"lunch":true,"dinner":true,"bfast":true},"extras":[],"water":2000,"creatine":true,"vitd":true,"bf":[["milk",300],["oat",80],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["ban",1]]}},"sessions":[{"date":"2026-11-01","day":"D1","src":"seed","name":"Full Body Workout A","sets":{"d1c":{"w":41.3,"r":7.3,"n":3,"all":[[41.3,8],[41.3,8],[41.3,6]]},"d2b":{"w":12,"r":12,"wR":12,"rR":9.3},"sx:Incline Bench Press (Dumbbell)":{"w":33.3,"r":8,"n":3,"all":[[36,8],[32,8],[32,8]]},"d1d":{"w":10.7,"r":9.7,"n":3,"all":[[12,8],[12,9],[8,12]]},"sx:Hammer Curl (Cable)":{"w":3.8,"r":9.3,"n":6,"all":[[6.8,8],[2.3,10],[4.5,10],[2.3,10],[4.5,8],[2.3,10]]}}},{"date":"2026-11-05","day":"D1","src":"seed","name":"Full Body_1A","sets":{"d1a":{"w":36,"r":7.7,"n":3,"all":[[36,8],[36,6],[36,9]]},"d1b":{"w":44.7,"r":7.3,"n":3,"all":[[48,8],[43,8],[43,6]]},"d1c":{"w":41.3,"r":8.3,"n":3,"all":[[41.3,6],[41.3,9],[41.3,10]]},"d1d":{"w":12,"r":12,"n":2,"all":[[12,13],[12,11]]},"d1e":{"w":6.8,"r":10,"n":2,"all":[[6.8,14],[6.8,6]]}}},{"date":"2026-11-07","day":"D2","name":"Whole Body_1B","sets":{"d2a":{"w":41.3,"r":5.7,"n":3,"all":[[41.3,7],[41.3,6],[41.3,4]]},"d2b_scr":{"w":27.2,"r":10.3,"n":3,"all":[[24.9,12],[27.2,12],[29.5,7]]},"d2c":{"w":42,"r":11.3,"n":3,"all":[[36,10],[45,11],[45,13]]},"d2d_db":{"w":6.8,"r":7.5,"n":4,"all":[[6.8,10],[6.8,7],[6.8,8],[6.8,5]]},"d2e_lp":{"w":119.7,"r":8.3,"n":3,"all":[[125,8],[120,7],[114,10]]}},"src":"strong","ts":"2026-11-07 12:39:17"},{"date":"2026-11-12","day":"D3","src":"seed","name":"Full Body_2A","sets":{"d3a":{"w":41.3,"r":7.3,"n":3,"all":[[41.3,7],[41.3,7],[41.3,8]]},"d3b":{"w":43,"r":9.3,"n":3,"all":[[43,10],[43,10],[43,8]]},"d3c":{"w":36,"r":10,"n":4,"all":[[36,10],[36,10],[36,10],[36,10]]},"d3d":{"w":14.4,"r":15.7,"n":3,"all":[[13.6,20],[15.9,12],[13.6,15]]},"d3e":{"w":27.2,"r":12,"n":1,"all":[[27.2,12]]}}},{"date":"2026-11-13","day":"D4","src":"seed","sets":{"d4a":{"w":24,"r":7.8,"n":4,"all":[[24,16],[28,7],[28,4],[16,4]]},"d4b":{"w":14,"r":11.3,"wR":14,"rR":10},"d4c":{"w":51.3,"r":13.3,"n":3,"all":[[51.3,12],[51.3,12],[51.3,16]]},"d4d":{"w":16,"r":9.7,"n":3,"all":[[16,13],[16,8],[16,8]]},"d4e":{"w":9.1,"r":12,"n":3,"all":[[9.1,12],[9.1,12],[9.1,12]]}}},{"date":"2026-11-15","day":"D1","src":"seed","sets":{"d1a":{"w":36,"r":9.3,"n":3,"all":[[36,10],[36,8],[36,10]]},"d1b":{"w":48,"r":10,"n":3,"all":[[48,10],[48,10],[48,10]]},"d1c":{"w":41.3,"r":9.7,"n":3,"all":[[41.3,10],[41.3,11],[41.3,8]]},"d1d":{"w":14,"r":12,"n":2,"all":[[12,16],[16,8]]},"d1e":{"w":9.1,"r":9.5,"n":2,"all":[[9.1,13],[9.1,6]]}}},{"date":"2026-11-17","day":"D2","src":"seed","sets":{"d2a":{"w":41.3,"r":8,"n":3,"all":[[41.3,8],[41.3,8],[41.3,8]],"est":1},"d2b_scr":{"w":29.5,"r":12,"n":4,"all":[[29.5,12],[29.5,12],[29.5,12],[29.5,12]],"est":1},"d2c":{"w":50,"r":14,"n":3,"all":[[50,14],[50,14],[50,14]],"est":1},"d2d_db":{"w":6.8,"r":11,"n":3,"all":[[6.8,11],[6.8,11],[6.8,11]],"est":1},"d2e_lp":{"w":125,"r":13,"n":3,"all":[[125,13],[125,13],[125,13]],"est":1}}},{"date":"2026-11-19","day":"D3","src":"seed","name":"Whole Body_2A","sets":{"d3a":{"w":41.3,"r":11,"n":3,"all":[[41.3,9],[41.3,10],[41.3,14]]},"d3b":{"w":50,"r":8.7,"n":3,"all":[[50,9],[50,9],[50,8]]},"d3c":{"w":40,"r":12.8,"n":4,"all":[[40,12],[40,12],[40,12],[40,15]]},"d3d":{"w":15.9,"r":17.3,"n":3,"all":[[15.9,18],[15.9,18],[15.9,16]]},"d3e":{"w":29.5,"r":15,"n":1,"all":[[29.5,15]]},"d3f":{"w":2.3,"r":12.3,"wR":2.3,"rR":12.3}}},{"date":"2026-11-21","day":"D4","src":"seed","name":"Whole Body_2B","sets":{"d4a":{"w":28,"r":11.7,"n":3,"all":[[28,12],[28,12],[28,11]]},"d1d":{"w":16,"r":12,"n":2,"all":[[16,14],[16,10]]},"d4b":{"w":16,"r":12.7,"wR":16,"rR":11.3},"d4c":{"w":61.3,"r":11.7,"n":3,"all":[[61.3,11],[61.3,12],[61.3,12]]},"d4d":{"w":20,"r":12,"n":1,"all":[[20,12]]},"d4e":{"w":15.9,"r":9.7,"n":3,"all":[[15.9,14],[15.9,8],[15.9,7]]}}},{"date":"2026-11-22","day":"D1","src":"seed","name":"Whole Body_1A","sets":{"d1a":{"w":40,"r":8.7,"n":3,"all":[[40,10],[40,10],[40,6]]},"d1b":{"w":50,"r":10.7,"n":3,"all":[[50,12],[50,12],[50,8]]},"d1c":{"w":51.3,"r":9.3,"n":3,"all":[[51.3,10],[51.3,9],[51.3,9]]},"d1d":{"w":16,"r":13,"n":2,"all":[[16,14],[16,12]]},"d1e":{"w":6.8,"r":11,"n":2,"all":[[6.8,12],[6.8,10]]},"d1f":{"w":43,"r":9,"n":3,"all":[[43,9],[43,9],[43,9]]}}},{"date":"2026-11-24","day":"D2","src":"seed","name":"Whole Body_1B","sets":{"d2a":{"w":41.3,"r":10,"n":3,"all":[[41.3,10],[41.3,10],[41.3,10]]},"d2b_scr":{"w":31.8,"r":11,"n":3,"all":[[31.8,12],[31.8,11],[31.8,10]]},"d2f":{"w":4.6,"r":13.7,"n":3,"all":[[4.6,13],[4.6,13],[4.6,15]]},"d2c":{"w":50,"r":16,"n":1,"all":[[50,16]]},"d2c_bb":{"w":61.3,"r":13,"n":2,"all":[[61.3,12],[61.3,14]]},"d2e_lp":{"w":123.3,"r":11,"n":3,"all":[[125,12],[125,11],[120,10]]},"d2g":{"w":12,"r":10,"n":2,"all":[[12,10],[12,10]]},"d2h":{"w":8.2,"r":8,"wR":6.8,"rR":8}}},{"date":"2026-11-26","day":"D3","src":"seed","name":"Whole Body_2A","sets":{"d3a":{"w":51.3,"r":9,"n":3,"all":[[51.3,10],[51.3,9],[51.3,8]]},"d3b":{"w":55,"r":10,"n":3,"all":[[55,10],[55,10],[55,10]]},"d3d":{"w":14.3,"r":18.3,"n":3,"all":[[15.9,18],[13.5,19],[13.5,18]]},"d1d":{"w":16,"r":14,"n":2,"all":[[16,16],[16,12]]},"d2e":{"w":93.3,"r":16,"n":3,"all":[[86,18],[97,15],[97,15]]},"d3g":{"w":2.3,"r":15,"wR":2.3,"rR":14},"d3e":{"w":29.5,"r":16,"n":1,"all":[[29.5,16]]}}},{"date":"2026-11-28","day":"D4","src":"seed","name":"Whole Body_2B","sets":{"d4a":{"w":32,"r":9.7,"n":3,"all":[[28,12],[34,10],[34,7]]},"d4b":{"w":18,"r":10.7,"wR":18,"rR":9},"d4f":{"w":9.1,"r":14.3,"wR":9.8,"rR":13.3},"d4g":{"w":36,"r":16,"n":3,"all":[[36,16],[36,14],[36,18]]},"d2f":{"w":4.6,"r":14.7,"n":3,"all":[[4.6,16],[4.6,14],[4.6,14]]},"d1d":{"w":16,"r":13,"n":2,"all":[[16,14],[16,12]]},"d4e":{"w":15.9,"r":9.7,"n":3,"all":[[15.9,12],[15.9,10],[15.9,7]]},"d4d":{"w":10,"r":10.2,"n":6,"all":[[10,12],[10,16],[10,8],[10,11],[10,6],[10,8]]}}},{"date":"2026-11-29","day":"D1","src":"seed","name":"Whole Body_1A","sets":{"d1a":{"w":45,"r":8.3,"n":3,"all":[[45,10],[45,8],[45,7]]},"d1f":{"w":48,"r":9.7,"n":3,"all":[[48,11],[48,10],[48,8]]},"d1b":{"w":55,"r":11,"n":3,"all":[[55,11],[55,11],[55,11]]},"d1d":{"w":16,"r":14,"n":2,"all":[[16,18],[16,10]]},"d1c":{"w":51.3,"r":10,"n":3,"all":[[51.3,8],[51.3,11],[51.3,11]]},"d1e":{"w":6.8,"r":16.3,"n":3,"all":[[6.8,15],[6.8,18],[6.8,16]]},"d1g":{"w":14.7,"r":10,"n":3,"all":[[12,12],[16,10],[16,8]]}}}],"custom":[{"n":"Sourdough 蜂蜜花生酱","items":[["sd",75],["honey",7],["pb",30]],"snack":1},{"n":"Sour cream 芝麻贝果","snack":1,"items":[["bagel",1],["cx",30,{"n":"Sour cream","p":2.5,"c":3.5,"f":20,"k":200,"ca":100,"est":1}]]},{"n":"花生酱 10g","items":[["pb",10]],"snack":1},{"n":"开心果味哈根达斯 50g","items":[["cx",50,{"n":"开心果味哈根达斯","p":20,"c":20,"f":50,"k":600,"fib":8,"mg":250,"zn":3,"ca":150,"est":1}]],"snack":1}],"settings":{"prot":165,"kcal":2500,"fat":65,"trainDays":[1,2,4,5],"v2":1,"alt":{}},"exNames":{"sx:Incline Bench Press (Dumbbell)":"Incline Bench Press (Dumbbell)","sx:Hammer Curl (Cable)":"Hammer Curl (Cable)","sx:Chest Press (Machine)":"Chest Press (Machine)"},"seed1108":1,"seed1108d":1,"seed1109s":1,"seed1109d":1,"seed1110":1,"seed1111":1,"seed1112":1,"seed1112d":1,"lastBf":[["milk",300],["oat",80],["cx",15,{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1}],["ban",1]],"seed1113b":1,"seed1113l":1,"seed1113d":1,"seed1113t":1,"seed1114l":1,"seed1114s":1,"seed1114s2":1,"seed1114d":1,"seed1115b":1,"seed1115l":1,"seed1115d":1,"seed1115t":1,"seed1116l":1,"seed1116s":1,"seed1116d":1,"seed1117t":1,"seed1117s":1,"seed1117s2":1,"seed1117l":1,"seed1117d":1,"seed1118l":1,"seed1118d":1,"seedRestore1118":1,"seed1119w":1,"seedW1118":1,"seedT1112":1,"seed1119t":1,"updatedAt":"2026-11-30T23:59:44.646Z","learned":{"韩国面":{"p":9.6,"c":65.6,"f":1.2,"k":317,"fib":2.7}},"myFoods":[{"n":"干面条","p":12,"c":72,"f":1.5,"k":350,"fib":3,"fe":1.3,"mg":30,"zn":1,"pot":180,"est":1,"g":100,"d":"2026-11-26"},{"n":"Ribeye 牛扒（生重）","p":20,"c":0,"f":20,"k":260,"b12":2,"fe":2,"zn":4.5,"pot":300,"mg":20,"est":1,"g":225,"d":"2026-11-26"},{"n":"乌冬面（包装净重）","p":3.5,"c":28,"f":0.6,"k":135,"fib":1.2,"est":1,"g":300,"d":"2026-11-26"},{"n":"牛排味薯片","p":6.9,"c":53,"f":31,"k":524,"fib":4,"g":45,"d":"2026-11-25"},{"n":"鸡胸黑胡椒蛋黄酱三明治","p":12.6,"c":18.7,"f":4,"k":166,"fib":2.6,"g":240,"d":"2026-11-25"},{"n":"Goodness 巧克力蛋白奶昔","p":10.6,"c":5,"f":0.3,"k":66,"ca":290,"pot":240,"b12":0.17,"g":330,"d":"2026-11-25"},{"n":"熟鸡胸肉（lean）","p":31,"c":0,"f":3.6,"k":165,"b12":0.3,"zn":1,"est":1,"g":220,"d":"2026-11-24"},{"n":"开心果味哈根达斯","p":20,"c":20,"f":50,"k":600,"fib":8,"mg":250,"zn":3,"ca":150,"est":1,"g":50,"d":"2026-11-22"},{"n":"洋葱碎（一把）","p":1.1,"c":9.3,"f":0.1,"k":40,"fib":1.7,"vc":7,"veg":1,"est":1,"g":40,"d":"2026-11-22"},{"n":"奇亚籽","p":16.5,"c":42,"f":30.7,"k":486,"fib":34,"ca":631,"mg":335,"zn":4.6,"est":1,"g":15,"d":"2026-11-22"},{"n":"Mature cheddar","p":25,"c":0.1,"f":34,"k":410,"fib":0,"ca":720,"zn":3.6,"est":1,"g":35,"d":"2026-11-20"},{"n":"韩国面","p":9.6,"c":65.6,"f":1.2,"k":317,"fib":2.7,"g":100,"d":"2026-11-19"},{"n":"Sultana scone（Waitrose）","p":7,"c":52.4,"f":10.8,"k":338,"fib":1.5,"g":75,"d":"2026-11-17"},{"n":"大白菜","p":1.2,"c":2.2,"f":0.2,"k":13,"fib":1.2,"vc":27,"fol":79,"ca":77,"fe":0.3,"pot":238,"mg":13,"zn":0.2,"est":1,"g":200,"d":"2026-11-17"},{"n":"梨（带皮）","p":0.4,"c":15.2,"f":0.1,"k":57,"fib":3.1,"vc":4.3,"fol":7,"ca":9,"fe":0.2,"pot":116,"mg":7,"zn":0.1,"est":1,"g":160,"d":"2026-11-16"},{"n":"洋葱+番茄","p":1,"c":5,"f":0.2,"k":25,"fib":1.3,"est":1,"g":100,"d":"2026-11-16"},{"n":"鹰嘴豆（罐头沥干）","p":7,"c":17,"f":2.4,"k":120,"fib":6,"fe":2,"est":1,"g":65,"d":"2026-11-15"},{"n":"熟猪肉香肠（1 根估 50g）","p":17,"c":3,"f":23,"k":290,"fib":0,"est":1,"g":50,"d":"2026-11-15"},{"n":"猕猴桃（绿）","p":1.1,"c":14.7,"f":0.5,"k":61,"fib":3,"vc":92.7,"fol":25,"ca":34,"fe":0.3,"pot":312,"mg":17,"zn":0.1,"est":1,"g":75,"d":"2026-11-14"},{"n":"Conference 梨（带皮）","p":0.4,"c":15.2,"f":0.1,"k":57,"fib":3.1,"vc":4.3,"fol":7,"ca":9,"fe":0.2,"pot":116,"mg":7,"zn":0.1,"est":1,"g":160,"d":"2026-11-14"},{"n":"熟猪肉香肠","p":17,"c":3,"f":23,"k":290,"fib":0,"est":1,"g":150,"d":"2026-11-14"},{"n":"香肠","p":14,"c":9,"f":18,"k":250,"est":1,"g":50,"d":"2026-11-13"},{"n":"生面条（干重）","p":12,"c":72,"f":1.3,"k":350,"fib":3,"est":1,"g":150,"d":"2026-11-13"},{"n":"食用油","p":0,"c":0,"f":100,"k":884,"est":1,"g":10,"d":"2026-11-12"},{"n":"白菜","p":1.2,"c":3.2,"f":0.2,"k":16,"fib":1.2,"vc":27,"ca":77,"veg":1,"est":1,"g":150,"d":"2026-11-12"},{"n":"Flame Grilled Steak 薯片","p":6.9,"c":53,"f":31,"k":524,"fib":4,"g":45,"d":"2026-11-12"},{"n":"For Goodness Shakes Protein 35g 草莓","p":10.6,"c":5.4,"f":0.2,"k":66,"ca":290,"g":330,"d":"2026-11-12"},{"n":"鸡肉沙拉三明治（malted bread）","p":12.6,"c":18.7,"f":4,"k":166,"fib":2.6,"g":240,"d":"2026-11-12"},{"n":"香油","p":0,"c":0,"f":100,"k":884,"est":1,"g":10,"d":"2026-11-11"},{"n":"年糕","p":4,"c":48,"f":0.5,"k":215,"fib":0.5,"est":1,"g":400,"d":"2026-11-11"},{"n":"Casa Crunchy · King Cross","p":14,"c":31,"f":17,"k":330,"fib":1.5,"ca":150,"est":1,"g":310,"d":"2026-11-10"},{"n":"Casa Crunchy · Kensington High St","p":12,"c":30,"f":12,"k":280,"fib":1.5,"ca":120,"est":1,"g":330,"d":"2026-11-10"},{"n":"Sour cream","p":2.5,"c":3.5,"f":20,"k":200,"ca":100,"est":1,"g":30,"d":"2026-11-09"},{"n":"芝士饺子","p":9,"c":28,"f":12,"k":260,"fib":1,"ca":120,"est":1,"g":80,"d":"2026-11-09"},{"n":"大份沙拉（带酱）","p":2,"c":5,"f":5,"k":70,"fib":2,"vc":15,"va":150,"est":1,"g":250,"d":"2026-11-09"},{"n":"Hummus","p":7,"c":14,"f":18,"k":250,"fib":6,"est":1,"g":60,"d":"2026-11-09"},{"n":"馕 ×2","p":8,"c":50,"f":6,"k":300,"fib":2.5,"est":1,"g":180,"d":"2026-11-09"},{"n":"Lamb shawarma wrap","p":11,"c":22,"f":10,"k":220,"fib":1.5,"fe":1.2,"zn":2,"est":1,"g":350,"d":"2026-11-09"},{"n":"chorizo pancetta 炖豆子","p":6,"c":10,"f":8,"k":132,"fib":0,"est":1,"g":250,"d":"2026-11-08"},{"n":"Padrón 青椒（橄榄油）","p":1.1,"c":4.4,"f":11,"k":128,"fib":0,"est":1,"g":90,"d":"2026-11-08"},{"n":"番茄虾 gnocchi","p":4.8,"c":23,"f":2.9,"k":133,"fib":0,"est":1,"g":455,"d":"2026-11-08"},{"n":"橄榄油蒜香鳕鱼","p":22,"c":1,"f":5.7,"k":143,"fib":0,"est":1,"g":105,"d":"2026-11-08"}],"myFoodsInit":1,"seed1120l":1,"seed1120s":1,"seed1120d":1,"seed1121t":1,"seed1121x":1,"seed1122t":1,"seed1123d":1,"seed1124t":1,"seed1125l":1,"seed1125x":1,"seed1125h":1,"seed1126t":1,"seed1127d":1,"seed1127d2":1,"seed1127d3":1,"seed1128t":1,"seed1129t":1,"seed1130l":1,"seed1130d":1};
if(!S.restore1202&&!(S.days['2026-11-20'])){const old=S;restoreRemote(CLOUD_1130,true);
  for(const k in old)if(/^seed/.test(k)&&!S[k])S[k]=old[k];
  S.restore1202=1;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
if(!S.restore1202){S.restore1202=1;save()}
// 12/02 补：上一段只在「没有 11/20」时恢复，手机上可能还留着空的天，所以没生效。改成逐天补：本机这天没有打勾的餐、没有加餐、没有体重，就用云端那天；缺的训练补上；12/01 午饭和晚饭为空就重写。不会盖掉本机已有的记录，只跑一次
if(!S.restore1202b){const empty=d=>!d||(!Object.values(d.done||{}).some(Boolean)&&!(d.extras||[]).length&&!d.w);
  for(const k in CLOUD_1130.days)if(empty(S.days[k])&&!empty(CLOUD_1130.days[k]))S.days[k]=JSON.parse(JSON.stringify(CLOUD_1130.days[k]));
  for(const x of CLOUD_1130.sessions||[])if(!S.sessions.some(y=>y.date===x.date))S.sessions.push(JSON.parse(JSON.stringify(x)));
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  for(const k in CLOUD_1130)if(/^seed/.test(k)&&!S[k])S[k]=CLOUD_1130[k];
  const D=day('2026-12-01');
  if(!(D.meals&&D.meals.lunch&&D.meals.lunch.items&&D.meals.lunch.items.length&&D.done.lunch)){S.seed1201l=0}
  if(!(D.meals&&D.meals.dinner&&D.meals.dinner.items&&D.meals.dinner.items.length&&D.done.dinner)){S.seed1201d=0}
  S.restore1202b=1;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
if(!S.seed1201l){const D=day('2026-12-01');
  setItems(D,'lunch',[
    ['cx',138,{n:'烤鸡翅 6 只（可食部分）',p:22,c:2,f:13,k:209,est:1}],
    ['cx',50,{n:'辣椒粉味薯片',p:6.2,c:54,f:29,k:508,fib:4.7}],
    ['cx',223,{n:'Brie 培根辣椒酱三明治',p:12.6,c:26,f:11.5,k:264,fib:2.7}],
    ['cx',330,{n:'Goodness 蛋白奶昔',p:10.6,c:5,f:.3,k:66,ca:290,pot:240,b12:.17}]]);
  D.done.lunch=true;S.seed1201l=1;save()}
if(!S.seed1201d){const D=day('2026-12-01');
  setItems(D,'dinner',[['cx',200,{n:'叉烧肠粉 2 条（估）',p:5.5,c:23,f:4,k:150,fib:.5,est:1}],
    ['cx',200,{n:'玉子豆腐金针菇肉末 半盘（估）',p:7.5,c:5,f:10,k:140,fib:1,est:1}],['rice',250]]);
  D.done.dinner=true;S.seed1201d=1;save()}
// 12/02 再补：逐字段合并云端 11/30 备份。体重、喝水、肌酸、维生素 D、体脂估算本机没有就用云端；云端打了勾的餐本机没打勾就换成云端那顿；加餐本机为空就用云端；喝水取大的。只补不删，只跑一次
if(!S.restore1202c){const cp=x=>JSON.parse(JSON.stringify(x));
  for(const k in CLOUD_1130.days){const c=CLOUD_1130.days[k];if(!S.days[k])S.days[k]=cp(c);const L=S.days[k];
    L.done=L.done||{};L.meals=L.meals||{};L.extras=L.extras||[];
    for(const f of['w','wEst','creatine','vitd','tpl','train'])if((L[f]===undefined||L[f]===null||L[f]===false||L[f]==='')&&c[f]!==undefined)L[f]=cp(c[f]);
    if(c.water&&!(L.water>=c.water))L.water=c.water;
    for(const m in c.done||{})if(c.done[m]&&!L.done[m]){if(c.meals&&c.meals[m])L.meals[m]=cp(c.meals[m]);if(m==='bfast'&&c.bf)L.bf=cp(c.bf);if(m==='pre'&&c.pre)L.pre=cp(c.pre);L.done[m]=true}
    if(!L.extras.length&&(c.extras||[]).length)L.extras=cp(c.extras)}
  S.restore1202c=1;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
// 12/02 晚：熟鸡胸 170g、肉末豆腐金针菇剩菜 75g（估）、熟米饭 300g、西兰花 200g、油 5g（只覆盖晚餐并打勾，只跑一次）
if(!S.seed1202d){const D=day('2026-12-02');
  setItems(D,'dinner',[['cb_ck',170],['cx',75,{n:'肉末豆腐金针菇（剩菜，估）',p:10,c:4,f:7,k:115,fib:1,est:1}],['rice',300],['v_broc',200],['oil',5]]);
  D.done.dinner=true;S.seed1202d=1;save()}
// 12/03 D3 训练（Whole Body_2A，08:10 起 49 分钟，总容量 12,826 kg，4 PR，Strong 截图；热身 / 递减组不算；下拉是反握（Strong 名 Lat Pulldown (Machine)）；侧平举用哑铃；Y 举 4 组按前 2 左后 2 右），只跑一次
// 12/09 旧版本重跑了加餐 seed：12/05、12/07 的加餐各重复了一条，去掉完全相同的重复项，只跑一次
if(!S.fix1209dup){for(const d of ['2026-12-05','2026-12-07']){const D=S.days[d];if(D&&D.extras){const seen=new Set();
  D.extras=D.extras.filter(x=>{const k=JSON.stringify(x);if(seen.has(k))return false;seen.add(k);return true})}}
  S.fix1209dup=1;save()}
// 12/09 云端恢复时 seed 标记丢了：12/03–12/08 的数据已经在，把标记补上，避免加餐重复，只跑一次
if(!S.fix1209flags){const has=d=>S.days[d]&&Object.values(S.days[d].done||{}).some(Boolean);
  if(has('2026-12-05')&&has('2026-12-07'))['seed1203t','seed1204l','seed1204d','seed1205b','seed1205t','seed1205s','seed1205d','seed1206b','seed1206l','seed1207l','seed1207s','seed1208t','seed1208d','seed1208d2','seed1208d3','seed1208d4'].forEach(k=>S[k]=1);
  S.fix1209flags=1;save()}
if(!S.seed1203t){if(!S.sessions.some(x=>x.date==='2026-12-03')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  const L=st([[2.3,10],[2.3,16]]),R=st([[2.3,10],[2.3,10]]);
  S.sessions.push({date:'2026-12-03',day:'D3',src:'seed',name:'Whole Body_2A',sets:{
    d3a:st([[61.3,7],[51.3,11],[51.3,9]]),
    d3b:st([[57,10],[57,10],[57,8]]),
    d3d:st([[13.5,25],[13.5,25],[13.5,25]]),
    d2e:st([[102,25],[109,18],[109,16]]),
    d1d:st([[16,18],[16,12]]),
    d3g:{w:L.w,r:L.r,wR:R.w,rR:R.r},
    d3e:st([[29.5,20]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-12-03').train=true}
  S.seed1203t=1;save()}
// 12/04 午：Goodness Shakes 巧克力蛋白奶昔 330ml、Sainsbury's 火腿芝士麦芽面包三明治 172g、牛排味薯片 45g、中式鸡翅 6 只（可食约 138g，标签只有热量，宏量估）（只覆盖午餐并打勾，只跑一次）
if(!S.seed1204l){const D=day('2026-12-04');
  setItems(D,'lunch',[
    ['cx',330,{n:'Goodness Shakes 巧克力蛋白奶昔',p:10.6,c:5.0,f:0.3,k:66}],
    ['cx',172,{n:'火腿芝士麦芽面包三明治',p:14.3,c:18.6,f:9.9,k:227,fib:3.3}],
    ['cx',45,{n:'牛排味薯片',p:6.9,c:53,f:31,k:524,fib:4.0}],
    ['cx',138,{n:'中式鸡翅（可食部分，宏量估）',p:22,c:5,f:11.5,k:209,est:1}]]);
  D.done.lunch=true;S.seed1204l=1;save()}
// 12/04 晚：Texas Joe's（份量按店里一份估，吃掉的比例是他说的；只覆盖晚餐并打勾，只跑一次）
if(!S.seed1204d){const D=day('2026-12-04');
  setItems(D,'dinner',[
    ['cx',180,{n:'烟熏牛小排（熟，一份约 300g 肉吃 60%）',p:22,c:0,f:34,k:400,est:1}],
    ['cx',175,{n:'烟熏牛胸 brisket（熟，一份约 250g 吃 70%）',p:26,c:0,f:20,k:290,est:1}],
    ['cx',30,{n:'烤骨髓（约 60g 吃 50%）',p:7,c:0,f:84,k:786,est:1}],
    ['cx',40,{n:'白吐司 1 片',p:9,c:49,f:3.2,k:265,fib:2.5,est:1}],
    ['cx',75,{n:'Mac and cheese（约 300g 吃 25%）',p:9,c:20,f:11,k:220,est:1}],
    ['cx',100,{n:'凉拌卷心菜 + 腌洋葱 + 酸黄瓜',p:1,c:8,f:0.2,k:40,fib:2,est:1}]]);
  D.done.dinner=true;S.seed1204d=1;save()}
// 12/05 早餐（练前 2 小时多）：燕麦 45g + 全脂牛奶 300ml + 花生酱 15g + 香蕉 1（只覆盖早餐并打勾，只跑一次）
if(!S.seed1205b){const D=day('2026-12-05');
  setItems(D,'bfast',[['oat',45],['milk',300],['pb',15],['ban',1]]);
  D.done.bfast=true;S.seed1205b=1;save()}
// 12/05 D4 训练（Whole Body_2B，10:37 起，上午练到一半肚子痛，下午补完，Strong 计 3h28m，13984 kg，2 PR，第 130 次；递减组不算；单臂划船 7 组按前 3 左后 4 右，腿弯举 6 组按前 3 左后 3 右；坐姿宽握划船是课表外加的中背，下午改成夹肩胛的标准动作），只跑一次
if(!S.seed1205t){if(!S.sessions.some(x=>x.date==='2026-12-05')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  const rowL=st([[18,12],[18,12],[18,12]]),rowR=st([[18,12],[18,12],[18,12],[18,10]]);
  const lcL=st([[11.3,12],[11.3,10],[11.3,12]]),lcR=st([[11.3,12],[11.3,12],[11.3,10]]);
  S.sessions.push({date:'2026-12-05',day:'D4',src:'seed',name:'Whole Body_2B',sets:{
    d4a:st([[34,12],[34,11],[34,8]]),
    d4b:{w:rowL.w,r:rowL.r,wR:rowR.w,rR:rowR.r},
    d4f:{w:lcL.w,r:lcL.r,wR:lcR.w,rR:lcR.r},
    d2f:st([[4.6,18],[4.6,18],[4.6,20]]),
    d1d:st([[16,18],[16,12]]),
    d4g:st([[40,16],[40,14],[40,14]]),
    d4e:st([[15.9,12],[15.9,12],[15.9,13]]),
    d4d:st([[10,13],[10,16],[10,11],[10,14],[10,11],[10,16]]),
    d2b_scr:st([[34,10],[31.8,8],[29.5,10]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-12-05').train=true}
  S.seed1205t=1;save()}
// 12/05 下午加餐（第二段训练前）：mac and cheese 100g + 煮白菜 60g 熟重，只跑一次
if(!S.seed1205s){const D=day('2026-12-05');
  D.extras.push(snackEntry({n:'Mac and cheese + 煮白菜',snack:1,items:[['cx',100,{n:'Mac and cheese（估）',p:7,c:20,f:8,k:180,fib:1,ca:150,est:1}],['v_cab',60]]}));
  S.seed1205s=1;save()}
// 12/05 晚饭：带皮鸡腿 220g 生重 + 混合蔬菜 150g + 米饭 320g 熟重（没说油，不算）（只覆盖晚饭并打勾，只跑一次）
if(!S.seed1205d){const D=day('2026-12-05');
  setItems(D,'dinner',[['cx',220,{n:'带皮鸡腿（生）',p:16.5,c:0,f:16.9,k:221,fe:.8,zn:1.7,b12:.4,est:1}],['veg',150],['rice',320]]);
  D.done.dinner=true;S.seed1205d=1;save()}
// 12/06 早餐：sourdough 75g + 花生酱 15g（只覆盖早餐并打勾，只跑一次）
if(!S.seed1206b){const D=day('2026-12-06');
  setItems(D,'bfast',[['sd',75],['pb',15]]);
  D.done.bfast=true;S.seed1206b=1;save()}
// 12/06 午饭：米饭 325g 熟 + 熟牛肉 70g + 熟猪肉 150g + 熟鸡肉 50g + 油 10g + 四季豆和韭葱 100g（各半，估）（只覆盖午饭并打勾，只跑一次）
if(!S.seed1206l){const D=day('2026-12-06');
  setItems(D,'lunch',[['rice',325],['cx',70,{n:'熟牛肉（估）',p:26,c:0,f:15,k:250,fe:2.6,zn:6,b12:2.5,est:1}],
    ['cx',150,{n:'熟猪肉（估）',p:26,c:0,f:15,k:242,zn:3,b12:.7,est:1}],['cx',50,{n:'熟鸡肉（估）',p:27,c:0,f:7,k:180,est:1}],
    ['oil',11],['v_bean',50],['cx',50,{n:'韭葱 leek',p:1.5,c:14,f:.3,k:61,fib:1.8,vc:12,est:1}]]);
  D.done.lunch=true;S.seed1206l=1;save()}
// 12/07 午饭：米饭 300g 熟 + 混合蔬菜 100g + 油 10ml + 熟猪肉末 70g + 鸭腿 1 根（Morrisons 两只装，可食部分约 130g，估）（只覆盖午饭并打勾，只跑一次）
if(!S.seed1207l){const D=day('2026-12-07');
  setItems(D,'lunch',[['rice',300],['veg',100],['oil',10],['cx',70,{n:'熟猪肉末 5%（估）',p:26,c:0,f:8,k:180,zn:3.5,b12:.7,est:1}],
    ['cx',130,{n:'鸭腿 带皮 熟（Morrisons，估）',p:24,c:0,f:17,k:250,fe:2.7,zn:2.7,b12:.4,est:1}]]);
  D.done.lunch=true;S.seed1207l=1;save()}
// 12/07 加餐：葡萄干 15g，只跑一次
if(!S.seed1207s){const D=day('2026-12-07');
  D.extras.push(snackEntry({n:'葡萄干',snack:1,items:[['cx',15,{n:'葡萄干',p:3.1,c:79,f:.5,k:299,fib:3.7,ca:50,fe:1.9,pot:749,mg:32,zn:.2}]]}));
  S.seed1207s=1;save()}
// 12/08 训练：Whole Body_1A（D1），06:38 开始 1h15m，10805 kg，8 PR；热身组和递减组不算，只跑一次
if(!S.seed1208t){if(!S.sessions.some(x=>x.date==='2026-12-08')){
  const st=a=>{const r1=v=>Math.round(v*10)/10;return{w:r1(a.reduce((x,y)=>x+y[0],0)/a.length),r:r1(a.reduce((x,y)=>x+y[1],0)/a.length),n:a.length,all:a}};
  S.sessions.push({date:'2026-12-08',day:'D1',src:'seed',sets:{
    d1a:st([[45,13],[45,12],[45,8]]),d1f:st([[50,12],[50,9],[50,11]]),d1b:st([[63,10],[63,9],[63,8]]),
    d1d:st([[16,20],[16,12]]),d1c:st([[51.3,12],[51.3,12],[51.3,12]]),d1e:st([[6.8,15],[6.8,17],[6.8,15]]),
    d1g:st([[16,10],[16,11],[16,11]])}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);day('2026-12-08').train=true}
  S.seed1208t=1;save()}
// 12/08 晚饭（餐厅，估）：沙茶牛腩面 熟面 200g + 牛腩约 100g 熟 + 沙茶酱约 15g；虾 2 只、鱼 2 片、青口 2 只；炒饭一小碟约 150g；冬阴功汤约 250ml（只覆盖晚饭并打勾，只跑一次）
if(!S.seed1208d){const D=day('2026-12-08');
  setItems(D,'dinner',[['cx',200,{n:'熟面条（估）',p:4.5,c:27,f:1,k:138,fib:1.2,est:1}],
    ['cx',100,{n:'牛腩 熟（估）',p:22,c:0,f:20,k:270,fe:3,zn:6,b12:2.5,est:1}],
    ['cx',15,{n:'沙茶酱（估）',p:8,c:18,f:55,k:600,est:1}],
    ['cx',30,{n:'虾 2 只 熟（估）',p:24,c:0,f:.3,k:99,zn:1.6,b12:1.1,est:1}],
    ['cx',60,{n:'白鱼 2 片 熟（估）',p:20,c:0,f:1,k:90,b12:1,est:1}],
    ['cx',20,{n:'青口 2 只 肉（估）',p:24,c:7,f:4.5,k:172,fe:6.7,zn:2.7,b12:24,est:1}],
    ['cx',150,{n:'炒饭（估）',p:4.5,c:25,f:6,k:170,fib:.8,est:1}],
    ['cx',250,{n:'冬阴功汤（估）',p:1.5,c:2.5,f:1.5,k:30,est:1}]]);
  D.done.dinner=true;S.seed1208d=1;save()}
// 12/08 晚饭补：半碟熟鸡约 65g（带皮，按白切鸡估），只跑一次
if(!S.seed1208d2){const D=day('2026-12-08');
  setItems(D,'dinner',[...getItems(D,'dinner'),['cx',65,{n:'熟鸡 带皮（估）',p:25,c:0,f:10,k:195,zn:1.8,b12:.3,est:1}]]);
  D.done.dinner=true;S.seed1208d2=1;save()}
// 12/08 晚饭改：熟面 200g → 250g（他说更可能是 250），只跑一次
if(!S.seed1208d3){const D=day('2026-12-08');
  setItems(D,'dinner',getItems(D,'dinner').map(it=>it[2]&&it[2].n==='熟面条（估）'?[it[0],250,it[2]]:it));
  S.seed1208d3=1;save()}
// 12/08 晚饭补：冬阴功汤里泡的米饭约 150g 熟（估），只跑一次
if(!S.seed1208d4){const D=day('2026-12-08');
  setItems(D,'dinner',[...getItems(D,'dinner'),['rice',150]]);
  S.seed1208d4=1;save()}
// 12/09 晚饭：熟牛肉末 200g（20% 脂肪，按 USDA 80/20 煎熟估）+ 四季豆 50g + 番茄 80g + 干意面 168g 煮熟（只覆盖晚饭并打勾，只跑一次）
if(!S.seed1209d){const D=day('2026-12-09');
  setItems(D,'dinner',[['cx',200,{n:'牛肉末 20% 脂 熟（估）',p:25.9,c:0,f:17.6,k:270,fe:2.6,zn:6.1,b12:2.7,est:1}],
    ['cx',168,{n:'意面 干重',p:13,c:71,f:1.5,k:359,fib:3,fe:1.3}],
    ['v_bean',50],['v_tom',80]]);
  D.done.dinner=true;S.seed1209d=1;save()}
}
