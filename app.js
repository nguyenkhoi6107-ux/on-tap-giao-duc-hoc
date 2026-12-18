"use strict";
/* Ôn tập Giáo dục học. Dữ liệu và định dạng bộ đề giữ nguyên như bản gốc (xem README.md). */

const app = document.getElementById("app");
const S = { deCuong: [], bo: {}, thuTu: [], quiz: null, sc: null, obs: [], dongHo: 0 };
const KEY = id => "otgdh.lichsu." + id;
const KEY_DO = "otgdh.danglam";
const DE = "__de__";          /* id của đề kiểm tra tổng hợp (câu lấy từ nhiều bộ) */
/* Cơ cấu đề tổng hợp: số câu mỗi phần (50 câu = 20% · 24% · 24% · 16% · 16%). Đổi cơ cấu thì sửa ở đây. */
const CO_CAU_DE = { P1: 10, P2: 12, P3: 12, P4: 8, P5: 8 };
const SO_CAU_DE = Object.values(CO_CAU_DE).reduce((a, b) => a + b, 0);
const CH = "__ch__";          /* tiền tố id của lượt ôn tập chương: __ch__P1 … */
const laChuong = id => typeof id === "string" && id.startsWith(CH);
const phanCuaId = id => id.slice(CH.length);
const nhieuBo = id => id === DE || laChuong(id);   /* câu lấy từ nhiều bộ, mỗi câu mang q.bo */
const hashCua = id => id === DE ? "#de" : laChuong(id) ? "#chuong=" + encodeURIComponent(phanCuaId(id)) : "#bo=" + encodeURIComponent(id);
const tenPhanMa = ma => { const m = S.deCuong.find(x => x.ma === ma); return m ? m.ten : ma; };
const soPhanMa = ma => ((tenPhanMa(ma).match(/^Phần\s+(\d+)/) || [])[1] || ma.replace(/^P/, ""));
const tenCua = id => id === DE ? "Đề kiểm tra tổng hợp" : laChuong(id) ? "Ôn tập chương " + soPhanMa(phanCuaId(id)) : S.bo[id].ten;
const CHU = ["A", "B", "C", "D", "E", "F"];
const giam = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------------------------------------------------------- tác giả ---- */
const TAC_GIA = { ten: "heniKEN", lop: "51ToanC", lienHe: "https://www.facebook.com/share/1Ds1UynKu1/" };
/* Con dấu "hK": dấu triện nhỏ dùng ở đầu trang, trang tên sách và lời cuối. */
const an = (cls = "") => el("span", { class: "an " + cls, "aria-hidden": "true" }, el("i", {}, "h"), "K");

/* ---------------------------------------------------------- tiện ích ---- */
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "on") for (const [ev, f] of Object.entries(v)) e.addEventListener(ev, f);
    else if (k === "class") e.className = v;
    else if (k === "style" && typeof v === "object") for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}
function svg(d) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", "18"); s.setAttribute("height", "18"); s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "1.8");
  p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
  s.append(p); return s;
}
const tron = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const tenMuc = ma => (S.deCuong.find(m => m.ma === ma) || { ten: "" }).ten;
const mucCuaBo = bo => [...new Set(bo.cau.map(c => c.muc))];
const diem10 = (d, n) => (n ? d / n * 10 : 0).toFixed(1).replace(".", ",");
const doc = (k, md) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? md : v; } catch { return md; } };
const ghi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const lichSu = id => { const a = doc(KEY(id), []); return Array.isArray(a) ? a : []; };
const luuLichSu = (id, r) => { const a = lichSu(id); a.push(r); ghi(KEY(id), a.slice(-30)); };
const ngayGio = t => new Date(t).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
const cuonMuot = () => giam.matches ? "auto" : "smooth";

/* Gỡ những gì trang chủ đã gắn (engine cuộn, observer, folio). */
function donTrangChu() {
  if (S.sc) { try { S.sc.destroy(); } catch {} S.sc = null; }
  S.obs.forEach(o => o.disconnect()); S.obs = [];
  const f = document.getElementById("folio"); f.hidden = true; f.classList.remove("hien");
  document.body.classList.remove("trang-chu");
}
/* Vẽ một màn. moi = true khi đổi màn (cuộn lên đầu); false khi chỉ cập nhật (giữ vị trí). */
function show(nodes, moi = true) {
  const k = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
  donTrangChu();
  app.replaceChildren(...[].concat(nodes));
  if (moi) window.scrollTo(0, 0);
  if (k) { const t = app.querySelector('[data-k="' + k + '"]'); if (t) t.focus({ preventScroll: true }); }
}

/* --------------------------------------------------------- giao diện ---- */
const nutGD = document.getElementById("doi-giao-dien");
function capNhatNutGD() {
  const toi = document.documentElement.getAttribute("data-giaodien") === "toi";
  nutGD.setAttribute("aria-pressed", toi ? "true" : "false");
  nutGD.querySelector(".sr-only").textContent = toi ? "Đang ở chế độ tối. Bấm để chuyển sang sáng" : "Chuyển sang chế độ tối";
  nutGD.title = toi ? "Chế độ sáng" : "Chế độ tối";
}
nutGD.addEventListener("click", () => {
  const toi = document.documentElement.getAttribute("data-giaodien") !== "toi";
  document.documentElement.setAttribute("data-giaodien", toi ? "toi" : "sang");
  try { localStorage.setItem("otgdh.giaodien", toi ? "toi" : "sang"); } catch {}
  capNhatNutGD();
});
capNhatNutGD();

/* ------------------------------------------------------------ dữ liệu ---- */
async function taiDuLieu() {
  const j = async u => { const r = await fetch(u, { cache: "no-cache" }); if (!r.ok) throw new Error(u); return r.json(); };
  S.deCuong = await j("data/de-cuong.json");
  const ids = await j("data/bo-de/index.json");
  const ds = await Promise.all(ids.map(id => j("data/bo-de/" + id + ".json")));
  ds.forEach(b => { S.bo[b.id] = b; });
  S.thuTu = ds.map(b => b.id);
  S.phanCua = {}; let p = null;
  for (const m of S.deCuong) { if (m.cap === 0) p = m.ma; S.phanCua[m.ma] = p; }
  const soCau = ds.reduce((s, b) => s + b.cau.length, 0);
  S.tongCau = soCau;
  document.getElementById("tong").textContent = ds.length + " bộ đề · " + soCau + " câu";
}

/* Trạng thái mới nhất của từng câu trên máy này: true (đúng), false (sai), hoặc chưa có.
   Bản ghi mới lưu danh sách câu đã làm (cau); bản ghi cũ không có thì coi là làm cả bộ. */
function trangThaiCau(id) {
  const bo = S.bo[id], kq = {};
  for (const r of lichSu(id)) {
    const cau = Array.isArray(r.cau) ? r.cau : (r.tong === bo.cau.length ? bo.cau.map((_, i) => i) : null);
    if (!cau) { (r.sai || []).forEach(i => { kq[i] = false; }); continue; }
    const sai = new Set(r.sai || []);
    cau.forEach(i => { kq[i] = !sai.has(i); });
  }
  return kq;
}

/* Bài làm dở: lưu chỉ số câu và thứ tự phương án, đọc lại theo dữ liệu hiện có. */
const khoaDo = id => laChuong(id) ? KEY_DO + "." + id : KEY_DO;
function luuDangDo() {
  const Z = S.quiz; if (!Z) return;
  ghi(khoaDo(Z.id), { id: Z.id, cheDo: Z.cheDo, k: Z.k, ms: thoiGian(Z), t: Date.now(),
    ds: Z.ds.map(x => ({ i: x.q.i, b: x.q.bo, o: x.pa.map(p => p.j), c: x.chon })) });
}
function docDangDo(id) {
  const d = doc(khoaDo(id), null);
  if (!d || (!nhieuBo(d.id) && !S.bo[d.id]) || !Array.isArray(d.ds) || !d.ds.length) return null;
  for (const x of d.ds) {
    const bo = S.bo[x.b || d.id], q = bo && bo.cau[x.i];
    if (!q || !Array.isArray(x.o) || x.o.length !== q.pa.length || x.o.some(j => q.pa[j] == null)) return null;
  }
  return d;
}
const boDangDo = id => { try { localStorage.removeItem(khoaDo(id)); } catch {} };

