const $ = (q) => document.querySelector(q);
const $$ = (q) => Array.from(document.querySelectorAll(q));

function showLoading(){
  const overlay = document.getElementById('loading');
  if(overlay){ overlay.classList.remove('hidden'); overlay.style.display = 'flex'; }
}
function hideLoading(){
  const overlay = document.getElementById('loading');
  if(overlay){ overlay.classList.add('hidden'); overlay.style.display = 'none'; }
}

// Firebase helpers
function isStorageAvailable(){
  return typeof window !== 'undefined' && !!window.rrhStorage;
}
async function fetchStorageList(folder){
  try{
    const listRef = window.rrhStorage.ref(folder);
    const res = await listRef.listAll();
    const items = await Promise.all(res.items.map(async (itemRef)=>{
      const [url, meta] = await Promise.all([
        itemRef.getDownloadURL(),
        itemRef.getMetadata()
      ]);
      return {
        src: url,
        title: (meta.customMetadata && meta.customMetadata.title) || '',
        desc: (meta.customMetadata && meta.customMetadata.desc) || '',
        fullPath: itemRef.fullPath
      };
    }));
    // sort newest-first by path (since we prefix with timestamp)
    items.sort((a,b)=> a.fullPath < b.fullPath ? 1 : -1);
    return items;
  }catch(e){
    console.warn('Storage fetch failed for', folder, e);
    return [];
  }
}

function initTabs(){
  const tabs = $$(".tab");
  const panels = $$(".panel");
  function activate(targetId){
    tabs.forEach(t=>t.classList.toggle("is-active", t.dataset.target === `#${targetId}`));
    panels.forEach(p=>p.classList.toggle("is-active", p.id === targetId));
    history.replaceState(null, "", `#${targetId}`);
  }
  tabs.forEach(tab=>{
    tab.addEventListener("click",()=>{
      const id = tab.dataset.target.replace('#','');
      activate(id);
    });
  });
  // deep link support
  const hash = location.hash.replace('#','');
  if(hash && $("#"+hash)) activate(hash);
}

function year(){
  const y = new Date().getFullYear();
  const s = document.getElementById("year");
  if(s) s.textContent = y;
}

// Build gallery from local files list
async function buildGallery(){
  const container = document.getElementById("galleryGrid");
  if(!container) return;
  showLoading();
  try{
    let sources = [];
    if(isStorageAvailable()){
      sources = await fetchStorageList('gallery');
    } else {
      const galleryPaths = ["Gallery/image.png"];
  const uploaded = loadLocal('admin_gallery_uploads', []);
      sources = [...uploaded.map(u=>({src:u.src, title:u.title||'', desc:u.desc||''})), ...galleryPaths.map(s=>({src:s, title:'', desc:''}))];
    }
  sources.forEach((entry, i)=>{
    const item = document.createElement('figure');
    item.className = 'masonry-item';
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = entry.src;
      img.alt = entry.title || `RRH Gallery ${i+1}`;
    const cap = document.createElement('figcaption');
    cap.className = 'cap';
      cap.textContent = entry.title ? `${entry.title}${entry.desc? ' — '+entry.desc:''}` : (entry.desc||``);
    item.appendChild(img);
    item.appendChild(cap);
    container.appendChild(item);
  });
  } finally {
    hideLoading();
  }
}

async function buildVouches(){
  const container = document.getElementById("vouchGrid");
  if(!container) return;
  showLoading();
  try{
    let sources = [];
    if(isStorageAvailable()){
      sources = await fetchStorageList('vouches');
    } else {
  const vouchPaths = ["vouch/image.png"];
  const uploaded = loadLocal('admin_vouch_uploads', []);
      sources = [...uploaded.map(u=>({src:u.src, title:u.title||'', desc:u.desc||''})), ...vouchPaths.map(s=>({src:s, title:'', desc:''}))];
    }
  sources.forEach((entry, i)=>{
    const item = document.createElement('figure');
    item.className = 'masonry-item';
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = entry.src;
      img.alt = entry.title || ``;
    const cap = document.createElement('figcaption');
    cap.className = 'cap';
      cap.textContent = entry.title ? `${entry.title}${entry.desc? ' — '+entry.desc:''}` : (entry.desc||``);
    item.appendChild(img);
    item.appendChild(cap);
    container.appendChild(item);
  });
  } finally {
    hideLoading();
  }
}

function initHomeCTA(){
  $$('[data-jump]').forEach(el=>{
    el.addEventListener('click', (e)=>{
      e.preventDefault();
      const id = el.getAttribute('data-jump');
      const tab = Array.from($$('.tab')).find(t=>t.dataset.target === `#${id}`);
      if(tab){ tab.click(); }
    });
  });
}

