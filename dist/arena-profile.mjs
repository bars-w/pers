import {getBeast} from './data.mjs';
import {validTeam} from './tactics.mjs';

export const storageError='Разрешите сохранение данных для сетевого профиля';
const read=k=>{try{return localStorage.getItem(k)||''}catch{return ''}};
const pendingKey='arenaTransfer';
export const access={
 token:read('arenaToken'),
 code:()=>read('arenaRecovery'),
 pending:()=>!!read(pendingKey),
 async request(cmd,extra={},token=this.token){
  const res=await fetch('./api/arena',{method:'POST',
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
   body:JSON.stringify({cmd,wire:2,...extra}),signal:AbortSignal.timeout(6000)});
  const result=await res.json();
  if(result.error)throw Error(result.error);
  if(!res.ok)throw Error('offline');
  return result;
 },
 persist({token,code}){
  // Keep the existing keys readable by v21 during client updates.
  try{
   localStorage.setItem('arenaRecovery',code);
   localStorage.setItem('arenaToken',token);
   this.token=token;
  }catch{throw Error(storageError)}
 },
 async start(fresh=false){
  if(this.pending())return this.activate();
  if(this.token&&!fresh)return;
  try{
   localStorage.setItem('arenaCheck','1');
   localStorage.removeItem('arenaCheck');
  }catch{throw Error(storageError)}
  const data=await this.request('login',{},'');
  this.persist(data);
 },
 async transfer(recover){
  if(this.pending())return this.activate();
  const next=await this.request('transfer',{recover},'');
  try{localStorage.setItem(pendingKey,JSON.stringify(next))}
  catch{throw Error(storageError)}
  await this.activate();
 },
 async activate(){
  const data=read(pendingKey);
  let next;
  try{
   next=JSON.parse(data);
   if(typeof next?.token!=='string'||typeof next?.code!=='string')throw Error();
  }catch{
   localStorage.removeItem(pendingKey);
   throw Error('Введите код переноса заново');
  }
  try{
   await this.request('activate',{},next.token);
  }catch(e){
   if(e.message.startsWith('Перенос истёк'))localStorage.removeItem(pendingKey);
   throw e;
  }
  this.persist(next);
  localStorage.removeItem(pendingKey);
 }
};

export function mayImport(save,team){
 return validTeam(team)&&team.every(id=>save.owned[id]&&!save.extra.expeditions.some(e=>e?.beast===id));
}
export function lineUp(ids){
 if(!validTeam(ids))return '<p>Состав ещё не сохранён</p>';
 return '<div class="line-up">'+ids.map(id=>'<div><img alt="" src="./art/faces/'+id+'.webp"><span>'+getBeast(id).name+'</span></div>').join('')+'</div>';
}
export function accountPanel({profile,ranked,current,stale,local,button}){
 const synced=profile?.team?.every((id,i)=>local.team[i]===id);
 const canImport=mayImport(local,profile?.team);
 const secret='<h3>Перенос на другое устройство</h3>'+
  '<p>Перед переносом сохраните коллекцию на сервере. На новом устройстве после входа откройте «Копия коллекции». Код даёт полный доступ к профилю. Вводите его только в игре на своём устройстве. После переноса старый вход и код отключатся.</p>'+
  '<div class="secret"><input id="recovery" readonly type="password" autocomplete="off" aria-label="Ваш код переноса">'+button('reveal','Показать')+'</div>';
 const summary=profile?'<div class="pilot-status"><strong>Уровень '+profile.level+'</strong> · '+
  (ranked?'Пилот · рейтинг '+profile.rating+' · Медали '+profile.medals:'Без рейтинга')+'</div>':'';
 const squad=profile?'<h3>Отряд на арене</h3>'+lineUp(profile.team)+
  (synced?'<p>Отряд совпадает с кампанией.</p>':
   '<h3>Отряд на этом устройстве</h3>'+lineUp(local.team)+
   (current?'<p>Состав закреплён до конца матча или поиска.</p>':
    button('uploadTeam','Сохранить мой отряд на арене')+
    (canImport?button('downloadTeam','Применить отряд арены на устройстве'):
     profile.team?'<p>Не все герои открыты или свободны в кампании.</p>':'')))+
  '<p>Перед каждой дуэлью используется текущий отряд с устройства. Здесь доступны все четыре приёма. Прогресс кампании и её валюты хранятся отдельно.</p>':'';
 const restore='<h3>Восстановление профиля</h3>'+
  '<input id="restore" type="password" autocomplete="off" spellcheck="false" aria-label="Код с другого устройства" placeholder="Код с другого устройства">'+
  '<label class="carry"><input id="carry" type="checkbox" checked>Применить отряд, если все герои доступны</label>'+
  button('restore','Восстановить профиль','gold')+
  '<p id="account-error" role="status"></p>';
 const records=(profile?.history||[]).map(h=>button('record-'+h.id,(h.mode==='bot'?'ИИ':'Игрок')+' · '+
  (h.winner===h.side?'Победа':h.winner===2?'Ничья':h.winner===3?'Отмена':'Поражение')+' · '+new Date(h.at).toLocaleDateString('ru'))).join('');
 return summary+(current?button('resume','Продолжить встречу','gold'):'')+squad+
  (profile&&!current?button('social:list','Друзья и повторы')+button('cup:status','Командный кубок · 2 × 2')+button('collectionSync','Копия коллекции'):'')+
  (stale?'<p>Доступ на этом устройстве завершён. Используйте новый код со второго устройства или создайте отдельный профиль.</p>':secret)+
  (!current?restore:'<p id="account-error" role="status"></p>')+
  (stale?button('newProfile','Создать отдельный профиль'):'')+
  (records?'<h3>Недавние встречи</h3>'+records:'');
}