/* Bốc đề tổng hợp: gom mọi câu theo phần, trộn từng phần rồi rút đúng số câu ghi trong CO_CAU_DE.
   Phần nào thiếu câu trong kho thì rút ngẫu nhiên câu còn lại của các phần khác để bù cho đủ. */
function nganCauTheoPhan() {
  const nhom = new Map();
  for (const id of S.thuTu) S.bo[id].cau.forEach((q, i) => {
    const p = S.phanCua[q.muc] || "?";
    if (!nhom.has(p)) nhom.set(p, []);
    nhom.get(p).push({ ...q, i, bo: id });
  });
  return nhom;
}
function bocDe() {
  const de = [], du = [];
  for (const [p, cau] of nganCauTheoPhan()) {
    const a = tron(cau), n = CO_CAU_DE[p] || 0;
    de.push(...a.slice(0, n)); du.push(...a.slice(n));
  }
  return de.concat(tron(du).slice(0, SO_CAU_DE - de.length));
}
function taoDe() {
  const de = bocDe();
  if (!de.length) return;
  if (location.hash !== "#de") history.pushState(null, "", "#de");
  batDau(DE, de, "kiemtra");
}
/* Câu sai của một lần làm, đọc lại theo dữ liệu hiện có. */
function cauSai(id, r) {
  if (nhieuBo(id)) return (r.sai || []).filter(x => x && S.bo[x.b] && S.bo[x.b].cau[x.i]).map(x => ({ ...S.bo[x.b].cau[x.i], i: x.i, bo: x.b }));
  const b = S.bo[id]; return (r.sai || []).filter(i => b.cau[i]).map(i => ({ ...b.cau[i], i }));
}

/* Thanh số câu đã làm: xanh = đúng, đỏ = sai, phần còn lại = chưa làm.
   lon = true: bản lớn có số liệu; false: bản mảnh trong tiêu đề phần. */
function thanhDaLam(dung, sai, tong, lon) {
  const lam = dung + sai, pt = n => tong ? (n / tong * 100).toFixed(2) + "%" : "0%";
  const nhan = "Đã làm " + lam + "/" + tong + " câu: " + dung + " đúng, " + sai + " sai";
  const thanh = el("div", { class: "dl__thanh", role: "img", "aria-label": nhan },
    el("i", { class: "dl__dung", style: { "--w": pt(dung) } }),
    el("i", { class: "dl__sai", style: { "--w": pt(sai) } }));
  if (!lon) return el("div", { class: "dl dl--manh", title: nhan }, thanh);
  return el("div", { class: "dl dl--lon" },
    el("div", { class: "dl__dau" },
      el("span", { class: "dl__so" }, el("b", {}, String(lam)), "/" + tong, el("small", {}, " câu đã làm")),
      el("span", { class: "dl__pt" }, tong ? Math.round(lam / tong * 100) + "%" : "")),
    thanh,
    el("div", { class: "dl__chu", "aria-hidden": "true" },
      el("span", {}, el("i", { class: "cham dung" }), el("b", {}, String(dung)), " đúng"),
      el("span", {}, el("i", { class: "cham sai" }), el("b", {}, String(sai)), " sai"),
      el("span", {}, el("i", { class: "cham chua" }), el("b", {}, String(Math.max(0, tong - lam))), " chưa làm")));
}

