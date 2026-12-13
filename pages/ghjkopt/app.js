
// app.js : 영화의 선율

let ostList = [];
let player = null;
let playerReady = false;
let requestNumber = 0;

// 선택한 태그
let selectedMood = "";
let selectedGenre = "";

// 찜 목록 불러오기
const liked = JSON.parse(
  localStorage.getItem("ghjkopt-ost-liked") || "[]"
);

// 찜 목록 저장
function saveLiked() {
  localStorage.setItem(
    "ghjkopt-ost-liked",
    JSON.stringify(liked)
  );
}

// YouTube 플레이어 준비
function onYouTubeIframeAPIReady() {
  player = new YT.Player("player", {
    width: "100%",
    height: "100%",

    playerVars: {
      origin: window.location.origin,
      playsinline: 1
    },

    events: {
      onReady: function () {
        playerReady = true;
      },

      onStateChange: onPlayerStateChange,

      onError: function (event) {
        console.log("YouTube 재생 오류:", event.data);

        document.getElementById("record")
          .classList.remove("playing");

        document.getElementById("playingTitle")
          .textContent = "재생할 수 없는 영상입니다.";
      }
    }
  });
}

// 영상 재생 상태에 따라 LP 회전
function onPlayerStateChange(event) {
  const record = document.getElementById("record");

  if (event.data === YT.PlayerState.PLAYING) {
    record.classList.add("playing");
  } else {
    record.classList.remove("playing");
  }
}

// 선택한 OST 재생
function playOST(ost) {
  if (!playerReady) {
    alert("플레이어를 준비 중입니다. 잠시 후 다시 시도하세요.");
    return;
  }

  document.getElementById("playingTitle")
    .textContent = ost.title;

  player.loadVideoById(ost.id);
}

// 찜 여부 확인
function isLiked(id) {
  return liked.some(ost => ost.id === id);
}

// 찜 추가 및 해제
function toggleLike(ost) {
  const index = liked.findIndex(item => item.id === ost.id);

  if (index === -1) {
    liked.push(ost);
  } else {
    liked.splice(index, 1);
  }

  saveLiked();

  if (ostList.length > 0) {
    renderCards(ostList);
  }

  renderLiked();
}

// OST 카드 HTML 만들기
function makeCard(ost) {
  const active = isLiked(ost.id);

  return `
    <article class="ost-card" data-id="${escapeHTML(ost.id)}">
      <img class="thumbnail"
        src="${escapeHTML(ost.thumbnail)}"
        alt="${escapeHTML(ost.title)}">

      <div class="ost-info">
        <h3>${escapeHTML(ost.title)}</h3>
        <p>${escapeHTML(ost.channel)}</p>

        <div class="card-buttons">
          <button class="play-btn">▶ 재생</button>

          <button class="like-btn ${active ? "liked" : ""}"
            aria-label="찜 추가 또는 해제"
            aria-pressed="${active}">
            ${active ? "♥" : "♡"}
          </button>
        </div>
      </div>
    </article>
  `;
}

// 검색 결과 화면에 표시
function renderCards(list) {
  const result = document.getElementById("result");

  document.getElementById("count").textContent =
    list.length + "곡";

  if (list.length === 0) {
    result.innerHTML = "";
    setState(result, "empty", "찾은 결과가 없습니다.");
    return;
  }

  setState(result, "done", "");
  result.innerHTML = list.map(makeCard).join("");
}

// 찜 목록 화면에 표시
function renderLiked() {
  const likedList = document.getElementById("likedList");

  document.getElementById("likeCount").textContent =
    liked.length + "곡";

  if (liked.length === 0) {
    likedList.innerHTML = "";
    setState(likedList, "empty", "아직 저장한 OST가 없습니다.");
    return;
  }

  setState(likedList, "done", "");
  likedList.innerHTML = liked.map(makeCard).join("");
}

// YouTube API 불러오기
async function loadPlusOne() {
  const result = document.getElementById("result");
  const key = getKey("YOUTUBE_KEY");
  const currentRequest = ++requestNumber;

  if (key === "") {
    setState(result, "error",
      "이 폴더의 keys.js에 YOUTUBE_KEY가 없습니다");
    return;
  }

  const input = document.getElementById("q").value.trim();

  // 검색어 만들기
  let query = "";

  if (input !== "") {
    query = input + " soundtrack";
  } else {
    query = "movie soundtrack";
  }

  // 분위기 태그 추가
  if (selectedMood !== "") {
    query += " " + selectedMood;
  }

  // 장르 태그 추가
  if (selectedGenre !== "") {
    query += " " + selectedGenre;
  }

  ostList = [];
  result.innerHTML = "";

  document.getElementById("count").textContent = "0곡";

  setState(result, "loading", "불러오는 중입니다.");

  try {
    // 1. 주소 조립
    const url =
      "https://www.googleapis.com/youtube/v3/search" +
      "?part=snippet" +
      "&type=video" +
      "&videoEmbeddable=true" +
      "&maxResults=12" +
      "&q=" + encodeURIComponent(query) +
      "&key=" + key;

    // 2. 불러오기
    const data = await fetchJSON(url);

    if (currentRequest !== requestNumber) {
      return;
    }

    // 3. 응답 경로 확인
    console.log(data);

    const items = data.items;

    ostList = items.map(item => ({
      id: item.id.videoId,
      title: item.snippet.title,
      channel: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails.medium.url
    }));

    // 4. 화면에 넣기
    renderCards(ostList);

  } catch (err) {
    if (currentRequest !== requestNumber) {
      return;
    }

    setState(result, "error",
      "불러오지 못했습니다(" + err.message + ")");
  }
}

// 태그 선택
function selectTag(event) {
  const tag = event.target.closest(".tag");

  if (!tag) {
    return;
  }

  const group = tag.dataset.group;
  const value = tag.dataset.value;

  // 이미 선택한 태그라면 다시 검색하지 않음
  if (tag.classList.contains("active")) {
    return;
  }

  // 선택한 태그의 값 저장
  if (group === "mood") {
    selectedMood = value;
  } else if (group === "genre") {
    selectedGenre = value;
  }

  // 같은 분류의 태그 선택 해제
  const buttons = document.querySelectorAll(
    '.tag[data-group="' + group + '"]'
  );

  for (const button of buttons) {
    button.classList.remove("active");
  }

  // 클릭한 태그 선택
  tag.classList.add("active");

  // 선택한 조건으로 다시 검색
  loadPlusOne();
}

// 검색 결과 및 찜 목록 클릭 처리
function handleCardClick(event) {
  const card = event.target.closest(".ost-card");

  if (!card) {
    return;
  }

  const id = card.dataset.id;

  const ost = ostList.find(item => item.id === id) ||
    liked.find(item => item.id === id);

  if (!ost) {
    return;
  }

  if (event.target.closest(".like-btn")) {
    toggleLike(ost);
  } else if (event.target.closest(".play-btn")) {
    playOST(ost);
  }
}

// 이벤트 연결
document.getElementById("searchBtn")
  .addEventListener("click", loadPlusOne);

document.getElementById("q")
  .addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      loadPlusOne();
    }
  });

document.getElementById("tags")
  .addEventListener("click", selectTag);

document.getElementById("result")
  .addEventListener("click", handleCardClick);

document.getElementById("likedList")
  .addEventListener("click", handleCardClick);

// 첫 화면 실행
renderLiked();
loadPlusOne();
