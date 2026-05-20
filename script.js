// ===========================
// 운동 미션 목록 (15개)
// ===========================

const missions = [
  "20초 동안 팔굽혀펴기하기",
  "손목 돌리기",
  "어깨 힘 빼고 자세 리셋하기",
  "제자리에서 가볍게 걷기",
  "기지개 크게 펴기",
  "목 좌우로 천천히 늘리기",
  "제자리 점프 15번",
  "의자에서 일어났다 앉기 10번",
  "팔 위로 쭉 뻗기",
  "허리 좌우로 돌리기",
  "종아리 스트레칭하기",
  "한쪽 다리로 균형 잡기",
  "깊게 숨 쉬기 5번",
  "어깨 돌리기 15번",
  "손 털면서 긴장 풀기"
];

// ===========================
// 업적 목록 정의
// ===========================

const achievementDefs = [
  {
    id: "first_step",
    icon: "🌱",
    name: "첫 걸음",
    desc: "미션을 처음으로 완료했어요!",
    check: function(state) { return state.completedCount >= 1; }
  },
  {
    id: "warming_up",
    icon: "🔥",
    name: "워밍업 완료",
    desc: "미션을 3번 완료했어요.",
    check: function(state) { return state.completedCount >= 3; }
  },
  {
    id: "habit",
    icon: "💪",
    name: "운동 습관",
    desc: "미션을 5번 완료했어요.",
    check: function(state) { return state.completedCount >= 5; }
  },
  {
    id: "exercise_king",
    icon: "🏅",
    name: "운동왕",
    desc: "미션을 10번 완료했어요!",
    check: function(state) { return state.completedCount >= 10; }
  },
  {
    id: "legend",
    icon: "🌟",
    name: "전설의 퀘스터",
    desc: "미션을 20번 완료했어요!!",
    check: function(state) { return state.completedCount >= 20; }
  },
  {
    id: "explorer",
    icon: "🎯",
    name: "탐험가",
    desc: "5가지 다른 미션을 경험했어요.",
    check: function(state) { return state.uniqueMissions.size >= 5; }
  },
  {
    id: "versatile",
    icon: "🌈",
    name: "다재다능",
    desc: "10가지 다른 미션을 경험했어요.",
    check: function(state) { return state.uniqueMissions.size >= 10; }
  },
  {
    id: "master",
    icon: "🏆",
    name: "올라운더 마스터",
    desc: "모든 15가지 미션을 다 경험했어요!",
    check: function(state) { return state.uniqueMissions.size >= missions.length; }
  }
];

// ===========================
// localStorage 키 상수
// localStorage는 브라우저에 데이터를 영구 저장하는 기능
// (앱을 껐다 켜도 데이터가 유지됨)
// ===========================

var STORAGE_KEY_COUNT          = "quest_completedCount";       // 전체 완료 횟수
var STORAGE_KEY_MISSION_COUNTS = "quest_missionCounts";        // 운동별 완료 횟수 (객체)
var STORAGE_KEY_UNIQUE         = "quest_uniqueMissions";       // 완료한 미션 종류 목록 (배열)
var STORAGE_KEY_ACHIEVEMENTS   = "quest_unlockedAchievements"; // 달성한 업적 id 목록 (배열)
var STORAGE_KEY_DECK           = "quest_deck";                 // 남은 셔플 덱 (배열)

// ===========================
// localStorage에서 데이터 불러오기
// ===========================

/**
 * localStorage에 저장된 숫자를 읽어 오는 함수
 * 저장된 값이 없으면 defaultVal을 반환
 */
function loadNumber(key, defaultVal) {
  var val = localStorage.getItem(key);
  return val !== null ? parseInt(val, 10) : defaultVal;
}

/**
 * localStorage에 저장된 JSON 배열을 읽어 오는 함수
 * 저장된 값이 없으면 빈 배열([])을 반환
 */
function loadArray(key) {
  var val = localStorage.getItem(key);
  return val !== null ? JSON.parse(val) : [];
}

/**
 * localStorage에 저장된 JSON 객체를 읽어 오는 함수
 * 저장된 값이 없으면 빈 객체({})를 반환
 */
function loadObject(key) {
  var val = localStorage.getItem(key);
  return val !== null ? JSON.parse(val) : {};
}