/* ========================================================== TRANG CHỦ == */
function trangChu() {
  const boTheoMuc = {};
  for (const id of S.thuTu) for (const ma of mucCuaBo(S.bo[id])) (boTheoMuc[ma] = boTheoMuc[ma] || []).push(S.bo[id]);
  const tt = {}; for (const id of S.thuTu) tt[id] = trangThaiCau(id);

  // thống kê một mục: số câu của mục, số câu đúng ở lần gần nhất
  const thongKe = ma => {
    let tong = 0, dung = 0, lam = 0;
    for (const b of boTheoMuc[ma] || []) b.cau.forEach((q, i) => {
      if (q.muc !== ma) return; tong++;
      if (tt[b.id][i] !== undefined) { lam++; if (tt[b.id][i]) dung++; }
    });
    return { tong, dung, lam };
  };

  const phan = []; let cur = null;
  for (const m of S.deCuong) { if (m.cap === 0) { cur = { m, con: [] }; phan.push(cur); } else if (cur) cur.con.push(m); }

  /* --- trang tên sách --- */
  const coLam = S.thuTu.some(id => lichSu(id).length) || !!docDangDo();
  const hero = el("section", { class: "hero", "data-sc-act": "flow", "aria-labelledby": "tieu-de" },
    el("div", { class: "hero__stack" },
      el("div", { class: "sheet-wrap", "data-sc-parallax": "1.6", "aria-hidden": "true" }, el("div", { class: "sheet sheet--3" })),
      el("div", { class: "sheet-wrap", "data-sc-parallax": "0.8", "aria-hidden": "true" }, el("div", { class: "sheet sheet--2" })),
      el("div", { class: "page" },
        el("div", {},
          el("div", { class: "page__ke" }, "Học phần · ôn tập trắc nghiệm"),
          el("h1", { id: "tieu-de" }, "Ôn tập ", el("em", {}, "Giáo dục học")),
          el("p", { class: "page__sub" }, "Trắc nghiệm theo đề cương, có giải thích từng câu."),
          el("p", { class: "page__tacgia" }, an(), el("span", {}, "Biên soạn ", el("span", { class: "ten-an" }, TAC_GIA.ten), " · ", TAC_GIA.lop))),
        el("div", { class: "page__foot" },
          el("span", { class: "page__meta" }, S.thuTu.length + " bộ đề · " + S.tongCau + " câu · " + phan.length + " phần đề cương"),
          el("button", { class: "btn pri", type: "button", on: { click: () => {
            const t = document.getElementById("on-tiep"); t.scrollIntoView({ behavior: cuonMuot(), block: "start" });
            const b = t.querySelector(".btn"); if (b) b.focus({ preventScroll: true }); } } }, coLam ? "Ôn tiếp" : "Bắt đầu ôn"))),
      el("div", { class: "ribbon", "data-sc-parallax": "-2.4", "aria-hidden": "true" }, el("i"))),
    el("aside", { class: "hero__aside" },
      el("p", {}, el("b", {}, "Luyện tập: "), "chọn xong mỗi câu là thấy ngay đáp án và giải thích."),
      el("p", {}, el("b", {}, "Kiểm tra: "), "làm hết rồi nộp, sau đó chấm điểm và xem lại đáp án."),
      el("p", {}, "Thứ tự câu và phương án được trộn mỗi lần làm. Kết quả được lưu trên máy của bạn.")));

  /* --- ôn tiếp --- */
  const dd = docDangDo();
  let ganNhat = null;
  for (const id of [...S.thuTu, DE]) for (const r of lichSu(id)) if (!r.de && (!ganNhat || r.t > ganNhat.r.t)) ganNhat = { id, r };
  const otNoi = [];
  if (dd) {
    const daLam = dd.ds.filter(x => x.c !== null).length;
    otNoi.push(el("p", { class: "on-tiep__dong" }, "Bạn đang làm dở ", el("b", {}, tenCua(dd.id)), ": ",
      dd.cheDo === "kiemtra" ? "Kiểm tra" : "Luyện tập", ", đã chọn " + daLam + "/" + dd.ds.length + " câu."),
      el("p", { class: "on-tiep__phu" }, "Lưu lúc " + ngayGio(dd.t) + (dd.cheDo === "kiemtra" ? " · đã làm " + mmss(dd.ms) : "")),
      el("div", { class: "btns" },
        el("button", { class: "btn pri", type: "button", on: { click: () => tiepTuc(dd) } }, "Làm tiếp bài đang dở"),
        el("a", { class: "btn ghost", href: hashCua(dd.id) }, dd.id === DE ? "Mở trang đề" : "Mở bộ đề")));
  } else if (ganNhat) {
    const r = ganNhat.r, sai = cauSai(ganNhat.id, r);
    otNoi.push(el("p", { class: "on-tiep__dong" }, "Lần gần nhất bạn làm ", el("b", {}, tenCua(ganNhat.id)), " và được ",
      el("b", {}, diem10(r.dung, r.tong) + " điểm"), " (đúng " + r.dung + "/" + r.tong + " câu)."),
      el("p", { class: "on-tiep__phu" }, (r.cheDo === "kiemtra" ? "Kiểm tra" : "Luyện tập") + " · " + ngayGio(r.t)),
      el("div", { class: "btns" },
        sai.length ? el("button", { class: "btn warn", type: "button", on: { click: () => {
          if (location.hash !== hashCua(ganNhat.id)) history.pushState(null, "", hashCua(ganNhat.id));
          batDau(ganNhat.id, sai, "luyen"); } } }, "Làm lại " + sai.length + " câu sai") : null,
        el("a", { class: sai.length ? "btn" : "btn pri", href: hashCua(ganNhat.id) }, ganNhat.id === DE ? "Mở trang đề" : "Mở bộ đề")));
  } else {
    const id = S.thuTu[S.thuTu.length - 1], b = id && S.bo[id];
    otNoi.push(el("p", { class: "on-tiep__dong" }, "Máy này chưa có lần làm nào. Bắt đầu với bộ đề mới nhất, hoặc chọn theo mục lục bên dưới."),
      b ? el("div", { class: "btns" }, el("a", { class: "btn pri", href: "#bo=" + encodeURIComponent(id) }, b.ten + " · " + b.cau.length + " câu")) : null);
  }
  let khoDung = 0, khoSai = 0;
  for (const id of S.thuTu) for (const v of Object.values(tt[id])) v ? khoDung++ : khoSai++;
  const onTiep = el("section", { class: "on-tiep", id: "on-tiep", "aria-labelledby": "ot-h" },
    el("div", { class: "on-tiep__inner" }, el("h2", { id: "ot-h" }, "Ôn tiếp"),
      thanhDaLam(khoDung, khoSai, S.tongCau, true), otNoi));

  /* --- tạo đề kiểm tra --- */
  const soDe = Math.min(SO_CAU_DE, S.tongCau);
  const deKT = el("section", { class: "tao-de", id: "tao-de", "aria-labelledby": "td-h" },
    el("div", { class: "tao-de__inner" },
      el("div", { class: "tao-de__chu" },
        el("div", { class: "page__ke" }, "Thi thử"),
        el("h2", { id: "td-h" }, "Đề kiểm tra tổng hợp"),
        el("p", {}, soDe + " câu bốc ngẫu nhiên theo cơ cấu của cả 5 phần, làm như đề chính thức: có đồng hồ, làm hết rồi nộp mới chấm. Mỗi lần bấm là một đề mới."),
        S.tongCau < SO_CAU_DE ? el("p", { class: "tao-de__luu" }, "Kho hiện mới có " + S.tongCau + " câu nên đề tạm gồm " + S.tongCau + " câu; khi thêm bộ đề, đề sẽ tự lên đủ " + SO_CAU_DE + " câu.") : null),
      el("div", { class: "btns" },
        el("button", { class: "btn pri", type: "button", on: { click: taoDe } }, "Tạo đề " + soDe + " câu"),
        el("a", { class: "btn ghost", href: "#de" }, "Lịch sử đề"))));

  /* --- mục lục --- */
  const mucLucDau = el("div", { class: "muc-luc__dau" },
    el("h2", { id: "ml-h" }, "Mục lục ôn tập"),
    el("p", {}, "Bấm vào một bộ đề để luyện tập hoặc làm bài kiểm tra. Đường chấm của mỗi mục được tô theo số câu bạn đã làm đúng ở lần gần nhất."),
    el("div", { class: "chu-giai", "aria-hidden": "true" },
      el("span", {}, el("i", { class: "mau dung" }), "đã đúng"),
      el("span", {}, el("i", { class: "mau trong" }), "chưa đúng hoặc chưa làm"),
      el("span", {}, el("span", { class: "tag tt" }, "Trọng tâm"))));

  const chuongs = phan.map(({ m, con }, idx) => {
    const boIds = new Set(con.flatMap(c => (boTheoMuc[c.ma] || []).map(b => b.id)));
    let tong = 0, dung = 0;
    con.forEach(c => { const s = thongKe(c.ma); tong += s.tong; dung += s.dung; });
    const soPhan = (m.ten.match(/^Phần\s+(\d+)/) || [])[1] || String(idx + 1);
    const tenPhan = m.ten.replace(/^Phần\s+\d+\.\s*/, "");
    let lamPhan = 0; con.forEach(c => { lamPhan += thongKe(c.ma).lam; });
    const tom = boIds.size + " bộ đề" + (tong ? (lamPhan ? " · đã làm " + lamPhan + "/" + tong + " câu: " + dung + " đúng, " + (lamPhan - dung) + " sai" : " · " + tong + " câu, chưa làm") : "");
    const det = el("details", { class: "phan" },
      el("summary", {},
        el("h3", {}, tenPhan, m.trongTam ? [" ", el("span", { class: "tag tt" }, "Trọng tâm")] : null),
        el("span", { class: "phan__mo", "aria-hidden": "true" }, svg("M6 9l6 6 6-6")),
        el("span", { class: "phan__tom" }, tom),
        tong ? thanhDaLam(dung, lamPhan - dung, tong, false) : null),
      con.map((c, ci) => {
        const bos = boTheoMuc[c.ma] || [], s = thongKe(c.ma);
        const coCon = con[ci + 1] && con[ci + 1].cap > c.cap;
        let st, cls = "muc__st", t = 0;
        if (!s.tong && coCon) st = null;
        else if (!s.tong) st = "chưa có đề";
        else if (!s.lam) st = "chưa làm · " + s.tong + " câu";
        else { st = "đúng " + s.dung + "/" + s.tong; t = s.dung / s.tong; cls += s.dung === s.tong ? " xong" : " co"; }
        return el("div", { class: "muc cap" + c.cap + (c.trongTam ? "" : " nhat"), style: { "--t": t.toFixed(3) } },
          el("div", { class: "muc__dong" },
            el("span", { class: "muc__ma" }, c.ma),
            el("span", { class: "muc__ten" }, c.ten, c.trongTam ? [" ", el("span", { class: "tag tt" }, "Trọng tâm")] : null),
            st ? el("span", { class: "leader", "aria-hidden": "true" }) : null,
            st ? el("span", { class: cls }, st) : null),
          bos.length ? el("div", { class: "muc__bo" }, bos.map(b => {
            const n = b.cau.filter(q => q.muc === c.ma).length;
            return el("a", { class: "bo-link", href: "#bo=" + encodeURIComponent(b.id) + "&muc=" + encodeURIComponent(c.ma) },
              el("span", {}, b.ten), el("span", {}, n + " câu"));
          })) : null);
      }),
      tong ? khoiOnChuong(m.ma, true) : null);
    return el("section", { class: "chuong", "data-so": soPhan, "data-ten": tenPhan, "aria-label": m.ten },
      el("div", { class: "chuong__in" },
        el("div", { class: "chuong__so", "aria-hidden": "true" }, el("small", {}, "Phần"), soPhan),
        det));
  });

  /* --- lời cuối sách --- */
  let tongDung = 0, soLan = 0;
  for (const id of S.thuTu) { soLan += lichSu(id).filter(r => !r.de).length; tongDung += Object.values(tt[id]).filter(Boolean).length; }
  soLan += lichSu(DE).length;
  const so = (n, nhan) => el("div", {}, el("b", n > 0 ? { "data-sc-count": "0 " + n } : {}, String(n)), el("span", {}, nhan));
  const colophon = el("footer", { class: "colophon", "aria-label": "Lời cuối" },
    el("div", { class: "colophon__in" },
      el("div", { class: "colophon__so" },
        so(S.tongCau, "câu trong kho"), so(tongDung, "câu bạn đã làm đúng"), so(soLan, "lần làm trên máy này")),
      el("p", { class: "loi-moi" }, "Còn " + Math.max(0, S.tongCau - tongDung) + " câu chưa chắc. ",
        el("a", { class: "txt-link", href: "#on-tiep", on: { click: e => { e.preventDefault();
          document.getElementById("on-tiep").scrollIntoView({ behavior: cuonMuot() }); } } }, coLam ? "Ôn tiếp" : "Bắt đầu ôn"), " khi bạn sẵn sàng."),
      el("p", {}, "Trang tĩnh, ai có link cũng làm được, không cần đăng nhập. Lịch sử điểm, danh sách câu sai và bài đang làm dở chỉ lưu trên trình duyệt của máy này."),
      el("p", {}, "Phím tắt khi làm bài trên máy tính: 1 đến 4 hoặc A đến D để chọn, Enter hoặc mũi tên phải để sang câu, mũi tên trái để quay lại câu trước."),
      el("div", { class: "an-ban" }, an("an--lon"),
        el("div", {},
          el("p", { class: "an-ban__ten" }, "Ấn bản của ", el("span", { class: "ten-an" }, TAC_GIA.ten), " · ", TAC_GIA.lop),
          el("p", {}, "Biên soạn đề, giải thích và thiết kế trang. Góp ý hay báo câu sai: ",
            el("a", { class: "txt-link", href: TAC_GIA.lienHe, target: "_blank", rel: "noopener noreferrer" }, "nhắn qua Facebook"), ".")))));

  show([hero, onTiep, deKT, el("section", { class: "muc-luc", "aria-labelledby": "ml-h" }, mucLucDau, chuongs), colophon]);
  document.body.classList.add("trang-chu");
  ganHieuUng();
}

