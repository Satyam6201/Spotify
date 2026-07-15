const state = {
  currentPage: 'home',
  currentTrack: null,
  currentList: [],
  currentIndex: -1,
  isPlaying: false,
  liked: getLiked(),
  playlists: getPlaylists(),
};

function getLiked(){
  try{return JSON.parse(localStorage.getItem('liked') || '[]');}catch{return [];}
}
function saveLiked(){localStorage.setItem('liked', JSON.stringify(state.liked));}
function getPlaylists(){
  try{return JSON.parse(localStorage.getItem('playlists') || '[]');}catch{return [];}
}
function savePlaylists(){localStorage.setItem('playlists', JSON.stringify(state.playlists));}

// ============ API ============
async function searchItunes(term, type='song', limit=20){
  const url=`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=${type}&entity=${type}&limit=${limit}`;
  try{
    const res=await fetch(url);
    if(!res.ok)throw new Error('API error');
    const data=await res.json();
    return (data.results||[]).filter(r=>r.previewUrl).map(t=>({
      id:t.trackId,
      name:t.trackName,
      artist:t.artistName,
      album:t.collectionName,
      image:t.artworkUrl100,
      preview:t.previewUrl,
      duration:t.trackTimeMillis,
      type:type
    }));
  }catch(e){console.error(e);return [];}
}

async function loadHome(){
  const featured=await searchItunes('Top Hits 2025',  'song', 15);
  const newReleases=await searchItunes('New Music 2025', 'song', 12);
  const recommended=await searchItunes('Trending Now 2025', 'song', 10);
  
  document.getElementById('mainContent').innerHTML=`
    <p class="greeting">Good afternoon, Listener</p>
    
    <div class="section">
      <div class="section-header">
        <h2 class="section-title"><i class="fas fa-star"></i>Featured Today</h2>
        <span class="show-all">Show all</span>
      </div>
      <div class="card-grid" id="featured"></div>
    </div>

    <div class="section">
      <div class="section-header">
        <h2 class="section-title"><i class="fas fa-fire"></i>Trending Now</h2>
        <span class="show-all">Show all</span>
      </div>
      <div class="card-grid" id="trending"></div>
    </div>

    <div class="section">
      <div class="section-header">
        <h2 class="section-title"><i class="fas fa-compact-disc"></i>New Releases</h2>
        <span class="show-all">Show all</span>
      </div>
      <div class="card-grid" id="releases"></div>
    </div>
  `;
  
  renderCards('featured', featured);
  renderCards('trending', recommended);
  renderCards('releases', newReleases);
}

async function loadBrowse(){
  const genres=['Pop', 'Rock', 'Hip-Hop', 'R&B', 'Classical', 'Jazz', 'Electronic', 'Indie'];
  document.getElementById('mainContent').innerHTML=`
    <p class="greeting">Browse All</p>
    <div class="tab-nav">
      <div class="tab active">All</div>
      <div class="tab">New</div>
      <div class="tab">Popular</div>
    </div>
    <div class="section">
      <div class="card-grid" id="genres"></div>
    </div>
  `;
  
  const genreCards=genres.map(g=>`
    <div class="card playlist-card" onclick="searchGenre('${g}')">
      <div class="card-img-wrap">
        <i class="fas fa-music" style="font-size:3rem;color:var(--green);"></i>
      </div>
      <div class="card-content">
        <div class="card-title">${g}</div>
        <div class="card-info">Browse all ${g.toLowerCase()} tracks</div>
      </div>
    </div>
  `).join('');
  
  document.getElementById('genres').innerHTML=genreCards;
}

async function loadPodcasts(){
  const podcasts=await searchItunes('Popular Podcasts', 'podcast', 15);
  document.getElementById('mainContent').innerHTML=`
    <p class="greeting">Podcasts</p>
    <div class="section">
      <div class="section-header">
        <h2 class="section-title"><i class="fas fa-microphone"></i>Popular Podcasts</h2>
      </div>
      <div class="card-grid" id="podcastGrid"></div>
    </div>
  `;
  
  renderCards('podcastGrid', podcasts);
}

async function searchGenre(genre){
  const results=await searchItunes(genre, 'song', 25);
  showSearchResults(genre, results);
}