// ===========================
// 상태 변수 — localStorage에서 복원
// ===========================

// 전체 완료 횟수 (저장된 값이 있으면 그것을 불러옴)
var completedCount = loadNumber(STORAGE_KEY_COUNT, 0);

// 현재 표시 중인 미션 (선택 전에는 null)
var currentMission = null;

// 운동별 완료 횟수: { "기지개 크게 펴기": 3, "손목 돌리기": 1, ... }
// localStorage에서 불러오되, 없으면 모든 미션을 0으로 초기화
var missionCounts = loadObject(STORAGE_KEY_MISSION_COUNTS);
missions.forEach(function(m) {
  // 저장된 기록에 없는 미션은 0으로 추가
  if (missionCounts[m] === undefined) missionCounts[m] = 0;
});

// 완료한 미션 종류 Set (배열로 저장 → Set으로 복원)
var uniqueMissions = new Set(loadArray(STORAGE_KEY_UNIQUE));

// 달성한 업적 id Set (배열로 저장 → Set으로 복원)
var unlockedAchievements = new Set(loadArray(STORAGE_KEY_ACHIEVEMENTS));

// ===========================
// 셔플 덱 — 균등 확률 보장
// ===========================

/**
 * 배열을 랜덤하게 섞어서 반환하는 함수 (Fisher-Yates 알고리즘)
 * 순수 Math.random()과 달리 모든 요소가 균등하게 섞임
 * @param {Array} arr - 섞을 배열 (원본을 변경함)
 * @returns {Array} 섞인 배열
 */
function shuffleDeck(arr) {
  // 뒤에서부터 앞으로 순회하며 랜덤 위치와 교환
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1)); // 0 ~ i 사이 랜덤 인덱스
    // 두 요소를 서로 교환 (swap)
    var temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  }
  return arr;
}

/**
 * 덱에서 미션을 한 장 뽑는 함수
 * - 덱이 비어 있으면 자동으로 다시 섞어서 채움
 * - 이렇게 하면 15번마다 모든 미션이 정확히 한 번씩 등장
 * @returns {string} 뽑힌 미션 텍스트
 */
function drawFromDeck() {
  // 덱이 비었으면 전체 미션을 다시 섞어서 새 덱 만들기
  if (deck.length === 0) {
    deck = shuffleDeck(missions.slice()); // slice()로 원본 배열 복사 후 섞기
  }
  // 덱 맨 뒤에서 하나 꺼냄 (pop은 마지막 요소를 제거하고 반환)
  return deck.pop();
}

// 셔플 덱 초기화: localStorage에 남은 덱이 있으면 복원, 없으면 새로 생성
var deck = loadArray(STORAGE_KEY_DECK);
if (deck.length === 0) deck = shuffleDeck(missions.slice());

// ===========================
// localStorage에 저장하는 함수
// ===========================

/**
 * 현재 모든 상태를 localStorage에 저장
 * 미션 완료 시마다 호출해서 데이터를 보존
 */
function saveAll() {
  localStorage.setItem(STORAGE_KEY_COUNT,          completedCount);
  // Set과 객체는 JSON 문자열로 변환해서 저장
  localStorage.setItem(STORAGE_KEY_MISSION_COUNTS, JSON.stringify(missionCounts));
  localStorage.setItem(STORAGE_KEY_UNIQUE,         JSON.stringify(Array.from(uniqueMissions)));
  localStorage.setItem(STORAGE_KEY_ACHIEVEMENTS,   JSON.stringify(Array.from(unlockedAchievements)));
  // 덱도 저장 (앱 재시작 후 이어서 뽑을 수 있도록)
  localStorage.setItem(STORAGE_KEY_DECK,           JSON.stringify(deck));
}

// ===========================
// HTML 요소 참조
// ===========================

var missionTextEl         = document.getElementById("mission-text");
var countEl               = document.getElementById("count");
var btnComplete           = document.getElementById("btn-complete");
var celebrateEl           = document.getElementById("celebrate");
var achievementListEl     = document.getElementById("achievement-list");
var achievementProgressEl = document.getElementById("achievement-progress");
var toastEl               = document.getElementById("achievement-toast");
var legendOverlayEl       = document.getElementById("legend-overlay");
var confettiContainerEl   = document.getElementById("confetti-container");
var statsTbodyEl          = document.getElementById("stats-tbody");   // 표 본문
var statsTotalEl          = document.getElementById("stats-total");   // 총 횟수 뱃지