function ganHieuUng() {
  if (window.ScrollCraft) { try { S.sc = ScrollCraft.mount(app); } catch (e) { console.warn(e); } }
  const motLan = (sel, cls, opt) => {
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add(cls); o.unobserve(e.target); } }), opt);
    app.querySelectorAll(sel).forEach(x => o.observe(x)); S.obs.push(o);
  };
  motLan(".on-tiep__inner", "hien", { rootMargin: "0px 0px -15% 0px" });
  motLan(".chuong__so", "hien", { rootMargin: "0px 0px -10% 0px" });
  motLan(".muc", "inked", { rootMargin: "0px 0px -12% 0px" });
  // folio: số và tên phần đang đọc
  const folio = document.getElementById("folio"); folio.hidden = false;
  const vis = new Map();
  const o = new IntersectionObserver(es => {
    es.forEach(e => vis.set(e.target, e.isIntersecting));
    const dang = [...app.querySelectorAll(".chuong")].find(c => vis.get(c));
    if (dang) { folio.querySelector(".folio__so").textContent = dang.dataset.so; folio.querySelector(".folio__ten").textContent = dang.dataset.ten; }
    folio.classList.toggle("hien", !!dang);
  }, { rootMargin: "-45% 0px -45% 0px" });
  app.querySelectorAll(".chuong").forEach(c => o.observe(c)); S.obs.push(o);
}

/* ======================================================== TRANG BỘ ĐỀ == */
function trangBo(id, muc) {
  const bo = S.bo[id];
  if (!bo) return trangChu();
  const mucs = mucCuaBo(bo);
  let pham = muc && mucs.length > 1 && mucs.includes(muc) ? muc : "";
  const ls = lichSu(id);
  const cuoi = ls[ls.length - 1];
  const dd = docDangDo();

  const scope = mucs.length > 1 ? el("fieldset", { class: "pham-vi" }, el("legend", {}, "Phạm vi làm bài"),
    el("label", { class: "chon-pv" }, el("input", { type: "radio", name: "pv", value: "", checked: pham === "", on: { change: () => pham = "" } }),
      el("span", {}, "Cả bộ (" + bo.cau.length + " câu)")),
    mucs.map(ma => el("label", { class: "chon-pv" },
      el("input", { type: "radio", name: "pv", value: ma, checked: pham === ma, on: { change: () => pham = ma } }),
      el("span", {}, "Chỉ mục " + ma + " " + tenMuc(ma) + " (" + bo.cau.filter(q => q.muc === ma).length + " câu)")))) : null;

  const chon = () => bo.cau.map((q, i) => ({ ...q, i })).filter(q => !pham || q.muc === pham);
  const saiCuoi = cuoi ? (cuoi.sai || []).filter(i => bo.cau[i]) : [];
  const btns = el("div", { class: "btns" },
    el("button", { class: "btn pri", type: "button", on: { click: () => batDau(id, chon(), "luyen") } }, "Luyện tập"),
    el("button", { class: "btn pri", type: "button", on: { click: () => batDau(id, chon(), "kiemtra") } }, "Kiểm tra"),
    saiCuoi.length ? el("button", { class: "btn warn", type: "button", on: { click: () =>
      batDau(id, saiCuoi.map(i => ({ ...bo.cau[i], i })), "luyen") } }, "Làm lại " + saiCuoi.length + " câu sai") : null);

  const dangDo = dd && dd.id === id ? el("div", { class: "dang-do" },
    el("p", {}, "Bài đang làm dở: " + (dd.cheDo === "kiemtra" ? "Kiểm tra" : "Luyện tập") + ", đã chọn " +
      dd.ds.filter(x => x.c !== null).length + "/" + dd.ds.length + " câu."),
    el("div", { class: "btns" },
      el("button", { class: "btn pri", type: "button", on: { click: () => tiepTuc(dd) } }, "Làm tiếp"),
      el("button", { class: "btn ghost", type: "button", on: { click: () => { boDangDo(); trangBo(id, muc); } } }, "Bỏ bài này"))) : null;

  const coGio = ls.some(r => r.ms);
  const lsCard = el("div", { class: "to-giay" }, el("h2", { style: { "font-size": "var(--sc-t-lg)" } }, "Lịch sử làm bài trên máy này"),
    ls.length ? el("table", { class: "ls" },
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Lúc"), el("th", { scope: "col" }, "Chế độ"),
        el("th", { scope: "col", class: "so" }, "Đúng"), el("th", { scope: "col", class: "so" }, "Điểm"), coGio ? el("th", { scope: "col", class: "so" }, "Thời gian") : null)),
      el("tbody", {}, ls.slice(-8).reverse().map(r => el("tr", {},
        el("td", {}, ngayGio(r.t)),
        el("td", {}, r.nguon === "chuong" ? "Trong ôn chương" : r.de ? "Trong đề tổng hợp" : r.cheDo === "kiemtra" ? "Kiểm tra" : "Luyện tập"),
        el("td", { class: "so" }, r.dung + "/" + r.tong),
        el("td", { class: "so" }, diem10(r.dung, r.tong)),
        coGio ? el("td", { class: "so" }, r.ms ? mmss(r.ms) : "") : null))))
      : el("p", { class: "empty" }, "Chưa có lần làm nào."));

  show(el("div", { class: "khung" },
    el("a", { class: "back", href: "#" }, "← Trang chủ"),
    el("div", { class: "to-giay" }, el("h1", { class: "bo__ten" }, bo.ten),
      el("p", { class: "sub" }, bo.cau.length + " câu · tạo ngày " + bo.ngay),
      el("p", { class: "sub" }, "Mục: " + mucs.map(ma => ma + " " + tenMuc(ma)).join("; ")),
      el("p", { class: "huong-dan" }, "Luyện tập: chọn xong là thấy đáp án và giải thích ngay. Kiểm tra: làm hết rồi nộp mới chấm điểm, có đồng hồ tính giờ. Thứ tự câu và phương án được trộn mỗi lần làm."),
      dangDo, scope, btns),
    lsCard));
}

