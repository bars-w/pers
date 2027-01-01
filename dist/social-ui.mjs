const labels={friends:'Друг',sent:'Заявка отправлена',received:'Входящая заявка',blocked:'Заблокирован'};
export function contactsPanel(contacts,history,button){
 const rows=contacts.map(({ref,state})=>{
  const action=(cmd,text)=>button('social:'+cmd+':ref:'+ref,text);
  return '<details><summary>'+labels[state]+' · '+ref.slice(0,6)+'</summary>'+
   (state==='blocked'?action('unblock','Разблокировать'):
    (state==='received'?action('add','Принять'):'')+
    action('remove',state==='friends'?'Удалить из друзей':state==='received'?'Отклонить':'Отозвать заявку')+
    action('block','Заблокировать'))+'</details>';
 }).join('');
 const matches=history.filter(h=>h.mode!=='bot').map(h=>{
  const action=(cmd,text)=>button('social:'+cmd+':match:'+h.id,text);
  return '<details><summary>'+new Date(h.at).toLocaleString('ru')+' · '+(h.winner===h.side?'Победа':h.winner===2?'Ничья':h.winner===3?'Отмена':'Поражение')+'</summary>'+
   action('add','Предложить дружбу')+action('permissions','Доступ к повтору')+
   action('reportMenu','Пожаловаться')+action('block','Заблокировать соперника')+'</details>';
 }).join('');
 return '<p id="contact-status" role="status"></p>'+button('social:list','Обновить список')+
  (rows||'<p>Добавьте соперника после дуэли. Дружба требует согласия обоих игроков.</p>')+
  '<h3>Посмотреть чужой повтор</h3><input id="watch-code" maxlength="36" placeholder="Код повтора" aria-label="Код повтора">'+
  button('social:watch','Открыть повтор')+'<h3>Последние дуэли</h3>'+(matches||'<p>Нет встреч с игроками.</p>')+button('collectionBack','К профилю');
}
export function sharingPanel(data,id,button){
 return '<p id="contact-status" role="status"></p><p>Любой игрок с кодом сможет посмотреть сыгранные раунды в течение 30 дней после матча. Доступ можно отозвать.</p>'+
  (data.link?'<input aria-label="Код для просмотра" readonly value="'+data.link+'">':data.allowed?'<p>Ждём согласия соперника.</p>':'')+
  button('social:'+(data.allowed?'unshare':'share')+':match:'+id,data.allowed?'Отозвать доступ':'Разрешить просмотр')+
  button('social:permissions:match:'+id,'Обновить')+button('social:list','Назад');
}
export function cupPanel(room,button){
 const status='<p id="cup-status" role="status"></p>';
 if(!room)return status+'<p>Две команды по два игрока. Каждый встретится с обоими соперниками. За победу — 2 очка, за ничью — 1. Без рейтинга и призов. Комната действует час.</p>'+
  button('cup:create','Создать командный кубок','gold')+
  '<h3>Присоединиться</h3><input id="cup-code" maxlength="16" placeholder="Код комнаты" aria-label="Код комнаты">'+
  button('cup:red','В красную команду')+button('cup:blue','В синюю команду')+button('collectionBack','К профилю');
 const {slots,seat,score,results,unfinished,cancelled}=room;
 const over=results.length===2&&!unfinished;
 const title=cancelled?'Кубок остановлен':over?score[0]===score[1]?'Ничья':score[0]>score[1]?'Красные победили':'Синие победили':
  unfinished?'Идут поединки':'Тур '+(results.length+1)+' из 2';
 const teams=['Красные','Синие'].map((name,i)=>'<h3>'+name+' · '+score[i]+'</h3>'+
  slots.slice(i*2,i*2+2).map((s,j)=>'<p>'+(seat===i*2+j?'Вы':'Игрок '+(j+1))+' · '+
   ({empty:'свободно',joined:'в комнате',ready:'готов'})[s]+'</p>').join('')).join('');
 return status+'<h3>'+title+'</h3>'+teams+
  (!results.length?'<p>Передайте код трём участникам</p><input readonly aria-label="Код комнаты" value="'+room.code+'">':'')+
  (!cancelled&&!over&&!unfinished?'<p>Подтверждение действует 30 секунд. Оставьте комнату открытой до начала боя.</p>'+
   button('cup:ready','Готов к бою','gold',slots[seat]==='ready'):'')+
  (unfinished?'<p>Дождитесь окончания второй дуэли.</p>':button('cup:leave',results.length===1&&!cancelled?'Покинуть и остановить кубок':'Выйти из кубка'))+
  button('collectionBack','К профилю');
}