function renderCards(containerId, tracks){
  const container=document.getElementById(containerId);
  if(!container)return;
  container.innerHTML=tracks.map(t=>`
    <div class="card" onclick="playTrack(this)">
      <div class="card-img-wrap">
        <img class="card-img" src="${t.image}" alt="">
        <button class="play-fab" onclick="event.stopPropagation();playTrack(this.closest('.card'))">
          <i class="fas fa-play"></i>
        </button>
      </div>
      <div class="card-content">
        <div class="card-title">${escapeHtml(t.name)}</div>
        <div class="card-info">${escapeHtml(t.artist)}</div>
      </div>
    </div>
  `).join('');
  
  // Store for playback
  tracks.forEach((t,i)=>{
    const card=document.querySelectorAll(`#${containerId} .card`)[i];
    if(card)card._track=t;
  });
}

function showSearchResults(term, results){
  if(results.length===0){
    document.getElementById('mainContent').innerHTML=`
      <p class="greeting">No results for "${escapeHtml(term)}"</p>
      <p class="empty-state">Try searching for another song or artist.</p>`;
    return;
  }
  
  state.currentList=results;
  document.getElementById('mainContent').innerHTML=`
    <p class="greeting">Results for "${escapeHtml(term)}"</p>
    <div class="track-list">
      <div class="track-header">
        <div>#</div>
        <div>Song</div>
        <div>Album</div>
        <div style="text-align:right;">Time</div>
      </div>
      <div id="trackRows"></div>
    </div>
  `;
  
  const rows=document.getElementById('trackRows');
  rows.innerHTML=results.map((t,i)=>`
    <div class="track-row" data-idx="${i}">
      <div class="track-idx"><span class="num">${i+1}</span><i class="fas fa-play"></i></div>
      <div class="track-title-cell">
        <img src="${t.image}" alt="">
        <div class="track-meta">
          <div class="track-name">${escapeHtml(t.name)}</div>
          <div class="track-artist">${escapeHtml(t.artist)}</div>
        </div>
      </div>
      <div class="track-album">${escapeHtml(t.album)}</div>
      <div class="track-actions">
        <i class="fas fa-heart heart-btn ${isLikedTrack(t.id)?'liked':''}" onclick="toggleLikeTrack(${t.id},event)"></i>
        <span class="track-duration">${formatTime(t.duration)}</span>
      </div>
    </div>
  `).join('');
  
  document.querySelectorAll('.track-row').forEach((row,i)=>{
    row.addEventListener('click',()=>playFromList(results,i));
  });
}

// ============ PLAYBACK ============
const audio=document.getElementById('audio');

function playTrack(elem){
  const track=elem._track;
  if(!track)return;
  state.currentTrack=track;
  audio.src=track.preview;
  audio.play().catch(()=>{});
  state.isPlaying=true;
  updatePlayer();
}

function playFromList(list, idx){
  state.currentList=list;
  state.currentIndex=idx;
  state.currentTrack=list[idx];
  audio.src=list[idx].preview;
  audio.play().catch(()=>{});
  state.isPlaying=true;
  updatePlayer();
}

function updatePlayer(){
  if(!state.currentTrack)return;
  
  document.getElementById('npImg').src=state.currentTrack.image;
  document.getElementById('npImg').style.display='block';
  document.getElementById('npTitle').textContent=state.currentTrack.name;
  document.getElementById('npArtist').textContent=state.currentTrack.artist;
  document.getElementById('totTime').textContent=formatTime(state.currentTrack.duration);
  
  const liked=isLikedTrack(state.currentTrack.id);
  document.getElementById('npHeart').classList.toggle('liked', liked);
  
  document.getElementById('playBtn').classList.toggle('playing', state.isPlaying);
  document.getElementById('playBtn').innerHTML=state.isPlaying?'<i class="fas fa-pause"></i>':'<i class="fas fa-play"></i>';
  
  // Highlight active track
  document.querySelectorAll('.track-row').forEach((r,i)=>{
    r.classList.toggle('active', i===state.currentIndex);
  });
}