/* ========================================================= ÔN TẬP CHƯƠNG == */
/* Mọi câu của một phần, theo thứ tự mục trong đề cương; câu trong từng mục được trộn. */
function cauChuong(ma, chiSai) {
  const thuTuMuc = new Map(S.deCuong.map((m, k) => [m.ma, k]));
  const nhom = new Map();
  for (const id of S.thuTu) {
    const tt = chiSai ? trangThaiCau(id) : null;
    S.bo[id].cau.forEach((q, i) => {
      if (S.phanCua[q.muc] !== ma || (chiSai && tt[i] !== false)) return;
      if (!nhom.has(q.muc)) nhom.set(q.muc, []);
      nhom.get(q.muc).push({ ...q, i, bo: id });
    });
  }
  return [...nhom.keys()].sort((a, b) => (thuTuMuc.get(a) ?? 1e9) - (thuTuMuc.get(b) ?? 1e9)).flatMap(mu => tron(nhom.get(mu)));
}
const soCauChuong = ma => { let n = 0; for (const id of S.thuTu) for (const q of S.bo[id].cau) if (S.phanCua[q.muc] === ma) n++; return n; };
function onChuong(ma, chiSai) {
  const ds = cauChuong(ma, chiSai);
  if (ds.length) batDau(CH + ma, ds, "luyen", true);
}
/* Khối "Ôn tập chương" đặt ở cuối mỗi phần trong mục lục (gon = true) và trên trang ôn chương. */
function khoiOnChuong(ma, gon) {
  const id = CH + ma, dd = docDangDo(id), n = soCauChuong(ma);
  const ls = lichSu(id), cuoi = ls[ls.length - 1];
  let dong;
  if (dd) dong = "Đang ôn dở: câu " + (dd.k + 1) + "/" + dd.ds.length + ", đã làm " + dd.ds.filter(x => x.c !== null).length + " câu.";
  else if (cuoi) dong = "Lần ôn gần nhất " + ngayGio(cuoi.t) + ": đúng " + cuoi.dung + "/" + cuoi.tong + " câu (" + diem10(cuoi.dung, cuoi.tong) + " điểm).";
  else dong = n + " câu của cả chương, đi lần lượt từng mục để ôn lại một mạch.";
  return el("div", { class: "on-chuong" + (gon ? " on-chuong--gon" : "") },
    gon ? el("p", { class: "on-chuong__ten" }, "Ôn tập chương " + soPhanMa(ma)) : null,
    el("p", { class: "on-chuong__dong" }, dong),
    el("div", { class: "btns" },
      dd ? el("button", { class: "btn pri", type: "button", on: { click: () => tiepTuc(dd) } }, "Ôn tiếp từ câu " + (dd.k + 1)) : null,
      gon ? el("a", { class: dd ? "btn" : "btn pri", href: hashCua(id) }, dd ? "Mở trang ôn chương" : "Ôn tập chương " + soPhanMa(ma))
        : el("button", { class: dd ? "btn" : "btn pri", type: "button", on: { click: () => {
            if (dd && !confirm("Bắt đầu lại từ đầu chương? Chỗ đang ôn dở sẽ bị bỏ.")) return;
            onChuong(ma, false); } } }, dd ? "Ôn lại từ đầu" : "Bắt đầu ôn cả chương")));
}
function trangChuong(ma) {
  if (!S.deCuong.some(m => m.ma === ma && m.cap === 0)) return trangChu();
  const id = CH + ma, ls = lichSu(id);
  const tt = {}; for (const b of S.thuTu) tt[b] = trangThaiCau(b);
  const mucs = S.deCuong.filter(m => m.cap > 0 && S.phanCua[m.ma] === ma);
  let tong = 0, dung = 0, sai = 0;
  const dong = mucs.map(m => {
    let n = 0, d = 0, s = 0;
    for (const b of S.thuTu) S.bo[b].cau.forEach((q, i) => { if (q.muc !== m.ma) return; n++; if (tt[b][i] === true) d++; else if (tt[b][i] === false) s++; });
    tong += n; dung += d; sai += s;
    return n ? el("li", { class: m.trongTam ? "" : "trong" }, el("span", {}, m.ma + " " + m.ten), el("span", {}, (d + s ? d + "/" + n + " đúng" : n + " câu"))) : null;
  });
  const soSai = cauChuong(ma, true).length;
  show(el("div", { class: "khung" },
    el("a", { class: "back", href: "#" }, "← Trang chủ"),
    el("div", { class: "to-giay" },
      el("p", { class: "sub" }, "Ôn tập chương"),
      el("h1", { class: "bo__ten" }, tenPhanMa(ma)),
      el("p", { class: "huong-dan" }, "Làm trắc nghiệm toàn bộ " + tong + " câu của chương, đi lần lượt từng mục như đọc lại giáo trình; câu trong mỗi mục và phương án được trộn. Chọn xong là thấy đáp án và giải thích. Có thể dừng bất cứ lúc nào: máy nhớ chỗ đang ôn, lần sau làm tiếp. Chỉ muốn nghỉ thì bấm Thoát bài; muốn kết thúc lượt và xem điểm ngay thì bấm \"Dừng và chấm\"."),
      thanhDaLam(dung, sai, tong, true),
      el("ul", { class: "de-phan" }, dong),
      khoiOnChuong(ma, false),
      soSai ? el("div", { class: "btns" }, el("button", { class: "btn warn", type: "button", on: { click: () => onChuong(ma, true) } }, "Chỉ ôn " + soSai + " câu đang sai của chương")) : null),
    el("div", { class: "to-giay" }, el("h2", { style: { "font-size": "var(--sc-t-lg)" } }, "Các lượt ôn chương trên máy này"),
      ls.length ? el("table", { class: "ls" },
        el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Lúc"), el("th", { scope: "col", class: "so" }, "Đúng"), el("th", { scope: "col", class: "so" }, "Điểm"))),
        el("tbody", {}, ls.slice(-10).reverse().map(r => el("tr", {},
          el("td", {}, ngayGio(r.t)), el("td", { class: "so" }, r.dung + "/" + r.tong), el("td", { class: "so" }, diem10(r.dung, r.tong))))))
        : el("p", { class: "empty" }, "Chưa có lượt ôn chương nào."))));
}

