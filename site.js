import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = id => document.getElementById(id);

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
      <html>
      <head>
        <meta charset="UTF-8">
        <title>B NEWS - News Cutting</title>
        <style>
          body {
            font-family: sans-serif;
            padding: 25px;
            color: #222;
          }
          img {
            max-width: 100%;
            height: auto;
          }
          h3 {
            background: #ffdf35;
            color: #123d70;
            padding: 15px;
            font-size: 24px;
          }
          p {
            font-size: 17px;
            line-height: 1.8;
          }
          @media print {
            body { padding: 10px; }
          }
        </style>
      </head>
      <body>
        <h2>B NEWS NETWORK</h2>
        ${copy.innerHTML}
      </body>
      </html>
    `);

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
      ? pdfs.map(card).join("")
      : "ఈ-పేపర్ సంచికలు త్వరలో.";
  }
} catch (e) {
  $("newsGrid").innerHTML =
    `<div class="notice">${esc(e.message)}<br>వెబ్‌సైట్ Admin/Developer Firebase సెటప్ పూర్తి చేయాలి.</div>`;
}
