import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy, limit, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = id => document.getElementById(id);
let db;
$("today").textContent = new Date().toLocaleDateString("te-IN");
$("year").textContent = new Date().getFullYear();

const esc = s => String(s || "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));

function storyUrl(id) {
  return window.location.origin + window.location.pathname + "?news=" + encodeURIComponent(id);
}

function shareBar(p, id) {
  const url = storyUrl(id);
  const text = p.title + " - B NEWS NETWORK";
  return `
    <button class="share-btn news-pdf" type="button"
data-news-id="${esc(id)}">
✂️ NEWS CUTTING – PDF
</button><div class="sharebar">
      <a class="share-btn share-wa" target="_blank" rel="noopener"
        href="https://wa.me/?text=${encodeURIComponent(text + " " + url)}">WhatsApp</a>
      <a class="share-btn share-fb" target="_blank" rel="noopener"
        href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">Facebook</a>
      <button class="share-btn share-copy" type="button" data-share-url="${esc(url)}">Copy Link</button>
    </div>`;
}

function card(p) {
  return `<article class="card">
    ${p.imageUrl ? `<img class="newsimg" src="${esc(p.imageUrl)}" alt="">` : ""}
    <span class="cat">${esc(p.category)}</span>
    <h3>
  <a class="story-link" href="${esc(storyUrl(p.id))}">
    ${esc(p.title)}
  </a>
</h3>
    <p>${esc(p.body)}</p>
    ${p.videoUrl ? `<a target="_blank" rel="noopener" href="${esc(p.videoUrl)}">వీడియో చూడండి</a>` : ""}
    ${p.pdfUrl ? `<a target="_blank" rel="noopener" href="${esc(p.pdfUrl)}">ఈ-పేపర్ చదవండి</a>` : ""}
    <div class="date">${p.createdAt?.toDate ? p.createdAt.toDate().toLocaleString("te-IN") : ""}</div>
    ${shareBar(p, p.id)}
  </article>`;
}

document.addEventListener("click", async e => {
  const pdfBtn = e.target.closest(".news-pdf");

  if (pdfBtn) {
    const article = pdfBtn.closest(".card");
    if (!article) return;

    const copy = article.cloneNode(true);
    copy.querySelector(".news-pdf")?.remove();
    copy.querySelector(".sharebar")?.remove();

    const win = window.open("", "_blank");
    if (!win) {
      alert("Popup అనుమతించండి");
      return;
    }

  win.document.write(`
<!DOCTYPE html>
<html lang="te">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>B NEWS NETWORK - News Cutting</title>

<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;500;600;700;800&display=swap" rel="stylesheet">

<style>
@page {
  size: A4;
  margin: 12mm;
}

* {
  box-sizing: border-box;
}

body {
  font-family: "Noto Sans Telugu", sans-serif;
  color: #222;
  padding: 15px;
  background: white;
}

.paper {
  border: 3px solid #123f78;
  padding: 15px;
}

.header {
  text-align: center;
  border-bottom: 4px solid #bd1524;
  padding-bottom: 12px;
  margin-bottom: 18px;
}

.header h1 {
  color: #123f78;
  font-size: 28px;
  margin: 0;
  font-weight: 800;
}

.header p {
  margin: 5px 0 0;
  font-size: 12px;
}

.newsimg {
  width: 100%;
  height: auto;
  max-height: 350px;
  object-fit: contain;
}

.cat {
  display: block;
  color: #087447;
  font-size: 14px;
  font-weight: 700;
  margin: 12px 0;
}

h3 {
  background: #ffdf35;
  color: #123d70;
  padding: 14px;
  border-radius: 8px;
  font-size: 21px;
  line-height: 1.6;
  font-weight: 800;
  text-decoration: none;
}

h3 a {
  color: #123d70;
  text-decoration: none;
}

.story p {
  font-size: 14px;
  line-height: 1.9;
  text-align: justify;
}

.date {
  color: #777;
  font-size: 11px;
  margin-top: 15px;
}

.footer {
  border-top: 2px solid #123f78;
  margin-top: 20px;
  padding-top: 10px;
  text-align: center;
  font-size: 12px;
}

.download {
  text-align: center;
  margin: 15px;
}

.download button {
  background: #123f78;
  color: white;
  border: 0;
  padding: 12px 22px;
  border-radius: 6px;
  font-size: 16px;
}

@media print {
  body { padding: 0; }
  .download { display: none; }
}
</style>
</head>

<body>

<div class="paper">

<div class="header">
<h1>B NEWS NETWORK</h1>
<p>నిజం • నిష్పక్షపాతం • ప్రజల కోసం</p>
</div>

<div class="story">
${copy.innerHTML}
</div>

<div class="footer">
B NEWS NETWORK • తాజా వార్తలు
</div>

</div>

<div class="download">
<button onclick="window.print()">PDF DOWNLOAD</button>
<p>Save as PDF ఎంపిక చేసుకోండి.</p>
</div>

</body>
</html>
`);

win.document.close();
win.focus();

    win.document.close();
    win.onload = () => win.print();
    return;
  }  const btn = e.target.closest(".share-copy");
  if (!btn) return;

  const url = btn.dataset.shareUrl;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    const box = document.createElement("textarea");
    box.value = url;
    document.body.appendChild(box);
    box.select();
    document.execCommand("copy");
    box.remove();
  }

  btn.textContent = "కాపీ అయింది ✓";
  setTimeout(() => btn.textContent = "Copy Link", 2000);
});