// ===========================
// 운동별 기록 표 렌더링
// ===========================

/**
 * 운동별 완료 횟수 표를 화면에 그리는 함수
 * 완료할 때마다 호출해서 최신 데이터를 반영
 */
function renderStats() {
  // 총 완료 횟수로 비율 계산에 사용
  var total = completedCount;

  // "총 N회" 뱃지 업데이트
  statsTotalEl.textContent = "총 " + total + "회";

  // 테이블 본문 초기화
  statsTbodyEl.innerHTML = "";

  // 완료 횟수가 많은 순으로 정렬
  var sorted = missions.slice().sort(function(a, b) {
    return (missionCounts[b] || 0) - (missionCounts[a] || 0);
  });

  sorted.forEach(function(mission) {
    var cnt = missionCounts[mission] || 0;
    // 전체에서 이 운동이 차지하는 비율 (0~100)
    var pct = total > 0 ? Math.round((cnt / total) * 100) : 0;

    var tr = document.createElement("tr");
    // 한 번이라도 완료했으면 has-count 클래스 추가 (녹색 강조)
    if (cnt > 0) tr.className = "has-count";

    tr.innerHTML =
      "<td>" + mission + "</td>" +
      // 완료 횟수 컬러 뱃지
      "<td><span class='count-badge" + (cnt === 0 ? " zero" : "") + "'>" + cnt + "회</span></td>" +
      // 게이지 바 + 비율 텍스트
      "<td><div class='bar-wrap'>" +
        "<div class='bar-bg'><div class='bar-fill' style='width:" + pct + "%'></div></div>" +
        "<span class='bar-pct'>" + pct + "%</span>" +
      "</div></td>";

    statsTbodyEl.appendChild(tr);
  });
}

// ===========================
// 전체 데이터 초기화
// ===========================

/**
 * "기록 전체 초기화" 버튼을 눌렀을 때 실행
 * 모든 데이터를 삭제하고 처음 상태로 되돌림
 */
function resetAllData() {
  // 브라우저 확인 창 (사용자가 실수로 누르지 않도록)
  if (!confirm("모든 기록과 업적이 초기화됩니다.\n정말 초기화할까요?")) return;

  // localStorage에서 저장된 데이터 삭제
  localStorage.removeItem(STORAGE_KEY_COUNT);
  localStorage.removeItem(STORAGE_KEY_MISSION_COUNTS);
  localStorage.removeItem(STORAGE_KEY_UNIQUE);
  localStorage.removeItem(STORAGE_KEY_ACHIEVEMENTS);
  localStorage.removeItem(STORAGE_KEY_DECK);

  // 상태 변수 초기화
  completedCount = 0;
  currentMission = null;
  missions.forEach(function(m) { missionCounts[m] = 0; });
  uniqueMissions.clear();
  unlockedAchievements.clear();
  // 덱도 새로 섞어서 초기화
  deck = shuffleDeck(missions.slice());

  // 화면 업데이트
  countEl.textContent = "0";
  missionTextEl.textContent = "아래 버튼을 눌러 오늘의 미션을 확인하세요!";
  btnComplete.style.display = "none";
  celebrateEl.style.display = "none";

  renderStats();
  renderAchievements();
}

// ===========================
// 업적 목록 렌더링
// ===========================

function renderAchievements() {
  var state = { completedCount: completedCount, uniqueMissions: uniqueMissions };

  achievementListEl.innerHTML = "";
  var unlockedCount = 0;

  achievementDefs.forEach(function(def) {
    var isUnlocked = def.check(state);
    if (isUnlocked) unlockedCount++;

    var li = document.createElement("li");
    li.className = "achievement-item " + (isUnlocked ? "unlocked" : "locked");

    li.innerHTML =
      '<span class="ach-icon">' + def.icon + '</span>' +
      '<div class="ach-info">' +
        '<p class="ach-name">' + def.name + '</p>' +
        '<p class="ach-desc">' + def.desc + '</p>' +
      '</div>' +
      '<span class="ach-badge">' + (isUnlocked ? "✔" : "🔒") + '</span>';

    achievementListEl.appendChild(li);
  });

  achievementProgressEl.textContent = unlockedCount + " / " + achievementDefs.length;
}