document.getElementById('playBtn').addEventListener('click',()=>{
  if(!audio.src)return;
  if(state.isPlaying){audio.pause();state.isPlaying=false;}
  else{audio.play();state.isPlaying=true;}
  updatePlayer();
});

document.getElementById('prevBtn').addEventListener('click',()=>{
  if(state.currentIndex>0)playFromList(state.currentList,state.currentIndex-1);
});

document.getElementById('nextBtn').addEventListener('click',()=>{
  if(state.currentIndex<state.currentList.length-1)
    playFromList(state.currentList,state.currentIndex+1);
});

audio.addEventListener('ended',()=>{
  if(state.currentIndex<state.currentList.length-1)
    playFromList(state.currentList,state.currentIndex+1);
  else{state.isPlaying=false;updatePlayer();}
});

audio.addEventListener('timeupdate',()=>{
  if(!audio.duration)return;
  const pct=(audio.currentTime/audio.duration)*100;
  document.getElementById('progressFill').style.width=pct+'%';
  document.getElementById('progressThumb').style.left=pct+'%';
  document.getElementById('curTime').textContent=formatTime(audio.currentTime*1000);
});

document.getElementById('progressBar').addEventListener('click',(e)=>{
  if(!audio.duration)return;
  const rect=e.currentTarget.getBoundingClientRect();
  const pct=(e.clientX-rect.left)/rect.width;
  audio.currentTime=pct*audio.duration;
});

// ============ VOLUME ============
audio.volume=0.7;
function setVolume(pct){
  pct=Math.max(0,Math.min(1,pct));
  audio.volume=pct;
  document.getElementById('volFill').style.width=(pct*100)+'%';
}
setVolume(0.7);
document.querySelector('.vol-bar').addEventListener('click',(e)=>{
  const rect=e.currentTarget.getBoundingClientRect();
  setVolume((e.clientX-rect.left)/rect.width);
});

// ============ LIKES ============
function isLikedTrack(id){
  return state.liked.some(t=>t.id===id);
}

function toggleLikeTrack(id, e){
  e.stopPropagation();
  const track=state.currentList.find(t=>t.id===id);
  if(!track)return;
  
  if(isLikedTrack(id)){
    state.liked=state.liked.filter(t=>t.id!==id);
  }else{
    state.liked.unshift(track);
  }
  saveLiked();
  updatePlayer();
  renderLibrary();
  document.querySelectorAll(`.heart-btn[data-id="${id}"]`).forEach(el=>{
    el.classList.toggle('liked');
  });
}

document.getElementById('npHeart').addEventListener('click',()=>{
  if(state.currentTrack)toggleLikeTrack(state.currentTrack.id, {stopPropagation:()=>{}});
});

function renderLibrary(){
  const lib=document.getElementById('libList');
  if(!state.liked.length){
    lib.innerHTML=`
      <div class="lib-empty">
        <p class="t1">❤️ Liked Songs</p>
        <p class="t2">Heart your favorite songs to build your collection</p>
      </div>`;
    return;
  }
  lib.innerHTML=`
    <div class="lib-item active" onclick="showLikedSongs()">
      <div style="width:40px;height:40px;background:linear-gradient(135deg,var(--green),var(--purple));border-radius:0.3rem;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
        <i class="fas fa-heart" style="color:#fff;font-size:1.2rem;"></i>
      </div>
      <div class="meta">
        <div class="name">Liked Songs</div>
        <div class="artist">${state.liked.length} songs</div>
      </div>
    </div>
  `+state.playlists.map(p=>`
    <div class="lib-item" onclick="showPlaylist('${p.id}')">
      <i class="fas fa-list" style="width:40px;display:flex;align-items:center;justify-content:center;flex-shrink:0;color:var(--green);font-size:1.3rem;"></i>
      <div class="meta">
        <div class="name">${escapeHtml(p.name)}</div>
        <div class="artist">${p.tracks.length} songs</div>
      </div>
    </div>
  `).join('');
}