function toDataUrl(file){
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadLocal(key, fallback){
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}
function saveLocal(key, value){ localStorage.setItem(key, JSON.stringify(value)); }

function renderAdminLists(){
  const gList = document.getElementById('adminGalleryManageList');
  const vList = document.getElementById('adminVouchManageList');
  const openEdit = (type, idx, it) => {
    const modal = document.getElementById('editModal');
    if(!modal) return;
    const title = document.getElementById('editTitle');
    const desc = document.getElementById('editDesc');
    const img = document.getElementById('editThumb');
    img.src = it.src;
    title.value = it.title || '';
    desc.value = it.desc || '';
    modal.dataset.type = type;
    modal.dataset.index = String(idx);
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
  };
  const closeEdit = () => {
    const modal = document.getElementById('editModal');
    if(!modal) return;
    modal.classList.add('hidden');
    modal.style.display = 'none';
  };
  const saveEdit = () => {
    const modal = document.getElementById('editModal');
    if(!modal) return;
    const type = modal.dataset.type;
    const index = Number(modal.dataset.index);
    const title = document.getElementById('editTitle').value.trim();
    const desc = document.getElementById('editDesc').value.trim();
    if(type === 'gallery'){
      const items = loadLocal('admin_gallery_uploads', []);
      items[index] = { ...items[index], title, desc };
      saveLocal('admin_gallery_uploads', items);
      document.getElementById('galleryGrid').innerHTML = '';
      buildGallery();
    } else if(type === 'vouch'){
      const items = loadLocal('admin_vouch_uploads', []);
      items[index] = { ...items[index], title, desc };
      saveLocal('admin_vouch_uploads', items);
      document.getElementById('vouchGrid').innerHTML = '';
      buildVouches();
    }
    renderAdminLists();
    closeEdit();
  };
  // wire modal buttons
  const btnClose = document.getElementById('editClose');
  const btnCancel = document.getElementById('editCancel');
  const form = document.getElementById('editForm');
  if(btnClose) btnClose.onclick = closeEdit;
  if(btnCancel) btnCancel.onclick = closeEdit;
  if(form){ form.onsubmit = (e)=>{ e.preventDefault(); saveEdit(); } }
  async function renderManageLists(){
    // Gallery manage list
  if(gList){
    gList.innerHTML = '';
      let items = [];
      if(window.rrhStorage){
        try{
          const listRef = window.rrhStorage.ref('gallery');
          const res = await listRef.listAll();
          items = await Promise.all(res.items.map(async (itemRef)=>{
            const [url, meta] = await Promise.all([itemRef.getDownloadURL(), itemRef.getMetadata()]);
            return { src: url, title: meta.customMetadata?.title || '', desc: meta.customMetadata?.desc || '', fullPath: itemRef.fullPath };
          }));
          items.sort((a,b)=> a.fullPath < b.fullPath ? 1 : -1);
        }catch(e){ items = []; }
      } else {
        items = loadLocal('admin_gallery_uploads', []);
      }
    items.forEach((it, idx)=>{
      const row = document.createElement('div');
      row.className = 'admin-item';
        row.innerHTML = `<div class="mini"><img src="${it.src}" alt="thumb" /><small>${it.title || 'Untitled'}${it.desc? ' — '+it.desc:''}</small></div>`;
      const del = document.createElement('button');
      del.textContent = 'Delete';
        del.addEventListener('click', async ()=>{
          if(window.rrhStorage && it.fullPath){
            await window.rrhStorage.ref(it.fullPath).delete();
          } else {
            const local = loadLocal('admin_gallery_uploads', []);
            local.splice(idx,1); saveLocal('admin_gallery_uploads', local);
          }
          document.getElementById('galleryGrid') && (document.getElementById('galleryGrid').innerHTML = '');
          await buildGallery();
          renderManageLists();
        });
        const edit = document.createElement('button');
        edit.textContent = 'Edit';
        edit.addEventListener('click',()=>{
          const modal = document.getElementById('editModal');
          if(modal) modal.dataset.fullPath = it.fullPath || '';
          openEdit('gallery', idx, it);
        });
        row.appendChild(edit);
      row.appendChild(del);
      gList.appendChild(row);
    });
  }
    // Vouch manage list
  if(vList){
    vList.innerHTML = '';
      let items = [];
      if(window.rrhStorage){
        try{
          const listRef = window.rrhStorage.ref('vouches');
          const res = await listRef.listAll();
          items = await Promise.all(res.items.map(async (itemRef)=>{
            const [url, meta] = await Promise.all([itemRef.getDownloadURL(), itemRef.getMetadata()]);
            return { src: url, title: meta.customMetadata?.title || '', desc: meta.customMetadata?.desc || '', fullPath: itemRef.fullPath };
          }));
          items.sort((a,b)=> a.fullPath < b.fullPath ? 1 : -1);
        }catch(e){ items = []; }
      } else {
        items = loadLocal('admin_vouch_uploads', []);
      }
    items.forEach((it, idx)=>{
      const row = document.createElement('div');
      row.className = 'admin-item';
        row.innerHTML = `<div class=\"mini\"><img src=\"${it.src}\" alt=\"thumb\" /><small>${it.title || 'Untitled'}${it.desc? ' — '+it.desc:''}</small></div>`;
      const del = document.createElement('button');
      del.textContent = 'Delete';
        del.addEventListener('click', async ()=>{
          if(window.rrhStorage && it.fullPath){
            await window.rrhStorage.ref(it.fullPath).delete();
          } else {
            const local = loadLocal('admin_vouch_uploads', []);
            local.splice(idx,1); saveLocal('admin_vouch_uploads', local);
          }
          document.getElementById('vouchGrid') && (document.getElementById('vouchGrid').innerHTML = '');
          await buildVouches();
          renderManageLists();
        });
        const edit = document.createElement('button');
        edit.textContent = 'Edit';
        edit.addEventListener('click',()=>{
          const modal = document.getElementById('editModal');
          if(modal) modal.dataset.fullPath = it.fullPath || '';
          openEdit('vouch', idx, it);
        });
        row.appendChild(edit);
      row.appendChild(del);
      vList.appendChild(row);
    });
  }
  }
  // kick off async render
  renderManageLists();
}

function wireAdmin(){
  const fg = document.getElementById('formGallery');
  const fv = document.getElementById('formVouch');
  const login = document.getElementById('adminLogin');
  const content = document.getElementById('adminContent');
  const authForm = document.getElementById('adminAuthForm');

  function unlock(){
    if(login) login.classList.add('hidden');
    if(content) content.classList.remove('hidden');
    localStorage.setItem('rrh_admin_unlocked','1');
  }

  if(localStorage.getItem('rrh_admin_unlocked') === '1'){
    unlock();
  }

  if(authForm){
    authForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const pwd = (document.getElementById('adminPassword').value || '').trim();
      if(pwd === '0000'){
        unlock();
      } else {
        alert('Incorrect password');
      }
    });
  }
  if(fg){
    fg.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const files = Array.from(document.getElementById('galleryFile').files || []);
      const title = document.getElementById('galleryTitle').value.trim();
      const desc = document.getElementById('galleryDesc').value.trim();
      if(!files.length) return;
      showLoading();
      const items = loadLocal('admin_gallery_uploads', []);
      try{
        for(const file of files){
      let src;
      if(window.rrhStorage){
        const ref = window.rrhStorage.ref(`gallery/${Date.now()}_${file.name}`);
            await ref.put(file, { customMetadata: { title, desc } });
        src = await ref.getDownloadURL();
      }else{
        src = await toDataUrl(file);
      }
          items.unshift({ src, title, desc });
        }
      saveLocal('admin_gallery_uploads', items);
      renderAdminLists();
      // re-render gallery
      document.getElementById('galleryGrid').innerHTML = '';
      buildGallery();
      fg.reset();
      } finally {
        hideLoading();
      }
    });
  }
  if(fv){
    fv.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const files = Array.from(document.getElementById('vouchFile').files || []);
      const title = document.getElementById('vouchTitle').value.trim();
      const desc = document.getElementById('vouchDesc').value.trim();
      if(!files.length) return;
      showLoading();
      const items = loadLocal('admin_vouch_uploads', []);
      try{
        for(const file of files){
      let src;
      if(window.rrhStorage){
        const ref = window.rrhStorage.ref(`vouches/${Date.now()}_${file.name}`);
            await ref.put(file, { customMetadata: { title, desc } });
        src = await ref.getDownloadURL();
      }else{
        src = await toDataUrl(file);
      }
          items.unshift({ src, title, desc });
        }
      saveLocal('admin_vouch_uploads', items);
      renderAdminLists();
      document.getElementById('vouchGrid').innerHTML = '';
      buildVouches();
      fv.reset();
      } finally {
        hideLoading();
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', ()=>{
  hideLoading();
  initTabs();
  initHomeCTA();
  buildGallery();
  buildVouches();
  wireAdmin();
  renderAdminLists();
  year();
});


