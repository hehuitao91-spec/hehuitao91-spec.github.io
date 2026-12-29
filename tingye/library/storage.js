/* The database stays separate from the existing game and from other trial copies. */
(function(root){
  'use strict';
  if(root.TingPreview){
    const session=new Map();
    root.TingStorage={open:async()=>[],get:(key,fallback)=>session.get(key)??fallback,
      set:(key,value)=>session.set(key,value)};
    return;
  }
  const namespace='tingye.import.v1.'+encodeURIComponent(location.pathname.replace(/[^/]*$/,''));
  const memory=new Map();
  let db, transient=false;
  async function open(){
    try {
      db=await new Promise((resolve,reject)=>{
        const req=indexedDB.open(namespace,1);
        req.onupgradeneeded=()=>{
          req.result.createObjectStore('lessons',{keyPath:'id'});
          req.result.createObjectStore('audio');
        };
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error);
        req.onblocked=()=>reject(Error('请关闭其他听页窗口。'));
      });
      db.onversionchange=()=>db.close();
      const list=await request('lessons',s=>s.getAll());
      return list.sort((a,b)=>b.created-a.created);
    } catch {transient=true;db=null;return []}
  }
  function request(store,call){
    return new Promise((resolve,reject)=>{
      const req=call(db.transaction(store,'readonly').objectStore(store));
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });
  }
  const audio=id=>db?request('audio',s=>s.get(id)):Promise.resolve(memory.get(id)?.audio);
  function change(entries=[],deletes=[]){
    if(!db){
      for(const id of deletes)memory.delete(id);
      for(const entry of entries)memory.set(entry.lesson.id,{...entry,audio:entry.audio===undefined?memory.get(entry.lesson.id)?.audio:entry.audio});
      return Promise.resolve();
    }
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(['lessons','audio'],'readwrite');
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error||Error('存储事务已取消。'));
      const rows=tx.objectStore('lessons'),sounds=tx.objectStore('audio');
      try{
        for(const id of deletes){rows.delete(id);sounds.delete(id)}
        for(const {lesson,audio} of entries){
          rows.put(lesson);
          if(audio===null)sounds.delete(lesson.id);
          else if(audio!==undefined)sounds.put(audio,lesson.id);
        }
      }catch(e){tx.abort();reject(e)}
    });
  }
  const key=name=>namespace+':'+name;
  function get(name,fallback){
    try{return JSON.parse(localStorage.getItem(key(name)))??fallback}catch{return fallback}
  }
  function set(name,value){
    try{if(value===undefined)localStorage.removeItem(key(name));else localStorage.setItem(key(name),JSON.stringify(value));return true}
    catch{return false}
  }
  function id(){
    return 'local-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
  }
  root.TingStorage={open,get,set,id,audio,change,get transient(){return transient}};
})(window);