function showLikedSongs(){
  state.currentList=state.liked;
  state.currentIndex=-1;
  
  document.getElementById('mainContent').innerHTML=`
    <p class="greeting">❤️ Liked Songs</p>
    <div class="track-list">
      <div class="track-header">
        <div>#</div>
        <div>Song</div>
        <div>Album</div>
        <div style="text-align:right;">Time</div>
      </div>
      <div id="trackRows"></div>
    </div>
  `;
  
  const rows=document.getElementById('trackRows');
  rows.innerHTML=state.liked.map((t,i)=>`
    <div class="track-row" data-idx="${i}">
      <div class="track-idx"><span class="num">${i+1}</span><i class="fas fa-play"></i></div>
      <div class="track-title-cell">
        <img src="${t.image}" alt="">
        <div class="track-meta">
          <div class="track-name">${escapeHtml(t.name)}</div>
          <div class="track-artist">${escapeHtml(t.artist)}</div>
        </div>
      </div>
      <div class="track-album">${escapeHtml(t.album)}</div>
      <div class="track-actions">
        <i class="fas fa-heart heart-btn liked" onclick="toggleLikeTrack(${t.id},event)"></i>
        <span class="track-duration">${formatTime(t.duration)}</span>
      </div>
    </div>
  `).join('');
  
  document.querySelectorAll('.track-row').forEach((row,i)=>{
    row.addEventListener('click',()=>playFromList(state.liked,i));
  });
}

function showPlaylist(id){
  const p=state.playlists.find(pl=>pl.id===id);
  if(!p)return;
  state.currentList=p.tracks;
  
  document.getElementById('mainContent').innerHTML=`
    <p class="greeting">${escapeHtml(p.name)}</p>
    <div class="track-list">
      <div class="track-header">
        <div>#</div>
        <div>Song</div>
        <div>Album</div>
        <div style="text-align:right;">Time</div>
      </div>
      <div id="trackRows"></div>
    </div>
  `;
  
  const rows=document.getElementById('trackRows');
  rows.innerHTML=p.tracks.map((t,i)=>`
    <div class="track-row" data-idx="${i}">
      <div class="track-idx"><span class="num">${i+1}</span><i class="fas fa-play"></i></div>
      <div class="track-title-cell">
        <img src="${t.image}" alt="">
        <div class="track-meta">
          <div class="track-name">${escapeHtml(t.name)}</div>
          <div class="track-artist">${escapeHtml(t.artist)}</div>
        </div>
      </div>
      <div class="track-album">${escapeHtml(t.album)}</div>
      <div class="track-actions">
        <i class="fas fa-heart heart-btn ${isLikedTrack(t.id)?'liked':''}" onclick="toggleLikeTrack(${t.id},event)"></i>
        <span class="track-duration">${formatTime(t.duration)}</span>
      </div>
    </div>
  `).join('');
  
  document.querySelectorAll('.track-row').forEach((row,i)=>{
    row.addEventListener('click',()=>playFromList(p.tracks,i));
  });
}

function showPlaylistModal(){
  const name=prompt('Playlist name:');
  if(name){
    state.playlists.push({id:Date.now(),name:name,tracks:[]});
    savePlaylists();
    renderLibrary();
  }
}

// ============ SEARCH ============
let searchDelay;
document.getElementById('searchInput').addEventListener('input',(e)=>{
  clearTimeout(searchDelay);
  const term=e.target.value.trim();
  if(!term){switchPage(state.currentPage);return;}
  searchDelay=setTimeout(async()=>{
    const results=await searchItunes(term, 'song', 30);
    showSearchResults(term, results);
  },400);
});

// ============ NAVIGATION ============
function switchPage(page){
  state.currentPage=page;
  document.querySelectorAll('.nav-option').forEach(el=>el.classList.remove('active'));
  event?.target?.closest?.('.nav-option')?.classList.add('active');
  
  if(page==='home')loadHome();
  else if(page==='browse')loadBrowse();
  else if(page==='podcasts')loadPodcasts();
}

function toggleUserMenu(){
  alert('User menu: Profile, Settings, Sign out');
}

// ============ UTILITIES ============
function formatTime(ms){
  if(!ms)return '0:00';
  const sec=Math.floor(ms/1000);
  const m=Math.floor(sec/60);
  const s=sec%60;
  return `${m}:${s.toString().padStart(2,'0')}`;
}

function escapeHtml(str=''){
  return str.replace(/[&<>"']/g,m=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[m]));
}

renderLibrary();
loadHome();