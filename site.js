import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
const $=id=>document.getElementById(id);
$("today").textContent=new Date().toLocaleDateString("te-IN"); $("year").textContent=new Date().getFullYear();
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function card(p){return `<article class="card">${p.imageUrl?`<img class="newsimg" src="${esc(p.imageUrl)}" alt="">`:""}<span class="cat">${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.body)}</p>${p.videoUrl?`<a target="_blank" rel="noopener" href="${esc(p.videoUrl)}">వీడియో చూడండి</a>`:""}${p.pdfUrl?`<a target="_blank" rel="noopener" href="${esc(p.pdfUrl)}">ఈ-పేపర్ చదవండి</a>`:""}<div class="date">${p.createdAt?.toDate?p.createdAt.toDate().toLocaleString("te-IN"):""}</div></article>`}
try{
 if(firebaseConfig.apiKey==="PASTE_API_KEY") throw new Error("Firebase config ఇంకా నమోదు చేయలేదు. README చూడండి.");
 const app=initializeApp(firebaseConfig), db=getFirestore(app);
 const q=query(collection(db,"news"),orderBy("createdAt","desc"),limit(60));
 const snap=await getDocs(q); const posts=snap.docs.map(d=>({id:d.id,...d.data()}));
 $("newsGrid").innerHTML=posts.length?posts.map(card).join(""):"ఇంకా వార్తలు ప్రచురించలేదు.";
 $("tickerText").textContent=posts.slice(0,5).map(p=>p.title).join("  •  ")||"B NEWS NETWORK తాజా వార్తలు";
 const mapping={"తెలంగాణ":"cat-telangana","ములుగు":"cat-mulugu","భూపాలపల్లి":"cat-bhupalpally","రాజకీయాలు":"cat-politics"};
 for(const [cat,id] of Object.entries(mapping)){const arr=posts.filter(p=>p.category===cat);$(id).innerHTML=arr.length?arr.map(card).join(""):"ఈ విభాగంలో వార్తలు లేవు."}
 const vids=posts.filter(p=>p.videoUrl);$("videoList").innerHTML=vids.length?vids.map(card).join(""):"వీడియో వార్తలు త్వరలో.";
 const pdfs=posts.filter(p=>p.pdfUrl);$("epaperList").innerHTML=pdfs.length?pdfs.map(card).join(""):"ఈ-పేపర్ సంచికలు త్వరలో.";
}catch(e){$("newsGrid").innerHTML=`<div class="notice">${esc(e.message)}<br>వెబ్‌సైట్ Admin/Developer Firebase సెటప్ పూర్తి చేయాలి.</div>`}
