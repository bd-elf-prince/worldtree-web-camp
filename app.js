const storageKey = "worldtree-web-camp-v1";
const riskWords = ["삭제", "배포", "공개", "비밀번호", "토큰", "service_role", "관리자 UUID", "force push", "키", "계정"];
const statuses = ["완료", "후보", "위험", "누락"];

const sampleReports = [
  {
    id: "sample-1",
    type: "지시",
    target: "곰",
    status: "후보",
    text: "WorldTree Web Camp V1 화면을 먼저 만들고, Apps Script와 Supabase 연동은 확장 후보로 분리한다.",
    time: "07.05 오전",
  },
  {
    id: "sample-2",
    type: "보고",
    target: "미술이",
    status: "완료",
    text: "샘플 지시와 샘플 보고가 카드로 표시된다. 비밀값 입력칸은 만들지 않는다.",
    time: "07.05 오전",
  },
  {
    id: "sample-3",
    type: "메모",
    target: "전체",
    status: "위험",
    text: "성경방, 백업, 원본, 토큰, service_role key는 승인 없이 건드리지 않는다.",
    time: "07.05 오전",
  },
];

const elements = {
  form: document.querySelector("#campForm"),
  target: document.querySelector("#targetInput"),
  status: document.querySelector("#statusInput"),
  message: document.querySelector("#messageInput"),
  list: document.querySelector("#boardList"),
  modes: document.querySelectorAll(".mode"),
  doneCount: document.querySelector("#doneCount"),
  candidateCount: document.querySelector("#candidateCount"),
  riskCount: document.querySelector("#riskCount"),
  missingCount: document.querySelector("#missingCount"),
  updatedAt: document.querySelector("#updatedAt"),
  mainStatus: document.querySelector("#mainStatus"),
  nextAction: document.querySelector("#nextAction"),
  resetButton: document.querySelector("#resetButton"),
  seedButton: document.querySelector("#seedButton"),
  exportButton: document.querySelector("#exportButton"),
  exportDialog: document.querySelector("#exportDialog"),
  exportText: document.querySelector("#exportText"),
};

let activeType = "지시";

function loadReports() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(saved) ? saved : sampleReports;
  } catch {
    return sampleReports;
  }
}

function saveReports(reports) {
  localStorage.setItem(storageKey, JSON.stringify(reports));
}

function seedReports() {
  saveReports(sampleReports);
  render();
}

function hasRisk(text) {
  return riskWords.some((word) => text.toLowerCase().includes(word.toLowerCase()));
}

function formatTime(date) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function countStatus(reports, status) {
  return reports.filter((report) => report.status === status).length;
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (match) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;",
  }[match]));
}

function render() {
  const reports = loadReports();
  elements.doneCount.textContent = countStatus(reports, "완료");
  elements.candidateCount.textContent = countStatus(reports, "후보");
  elements.riskCount.textContent = countStatus(reports, "위험");
  elements.missingCount.textContent = countStatus(reports, "누락");

  const last = reports[0];
  elements.updatedAt.textContent = last ? last.time : "아직 없음";
  elements.mainStatus.textContent = reports.length ? "캠프 기록 수신 중" : "대기 중";
  elements.nextAction.textContent = last ? last.text : "첫 지시를 입력해 주세요.";

  elements.list.innerHTML = "";
  if (!reports.length) {
    const empty = document.createElement("article");
    empty.className = "report-card";
    empty.dataset.status = "후보";
    empty.innerHTML = "<div class='report-meta'><span>후보</span><span>기록 없음</span></div><p>첫 지시나 보고를 등록해 주세요.</p>";
    elements.list.appendChild(empty);
    return;
  }

  reports.forEach((report) => {
    const card = document.createElement("article");
    card.className = "report-card";
    card.dataset.status = report.status;
    card.innerHTML = `
      <div class="report-meta">
        <span><span class="tag">${report.status}</span> · ${report.type} · ${escapeHtml(report.target)}</span>
        <span>${escapeHtml(report.time)}</span>
      </div>
      <p>${escapeHtml(report.text)}</p>
    `;
    card.addEventListener("click", () => cycleStatus(report.id));
    elements.list.appendChild(card);
  });
}

function cycleStatus(id) {
  const reports = loadReports();
  const report = reports.find((item) => item.id === id);
  if (!report) return;
  report.status = statuses[(statuses.indexOf(report.status) + 1) % statuses.length];
  saveReports(reports);
  render();
}

function exportMarkdown(reports) {
  const rows = reports.map((report, index) => {
    const safeText = report.text.replace(/\|/g, "/");
    return `| WTC-${String(index + 1).padStart(3, "0")} | ${report.target} | ${report.type} | ${report.status} | ${safeText} | ${report.time} |`;
  });

  return [
    "# WorldTree Web Camp Report",
    "",
    "| ID | 대상 | 유형 | 판정 | 내용 | 시간 |",
    "|---|---|---|---|---|---|",
    ...rows,
    "",
    "금지: 비밀값, 토큰, service_role key, 관리자 UUID 기록 금지.",
  ].join("\n");
}

elements.modes.forEach((button) => {
  button.addEventListener("click", () => {
    activeType = button.dataset.type;
    elements.modes.forEach((mode) => mode.classList.remove("active"));
    button.classList.add("active");
  });
});

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = elements.message.value.trim();
  if (!text) return;

  const status = hasRisk(text) ? "위험" : elements.status.value;
  const reports = loadReports();
  reports.unshift({
    id: crypto.randomUUID(),
    type: activeType,
    target: elements.target.value,
    status,
    text,
    time: formatTime(new Date()),
  });

  saveReports(reports);
  elements.message.value = "";
  render();
});

elements.resetButton.addEventListener("click", () => {
  saveReports([]);
  render();
});

elements.seedButton.addEventListener("click", seedReports);

elements.exportButton.addEventListener("click", () => {
  elements.exportText.value = exportMarkdown(loadReports());
  elements.exportDialog.showModal();
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./service-worker.js").catch(() => {});
}

if (!localStorage.getItem(storageKey)) {
  seedReports();
} else {
  render();
}
