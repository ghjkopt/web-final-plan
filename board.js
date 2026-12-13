let movies = [];
const liked = loadLiked();
let request = 0;
async function loadMovies(path, params) {
  const board = document.getElementById("board");
  const current = ++request;
  board.innerHTML = "";
  movies = [];
  setState(board, "loading", "영화 목록을 불러오는 중입니다.");
  try {
    const data = await fetchJSON(tmdbUrl(path, params));
    if (current !== request) return;
    movies = data.results.map(toMovie);
    setState(board, "done", "");
    refresh();
  } catch (err) {
    if (current === request) setState(board, "error", "목록을 불러오지 못했습니다(" + err.message + ")");
  }
}
function loadNowPlaying() { return loadMovies("movie/now_playing", {region:"KR"}); }
function loadSearch(query) { return loadMovies("search/movie", {query}); }
function sortBy(list,key,desc) {
  return list.slice().sort((a,b) => {
    let n = key === "rating" ? a.rating-b.rating : String(a[key]).localeCompare(String(b[key]), "ko");
    return desc ? -n : n;
  });
}
function getView() { const key = document.getElementById("sort").value; return sortBy(movies,key,key !== "title"); }
function refresh() {
  const board = document.getElementById("board");
  document.getElementById("likeCount").textContent = liked.length;
  document.getElementById("count").textContent = movies.length + "편";
  if (board.dataset.state === "loading" || board.dataset.state === "error") return;
  renderCards(getView());
}
function renderCards(list) {
  const board = document.getElementById("board");
  board.innerHTML = "";
  for (const m of list) {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.id = m.id;
    const poster = m.poster ? `<img class="poster" src="${escapeHTML(posterUrl(m.poster,"w342"))}" alt="${escapeHTML(m.title)} 포스터">` : `<div class="poster-fallback">${escapeHTML(m.title[0] || "?")}</div>`;
    const rating = m.rating > 0 ? m.rating.toFixed(1) : "평점 없음";
    const heart = liked.includes(m.id) ? "like liked" : "like";
    card.innerHTML = `${poster}<span class="badge">${rating}</span><div class="info"><h3><a href="detail.html?id=${Number(m.id)}">${escapeHTML(m.title)}</a></h3><p class="year">${m.year || "개봉일 미정"}</p><button type="button" class="${heart}" aria-label="찜" aria-pressed="${liked.includes(m.id)}">♥</button></div>`;
    board.append(card);
  }
  setState(board,list.length ? "done" : "empty",list.length ? "" : "조건에 맞는 영화가 없습니다.");
}
document.getElementById("q").addEventListener("keydown",e=>{if(e.key !== "Enter" || e.isComposing) return; const q=e.target.value.trim(); if(q) loadSearch(q); else loadNowPlaying();});
document.getElementById("sort").addEventListener("change",refresh);
document.getElementById("board").addEventListener("click",e=>{const card=e.target.closest(".card"); if(!card)return; const id=Number(card.dataset.id); if(e.target.closest(".like")){const i=liked.indexOf(id); if(i<0)liked.push(id);else liked.splice(i,1);saveLiked(liked);refresh();return;} location.href="detail.html?id="+id;});
document.getElementById("clearLiked").addEventListener("click",()=>{liked.splice(0,liked.length);saveLiked(liked);refresh();});
loadNowPlaying();