/* ====================================================== TRANG ĐỀ TỔNG HỢP == */
function trangDe() {
  const ls = lichSu(DE), dd = docDangDo(), soDe = Math.min(SO_CAU_DE, S.tongCau);
  const nhom = nganCauTheoPhan();
  const phanDs = S.deCuong.filter(m => m.cap === 0);
  const bang = el("ul", { class: "de-phan" }, phanDs.map(m => {
    const k = (nhom.get(m.ma) || []).length;
    return el("li", { class: k ? "" : "trong" }, el("span", {}, m.ten), el("span", {}, k ? (CO_CAU_DE[m.ma] || 0) + " câu · " + Math.round((CO_CAU_DE[m.ma] || 0) / SO_CAU_DE * 100) + "%" : "chưa có câu"));
  }));
  const dangDo = dd && dd.id === DE ? el("div", { class: "dang-do" },
    el("p", {}, "Đề đang làm dở: đã chọn " + dd.ds.filter(x => x.c !== null).length + "/" + dd.ds.length + " câu · đã làm " + mmss(dd.ms) + "."),
    el("div", { class: "btns" },
      el("button", { class: "btn pri", type: "button", on: { click: () => tiepTuc(dd) } }, "Làm tiếp"),
      el("button", { class: "btn ghost", type: "button", on: { click: () => { boDangDo(); trangDe(); } } }, "Bỏ đề này"))) : null;
  const cuoi = ls[ls.length - 1], saiCuoi = cuoi ? cauSai(DE, cuoi) : [];
  show(el("div", { class: "khung" },
    el("a", { class: "back", href: "#" }, "← Trang chủ"),
    el("div", { class: "to-giay" }, el("h1", { class: "bo__ten" }, "Đề kiểm tra tổng hợp"),
      el("p", { class: "sub" }, soDe + " câu · bốc ngẫu nhiên từ toàn bộ kho, theo cơ cấu từng phần"),
      el("p", { class: "huong-dan" }, "Mỗi lần bấm Tạo đề là một đề mới: số câu mỗi phần luôn đúng như bảng dưới đây, còn câu cụ thể, thứ tự câu và thứ tự phương án đều trộn ngẫu nhiên. Làm như Kiểm tra: có đồng hồ, làm hết rồi nộp mới chấm điểm."),
      S.tongCau < SO_CAU_DE ? el("p", { class: "tao-de__luu" }, "Kho hiện mới có " + S.tongCau + " câu nên đề tạm gồm " + S.tongCau + " câu.") : null,
      bang, dangDo,
      el("div", { class: "btns" },
        el("button", { class: "btn pri", type: "button", on: { click: taoDe } }, "Tạo đề " + soDe + " câu"),
        saiCuoi.length ? el("button", { class: "btn warn", type: "button", on: { click: () => batDau(DE, saiCuoi, "luyen") } }, "Luyện " + saiCuoi.length + " câu sai của đề gần nhất") : null)),
    el("div", { class: "to-giay" }, el("h2", { style: { "font-size": "var(--sc-t-lg)" } }, "Các đề đã làm trên máy này"),
      ls.length ? el("table", { class: "ls" },
        el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Lúc"), el("th", { scope: "col" }, "Chế độ"),
          el("th", { scope: "col", class: "so" }, "Đúng"), el("th", { scope: "col", class: "so" }, "Điểm"), el("th", { scope: "col", class: "so" }, "Thời gian"))),
        el("tbody", {}, ls.slice(-10).reverse().map(r => el("tr", {},
          el("td", {}, ngayGio(r.t)),
          el("td", {}, r.cheDo === "kiemtra" ? "Cả đề" : "Luyện câu sai"),
          el("td", { class: "so" }, r.dung + "/" + r.tong),
          el("td", { class: "so" }, diem10(r.dung, r.tong)),
          el("td", { class: "so" }, r.ms ? mmss(r.ms) : "")))))
        : el("p", { class: "empty" }, "Chưa làm đề nào."))));
}

/* =========================================================== LÀM BÀI == */
function thoiGian(Z) { return (Z.ms || 0) + (Z.t0 ? Date.now() - Z.t0 : 0); }
function dungDongHo() { clearInterval(S.dongHo); S.dongHo = 0; }
function chayDongHo() {
  dungDongHo();
  const Z = S.quiz; if (!Z || Z.cheDo !== "kiemtra") return;
  if (!Z.t0 && document.visibilityState === "visible") Z.t0 = Date.now();
  S.dongHo = setInterval(() => { const d = document.getElementById("dongho"); if (d && S.quiz) d.textContent = mmss(thoiGian(S.quiz)); }, 1000);
}
document.addEventListener("visibilitychange", () => {
  const Z = S.quiz; if (!Z || Z.cheDo !== "kiemtra") return;
  if (document.visibilityState === "hidden") { if (Z.t0) { Z.ms = thoiGian(Z); Z.t0 = 0; } luuDangDo(); }
  else if (!Z.t0) Z.t0 = Date.now();
});
window.addEventListener("pagehide", luuDangDo);

function batDau(id, ds, cheDo, giuThuTu) {
  if (!ds.length) return;
  if (location.hash !== hashCua(id) && nhieuBo(id)) history.pushState(null, "", hashCua(id));
  S.quiz = { id, cheDo, k: 0, ms: 0, t0: 0, xacNhan: false, ds: (giuThuTu ? ds : tron(ds)).map(q => ({
    q, pa: tron(q.pa.map((t, j) => ({ t, j, dung: j === q.dung }))), chon: null })) };
  luuDangDo(); chayDongHo(); veCau(true);
}
function tiepTuc(d) {
  S.quiz = { id: d.id, cheDo: d.cheDo, k: Math.min(Math.max(0, d.k | 0), d.ds.length - 1), ms: d.ms || 0, t0: 0, xacNhan: false,
    ds: d.ds.map(x => { const q = { ...S.bo[x.b || d.id].cau[x.i], i: x.i, bo: x.b };
      return { q, pa: x.o.map(j => ({ t: q.pa[j], j, dung: j === q.dung })), chon: x.c == null ? null : x.c }; }) };
  if (location.hash !== hashCua(d.id)) history.replaceState(null, "", hashCua(d.id));
  chayDongHo(); veCau(true);
}

function chonPA(j) {
  const Z = S.quiz, it = Z.ds[Z.k], luyen = Z.cheDo === "luyen";
  if (j < 0 || j >= it.pa.length) return;
  if (luyen && it.chon !== null) return;
  it.chon = j; Z.xacNhan = false; luuDangDo(); veCau(false);
  if (luyen) { const g = app.querySelector(".gt"); if (g) { const r = g.getBoundingClientRect(); if (r.bottom > innerHeight - 90) g.scrollIntoView({ behavior: cuonMuot(), block: "center" }); } }
}
function sang(d) {
  const Z = S.quiz, n = Z.ds.length, luyen = Z.cheDo === "luyen";
  if (luyen) {
    if (d < 0) { if (Z.k === 0) return; Z.k--; }          /* quay lại xem câu đã làm (đáp án đã khoá) */
    else { if (Z.ds[Z.k].chon === null) return; if (Z.k === n - 1) return ketThuc(); Z.k++; }
  }
  else { const k = Z.k + d; if (k < 0 || k >= n) return; Z.k = k; }
  Z.xacNhan = false; luuDangDo(); veCau(true);
}

