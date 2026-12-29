export default async function({i,drag,btn,p,click,touch,w,h,controls,st}){
 switch(i){
 case 1:await drag(.22,.46,.37,.52);await btn('円弧');break
 case 2:await drag(.4,.5,.6,.5);await btn('一段細かくする');break
 case 3:await drag(.5,touch?.32:.25,.5,.65);await btn('接する位置');break
 case 4:await drag(touch?.42:.46,.48);break
 case 5:await btn('あと一面');await drag(.5-1.5*Math.min(w/6,76)/w,(3+1.5*Math.min(60,h*.145))/h);await p.waitForTimeout(350);break
 case 6:await drag(.30,.85,.20,.81);await btn("逆向き");await btn("正三角形");break
 case 7:await drag(.5,.13,.77,.13);await btn("接点を見る");break
 case 8:await drag(.8,.3,.6,.1);await btn("一周描く");break
 case 11:await drag(.33,.56,.58,.38);break
 case 12:await btn('五つを固定');await drag(.3,.34,.42,.27);break
 case 13:await drag(.33,1-31/h,.92,1-31/h);await drag(.5,.35,.65,.5);break
 case 9:await drag(.2,.78,.35,.71);await btn('正三角形');await btn('糸を張る');break
 case 10:await drag(.25,.55,.23,.61);await btn('接線に替える');await btn('一組ずつ');break
 case 14:await btn('八つ');await btn('七つ');await drag(.76,.81,.59,.72);break
 case 15:for(let a of ['最初から','送る','回す','回す','送る'])await btn(a);await p.waitForTimeout(700);break
 case 16:await btn('長い輪を割る');break
 case 17:await drag(.5-Math.min(w/6,68)/w/2,1-31/h);await btn('育てる');break
 case 18:{let dx=Math.min(.21,111/w);await drag(.5-dx,.14);await drag(.5+dx,.14);await btn('四つの並び');break}
 case 19:await drag(touch?.5:.25,touch?.25:.5);await btn('二手を一手に');break
 case 20:await btn('太さを描く');await drag(.45,.43,.45,.32);await btn('点火');await btn('時間の目盛');break
 case 21:await drag(.5,.37,.75,.37);await btn('同じ割合');await btn('逆転させる');await btn('平らにする');break
 case 22:await drag(.3,.9,.7,.9);await btn('16 歩');await btn('256 歩');break
 case 23:await drag(.4,.9,.75,.9);await btn('等分する');break
 case 24:await drag(.5,.8,.56,.8);await btn('重ねる');await btn('一秒ごと');break
 case 25:await drag(.44,.55,.44,.32);await btn('一項ずつ');await btn('100項進む');break
 case 26:await drag(.3,.4,.3,.65);await btn('崩す');await btn('ぴったり収める');break
 case 27:await drag(.5+38/w,28/h);await btn('次の道');await btn('余る道');break
 case 28:await drag(.5+2*Math.min((w-65)/4,98)/w,1-40/h);await btn('四枚を寄せる');break
 case 29:await drag(.5+2.5*Math.min((w-10)/6,96)/w,1-50/h);await drag(.5+3*Math.min(60,(w-36)/7)/w,62/h);await btn('次の平面');break
 case 30:await drag(.4,.25);await drag(.7,.65,.36,.65);await btn('ずれを探す');break
 default:await drag(.49,.46,.62,.34);if(controls.length)await click(p.locator('#ui button:enabled').first())
 }
}