// ===========================
// 업적 달성 확인 및 알림
// ===========================

function checkAchievements() {
  var state = { completedCount: completedCount, uniqueMissions: uniqueMissions };

  achievementDefs.forEach(function(def) {
    // 이미 달성한 업적은 건너뜀 (중복 알림 방지)
    if (unlockedAchievements.has(def.id)) return;

    if (def.check(state)) {
      unlockedAchievements.add(def.id);

      // 전설 업적(20회)은 전체화면 연출
      if (def.id === "legend") {
        showLegendOverlay();
      } else {
        showAchievementToast(def);
      }
    }
  });
}

// ===========================
// 전설 업적 전체화면 연출
// ===========================

function launchConfetti() {
  var colors = [
    "#ffd700", "#ff9500", "#2ecc82", "#3b82d4",
    "#ff6eb4", "#a78bfa", "#f87171", "#34d399"
  ];

  confettiContainerEl.innerHTML = "";

  for (var i = 0; i < 80; i++) {
    var piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left              = Math.random() * 100 + "vw";
    piece.style.background        = colors[Math.floor(Math.random() * colors.length)];
    var size = 6 + Math.random() * 8;
    piece.style.width             = size + "px";
    piece.style.height            = (size * 1.4) + "px";
    piece.style.animationDuration = (2 + Math.random() * 3) + "s";
    piece.style.animationDelay    = (Math.random() * 1.5) + "s";
    piece.style.transform         = "rotate(" + (Math.random() * 360) + "deg)";
    confettiContainerEl.appendChild(piece);
  }
}

function showLegendOverlay() {
  launchConfetti();
  legendOverlayEl.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeLegendOverlay() {
  legendOverlayEl.classList.remove("active");
  document.body.style.overflow = "";
}

// ===========================
// 토스트 알림
// ===========================

function showAchievementToast(def) {
  toastEl.innerHTML =
    '<span class="toast-icon">' + def.icon + '</span>' +
    '<div>' +
      '<p class="toast-title">업적 해제!</p>' +
      '<p class="toast-name">' + def.name + '</p>' +
    '</div>';

  toastEl.classList.add("show");
  setTimeout(function() {
    toastEl.classList.remove("show");
  }, 3000);
}

// ===========================
// 랜덤 미션 뽑기
// ===========================

function showRandomMission() {
  // 순수 랜덤 대신 셔플 덱에서 뽑기 → 균등 확률 보장
  currentMission = drawFromDeck();
  // 덱 상태도 즉시 저장 (뽑은 뒤 앱을 닫아도 같은 미션이 다시 나오지 않도록)
  localStorage.setItem(STORAGE_KEY_DECK, JSON.stringify(deck));

  missionTextEl.style.animation = "none";
  missionTextEl.offsetHeight;
  missionTextEl.style.animation = "";
  missionTextEl.textContent = "🏋️ " + currentMission;

  btnComplete.style.display = "block";
  celebrateEl.style.display = "none";
}

// ===========================
// 미션 완료 처리
// ===========================

function completeMission() {
  if (currentMission === null) return;

  // 운동별 완료 횟수 증가
  missionCounts[currentMission] = (missionCounts[currentMission] || 0) + 1;

  // 완료한 미션 종류 Set에 추가
  uniqueMissions.add(currentMission);

  // 전체 완료 횟수 증가
  completedCount++;

  // 화면 업데이트
  countEl.textContent = completedCount;
  btnComplete.style.display = "none";
  missionTextEl.textContent = "새 미션을 뽑아보세요! 💪";
  currentMission = null;

  // 축하 메시지 (3초 후 숨김)
  celebrateEl.style.display = "none";
  celebrateEl.offsetHeight;
  celebrateEl.style.display = "block";
  setTimeout(function() { celebrateEl.style.display = "none"; }, 3000);

  // localStorage에 저장 (앱을 껐다 켜도 기록 유지)
  saveAll();

  // 업적 확인 및 표·업적 목록 업데이트
  checkAchievements();
  renderStats();
  renderAchievements();
}

// ===========================
// 페이지 로드 시 초기화
// ===========================

// 저장된 완료 횟수를 화면에 반영
countEl.textContent = completedCount;

// 표와 업적 목록 초기 렌더링
renderStats();
renderAchievements();