function veCau(moi) {
  const Z = S.quiz, it = Z.ds[Z.k], n = Z.ds.length, luyen = Z.cheDo === "luyen";
  const daChon = it.chon !== null;
  const opts = it.pa.map((p, j) => {
    let cls = "opt";
    if (luyen && daChon) cls += p.dung ? " dung" : (it.chon === j ? " sai" : "");
    else if (it.chon === j) cls += " chon";
    return el("button", { class: cls, type: "button", "data-k": "pa" + j, disabled: luyen && daChon, "aria-pressed": it.chon === j ? "true" : "false",
      on: { click: () => chonPA(j) } }, el("b", { "aria-hidden": "true" }, CHU[j]), el("span", {}, el("span", { class: "sr-only" }, CHU[j] + ". "), p.t));
  });
  const ok = daChon && it.pa[it.chon].dung;
  const gt = luyen && daChon ? el("div", { class: "gt " + (ok ? "ok" : "bad"), role: "status" },
    el("b", {}, ok ? "Chính xác! " : "Chưa đúng. Đáp án: " + CHU[it.pa.findIndex(p => p.dung)] + ". "), it.q.giaiThich) : null;

  const soLam = Z.ds.filter(x => x.chon !== null).length;
  const cuoi = Z.k === n - 1;
  let thanh, luoi = null, nhac = null;
  if (luyen) {
    const dau = Z.ds.findIndex(x => x.chon === null);       /* câu chưa làm đầu tiên */
    if (daChon && dau !== -1 && Z.k < dau) nhac = el("p", { class: "xem-lai" }, "Đang xem lại câu đã làm. ",
      el("button", { class: "txt-link nut-chu", type: "button", on: { click: () => { Z.k = dau; luuDangDo(); veCau(true); } } }, "Về câu đang làm (" + (dau + 1) + ") →"));
    thanh = el("div", { class: "btns" },
      el("button", { class: "btn", type: "button", "data-k": "truoc", disabled: Z.k === 0, on: { click: () => sang(-1) } }, "← Câu trước"),
      el("button", { class: "btn pri", type: "button", "data-k": "tiep", disabled: !daChon, on: { click: () => sang(1) } }, cuoi ? "Xem kết quả" : "Câu tiếp →"),
      laChuong(Z.id) && !cuoi && soLam ? el("button", { class: "btn ghost", type: "button", "data-k": "cham", on: { click: () => ketThuc(true) } }, "Dừng và chấm " + soLam + " câu") : null);
  } else {
    const conLai = n - soLam;
    if (Z.xacNhan && conLai) nhac = el("p", { class: "nhac", role: "alert" }, "Còn " + conLai + " câu chưa làm. Bấm Nộp bài lần nữa để nộp.");
    thanh = el("div", { class: "btns" },
      el("button", { class: "btn", type: "button", "data-k": "truoc", disabled: Z.k === 0, on: { click: () => sang(-1) } }, "← Câu trước"),
      el("button", { class: "btn", type: "button", "data-k": "sau", disabled: cuoi, on: { click: () => sang(1) } }, "Câu sau →"),
      el("button", { class: "btn warn", type: "button", "data-k": "nop", on: { click: () => {
        if (conLai && !Z.xacNhan) { Z.xacNhan = true; veCau(false); return; } ketThuc(); } } }, Z.xacNhan && conLai ? "Nộp bài lần nữa" : "Nộp bài"));
    luoi = el("details", { class: "luoi-cau", open: matchMedia("(min-width: 701px)").matches || Z.moLuoi ? true : false,
      on: { toggle: e => { Z.moLuoi = e.target.open; } } },
      el("summary", {}, "Danh sách câu · đã chọn " + soLam + "/" + n),
      el("div", { class: "nav" }, Z.ds.map((x, j) => el("button", { type: "button", "data-k": "c" + j,
        class: (x.chon !== null ? "da" : "") + (j === Z.k ? " dang" : ""), "aria-label": "Câu " + (j + 1) + (x.chon !== null ? ", đã chọn" : ""),
        "aria-current": j === Z.k ? "true" : false, on: { click: () => { Z.k = j; Z.xacNhan = false; luuDangDo(); veCau(true); } } }, j + 1))));
  }
  const tienDo = (luyen ? Z.k + (daChon ? 1 : 0) : soLam) / n;
  show(el("div", { class: "khung" },
    el("a", { class: "back", href: "#", on: { click: e => { e.preventDefault(); thoat(); } } }, "← Thoát bài"),
    el("div", { class: "to-giay" },
      el("div", { class: "qhead" },
        el("span", {}, (laChuong(Z.id) ? "Ôn chương " + soPhanMa(phanCuaId(Z.id)) : Z.id === DE && !luyen ? "Đề tổng hợp" : luyen ? "Luyện tập" : "Kiểm tra") + " · Câu " + (Z.k + 1) + "/" + n),
        el("span", {}, Z.cheDo === "kiemtra" ? [el("span", { class: "dongho", id: "dongho", "aria-label": "Thời gian đã làm" }, mmss(thoiGian(Z))), " · "] : null, "Mục " + it.q.muc)),
      luyen ? (() => {
        const xong = Z.ds.filter(x => x.chon !== null), d = xong.filter(x => x.pa[x.chon].dung).length;
        return thanhDaLam(d, xong.length - d, n, true);
      })() : el("div", { class: "bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(n), "aria-valuenow": String(soLam) },
        el("i", { style: { transform: "scaleX(" + tienDo.toFixed(4) + ")" } })),
      laChuong(Z.id) && (Z.k === 0 || Z.ds[Z.k - 1].q.muc !== it.q.muc) ? el("p", { class: "moc-muc" }, "Mục " + it.q.muc + " · " + tenMuc(it.q.muc)) : null,
      el("h1", { class: "qtext", id: "cau-hoi" }, it.q.hoi),
      el("div", { role: "group", "aria-labelledby": "cau-hoi" }, opts), gt, luoi,
      el("p", { class: "phim" }, "Phím tắt: ", el("kbd", {}, "1"), "–", el("kbd", {}, "4"), " hoặc ", el("kbd", {}, "A"), "–", el("kbd", {}, "D"), " để chọn, ",
        el("kbd", {}, "Enter"), " hoặc ", el("kbd", {}, "→"), luyen ? " sang câu tiếp, " : " câu sau, ", el("kbd", {}, "←"), luyen ? " xem lại câu trước." : " câu trước."),
      el("div", { class: "thanh" }, nhac, thanh))), moi);
}

/* Thứ tự các phần theo mục lục: mỗi (mục, bộ đề) là một phần, đúng như các link ở trang chủ. */
function thuTuPhan() {
  const ds = [];
  for (const m of S.deCuong) for (const id of S.thuTu) {
    const bo = S.bo[id]; if (!bo.cau.some(q => q.muc === m.ma)) continue;
    ds.push({ id, muc: m.ma, mot: mucCuaBo(bo).length === 1 });
  }
  return ds;
}
/* Phần kế tiếp sau bài vừa làm (bộ id, các mục có trong bài), bỏ qua những mục đã nằm trong bài. */
function phanKeTiep(id, mucDaLam) {
  const ds = thuTuPhan();
  let cuoi = -1;
  ds.forEach((x, k) => { if (x.id === id && mucDaLam.has(x.muc)) cuoi = k; });
  if (cuoi < 0) return null;
  for (let k = cuoi + 1; k < ds.length; k++) {
    const x = ds[k];
    if (x.id === id && (x.mot || mucDaLam.has(x.muc))) continue;
    return x;
  }
  return null;
}
function lamPhan(x, cheDo) {
  const bo = S.bo[x.id];
  const ds = bo.cau.map((q, i) => ({ ...q, i })).filter(q => x.mot || q.muc === x.muc);
  history.pushState(null, "", hashCua(x.id) + (x.mot ? "" : "&muc=" + encodeURIComponent(x.muc)));
  batDau(x.id, ds, cheDo);
}

function thoat() { const id = S.quiz.id; luuDangDo(); dungDongHo(); S.quiz = null; location.hash = hashCua(id); id === DE ? trangDe() : laChuong(id) ? trangChuong(phanCuaId(id)) : trangBo(id); }

function ketThuc(chiDaLam) {
  if (chiDaLam) {   /* ôn chương: chấm phần đã làm, phần còn lại để lượt sau */
    const Z0 = S.quiz, lam = Z0.ds.filter(x => x.chon !== null);
    if (!lam.length) return;
    Z0.ds = lam;
  }
  const Z = S.quiz, n = Z.ds.length;
  const ms = thoiGian(Z); dungDongHo();
  const sai = Z.ds.filter(x => x.chon === null || !x.pa[x.chon].dung);
  const dung = n - sai.length;
  const t = Date.now();
  if (nhieuBo(Z.id)) {
    /* Đề tổng hợp / ôn chương: một bản ghi tóm tắt cho trang đề, và mỗi bộ nguồn một bản ghi (de: true)
       để thanh tiến độ và đường chấm mục lục cập nhật theo các câu vừa làm. */
    const ref = x => ({ b: x.q.bo, i: x.q.i });
    const ban = { t, cheDo: Z.cheDo, dung, tong: n, sai: sai.map(ref) };
    if (Z.cheDo === "kiemtra") ban.ms = ms;
    luuLichSu(Z.id, ban);
    const theoBo = {};
    for (const x of Z.ds) (theoBo[x.q.bo] = theoBo[x.q.bo] || []).push(x);
    for (const [b, xs] of Object.entries(theoBo)) {
      const s = xs.filter(x => sai.includes(x));
      luuLichSu(b, { t, cheDo: Z.cheDo, de: true, nguon: laChuong(Z.id) ? "chuong" : "de", dung: xs.length - s.length, tong: xs.length, sai: s.map(x => x.q.i), cau: xs.map(x => x.q.i) });
    }
  } else {
    const ban = { t, cheDo: Z.cheDo, dung, tong: n, sai: sai.map(x => x.q.i), cau: Z.ds.map(x => x.q.i) };
    if (Z.cheDo === "kiemtra") ban.ms = ms;
    luuLichSu(Z.id, ban);
  }
  boDangDo(Z.id);
  S.quiz = null;
  let chiSai = false;
  const ds = el("div", {});
  const veDs = () => ds.replaceChildren(...(chiSai ? sai : Z.ds).map(x => {
    const okq = x.chon !== null && x.pa[x.chon].dung;
    return el("div", { class: "rv" },
      el("div", { class: "rv__hoi" }, (Z.ds.indexOf(x) + 1) + ". ", x.q.hoi, " ",
        el("span", { class: "tag " + (okq ? "ok" : "bad") }, okq ? "Đúng" : (x.chon === null ? "Bỏ trống" : "Sai"))),
      x.pa.map((p, j) => el("div", { class: "line" + (p.dung ? " dung" : (x.chon === j ? " sai" : "")) },
        CHU[j] + ". " + p.t, x.chon === j ? el("em", {}, "  ← bạn chọn") : null)),
      el("div", { class: "gt" }, x.q.giaiThich));
  }));
  veDs();
  const ke = nhieuBo(Z.id) ? null : phanKeTiep(Z.id, new Set(Z.ds.map(x => x.q.muc)));
  const keBo = ke && S.bo[ke.id];
  const phanVua = nhieuBo(Z.id) ? null : S.phanCua[Z.ds[Z.ds.length - 1].q.muc];
  const goiYChuong = phanVua && (!ke || S.phanCua[ke.muc] !== phanVua) ? el("div", { class: "ke-tiep ke-tiep--chuong" },
    el("p", { class: "ke-tiep__nhan" }, "Hết chương " + soPhanMa(phanVua)),
    el("p", { class: "ke-tiep__ten" }, "Ôn tập lại cả chương trước khi sang chương mới"),
    el("p", { class: "sub" }, soCauChuong(phanVua) + " câu, đi lần lượt từng mục để nắm chắc và tránh quên."),
    el("a", { class: "btn pri", href: hashCua(CH + phanVua) }, "Ôn tập chương " + soPhanMa(phanVua))) : null;
  const keTiep = ke ? el("div", { class: "ke-tiep" },
    el("p", { class: "ke-tiep__nhan" }, "Phần kế tiếp"),
    el("p", { class: "ke-tiep__ten" }, "Mục " + ke.muc + " " + tenMuc(ke.muc)),
    el("p", { class: "sub" }, (keBo.ten.trim() !== tenMuc(ke.muc).trim() ? keBo.ten + " · " : "") + keBo.cau.filter(q => ke.mot || q.muc === ke.muc).length + " câu · " + (Z.cheDo === "kiemtra" ? "Kiểm tra" : "Luyện tập")),
    el("button", { class: "btn pri", type: "button", on: { click: () => lamPhan(ke, Z.cheDo) } }, "Tiếp tục →"))
    : nhieuBo(Z.id) ? null : el("p", { class: "ke-tiep ke-tiep--het" }, "Đây là phần cuối của đề cương. ", el("a", { href: "#" }, "Về trang chủ"));
  show(el("div", { class: "khung" },
    el("a", { class: "back", href: hashCua(Z.id) }, Z.id === DE ? "← Về trang đề" : laChuong(Z.id) ? "← Về ôn chương" : "← Về bộ đề"),
    el("div", { class: "to-giay" },
      el("p", { class: "sub" }, laChuong(Z.id) ? "Kết quả ôn tập chương " + soPhanMa(phanCuaId(Z.id)) + (chiDaLam ? " (phần đã làm)" : "") : Z.id === DE && Z.cheDo === "kiemtra" ? "Kết quả đề kiểm tra tổng hợp" : Z.cheDo === "kiemtra" ? "Kết quả kiểm tra" : "Kết quả luyện tập"),
      el("div", { class: "diem" }, diem10(dung, n)),
      el("div", {}, "Đúng " + dung + "/" + n + " câu" + (Z.cheDo === "kiemtra" ? " · thời gian " + mmss(ms) : "")),
      el("div", { class: "btns" },
        Z.id === DE ? el("button", { class: "btn pri", type: "button", on: { click: taoDe } }, "Tạo đề mới") : null,
        el("button", { class: Z.id === DE || ke || goiYChuong ? "btn" : "btn pri", type: "button", on: { click: () => batDau(Z.id, Z.ds.map(x => x.q), Z.cheDo, laChuong(Z.id)) } }, Z.id === DE ? "Làm lại đề này" : "Làm lại"),
        sai.length ? el("button", { class: "btn warn", type: "button", on: { click: () => batDau(Z.id, sai.map(x => x.q), "luyen") } }, "Luyện " + sai.length + " câu sai") : null,
        sai.length ? el("button", { class: "btn", type: "button", "aria-pressed": "false", on: { click: e => { chiSai = !chiSai;
          e.currentTarget.textContent = chiSai ? "Xem tất cả câu" : "Chỉ xem câu sai"; e.currentTarget.setAttribute("aria-pressed", String(chiSai)); veDs(); } } }, "Chỉ xem câu sai") : null),
      goiYChuong, keTiep, laChuong(Z.id) ? el("div", { class: "btns" }, el("a", { class: "btn", href: hashCua(Z.id) }, "Về trang ôn chương")) : null),
    el("div", { class: "to-giay" }, el("h2", { style: { "font-size": "var(--sc-t-lg)" } }, "Xem lại đáp án"), ds)));
}

/* ------------------------------------------------------------ phím tắt -- */
document.addEventListener("keydown", e => {
  const Z = S.quiz; if (!Z || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target, tag = t && t.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
  const k = e.key;
  let j = -1;
  if (/^[1-6]$/.test(k)) j = +k - 1;
  else if (/^[a-fA-F]$/.test(k)) j = k.toUpperCase().charCodeAt(0) - 65;
  if (j >= 0) { if (j < Z.ds[Z.k].pa.length) { e.preventDefault(); chonPA(j); } return; }
  if (k === "ArrowRight" || (k === "Enter" && tag !== "BUTTON" && tag !== "A" && tag !== "SUMMARY")) { e.preventDefault(); sang(1); }
  else if (k === "ArrowLeft") { e.preventDefault(); sang(-1); }
});

/* ---------------------------------------------------------- điều hướng -- */
function route() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (S.quiz) { luuDangDo(); dungDongHo(); }
  S.quiz = null;
  if (p.get("bo")) trangBo(p.get("bo"), p.get("muc")); else if (p.get("chuong")) trangChuong(p.get("chuong")); else if (p.has("de")) trangDe(); else trangChu();
}
document.getElementById("home").addEventListener("click", e => { e.preventDefault(); if (location.hash) location.hash = ""; route(); });
window.addEventListener("hashchange", route);
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.id !== "home" && a.getAttribute("href") !== "#on-tiep" && a.getAttribute("href") === (location.hash || "#")) { e.preventDefault(); route(); }
});
taiDuLieu().then(route).catch(e => show(el("div", { class: "khung" }, el("div", { class: "to-giay" }, "Không tải được dữ liệu: " + e.message))));
