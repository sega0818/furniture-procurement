(function () {
  "use strict";

  const STORAGE_KEY = "procure_furniture_custom_dataset_v1";

  // 사무용가구 분류 정의 (우선순위 순: 수강용탁자를 탁자/책상보다 먼저 검사)
  const FURNITURE_CATEGORIES = [
    {
      name: "수강용탁자",
      color: "#8b5cf6",
      bg: "#f5f3ff",
      keywords: ["수강용탁자", "수강용 탁자", "수강탁자", "강의용탁자", "강의탁자", "강의실탁자", "실습용탁자", "일체형책상", "계단식 강의"],
      g2bPrefixes: ["561215"]
    },
    {
      name: "책상",
      color: "#2563eb",
      bg: "#eff6ff",
      keywords: ["책상", "모션데스크", "워크스테이션", "컴퓨터책상", "사무용데스크", "전동데스크", "데스크"],
      g2bPrefixes: ["56101703"]
    },
    {
      name: "의자",
      color: "#059669",
      bg: "#ecfdf5",
      keywords: ["의자", "회전의자", "체어", "스툴", "좌석", "팁업"],
      g2bPrefixes: ["561121"]
    },
    {
      name: "탁자",
      color: "#d97706",
      bg: "#fffbeb",
      keywords: ["탁자", "테이블", "회의용탁자", "접이식탁자", "원형탁자", "상담탁자", "열람탁자"],
      g2bPrefixes: ["56101706"]
    },
    {
      name: "캐비닛",
      color: "#0891b2",
      bg: "#ecfeff",
      keywords: ["캐비닛", "캐비넷", "케비넷", "사물함", "로커", "락커", "문서보관함", "보관함", "이동서랍", "서랍장", "화일박스"],
      g2bPrefixes: ["56101504"]
    },
    {
      name: "책장",
      color: "#e11d48",
      bg: "#fff1f2",
      keywords: ["책장", "서가", "책꽂이", "장식장", "자료장"],
      g2bPrefixes: ["56101507"]
    },
    {
      name: "기타 사무용가구",
      color: "#64748b",
      bg: "#f1f5f9",
      keywords: ["사무용가구", "가구", "파티션", "칸막이", "신발장", "교탁", "강연대", "진열장", "사물대"],
      g2bPrefixes: ["5610", "5611", "5612"]
    }
  ];

  const NON_FURNITURE_CATEGORY = {
    name: "비가구(기타)",
    color: "#94a3b8",
    bg: "#f8fafc"
  };

  const CATEGORY_MAP = new Map(
    FURNITURE_CATEGORIES.map((c) => [c.name, c]).concat([[NON_FURNITURE_CATEGORY.name, NON_FURNITURE_CATEGORY]])
  );

  const REGION_KEYWORDS = [
    ["서울", ["서울특별시", "서울시", "서울"]],
    ["부산", ["부산광역시", "부산시", "부산"]],
    ["대구", ["대구광역시", "대구시", "대구"]],
    ["인천", ["인천광역시", "인천시", "인천"]],
    ["광주", ["광주광역시", "광주시", "광주"]],
    ["대전", ["대전광역시", "대전시", "대전"]],
    ["울산", ["울산광역시", "울산시", "울산"]],
    ["세종", ["세종특별자치시", "세종시", "세종"]],
    ["경기", ["경기도", "수원시", "성남시", "용인시", "고양시", "화성시", "부천시", "안양시", "안산시", "평택시", "경기"]],
    ["강원", ["강원특별자치도", "강원도", "춘천시", "원주시", "강릉시", "강원"]],
    ["충북", ["충청북도", "충북", "청주시", "충주시", "제천시"]],
    ["충남", ["충청남도", "충남", "천안시", "아산시", "서산시", "당진시"]],
    ["전북", ["전북특별자치도", "전라북도", "전북", "전주시", "익산시", "군산시"]],
    ["전남", ["전라남도", "전남", "여수시", "순천시", "목포시", "나주시"]],
    ["경북", ["경상북도", "경북", "포항시", "구미시", "경주시", "안동시"]],
    ["경남", ["경상남도", "경남", "창원시", "김해시", "진주시", "양산시", "거제시"]],
    ["제주", ["제주특별자치도", "제주도", "제주시", "서귀포시", "제주"]]
  ];

  // 앱 상태
  const state = {
    rawRecords: [],
    sourceLabel: "내장 샘플 데이터",
    isCustomSource: false,
    filters: {
      search: "",
      category: "all",
      period: "all",
      startDate: "",
      endDate: "",
      region: "all",
      status: "all",
      furnitureOnly: true
    },
    rankMode: "latest", // latest | composite | amount | quantity
    topRankMetric: "amount", // amount | score
    categoryMetric: "amount", // amount | count
    activeTab: "orders", // orders | categories | agencies
    tableSort: {
      key: null, // null이면 rankMode 순위 순서 유지
      dir: "asc"
    },
    page: 1,
    pageSize: 20
  };

  // DOM 캐시
  const dom = {};

  function cacheDom() {
    const ids = [
      "dropOverlay", "dataSourceBadge", "dataSourceText",
      "openImportBtn", "openApiBtn", "downloadSampleBtn", "exportCsvBtn",
      "searchInput", "rankModeSelect", "periodSelect", "customDatesGroup",
      "startDateInput", "endDateInput", "regionSelect", "statusSelect",
      "categoryChips", "furnitureOnlyToggle", "resetFiltersBtn", "restoreSampleBtn",
      "kpiTotalCount", "kpiTotalCountSub", "kpiTotalAmount", "kpiAvgAmount",
      "kpiTopCategory", "kpiTopCategorySub", "kpiTopOrderTitle", "kpiTopOrderSub",
      "topRankChartDesc", "topRankMetricToggle", "topRankChart",
      "categoryMetricToggle", "categoryChart", "timelineChart", "agencyChart",
      "viewTabs", "tableCountInfo", "pageSizeSelect", "tableContainer", "paginationBar",
      "chartTooltip", "detailModal", "detailModalTitle", "detailModalBody",
      "importModal", "encodingSelect", "appendModeCheckbox", "modalDropZone",
      "fileInput", "browseFileBtn", "pasteTextarea", "parsePasteBtn", "importFeedback",
      "apiModal", "apiServiceSelect", "apiKeyInput", "apiStartDate", "apiEndDate",
      "apiKeywordInput", "apiRowsInput", "apiFeedback", "fetchApiBtn"
    ];
    ids.forEach((id) => {
      dom[id] = document.getElementById(id);
    });
  }

  // =========================================================================
  // 1. 정규화 & 가구 자동 분류 엔진
  // =========================================================================

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function parseDateInfo(val) {
    if (val == null) return { dateStr: "", ts: 0 };
    let s = String(val).trim();
    if (!s) return { dateStr: "", ts: 0 };

    // YYYYMMDD or YYYYMMDDHHMMSS
    const compact = s.match(/^(\d{4})(\d{2})(\d{2})/);
    if (compact) {
      const y = Number(compact[1]);
      const m = Number(compact[2]);
      const d = Number(compact[3]);
      if (y >= 1990 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        const dateStr = `${compact[1]}-${compact[2]}-${compact[3]}`;
        return { dateStr, ts: Date.UTC(y, m - 1, d) };
      }
    }

    // YYYY-MM-DD / YYYY.MM.DD / YYYY/MM/DD
    const full = s.match(/(\d{4})[-./년\s]+(\d{1,2})[-./월\s]+(\d{1,2})/);
    if (full) {
      const y = Number(full[1]);
      const m = Number(full[2]);
      const d = Number(full[3]);
      if (y >= 1990 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        const mm = String(m).padStart(2, "0");
        const dd = String(d).padStart(2, "0");
        return { dateStr: `${y}-${mm}-${dd}`, ts: Date.UTC(y, m - 1, d) };
      }
    }

    // YYYY-MM / YYYY년 MM월 (발주예정시기 등 월 단위)
    const ym = s.match(/(\d{4})[-./년\s]+(\d{1,2})/);
    if (ym) {
      const y = Number(ym[1]);
      const m = Number(ym[2]);
      if (y >= 1990 && y <= 2100 && m >= 1 && m <= 12) {
        const mm = String(m).padStart(2, "0");
        return { dateStr: `${y}-${mm}-01`, ts: Date.UTC(y, m - 1, 1) };
      }
    }

    const parsed = Date.parse(s);
    if (!Number.isNaN(parsed)) {
      const dt = new Date(parsed);
      const y = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, "0");
      const dd = String(dt.getDate()).padStart(2, "0");
      return { dateStr: `${y}-${mm}-${dd}`, ts: Date.UTC(y, dt.getMonth(), dt.getDate()) };
    }

    return { dateStr: "", ts: 0 };
  }

  function parseKoreanNumber(val) {
    if (typeof val === "number" && Number.isFinite(val)) return val;
    if (val == null) return 0;
    let s = String(val).trim();
    if (!s) return 0;

    // 억원 / 만원 / 천원 단위 처리
    const cleanNum = parseFloat(s.replace(/[^0-9.-]/g, ""));
    if (Number.isNaN(cleanNum)) return 0;
    if (s.includes("억")) return Math.round(cleanNum * 100000000);
    if (s.includes("만")) return Math.round(cleanNum * 10000);
    if (s.includes("천")) return Math.round(cleanNum * 1000);
    return Math.round(cleanNum);
  }

  function inferRegion(rawRegion, agency) {
    const r = String(rawRegion || "").trim();
    if (r) {
      for (const [shortName, aliases] of REGION_KEYWORDS) {
        if (aliases.some((a) => r.includes(a))) return shortName;
      }
      return r.length > 6 ? r.slice(0, 6) : r;
    }
    const ag = String(agency || "").trim();
    if (ag) {
      for (const [shortName, aliases] of REGION_KEYWORDS) {
        if (aliases.some((a) => ag.includes(a))) return shortName;
      }
    }
    return "기타";
  }

  function classifyFurniture(item) {
    const itemName = String(item.itemName || "");
    const title = String(item.title || "");
    const spec = String(item.spec || "");
    const g2b = String(item.g2bCode || "").replace(/\D/g, "");
    const primaryText = `${itemName} ${title}`.toLowerCase();
    const fullText = `${itemName} ${title} ${spec}`.toLowerCase();

    // 1) 품명+건명에서 우선순위 순 키워드 매칭
    for (const cat of FURNITURE_CATEGORIES) {
      for (const kw of cat.keywords) {
        if (primaryText.includes(kw.toLowerCase())) {
          return { category: cat.name, isFurniture: true, matchedReason: `키워드 "${kw}"` };
        }
      }
    }

    // 2) 규격 포함 전체 텍스트 매칭
    for (const cat of FURNITURE_CATEGORIES) {
      for (const kw of cat.keywords) {
        if (fullText.includes(kw.toLowerCase())) {
          return { category: cat.name, isFurniture: true, matchedReason: `규격 키워드 "${kw}"` };
        }
      }
    }

    // 3) G2B 물품분류번호 매칭
    if (g2b) {
      for (const cat of FURNITURE_CATEGORIES) {
        if (cat.g2bPrefixes.some((p) => g2b.startsWith(p))) {
          return { category: cat.name, isFurniture: true, matchedReason: `물품분류번호 ${g2b}` };
        }
      }
    }

    return { category: NON_FURNITURE_CATEGORY.name, isFurniture: false, matchedReason: "가구 키워드 미검출" };
  }

  function normalizeRecord(raw, idx) {
    const title = String(raw.title || raw.itemName || `조달 발주건 #${idx + 1}`).trim();
    const itemName = String(raw.itemName || "").trim() || title;
    const agency = String(raw.agency || "기관명 미상").trim();
    const spec = String(raw.spec || "").trim();
    const method = String(raw.method || "미지정").trim();
    const status = String(raw.status || "발주정보").trim();
    const g2bCode = String(raw.g2bCode || "").trim();
    const unit = String(raw.unit || "개").trim();
    const note = String(raw.note || "").trim();
    const id = String(raw.id || `ROW-${idx + 1}`).trim();

    const { dateStr, ts } = parseDateInfo(raw.orderDate);
    const amount = Math.max(0, parseKoreanNumber(raw.amount));
    const quantity = Math.max(0, parseKoreanNumber(raw.quantity));
    const region = inferRegion(raw.region, agency);

    const base = {
      id,
      title,
      itemName,
      spec,
      agency,
      region,
      method,
      status,
      orderDate: dateStr,
      orderTs: ts,
      quantity,
      unit,
      amount,
      g2bCode,
      note
    };

    const cls = classifyFurniture(base);
    return {
      ...base,
      category: cls.category,
      isFurniture: cls.isFurniture,
      matchedReason: cls.matchedReason
    };
  }

  // =========================================================================
  // 2. 포맷팅 유틸
  // =========================================================================

  function formatWonCompact(amount) {
    const n = Number(amount) || 0;
    if (n >= 100000000) {
      return `${(n / 100000000).toFixed(2).replace(/\.00$/, "")}억원`;
    }
    if (n >= 10000) {
      return `${Math.round(n / 10000).toLocaleString("ko-KR")}만원`;
    }
    return `${n.toLocaleString("ko-KR")}원`;
  }

  function formatWonFull(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("ko-KR")}원`;
  }

  function formatNumber(n) {
    return Math.round(Number(n) || 0).toLocaleString("ko-KR");
  }

  function truncate(str, maxLen) {
    const s = String(str || "");
    return s.length > maxLen ? s.slice(0, maxLen - 1) + "…" : s;
  }

  // =========================================================================
  // 3. 필터링 & 최신 순위 산정 엔진
  // =========================================================================

  function getFilteredRecords(ignoreCategoryFilter) {
    const { search, category, period, startDate, endDate, region, status, furnitureOnly } = state.filters;
    const q = search.trim().toLowerCase();

    // 데이터 내 최신 날짜를 기준으로 최근 7일/30일/90일 계산 (샘플/과거 데이터 호환)
    let maxTs = 0;
    for (const r of state.rawRecords) {
      if (r.orderTs > maxTs) maxTs = r.orderTs;
    }

    const dayMs = 86400000;
    let minTs = 0;
    let customMaxTs = Infinity;

    if (period === "7" || period === "30" || period === "90") {
      if (maxTs > 0) {
        minTs = maxTs - (Number(period) - 1) * dayMs;
      }
    } else if (period === "custom") {
      if (startDate) minTs = parseDateInfo(startDate).ts;
      if (endDate) customMaxTs = parseDateInfo(endDate).ts;
    }

    return state.rawRecords.filter((r) => {
      if (furnitureOnly && !r.isFurniture) return false;
      if (!ignoreCategoryFilter && category !== "all" && r.category !== category) return false;
      if (region !== "all" && r.region !== region) return false;
      if (status !== "all" && r.status !== status) return false;

      if (period !== "all" && r.orderTs > 0) {
        if (r.orderTs < minTs || r.orderTs > customMaxTs) return false;
      } else if (period !== "all" && r.orderTs === 0) {
        return false;
      }

      if (q) {
        const hay = `${r.id} ${r.title} ${r.itemName} ${r.spec} ${r.agency} ${r.region} ${r.category} ${r.method} ${r.g2bCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }

  function rankRecords(records) {
    if (!records.length) return [];

    let maxTs = 0;
    let maxAmount = 1;
    for (const r of records) {
      if (r.orderTs > maxTs) maxTs = r.orderTs;
      if (r.amount > maxAmount) maxAmount = r.amount;
    }

    const dayMs = 86400000;
    const logMax = Math.log10(maxAmount + 1) || 1;

    const scored = records.map((r) => {
      const daysDiff = maxTs > 0 && r.orderTs > 0 ? Math.max(0, (maxTs - r.orderTs) / dayMs) : 365;
      // 최신성 점수 (당일 100점, 45일 반감)
      const recencyScore = r.orderTs > 0 ? 100 * Math.exp(-daysDiff / 45) : 0;
      // 규모 점수 (로그 스케일)
      const scaleScore = r.amount > 0 ? (Math.log10(r.amount + 1) / logMax) * 100 : 0;
      const compositeScore = Math.round((recencyScore * 0.6 + scaleScore * 0.4) * 10) / 10;
      const isRecentNew = r.orderTs > 0 && daysDiff <= 7;

      return {
        ...r,
        daysDiff: Math.round(daysDiff),
        recencyScore: Math.round(recencyScore * 10) / 10,
        scaleScore: Math.round(scaleScore * 10) / 10,
        compositeScore,
        isRecentNew
      };
    });

    const mode = state.rankMode;
    scored.sort((a, b) => {
      if (mode === "composite") {
        return b.compositeScore - a.compositeScore || b.orderTs - a.orderTs || b.amount - a.amount;
      }
      if (mode === "amount") {
        return b.amount - a.amount || b.orderTs - a.orderTs;
      }
      if (mode === "quantity") {
        return b.quantity - a.quantity || b.orderTs - a.orderTs || b.amount - a.amount;
      }
      // default: latest
      return b.orderTs - a.orderTs || b.amount - a.amount || b.quantity - a.quantity;
    });

    return scored.map((item, idx) => ({
      ...item,
      rank: idx + 1
    }));
  }

  function aggregateByCategory(ranked) {
    const map = new Map();
    for (const r of ranked) {
      if (!map.has(r.category)) {
        map.set(r.category, {
          category: r.category,
          count: 0,
          totalAmount: 0,
          totalQty: 0,
          latestDate: "",
          latestTs: 0,
          topOrder: r
        });
      }
      const g = map.get(r.category);
      g.count += 1;
      g.totalAmount += r.amount;
      g.totalQty += r.quantity;
      if (r.orderTs > g.latestTs) {
        g.latestTs = r.orderTs;
        g.latestDate = r.orderDate;
      }
      if (r.amount > g.topOrder.amount) {
        g.topOrder = r;
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => b.totalAmount - a.totalAmount || b.count - a.count);
    return list.map((g, i) => ({
      ...g,
      rank: i + 1,
      avgAmount: g.count ? Math.round(g.totalAmount / g.count) : 0
    }));
  }

  function aggregateByAgency(ranked) {
    const map = new Map();
    for (const r of ranked) {
      if (!map.has(r.agency)) {
        map.set(r.agency, {
          agency: r.agency,
          region: r.region,
          count: 0,
          totalAmount: 0,
          totalQty: 0,
          latestDate: "",
          latestTs: 0,
          categories: new Set()
        });
      }
      const g = map.get(r.agency);
      g.count += 1;
      g.totalAmount += r.amount;
      g.totalQty += r.quantity;
      g.categories.add(r.category);
      if (r.orderTs > g.latestTs) {
        g.latestTs = r.orderTs;
        g.latestDate = r.orderDate;
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => b.totalAmount - a.totalAmount || b.latestTs - a.latestTs);
    return list.map((g, i) => ({
      ...g,
      rank: i + 1,
      categorySummary: Array.from(g.categories).slice(0, 3).join(", ")
    }));
  }

  function aggregateByMonth(ranked) {
    const map = new Map();
    for (const r of ranked) {
      if (!r.orderDate) continue;
      const month = r.orderDate.slice(0, 7); // YYYY-MM
      if (!map.has(month)) {
        map.set(month, { month, count: 0, totalAmount: 0 });
      }
      const m = map.get(month);
      m.count += 1;
      m.totalAmount += r.amount;
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }

  // =========================================================================
  // 4. UI & 필터 컨트롤 렌더링
  // =========================================================================

  function populateDynamicSelects() {
    const regions = new Set();
    const statuses = new Set();
    let minDate = "";
    let maxDate = "";

    for (const r of state.rawRecords) {
      if (r.region) regions.add(r.region);
      if (r.status) statuses.add(r.status);
      if (r.orderDate) {
        if (!minDate || r.orderDate < minDate) minDate = r.orderDate;
        if (!maxDate || r.orderDate > maxDate) maxDate = r.orderDate;
      }
    }

    const prevRegion = state.filters.region;
    dom.regionSelect.innerHTML = `<option value="all">전체 지역</option>` +
      Array.from(regions).sort().map((reg) => `<option value="${escapeHtml(reg)}">${escapeHtml(reg)}</option>`).join("");
    dom.regionSelect.value = regions.has(prevRegion) ? prevRegion : "all";
    state.filters.region = dom.regionSelect.value;

    const prevStatus = state.filters.status;
    dom.statusSelect.innerHTML = `<option value="all">전체 상태</option>` +
      Array.from(statuses).sort().map((st) => `<option value="${escapeHtml(st)}">${escapeHtml(st)}</option>`).join("");
    dom.statusSelect.value = statuses.has(prevStatus) ? prevStatus : "all";
    state.filters.status = dom.statusSelect.value;

    if (!dom.startDateInput.value && minDate) dom.startDateInput.value = minDate;
    if (!dom.endDateInput.value && maxDate) dom.endDateInput.value = maxDate;
  }

  function renderCategoryChips(baseFilteredWithoutCat) {
    const counts = new Map();
    for (const r of baseFilteredWithoutCat) {
      counts.set(r.category, (counts.get(r.category) || 0) + 1);
    }

    const categoriesToShow = FURNITURE_CATEGORIES.map((c) => c.name);
    if (!state.filters.furnitureOnly && counts.has(NON_FURNITURE_CATEGORY.name)) {
      categoriesToShow.push(NON_FURNITURE_CATEGORY.name);
    }

    const allActive = state.filters.category === "all";
    let html = `
      <button type="button" class="chip-btn ${allActive ? "active" : ""}" data-cat="all">
        <span>전체</span>
        <span class="chip-count">${baseFilteredWithoutCat.length}</span>
      </button>
    `;

    for (const catName of categoriesToShow) {
      const catMeta = CATEGORY_MAP.get(catName) || NON_FURNITURE_CATEGORY;
      const cnt = counts.get(catName) || 0;
      const isActive = state.filters.category === catName;
      html += `
        <button type="button" class="chip-btn ${isActive ? "active" : ""}" data-cat="${escapeHtml(catName)}">
          <span class="chip-dot" style="background:${catMeta.color}"></span>
          <span>${escapeHtml(catName)}</span>
          <span class="chip-count">${cnt}</span>
        </button>
      `;
    }

    dom.categoryChips.innerHTML = html;
  }

  function renderKpis(ranked, categoryAgg) {
    const totalCount = ranked.length;
    const totalAmount = ranked.reduce((acc, r) => acc + r.amount, 0);
    const totalQty = ranked.reduce((acc, r) => acc + r.quantity, 0);
    const avgAmount = totalCount ? Math.round(totalAmount / totalCount) : 0;

    dom.kpiTotalCount.textContent = `${formatNumber(totalCount)}건`;
    dom.kpiTotalCountSub.textContent = `총 물량 ${formatNumber(totalQty)}개/조 · 전체 ${state.rawRecords.length}건 중`;

    dom.kpiTotalAmount.textContent = formatWonCompact(totalAmount);
    dom.kpiAvgAmount.textContent = `건당 평균 ${formatWonCompact(avgAmount)}`;

    if (categoryAgg.length > 0) {
      const topCat = categoryAgg[0];
      const share = totalAmount > 0 ? Math.round((topCat.totalAmount / totalAmount) * 100) : 0;
      dom.kpiTopCategory.textContent = topCat.category;
      dom.kpiTopCategorySub.textContent = `${topCat.count}건 · ${formatWonCompact(topCat.totalAmount)} (${share}%)`;
    } else {
      dom.kpiTopCategory.textContent = "-";
      dom.kpiTopCategorySub.textContent = "조건에 맞는 데이터 없음";
    }

    if (ranked.length > 0) {
      const top1 = ranked[0];
      dom.kpiTopOrderTitle.textContent = top1.title;
      dom.kpiTopOrderSub.textContent = `${top1.agency} · ${formatWonCompact(top1.amount)} · ${top1.orderDate || "일자미상"}`;
    } else {
      dom.kpiTopOrderTitle.textContent = "-";
      dom.kpiTopOrderSub.textContent = "조건에 맞는 발주건 없음";
    }
  }

  // =========================================================================
  // 5. 순수 SVG 인터랙티브 차트 렌더링
  // =========================================================================

  function showTooltip(evt, html) {
    dom.chartTooltip.innerHTML = html;
    dom.chartTooltip.classList.remove("hidden");
    moveTooltip(evt);
  }

  function moveTooltip(evt) {
    const pad = 14;
    const rect = dom.chartTooltip.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY + pad;
    if (x + rect.width > window.innerWidth - 10) {
      x = evt.clientX - rect.width - pad;
    }
    if (y + rect.height > window.innerHeight - 10) {
      y = evt.clientY - rect.height - pad;
    }
    dom.chartTooltip.style.left = `${x}px`;
    dom.chartTooltip.style.top = `${y}px`;
  }

  function hideTooltip() {
    dom.chartTooltip.classList.add("hidden");
  }

  function renderTopRankChart(ranked) {
    const top10 = ranked.slice(0, 10);
    if (!top10.length) {
      dom.topRankChart.innerHTML = `<div class="chart-empty">표시할 발주 순위 데이터가 없습니다.</div>`;
      return;
    }

    const useScore = state.topRankMetric === "score";
    const modeLabel = {
      latest: "최신 발주순",
      composite: "최신·규모 종합순위",
      amount: "발주금액 순위",
      quantity: "발주수량 순위"
    }[state.rankMode];
    dom.topRankChartDesc.textContent = `${modeLabel} 상위 ${top10.length}건 (막대 클릭 시 상세 확인)`;

    const maxVal = Math.max(...top10.map((r) => (useScore ? r.compositeScore : r.amount)), 1);
    const width = 620;
    const rowH = 30;
    const padTop = 10;
    const padBottom = 10;
    const leftLabelW = 195;
    const rightValW = 92;
    const barAreaW = width - leftLabelW - rightValW;
    const height = padTop + padBottom + top10.length * rowH;

    let svg = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="최신 발주 순위 TOP 10 막대 그래프">`;

    top10.forEach((item, idx) => {
      const y = padTop + idx * rowH;
      const val = useScore ? item.compositeScore : item.amount;
      const barW = Math.max(6, (val / maxVal) * barAreaW);
      const catMeta = CATEGORY_MAP.get(item.category) || NON_FURNITURE_CATEGORY;
      const labelText = `${item.rank}. ${truncate(item.agency, 9)} · ${truncate(item.itemName, 8)}`;
      const valText = useScore ? `${item.compositeScore}점` : formatWonCompact(item.amount);

      svg += `
        <g class="svg-interactive" data-rank-id="${escapeHtml(item.id)}" data-idx="${idx}">
          <rect x="0" y="${y + 2}" width="${width}" height="${rowH - 4}" rx="5" fill="transparent" />
          <text x="${leftLabelW - 10}" y="${y + 19}" text-anchor="end" font-size="11.5" font-weight="600" fill="#334155">
            ${escapeHtml(labelText)}
          </text>
          <rect x="${leftLabelW}" y="${y + 6}" width="${barAreaW}" height="18" rx="4" fill="#f1f5f9" />
          <rect x="${leftLabelW}" y="${y + 6}" width="${barW.toFixed(1)}" height="18" rx="4" fill="${catMeta.color}" />
          <text x="${leftLabelW + barAreaW + 8}" y="${y + 19}" text-anchor="start" font-size="11.5" font-weight="700" fill="#0f172a">
            ${escapeHtml(valText)}
          </text>
        </g>
      `;
    });

    svg += `</svg>`;
    dom.topRankChart.innerHTML = svg;

    dom.topRankChart.querySelectorAll("[data-idx]").forEach((el) => {
      const item = top10[Number(el.getAttribute("data-idx"))];
      el.addEventListener("mouseenter", (e) => {
        showTooltip(e, `
          <div class="tt-title">[${item.rank}위] ${escapeHtml(item.title)}</div>
          <div class="tt-row"><span>품목분류</span><strong>${escapeHtml(item.category)}</strong></div>
          <div class="tt-row"><span>수요기관</span><span>${escapeHtml(item.agency)} (${escapeHtml(item.region)})</span></div>
          <div class="tt-row"><span>발주일자</span><span>${escapeHtml(item.orderDate || "미상")}</span></div>
          <div class="tt-row"><span>발주금액</span><strong>${formatWonFull(item.amount)}</strong></div>
          <div class="tt-row"><span>종합점수</span><span>${item.compositeScore}점</span></div>
        `);
      });
      el.addEventListener("mousemove", moveTooltip);
      el.addEventListener("mouseleave", hideTooltip);
      el.addEventListener("click", () => {
        hideTooltip();
        openDetailModal(item);
      });
    });
  }

  function renderCategoryChart(categoryAgg) {
    if (!categoryAgg.length) {
      dom.categoryChart.innerHTML = `<div class="chart-empty">표시할 가구 품목 데이터가 없습니다.</div>`;
      return;
    }

    const useCount = state.categoryMetric === "count";
    const total = categoryAgg.reduce((acc, c) => acc + (useCount ? c.count : c.totalAmount), 0);

    const size = 230;
    const cx = size / 2;
    const cy = size / 2;
    const r = 82;
    const strokeW = 32;
    const circumference = 2 * Math.PI * r;

    let cumulative = 0;
    let arcsSvg = "";
    const sorted = [...categoryAgg].sort((a, b) =>
      useCount ? b.count - a.count : b.totalAmount - a.totalAmount
    );

    sorted.forEach((item, idx) => {
      const val = useCount ? item.count : item.totalAmount;
      const ratio = total > 0 ? val / total : 0;
      const dash = ratio * circumference;
      const gap = circumference - dash;
      const offset = -cumulative * circumference;
      cumulative += ratio;
      const catMeta = CATEGORY_MAP.get(item.category) || NON_FURNITURE_CATEGORY;

      if (dash > 0.5) {
        arcsSvg += `
          <circle
            class="svg-interactive"
            data-cat-idx="${idx}"
            cx="${cx}"
            cy="${cy}"
            r="${r}"
            fill="none"
            stroke="${catMeta.color}"
            stroke-width="${strokeW}"
            stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}"
            stroke-dashoffset="${offset.toFixed(2)}"
            transform="rotate(-90 ${cx} ${cy})"
          />
        `;
      }
    });

    const centerTop = useCount ? "총 발주건수" : "총 발주금액";
    const centerVal = useCount ? `${formatNumber(total)}건` : formatWonCompact(total);

    const svg = `
      <div class="donut-svg-wrap">
        <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="가구 품목별 발주 비중 도넛 그래프">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="${strokeW}" />
          ${arcsSvg}
          <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#64748b">${centerTop}</text>
          <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${escapeHtml(centerVal)}</text>
        </svg>
      </div>
    `;

    const legendHtml = sorted.map((item, idx) => {
      const val = useCount ? item.count : item.totalAmount;
      const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
      const catMeta = CATEGORY_MAP.get(item.category) || NON_FURNITURE_CATEGORY;
      const rightText = useCount
        ? `${formatNumber(item.count)}건 (${pct}%)`
        : `${formatWonCompact(item.totalAmount)} (${pct}%)`;
      return `
        <div class="legend-item" data-cat-idx="${idx}" title="클릭하여 '${escapeHtml(item.category)}' 품목 필터링">
          <div class="legend-left">
            <span class="legend-swatch" style="background:${catMeta.color}"></span>
            <span>${escapeHtml(item.category)}</span>
          </div>
          <div class="legend-right">${escapeHtml(rightText)}</div>
        </div>
      `;
    }).join("");

    dom.categoryChart.innerHTML = `${svg}<div class="donut-legend">${legendHtml}</div>`;

    dom.categoryChart.querySelectorAll("[data-cat-idx]").forEach((el) => {
      const item = sorted[Number(el.getAttribute("data-cat-idx"))];
      el.addEventListener("mouseenter", (e) => {
        const pct = total > 0 ? (((useCount ? item.count : item.totalAmount) / total) * 100).toFixed(1) : "0.0";
        showTooltip(e, `
          <div class="tt-title">${escapeHtml(item.category)}</div>
          <div class="tt-row"><span>발주건수</span><strong>${formatNumber(item.count)}건</strong></div>
          <div class="tt-row"><span>발주금액</span><strong>${formatWonCompact(item.totalAmount)}</strong></div>
          <div class="tt-row"><span>비중</span><span>${pct}%</span></div>
          <div class="tt-row"><span>최근발주</span><span>${escapeHtml(item.latestDate || "-")}</span></div>
        `);
      });
      el.addEventListener("mousemove", moveTooltip);
      el.addEventListener("mouseleave", hideTooltip);
      el.addEventListener("click", () => {
        hideTooltip();
        state.filters.category = state.filters.category === item.category ? "all" : item.category;
        state.page = 1;
        renderAll();
      });
    });
  }

  function renderTimelineChart(ranked) {
    const months = aggregateByMonth(ranked);
    if (!months.length) {
      dom.timelineChart.innerHTML = `<div class="chart-empty">날짜 정보가 포함된 데이터가 없습니다.</div>`;
      return;
    }

    // 너무 많은 월이 있으면 최근 12개월만 표시
    const series = months.slice(-12);
    const width = 620;
    const height = 270;
    const padL = 56;
    const padR = 44;
    const padT = 26;
    const padB = 40;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxAmt = Math.max(...series.map((s) => s.totalAmount), 1);
    const maxCnt = Math.max(...series.map((s) => s.count), 1);
    const slotW = plotW / series.length;
    const barW = Math.min(34, slotW * 0.54);

    let gridSvg = "";
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      const amtLabel = formatWonCompact((maxAmt * (4 - i)) / 4);
      gridSvg += `
        <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#64748b">${escapeHtml(amtLabel)}</text>
      `;
    }

    let barsSvg = "";
    let linePts = [];
    let dotsSvg = "";
    let xLabelsSvg = "";

    series.forEach((m, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const bH = (m.totalAmount / maxAmt) * plotH;
      const bY = padT + plotH - bH;
      const cntY = padT + plotH - (m.count / maxCnt) * (plotH * 0.88);

      barsSvg += `
        <rect
          class="svg-interactive"
          data-m-idx="${idx}"
          x="${(cx - barW / 2).toFixed(1)}"
          y="${bY.toFixed(1)}"
          width="${barW.toFixed(1)}"
          height="${Math.max(2, bH).toFixed(1)}"
          rx="4"
          fill="#93c5fd"
        />
      `;
      linePts.push(`${cx.toFixed(1)},${cntY.toFixed(1)}`);
      dotsSvg += `
        <circle
          class="svg-interactive"
          data-m-idx="${idx}"
          cx="${cx.toFixed(1)}"
          cy="${cntY.toFixed(1)}"
          r="4.5"
          fill="#1d4ed8"
          stroke="#ffffff"
          stroke-width="1.5"
        />
        <text x="${cx.toFixed(1)}" y="${(cntY - 9).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e3a8a">
          ${m.count}건
        </text>
      `;
      xLabelsSvg += `
        <text x="${cx.toFixed(1)}" y="${height - 14}" text-anchor="middle" font-size="11" fill="#475569">
          ${escapeHtml(m.month.slice(2))}
        </text>
      `;
    });

    const polySvg = series.length > 1
      ? `<polyline fill="none" stroke="#1d4ed8" stroke-width="2.4" points="${linePts.join(" ")}" />`
      : "";

    const legendSvg = `
      <g transform="translate(${padL}, 8)">
        <rect x="0" y="0" width="10" height="10" rx="2" fill="#93c5fd" />
        <text x="14" y="9" font-size="11" fill="#475569">월별 발주금액</text>
        <circle cx="105" cy="5" r="4" fill="#1d4ed8" />
        <text x="114" y="9" font-size="11" fill="#475569">발주건수</text>
      </g>
    `;

    dom.timelineChart.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="월별 발주 추이 복합 그래프">
        ${legendSvg}
        ${gridSvg}
        ${barsSvg}
        ${polySvg}
        ${dotsSvg}
        ${xLabelsSvg}
      </svg>
    `;

    dom.timelineChart.querySelectorAll("[data-m-idx]").forEach((el) => {
      const m = series[Number(el.getAttribute("data-m-idx"))];
      el.addEventListener("mouseenter", (e) => {
        showTooltip(e, `
          <div class="tt-title">${escapeHtml(m.month)} 발주 현황</div>
          <div class="tt-row"><span>발주건수</span><strong>${formatNumber(m.count)}건</strong></div>
          <div class="tt-row"><span>발주금액</span><strong>${formatWonFull(m.totalAmount)}</strong></div>
        `);
      });
      el.addEventListener("mousemove", moveTooltip);
      el.addEventListener("mouseleave", hideTooltip);
    });
  }

  function renderAgencyChart(agencyAgg) {
    const top8 = agencyAgg.slice(0, 8);
    if (!top8.length) {
      dom.agencyChart.innerHTML = `<div class="chart-empty">표시할 수요기관 데이터가 없습니다.</div>`;
      return;
    }

    const maxAmt = Math.max(...top8.map((a) => a.totalAmount), 1);
    const width = 620;
    const rowH = 33;
    const padTop = 10;
    const padBottom = 10;
    const leftLabelW = 165;
    const rightValW = 115;
    const barAreaW = width - leftLabelW - rightValW;
    const height = padTop + padBottom + top8.length * rowH;

    let svg = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="수요기관별 발주 TOP 8 막대 그래프">`;

    top8.forEach((ag, idx) => {
      const y = padTop + idx * rowH;
      const barW = Math.max(6, (ag.totalAmount / maxAmt) * barAreaW);

      svg += `
        <g class="svg-interactive" data-ag-idx="${idx}">
          <rect x="0" y="${y + 2}" width="${width}" height="${rowH - 4}" rx="5" fill="transparent" />
          <text x="${leftLabelW - 10}" y="${y + 21}" text-anchor="end" font-size="11.5" font-weight="600" fill="#334155">
            ${escapeHtml(`${ag.rank}. ${truncate(ag.agency, 12)}`)}
          </text>
          <rect x="${leftLabelW}" y="${y + 7}" width="${barAreaW}" height="18" rx="4" fill="#f1f5f9" />
          <rect x="${leftLabelW}" y="${y + 7}" width="${barW.toFixed(1)}" height="18" rx="4" fill="#0ea5e9" />
          <text x="${leftLabelW + barAreaW + 8}" y="${y + 21}" text-anchor="start" font-size="11.5" font-weight="700" fill="#0f172a">
            ${escapeHtml(`${formatWonCompact(ag.totalAmount)} (${ag.count}건)`)}
          </text>
        </g>
      `;
    });

    svg += `</svg>`;
    dom.agencyChart.innerHTML = svg;

    dom.agencyChart.querySelectorAll("[data-ag-idx]").forEach((el) => {
      const ag = top8[Number(el.getAttribute("data-ag-idx"))];
      el.addEventListener("mouseenter", (e) => {
        showTooltip(e, `
          <div class="tt-title">[${ag.rank}위] ${escapeHtml(ag.agency)}</div>
          <div class="tt-row"><span>지역</span><span>${escapeHtml(ag.region)}</span></div>
          <div class="tt-row"><span>발주건수</span><strong>${formatNumber(ag.count)}건</strong></div>
          <div class="tt-row"><span>총 발주금액</span><strong>${formatWonFull(ag.totalAmount)}</strong></div>
          <div class="tt-row"><span>주요 품목</span><span>${escapeHtml(ag.categorySummary)}</span></div>
        `);
      });
      el.addEventListener("mousemove", moveTooltip);
      el.addEventListener("mouseleave", hideTooltip);
      el.addEventListener("click", () => {
        hideTooltip();
        const nextQuery = state.filters.search === ag.agency ? "" : ag.agency;
        state.filters.search = nextQuery;
        dom.searchInput.value = nextQuery;
        state.page = 1;
        renderAll();
      });
    });
  }

  // =========================================================================
  // 6. 상세 순위 테이블 렌더링
  // =========================================================================

  function sortOrdersForTable(ranked) {
    const { key, dir } = state.tableSort;
    if (!key) return ranked;
    const mul = dir === "asc" ? 1 : -1;

    return [...ranked].sort((a, b) => {
      if (key === "rank") return (a.rank - b.rank) * mul;
      if (key === "orderDate") return (a.orderTs - b.orderTs) * mul;
      if (key === "amount") return (a.amount - b.amount) * mul;
      if (key === "quantity") return (a.quantity - b.quantity) * mul;
      if (key === "category") return a.category.localeCompare(b.category, "ko") * mul;
      if (key === "agency") return a.agency.localeCompare(b.agency, "ko") * mul;
      if (key === "title") return a.title.localeCompare(b.title, "ko") * mul;
      return 0;
    });
  }

  function sortIndicator(colKey) {
    if (state.tableSort.key !== colKey) return " ↕";
    return state.tableSort.dir === "asc" ? " ▲" : " ▼";
  }

  function renderOrdersTable(ranked) {
    const sorted = sortOrdersForTable(ranked);
    const total = sorted.length;
    dom.tableCountInfo.textContent = `총 ${formatNumber(total)}건`;

    if (!total) {
      dom.tableContainer.innerHTML = `<div class="chart-empty">조건에 일치하는 공공조달 사무용가구 발주 내역이 없습니다.</div>`;
      dom.paginationBar.innerHTML = "";
      return;
    }

    const perPage = state.pageSize === "all" ? total : Number(state.pageSize);
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * perPage;
    const slice = sorted.slice(startIdx, startIdx + perPage);

    const rowsHtml = slice.map((r) => {
      const catMeta = CATEGORY_MAP.get(r.category) || NON_FURNITURE_CATEGORY;
      const rankClass = r.rank <= 3 ? `rank-${r.rank}` : "";
      const newBadge = r.isRecentNew ? `<span class="new-badge">NEW</span>` : "";

      return `
        <tr class="clickable-row" data-order-id="${escapeHtml(r.id)}">
          <td class="center-col">
            <span class="rank-badge ${rankClass}">${r.rank}</span>
          </td>
          <td>
            <span class="cat-pill" style="color:${catMeta.color};background:${catMeta.bg}">
              ${escapeHtml(r.category)}
            </span>
          </td>
          <td class="order-title-cell">
            <div class="order-title-main">
              <span>${escapeHtml(r.title)}</span>
              ${newBadge}
            </div>
            <div class="order-spec-sub">
              ${escapeHtml(r.itemName)}${r.spec ? ` · ${escapeHtml(r.spec)}` : ""}
            </div>
          </td>
          <td>${escapeHtml(r.agency)}</td>
          <td class="center-col">${escapeHtml(r.region)}</td>
          <td class="center-col">${escapeHtml(r.orderDate || "-")}</td>
          <td class="num-col">${formatNumber(r.quantity)} ${escapeHtml(r.unit)}</td>
          <td class="num-col"><strong>${formatWonFull(r.amount)}</strong></td>
          <td><span class="status-pill">${escapeHtml(r.status)}</span></td>
        </tr>
      `;
    }).join("");

    dom.tableContainer.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th class="center-col sortable" data-sort="rank">순위${sortIndicator("rank")}</th>
            <th class="sortable" data-sort="category">가구분류${sortIndicator("category")}</th>
            <th class="sortable" data-sort="title">발주건명 / 품명·규격${sortIndicator("title")}</th>
            <th class="sortable" data-sort="agency">수요기관${sortIndicator("agency")}</th>
            <th class="center-col">지역</th>
            <th class="center-col sortable" data-sort="orderDate">발주일자${sortIndicator("orderDate")}</th>
            <th class="num-col sortable" data-sort="quantity">수량${sortIndicator("quantity")}</th>
            <th class="num-col sortable" data-sort="amount">발주금액${sortIndicator("amount")}</th>
            <th>진행상태</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;

    // 정렬 클릭
    dom.tableContainer.querySelectorAll("th.sortable").forEach((th) => {
      th.addEventListener("click", () => {
        const key = th.getAttribute("data-sort");
        if (state.tableSort.key === key) {
          state.tableSort.dir = state.tableSort.dir === "asc" ? "desc" : "asc";
        } else {
          state.tableSort.key = key;
          state.tableSort.dir = key === "amount" || key === "quantity" || key === "orderDate" ? "desc" : "asc";
        }
        renderOrdersTable(ranked);
      });
    });

    // 행 클릭 -> 상세 모달
    const idLookup = new Map(slice.map((item) => [item.id, item]));
    dom.tableContainer.querySelectorAll("tr.clickable-row").forEach((tr) => {
      tr.addEventListener("click", () => {
        const item = idLookup.get(tr.getAttribute("data-order-id"));
        if (item) openDetailModal(item);
      });
    });

    // 페이지네이션
    renderPagination(total, totalPages, startIdx, slice.length);
  }

  function renderPagination(total, totalPages, startIdx, sliceLen) {
    if (totalPages <= 1) {
      dom.paginationBar.innerHTML = `<span class="result-count">${total}건 모두 표시됨</span>`;
      return;
    }

    let btns = `<button type="button" class="page-btn" data-page="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""}>이전</button>`;
    const startP = Math.max(1, state.page - 2);
    const endP = Math.min(totalPages, startP + 4);
    for (let p = startP; p <= endP; p++) {
      btns += `<button type="button" class="page-btn ${p === state.page ? "active" : ""}" data-page="${p}">${p}</button>`;
    }
    btns += `<button type="button" class="page-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? "disabled" : ""}>다음</button>`;

    dom.paginationBar.innerHTML = `
      <span class="result-count">${startIdx + 1}~${startIdx + sliceLen} / 총 ${formatNumber(total)}건</span>
      <div class="page-buttons">${btns}</div>
    `;

    dom.paginationBar.querySelectorAll(".page-btn[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextP = Number(btn.getAttribute("data-page"));
        if (nextP >= 1 && nextP <= totalPages) {
          state.page = nextP;
          renderAll();
        }
      });
    });
  }

  function renderCategorySummaryTable(categoryAgg, totalAmount) {
    dom.tableCountInfo.textContent = `품목 ${categoryAgg.length}개`;
    dom.paginationBar.innerHTML = "";

    if (!categoryAgg.length) {
      dom.tableContainer.innerHTML = `<div class="chart-empty">집계할 가구 품목이 없습니다.</div>`;
      return;
    }

    const rows = categoryAgg.map((c) => {
      const catMeta = CATEGORY_MAP.get(c.category) || NON_FURNITURE_CATEGORY;
      const pct = totalAmount > 0 ? ((c.totalAmount / totalAmount) * 100).toFixed(1) : "0.0";
      const rankClass = c.rank <= 3 ? `rank-${c.rank}` : "";
      return `
        <tr class="clickable-row" data-cat-filter="${escapeHtml(c.category)}">
          <td class="center-col"><span class="rank-badge ${rankClass}">${c.rank}</span></td>
          <td><span class="cat-pill" style="color:${catMeta.color};background:${catMeta.bg}">${escapeHtml(c.category)}</span></td>
          <td class="num-col">${formatNumber(c.count)}건</td>
          <td class="num-col">${formatNumber(c.totalQty)}</td>
          <td class="num-col"><strong>${formatWonFull(c.totalAmount)}</strong></td>
          <td class="num-col">${pct}%</td>
          <td class="num-col">${formatWonCompact(c.avgAmount)}</td>
          <td class="center-col">${escapeHtml(c.latestDate || "-")}</td>
          <td>${escapeHtml(truncate(c.topOrder.title, 36))}</td>
        </tr>
      `;
    }).join("");

    dom.tableContainer.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th class="center-col">순위</th>
            <th>가구 품목</th>
            <th class="num-col">발주 건수</th>
            <th class="num-col">총 수량</th>
            <th class="num-col">총 발주금액</th>
            <th class="num-col">금액 비중</th>
            <th class="num-col">건당 평균</th>
            <th class="center-col">최근 발주일</th>
            <th>최대 규모 발주건</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;

    dom.tableContainer.querySelectorAll("[data-cat-filter]").forEach((tr) => {
      tr.addEventListener("click", () => {
        state.filters.category = tr.getAttribute("data-cat-filter");
        state.activeTab = "orders";
        state.page = 1;
        renderAll();
      });
    });
  }

  function renderAgencySummaryTable(agencyAgg, totalAmount) {
    dom.tableCountInfo.textContent = `기관 ${agencyAgg.length}개`;
    dom.paginationBar.innerHTML = "";

    if (!agencyAgg.length) {
      dom.tableContainer.innerHTML = `<div class="chart-empty">집계할 수요기관이 없습니다.</div>`;
      return;
    }

    const rows = agencyAgg.slice(0, 100).map((a) => {
      const pct = totalAmount > 0 ? ((a.totalAmount / totalAmount) * 100).toFixed(1) : "0.0";
      const rankClass = a.rank <= 3 ? `rank-${a.rank}` : "";
      return `
        <tr class="clickable-row" data-ag-filter="${escapeHtml(a.agency)}">
          <td class="center-col"><span class="rank-badge ${rankClass}">${a.rank}</span></td>
          <td><strong>${escapeHtml(a.agency)}</strong></td>
          <td class="center-col">${escapeHtml(a.region)}</td>
          <td class="num-col">${formatNumber(a.count)}건</td>
          <td class="num-col">${formatNumber(a.totalQty)}</td>
          <td class="num-col"><strong>${formatWonFull(a.totalAmount)}</strong></td>
          <td class="num-col">${pct}%</td>
          <td class="center-col">${escapeHtml(a.latestDate || "-")}</td>
          <td>${escapeHtml(a.categorySummary)}</td>
        </tr>
      `;
    }).join("");

    dom.tableContainer.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th class="center-col">순위</th>
            <th>수요기관명</th>
            <th class="center-col">지역</th>
            <th class="num-col">발주 건수</th>
            <th class="num-col">총 수량</th>
            <th class="num-col">총 발주금액</th>
            <th class="num-col">금액 비중</th>
            <th class="center-col">최근 발주일</th>
            <th>주요 발주 품목</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;

    dom.tableContainer.querySelectorAll("[data-ag-filter]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const agName = tr.getAttribute("data-ag-filter");
        state.filters.search = agName;
        dom.searchInput.value = agName;
        state.activeTab = "orders";
        state.page = 1;
        renderAll();
      });
    });
  }

  // =========================================================================
  // 7. 전체 화면 재렌더링
  // =========================================================================

  function renderAll() {
    const baseWithoutCat = getFilteredRecords(true);
    renderCategoryChips(baseWithoutCat);

    const filtered = getFilteredRecords(false);
    const ranked = rankRecords(filtered);
    const categoryAgg = aggregateByCategory(ranked);
    const agencyAgg = aggregateByAgency(ranked);
    const totalAmount = ranked.reduce((acc, r) => acc + r.amount, 0);

    // 데이터 출처 배지
    dom.dataSourceText.textContent = `${state.sourceLabel} (${formatNumber(state.rawRecords.length)}건)`;
    dom.dataSourceBadge.classList.toggle("custom", state.isCustomSource);
    dom.restoreSampleBtn.classList.toggle("hidden", !state.isCustomSource);

    // 탭 active 동기화
    dom.viewTabs.querySelectorAll(".tab-btn").forEach((btn) => {
      const isAct = btn.getAttribute("data-tab") === state.activeTab;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });

    renderKpis(ranked, categoryAgg);
    renderTopRankChart(ranked);
    renderCategoryChart(categoryAgg);
    renderTimelineChart(ranked);
    renderAgencyChart(agencyAgg);

    if (state.activeTab === "orders") {
      renderOrdersTable(ranked);
    } else if (state.activeTab === "categories") {
      renderCategorySummaryTable(categoryAgg, totalAmount);
    } else {
      renderAgencySummaryTable(agencyAgg, totalAmount);
    }
  }

  // =========================================================================
  // 8. 모달 관리 & 상세 보기
  // =========================================================================

  function openModal(id) {
    const el = dom[id];
    if (el) el.classList.remove("hidden");
  }

  function closeModal(id) {
    const el = dom[id];
    if (el) el.classList.add("hidden");
  }

  function openDetailModal(item) {
    const catMeta = CATEGORY_MAP.get(item.category) || NON_FURNITURE_CATEGORY;
    const unitPrice = item.quantity > 0 ? Math.round(item.amount / item.quantity) : 0;

    dom.detailModalTitle.textContent = `[${item.rank}위] 발주 상세 정보`;
    dom.detailModalBody.innerHTML = `
      <div class="detail-grid">
        <div class="detail-key">발주건명</div>
        <div class="detail-val"><strong>${escapeHtml(item.title)}</strong></div>

        <div class="detail-key">가구 분류</div>
        <div class="detail-val">
          <span class="cat-pill" style="color:${catMeta.color};background:${catMeta.bg}">${escapeHtml(item.category)}</span>
          <span style="margin-left:8px;font-size:12px;color:#64748b">분류 근거: ${escapeHtml(item.matchedReason)}</span>
        </div>

        <div class="detail-key">발주번호</div>
        <div class="detail-val">${escapeHtml(item.id)}</div>

        <div class="detail-key">품명 / 규격</div>
        <div class="detail-val">${escapeHtml(item.itemName)}${item.spec ? `<br><span style="color:#475569">${escapeHtml(item.spec)}</span>` : ""}</div>

        <div class="detail-key">수요기관 / 지역</div>
        <div class="detail-val">${escapeHtml(item.agency)} (${escapeHtml(item.region)})</div>

        <div class="detail-key">발주일자</div>
        <div class="detail-val">${escapeHtml(item.orderDate || "미상")} (최신성 점수 ${item.recencyScore}점)</div>

        <div class="detail-key">발주금액 / 수량</div>
        <div class="detail-val">
          <strong>${formatWonFull(item.amount)}</strong> (${formatNumber(item.quantity)} ${escapeHtml(item.unit)})
          ${unitPrice > 0 ? `<br><span style="color:#475569">추정 단가: 약 ${formatWonFull(unitPrice)} / ${escapeHtml(item.unit)}</span>` : ""}
        </div>

        <div class="detail-key">조달방식 / 상태</div>
        <div class="detail-val">${escapeHtml(item.method)} · ${escapeHtml(item.status)}</div>

        <div class="detail-key">물품분류번호</div>
        <div class="detail-val">${escapeHtml(item.g2bCode || "-")}</div>

        <div class="detail-key">종합 순위점수</div>
        <div class="detail-val">${item.compositeScore}점 (최신성 ${item.recencyScore} × 60% + 규모 ${item.scaleScore} × 40%)</div>

        <div class="detail-key">비고</div>
        <div class="detail-val">${escapeHtml(item.note || "-")}</div>
      </div>
    `;
    openModal("detailModal");
  }

  // =========================================================================
  // 9. CSV / TSV / JSON 클라이언트 파서 & 컬럼 자동 매핑
  // =========================================================================

  function detectDelimiter(text) {
    const firstLine = text.split(/\r?\n/)[0] || "";
    const tabs = (firstLine.match(/\t/g) || []).length;
    const commas = (firstLine.match(/,/g) || []).length;
    const semis = (firstLine.match(/;/g) || []).length;
    if (tabs >= commas && tabs > 0) return "\t";
    if (semis > commas && semis > 0) return ";";
    return ",";
  }

  function parseDelimitedText(text, delimiter) {
    const rows = [];
    let currentRow = [];
    let currentVal = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          currentVal += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentVal += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delimiter) {
          currentRow.push(currentVal.trim());
          currentVal = "";
        } else if (ch === "\r" && next === "\n") {
          currentRow.push(currentVal.trim());
          if (currentRow.some((cell) => cell !== "")) rows.push(currentRow);
          currentRow = [];
          currentVal = "";
          i++;
        } else if (ch === "\n" || ch === "\r") {
          currentRow.push(currentVal.trim());
          if (currentRow.some((cell) => cell !== "")) rows.push(currentRow);
          currentRow = [];
          currentVal = "";
        } else {
          currentVal += ch;
        }
      }
    }

    if (currentVal.length > 0 || currentRow.length > 0) {
      currentRow.push(currentVal.trim());
      if (currentRow.some((cell) => cell !== "")) rows.push(currentRow);
    }

    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => h.replace(/^\uFEFF/, "").trim());
    return rows.slice(1).map((cols) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] != null ? cols[idx] : "";
      });
      return obj;
    });
  }

  const FIELD_ALIASES = {
    id: ["발주번호", "발주계획번호", "공고번호", "입찰공고번호", "계약번호", "id", "bidntceno", "orderplansno"],
    title: ["발주건명", "사업명", "공고명", "입찰공고명", "발주계획명", "건명", "계약명", "title", "bidntcenm", "biznm"],
    itemName: ["품명", "세부품명", "물품명", "품목명", "prdctclsfcnoNm", "dtilprdctclsfcnonm", "itemname"],
    spec: ["규격", "규격명", "세부규격", "spec", "prdctspecnm"],
    agency: ["수요기관", "수요기관명", "발주기관", "공고기관", "기관명", "dminsttnm", "ntceinsttnm", "orderinsttnm", "agency"],
    region: ["지역", "지역명", "수요기관지역", "납품장소", "prcrmntreqstareanm", "region"],
    method: ["조달방식", "계약방법", "입찰방식", "계약체결방법", "cntrctcnclsmthdnm", "bidmethdnm", "method"],
    status: ["진행상태", "상태", "공고상태", "발주상태", "status", "bidntcesttusnm"],
    orderDate: ["발주일자", "발주일", "공고일", "공고일자", "입찰공고일시", "발주예정일", "발주예정시기", "등록일시", "계약일자", "bidntcedt", "orderplandt", "orderdate"],
    quantity: ["수량", "발주수량", "prdctqty", "qty", "quantity"],
    unit: ["단위", "prdctunit", "unit"],
    amount: ["발주금액", "배정예산", "배정예산액", "추정가격", "추정금액", "계약금액", "사업금액", "합계금액", "asignbdgtamt", "presmptprce", "orderamt", "amount"],
    g2bCode: ["물품분류번호", "세부품명번호", "분류번호", "prdctclsfcno", "dtilprdctclsfcno", "g2bcode"],
    note: ["비고", "특기사항", "참고사항", "note", "rmrk"]
  };

  function mapExternalObject(obj) {
    const keys = Object.keys(obj);
    const lowerMap = new Map(keys.map((k) => [k.replace(/\s+/g, "").toLowerCase(), k]));
    const mapped = {};

    for (const [targetField, aliases] of Object.entries(FIELD_ALIASES)) {
      let foundVal = "";
      for (const alias of aliases) {
        const normAlias = alias.replace(/\s+/g, "").toLowerCase();
        if (lowerMap.has(normAlias)) {
          const origKey = lowerMap.get(normAlias);
          if (obj[origKey] != null && String(obj[origKey]).trim() !== "") {
            foundVal = obj[origKey];
            break;
          }
        }
      }
      if (!foundVal) {
        // 부분 일치 보조 탐색
        for (const [normKey, origKey] of lowerMap.entries()) {
          if (aliases.some((a) => normKey.includes(a.toLowerCase())) && String(obj[origKey] || "").trim() !== "") {
            foundVal = obj[origKey];
            break;
          }
        }
      }
      mapped[targetField] = foundVal;
    }

    return mapped;
  }

  function extractJsonArray(parsed) {
    if (Array.isArray(parsed)) return parsed;
    if (!parsed || typeof parsed !== "object") return [];
    if (parsed.response && parsed.response.body && parsed.response.body.items) {
      const items = parsed.response.body.items;
      if (Array.isArray(items)) return items;
      if (Array.isArray(items.item)) return items.item;
      if (items.item && typeof items.item === "object") return [items.item];
    }
    for (const k of ["data", "items", "records", "rows", "list"]) {
      if (Array.isArray(parsed[k])) return parsed[k];
    }
    return [];
  }

  function decodeBuffer(arrayBuffer, encodingMode) {
    if (encodingMode === "utf-8") {
      return new TextDecoder("utf-8").decode(arrayBuffer).replace(/^\uFEFF/, "");
    }
    if (encodingMode === "euc-kr") {
      return new TextDecoder("euc-kr").decode(arrayBuffer).replace(/^\uFEFF/, "");
    }
    // auto: UTF-8 strict 시도 후 실패 시 EUC-KR 폴백
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(arrayBuffer).replace(/^\uFEFF/, "");
    } catch (e) {
      return new TextDecoder("euc-kr").decode(arrayBuffer).replace(/^\uFEFF/, "");
    }
  }

  function applyImportedObjects(rawArray, sourceLabel, appendMode) {
    if (!rawArray.length) {
      throw new Error("유효한 데이터 행을 찾지 못했습니다. 헤더(컬럼명)와 최소 1개 이상의 데이터 행이 필요합니다.");
    }

    const normalized = rawArray.map((obj, idx) => normalizeRecord(mapExternalObject(obj), idx));
    const furnitureCount = normalized.filter((r) => r.isFurniture).length;

    if (appendMode && state.isCustomSource) {
      state.rawRecords = [...normalized, ...state.rawRecords];
      state.sourceLabel = `${state.sourceLabel} + ${sourceLabel}`;
    } else if (appendMode && !state.isCustomSource) {
      state.rawRecords = [...normalized, ...state.rawRecords];
      state.sourceLabel = `내장 + ${sourceLabel}`;
    } else {
      state.rawRecords = normalized;
      state.sourceLabel = sourceLabel;
    }

    state.isCustomSource = true;
    state.page = 1;
    state.tableSort = { key: null, dir: "asc" };

    // 만약 가구 항목이 0건이면 '사무용가구만 보기'를 자동 해제해 사용자가 데이터를 즉시 확인할 수 있게 배려
    if (furnitureCount === 0 && state.filters.furnitureOnly) {
      state.filters.furnitureOnly = false;
      dom.furnitureOnlyToggle.checked = false;
    }

    saveCustomDatasetToStorage();
    populateDynamicSelects();
    renderAll();

    return { total: normalized.length, furnitureCount };
  }

  function showImportFeedback(msg, isError) {
    dom.importFeedback.textContent = msg;
    dom.importFeedback.className = `import-feedback ${isError ? "error" : "success"}`;
    dom.importFeedback.classList.remove("hidden");
  }

  function handleFileImport(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = decodeBuffer(reader.result, dom.encodingSelect.value);
        const lowerName = file.name.toLowerCase();
        let rawArr = [];

        if (lowerName.endsWith(".json") || text.trim().startsWith("{") || text.trim().startsWith("[")) {
          rawArr = extractJsonArray(JSON.parse(text));
        } else {
          const delim = detectDelimiter(text);
          rawArr = parseDelimitedText(text, delim);
        }

        const res = applyImportedObjects(rawArr, file.name, dom.appendModeCheckbox.checked);
        showImportFeedback(
          `불러오기 완료: 총 ${res.total}건 중 사무용가구 ${res.furnitureCount}건이 분류되었습니다.`,
          false
        );
      } catch (err) {
        showImportFeedback(`파일 처리 오류: ${err.message}`, true);
      }
    };
    reader.onerror = () => {
      showImportFeedback("파일을 읽는 중 브라우저 오류가 발생했습니다.", true);
    };
    reader.readAsArrayBuffer(file);
  }

  // =========================================================================
  // 10. CSV 내보내기 & 샘플 CSV 다운로드 & 로컬 스토리지
  // =========================================================================

  function csvEscape(val) {
    const s = String(val == null ? "" : val);
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function triggerDownload(filename, contentWithBom) {
    const blob = new Blob(["\uFEFF" + contentWithBom], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadSampleCsv() {
    const headers = window.SAMPLE_CSV_HEADER || [
      "발주번호", "발주건명", "품명", "규격", "수요기관", "지역",
      "조달방식", "진행상태", "발주일자", "수량", "단위", "발주금액", "물품분류번호", "비고"
    ];
    const sampleRows = (window.DEFAULT_PROCUREMENT_DATA || []).slice(0, 12).map((r) =>
      [
        r.id, r.title, r.itemName, r.spec, r.agency, r.region,
        r.method, r.status, r.orderDate, r.quantity, r.unit, r.amount, r.g2bCode, r.note
      ].map(csvEscape).join(",")
    );
    triggerDownload("공공조달_사무용가구_샘플.csv", [headers.join(","), ...sampleRows].join("\r\n"));
  }

  function exportRankedCsv() {
    const ranked = rankRecords(getFilteredRecords(false));
    const headers = [
      "순위", "가구분류", "발주번호", "발주건명", "품명", "규격",
      "수요기관", "지역", "발주일자", "수량", "단위", "발주금액",
      "조달방식", "진행상태", "종합순위점수", "비고"
    ];
    const rows = ranked.map((r) =>
      [
        r.rank, r.category, r.id, r.title, r.itemName, r.spec,
        r.agency, r.region, r.orderDate, r.quantity, r.unit, r.amount,
        r.method, r.status, r.compositeScore, r.note
      ].map(csvEscape).join(",")
    );
    const today = new Date().toISOString().slice(0, 10);
    triggerDownload(`사무용가구_발주순위_${today}.csv`, [headers.join(","), ...rows].join("\r\n"));
  }

  function saveCustomDatasetToStorage() {
    try {
      const payload = {
        sourceLabel: state.sourceLabel,
        records: state.rawRecords
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      // 용량 초과 시 무시 (메모리에서는 정상 동작)
    }
  }

  function restoreDefaultSampleData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // ignore
    }
    const base = window.DEFAULT_PROCUREMENT_DATA || [];
    state.rawRecords = base.map((r, i) => normalizeRecord(r, i));
    state.sourceLabel = "내장 샘플 데이터";
    state.isCustomSource = false;
    state.filters.furnitureOnly = true;
    dom.furnitureOnlyToggle.checked = true;
    resetFilters(false);
    populateDynamicSelects();
    renderAll();
  }

  // =========================================================================
  // 11. 나라장터 OpenAPI 직접 조회 (선택 기능)
  // =========================================================================

  function showApiFeedback(msg, isError) {
    dom.apiFeedback.textContent = msg;
    dom.apiFeedback.className = `import-feedback ${isError ? "error" : "success"}`;
    dom.apiFeedback.classList.remove("hidden");
  }

  async function fetchNaraJangteoApi() {
    const key = dom.apiKeyInput.value.trim();
    if (!key) {
      showApiFeedback("공공데이터포털 인증키를 입력해 주세요.", true);
      return;
    }

    const service = dom.apiServiceSelect.value;
    const startDt = (dom.apiStartDate.value || "").replace(/-/g, "");
    const endDt = (dom.apiEndDate.value || "").replace(/-/g, "");
    const rows = Math.min(999, Math.max(10, Number(dom.apiRowsInput.value) || 200));
    const encodedKey = key.includes("%") ? key : encodeURIComponent(key);

    let url = "";
    if (service === "orderPlan") {
      // 조달청 발주계획현황서비스 - 물품
      url = `https://apis.data.go.kr/1230000/ao/OrderPlanSttusService/getOrderPlanSttusListThng?serviceKey=${encodedKey}&numOfRows=${rows}&pageNo=1&type=json`;
      if (startDt && endDt) {
        url += `&inqryBgnDt=${startDt}0000&inqryEndDt=${endDt}2359`;
      }
    } else {
      // 조달청 입찰공고정보서비스 - 물품
      url = `https://apis.data.go.kr/1230000/ad/BidPublicInfoService/getBidPblancListInfoThng?serviceKey=${encodedKey}&numOfRows=${rows}&pageNo=1&type=json&inqryDiv=1`;
      if (startDt && endDt) {
        url += `&inqryBgnDt=${startDt}0000&inqryEndDt=${endDt}2359`;
      }
    }

    dom.fetchApiBtn.disabled = true;
    dom.fetchApiBtn.textContent = "조회 중...";

    try {
      const resp = await fetch(url);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} 응답 오류`);
      }
      const json = await resp.json();
      let items = extractJsonArray(json);

      const kwRaw = dom.apiKeywordInput.value.trim();
      if (kwRaw) {
        const keywords = kwRaw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
        items = items.filter((item) => {
          const text = JSON.stringify(item).toLowerCase();
          return keywords.some((kw) => text.includes(kw));
        });
      }

      if (!items.length) {
        showApiFeedback("API 응답은 성공했으나 입력한 기간/키워드에 해당하는 발주건이 0건입니다.", true);
        return;
      }

      const res = applyImportedObjects(items, "나라장터 OpenAPI", false);
      showApiFeedback(`API 조회 완료: ${res.total}건 반영 (사무용가구 ${res.furnitureCount}건 분류됨).`, false);
    } catch (err) {
      showApiFeedback(
        `조회 실패 (${err.message}). 로컬 file:// 환경에서는 CORS 정책으로 외부 API 호출이 차단될 수 있으므로, 공공데이터포털·나라장터에서 다운로드한 CSV/JSON 파일을 'CSV / JSON 불러오기'로 열어주세요.`,
        true
      );
    } finally {
      dom.fetchApiBtn.disabled = false;
      dom.fetchApiBtn.textContent = "API 조회 및 분석 적용";
    }
  }

  // =========================================================================
  // 12. 이벤트 바인딩 & 초기화
  // =========================================================================

  function resetFilters(shouldRender) {
    state.filters.search = "";
    state.filters.category = "all";
    state.filters.period = "all";
    state.filters.region = "all";
    state.filters.status = "all";
    state.page = 1;
    state.tableSort = { key: null, dir: "asc" };

    dom.searchInput.value = "";
    dom.periodSelect.value = "all";
    dom.customDatesGroup.classList.add("hidden");
    dom.regionSelect.value = "all";
    dom.statusSelect.value = "all";

    if (shouldRender) renderAll();
  }

  function bindEvents() {
    dom.searchInput.addEventListener("input", (e) => {
      state.filters.search = e.target.value;
      state.page = 1;
      renderAll();
    });

    dom.rankModeSelect.addEventListener("change", (e) => {
      state.rankMode = e.target.value;
      state.tableSort = { key: null, dir: "asc" };
      state.page = 1;
      renderAll();
    });

    dom.periodSelect.addEventListener("change", (e) => {
      state.filters.period = e.target.value;
      dom.customDatesGroup.classList.toggle("hidden", e.target.value !== "custom");
      state.filters.startDate = dom.startDateInput.value;
      state.filters.endDate = dom.endDateInput.value;
      state.page = 1;
      renderAll();
    });

    dom.startDateInput.addEventListener("change", (e) => {
      state.filters.startDate = e.target.value;
      state.page = 1;
      renderAll();
    });

    dom.endDateInput.addEventListener("change", (e) => {
      state.filters.endDate = e.target.value;
      state.page = 1;
      renderAll();
    });

    dom.regionSelect.addEventListener("change", (e) => {
      state.filters.region = e.target.value;
      state.page = 1;
      renderAll();
    });

    dom.statusSelect.addEventListener("change", (e) => {
      state.filters.status = e.target.value;
      state.page = 1;
      renderAll();
    });

    dom.furnitureOnlyToggle.addEventListener("change", (e) => {
      state.filters.furnitureOnly = e.target.checked;
      if (e.target.checked && state.filters.category === NON_FURNITURE_CATEGORY.name) {
        state.filters.category = "all";
      }
      state.page = 1;
      renderAll();
    });

    dom.categoryChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.filters.category = btn.getAttribute("data-cat");
      state.page = 1;
      renderAll();
    });

    dom.resetFiltersBtn.addEventListener("click", () => resetFilters(true));
    dom.restoreSampleBtn.addEventListener("click", restoreDefaultSampleData);

    // 차트 메트릭 토글
    dom.topRankMetricToggle.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-metric]");
      if (!btn) return;
      dom.topRankMetricToggle.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.topRankMetric = btn.getAttribute("data-metric");
      renderAll();
    });

    dom.categoryMetricToggle.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-metric]");
      if (!btn) return;
      dom.categoryMetricToggle.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.categoryMetric = btn.getAttribute("data-metric");
      renderAll();
    });

    // 탭 전환
    dom.viewTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tab]");
      if (!btn) return;
      state.activeTab = btn.getAttribute("data-tab");
      state.page = 1;
      renderAll();
    });

    dom.pageSizeSelect.addEventListener("change", (e) => {
      state.pageSize = e.target.value;
      state.page = 1;
      renderAll();
    });

    // 상단 액션 버튼
    dom.openImportBtn.addEventListener("click", () => {
      dom.importFeedback.classList.add("hidden");
      openModal("importModal");
    });

    dom.openApiBtn.addEventListener("click", () => {
      dom.apiFeedback.classList.add("hidden");
      if (!dom.apiEndDate.value) {
        const now = new Date();
        const ago = new Date(now.getTime() - 30 * 86400000);
        dom.apiEndDate.value = now.toISOString().slice(0, 10);
        dom.apiStartDate.value = ago.toISOString().slice(0, 10);
      }
      openModal("apiModal");
    });

    dom.downloadSampleBtn.addEventListener("click", downloadSampleCsv);
    dom.exportCsvBtn.addEventListener("click", exportRankedCsv);
    dom.fetchApiBtn.addEventListener("click", fetchNaraJangteoApi);

    // 모달 닫기
    document.querySelectorAll("[data-close]").forEach((el) => {
      el.addEventListener("click", () => closeModal(el.getAttribute("data-close")));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal("detailModal");
        closeModal("importModal");
        closeModal("apiModal");
      }
    });

    // 파일 업로드 (모달 + 전체창 드래그앤드롭)
    dom.browseFileBtn.addEventListener("click", () => dom.fileInput.click());
    dom.fileInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleFileImport(e.target.files[0]);
        e.target.value = "";
      }
    });

    dom.modalDropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dom.modalDropZone.classList.add("drag-over");
    });
    dom.modalDropZone.addEventListener("dragleave", () => {
      dom.modalDropZone.classList.remove("drag-over");
    });
    dom.modalDropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      dom.modalDropZone.classList.remove("drag-over");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFileImport(e.dataTransfer.files[0]);
      }
    });

    dom.parsePasteBtn.addEventListener("click", () => {
      try {
        const text = dom.pasteTextarea.value.trim();
        if (!text) throw new Error("붙여넣은 텍스트가 비어 있습니다.");
        let rawArr = [];
        if (text.startsWith("{") || text.startsWith("[")) {
          rawArr = extractJsonArray(JSON.parse(text));
        } else {
          rawArr = parseDelimitedText(text, detectDelimiter(text));
        }
        const res = applyImportedObjects(rawArr, "직접 붙여넣기", dom.appendModeCheckbox.checked);
        showImportFeedback(
          `텍스트 분석 완료: 총 ${res.total}건 중 사무용가구 ${res.furnitureCount}건 반영되었습니다.`,
          false
        );
      } catch (err) {
        showImportFeedback(`텍스트 파싱 오류: ${err.message}`, true);
      }
    });

    // 전체 화면 파일 드래그 앤 드롭
    let dragDepth = 0;
    window.addEventListener("dragenter", (e) => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files")) {
        dragDepth++;
        dom.dropOverlay.classList.remove("hidden");
      }
    });
    window.addEventListener("dragleave", () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) dom.dropOverlay.classList.add("hidden");
    });
    window.addEventListener("dragover", (e) => e.preventDefault());
    window.addEventListener("drop", (e) => {
      e.preventDefault();
      dragDepth = 0;
      dom.dropOverlay.classList.add("hidden");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        openModal("importModal");
        handleFileImport(e.dataTransfer.files[0]);
      }
    });
  }

  function init() {
    cacheDom();

    // 저장된 사용자 업로드 데이터가 있으면 복원, 없으면 내장 샘플 로드
    let loadedCustom = false;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.records) && parsed.records.length > 0) {
          state.rawRecords = parsed.records.map((r, i) => normalizeRecord(r, i));
          state.sourceLabel = parsed.sourceLabel || "저장된 사용자 데이터";
          state.isCustomSource = true;
          loadedCustom = true;
        }
      }
    } catch (e) {
      // ignore
    }

    if (!loadedCustom) {
      const base = window.DEFAULT_PROCUREMENT_DATA || [];
      state.rawRecords = base.map((r, i) => normalizeRecord(r, i));
      state.sourceLabel = "내장 샘플 데이터";
      state.isCustomSource = false;
    }

    populateDynamicSelects();
    bindEvents();
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