try {
  if (firebaseConfig.apiKey === "PASTE_API_KEY") {
    throw new Error("Firebase config ఇంకా నమోదు చేయలేదు. README చూడండి.");
  }

  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  const q = query(collection(db, "news"), orderBy("createdAt", "desc"), limit(60));
  const snap = await getDocs(q);
  const posts = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  const selectedId = new URLSearchParams(window.location.search).get("news");

  if (selectedId) {
    const selectedPost = posts.find(p => p.id === selectedId);

    document.querySelectorAll("section").forEach(section => {
      if (!section.contains($("newsGrid"))) section.hidden = true;
    });

    const hero = document.querySelector(".hero");
    if (hero) hero.hidden = true;

    $("newsGrid").innerHTML = selectedPost
      ? card(selectedPost)
      : "ఈ వార్త అందుబాటులో లేదు.";
  } else {
    $("newsGrid").innerHTML = posts.length
      ? posts.map(card).join("")
      : "ఇంకా వార్తలు ప్రచురించలేదు.";

    $("tickerText").textContent =
      posts.slice(0, 5).map(p => p.title).join("  •  ") ||
      "B NEWS NETWORK తాజా వార్తలు";

    const mapping = {
      "తెలంగాణ": "cat-telangana",
      "ములుగు": "cat-mulugu",
      "భూపాలపల్లి": "cat-bhupalpally",
      "రాజకీయాలు": "cat-politics"
    };

    for (const [cat, id] of Object.entries(mapping)) {
      const arr = posts.filter(p => p.category === cat);
      $(id).innerHTML = arr.length
        ? arr.map(card).join("")
        : "ఈ విభాగంలో వార్తలు లేవు.";
    }

    const vids = posts.filter(p => p.videoUrl);
    $("videoList").innerHTML = vids.length
      ? vids.map(card).join("")
      : "వీడియో వార్తలు త్వరలో.";

  const pdfs = posts.filter(p => p.pdfUrl);

$("epaperList").innerHTML = pdfs.length
  ? pdfs.map(p => `
    <article class="epaper-front">
      <h2>📰 B NEWS TELUGU – రోజువారీ ఈ-పేపర్</h2>
      <h3>${esc(p.title || "నేటి వార్తా పత్రిక")}</h3>
      <p>${esc(p.createdAt?.toDate?.().toLocaleDateString("te-IN") || "")}</p>
      <iframe
        src="${esc(p.pdfUrl)}"
        title="B NEWS E PAPER"
        style="width:100%;height:650px;border:1px solid #ddd">
      </iframe>
      <a href="${esc(p.pdfUrl)}" target="_blank" rel="noopener">
        📥 పూర్తి ఈ-పేపర్ చూడండి / PDF డౌన్‌లోడ్
      </a>
    </article>
  `).join("")
  : "ఈ-పేపర్ సంచికలు త్వరలో.";
  }
} catch (e) {
  $("newsGrid").innerHTML =
    `<div class="notice">${esc(e.message)}<br>వెబ్‌సైట్ Admin/Developer Firebase సెటప్ పూర్తి చేయాలి.</div>`;
}// B NEWS LIVE TV PUBLIC SETTINGS
try {
  const liveRef = doc(db, "settings", "liveTv");
  const liveSnap = await getDoc(liveRef);

  if (liveSnap.exists()) {
    const live = liveSnap.data();

    if (live.tickerText) {
      $("tickerText").textContent = live.tickerText;
    }

    const player = document.querySelector(".live-player iframe");

    if (player && live.enabled && live.liveUrl) {
      let videoId = "";

      if (live.liveUrl.includes("youtu.be/")) {
        videoId = live.liveUrl.split("youtu.be/")[1].split("?")[0];
      } else if (live.liveUrl.includes("youtube.com/watch")) {
        videoId = new URL(live.liveUrl).searchParams.get("v");
      } else if (live.liveUrl.includes("youtube.com/live/")) {
        videoId = live.liveUrl.split("/live/")[1].split("?")[0];
      }

      if (videoId) {
        player.src = "https://www.youtube.com/embed/" + videoId + "?autoplay=1&mute=1&playsinline=1";
      }
    }
  }
} catch (error) {
  console.error("LIVE TV Settings:", error);
}
