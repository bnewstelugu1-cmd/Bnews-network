import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
  getFirestore,
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  deleteDoc,
  doc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

const ADMIN_EMAILS = ["bnewstelugu1@gmail.com"];

const CLOUDINARY_CLOUD_NAME = "cmsqm8na";
const CLOUDINARY_UPLOAD_PRESET = "bnews_upload";
const CLOUDINARY_VIDEO_PRESET = "bnews_video";

const $ = id => document.getElementById(id);
const status = m => $("status").textContent = m;

const esc = s => String(s || "").replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

if (firebaseConfig.apiKey === "PASTE_API_KEY") {
  status("Firebase config నమోదు చేయండి.");
  $("loginBtn").disabled = true;
} else {

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  $("loginBtn").onclick = async () => {
    try {
      await signInWithEmailAndPassword(
        auth,
        $("email").value.trim(),
        $("password").value
      );
      status("Login విజయవంతం.");
    } catch (e) {
      status("Login విఫలమైంది: " + e.message);
    }
  };

  $("logoutBtn").onclick = () => signOut(auth);

  onAuthStateChanged(auth, async user => {

    const allowed = user &&
      ADMIN_EMAILS.includes((user.email || "").toLowerCase());

    $("loginPanel").hidden = !!allowed;
    $("editor").hidden = !allowed;

    if (user && !allowed) {
      status("ఈ ఇమెయిల్‌కు Admin అనుమతి లేదు.");
      await signOut(auth);
      return;
    }

    if (allowed) {
      $("who").textContent = user.email;
      status("Admin Login అయింది.");
      await loadPosts();
      await loadLiveSettings();
    }
  });

  async function loadPosts() {

    const snap = await getDocs(
      query(collection(db, "news"), orderBy("createdAt", "desc"))
    );

    $("adminList").innerHTML = snap.docs.map(d => {
      const p = d.data();

      return `
        <div class="card admin-card">
          <button class="delete" data-id="${d.id}">Delete</button>
          <b>${esc(p.title)}</b>
          <p>${esc(p.category)}</p>
        </div>
      `;
    }).join("") || "వార్తలు లేవు.";

    document.querySelectorAll(".delete").forEach(b => {
      b.onclick = async () => {
        if (!confirm("ఈ వార్తను తొలగించాలా?")) return;

        try {
          await deleteDoc(doc(db, "news", b.dataset.id));
          await loadPosts();
        } catch (e) {
          status("Delete error: " + e.message);
        }
      };
    });
  }

  $("postForm").onsubmit = async e => {
    e.preventDefault();

    const user = auth.currentUser;
    if (!user) return status("ముందుగా Admin Login చేయండి.");

    const btn = e.submitter;
    btn.disabled = true;

    try {

      let imageUrl = "";
      let videoUrl = $("videoUrl").value.trim();

      // PHOTO UPLOAD
      const file = $("photo").files[0];

      if (file) {

        if (!file.type.startsWith("image/") ||
            file.size > 5 * 1024 * 1024) {
          throw new Error("5MB లోపు Image మాత్రమే అప్‌లోడ్ చేయండి.");
        }

        const fd = new FormData();
        fd.append("file", file);
        fd.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
          {
            method: "POST",
            body: fd
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error?.message || "Image upload failed");
        }

        imageUrl = result.secure_url;
      }

      // VIDEO UPLOAD
      const videoFile = $("videoFile").files[0];

      if (videoFile) {

        if (!videoFile.type.startsWith("video/") ||
            videoFile.size > 100 * 1024 * 1024) {
          throw new Error("100MB లోపు Video మాత్రమే అప్‌లోడ్ చేయండి.");
        }

        const fd = new FormData();
        fd.append("file", videoFile);
        fd.append("upload_preset", CLOUDINARY_VIDEO_PRESET);

        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/video/upload`,
          {
            method: "POST",
            body: fd
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error?.message || "Video upload failed");
        }

        videoUrl = result.secure_url;
      }

      // SAVE NEWS TO FIREBASE
      await addDoc(collection(db, "news"), {

        title: $("title").value.trim(),
        body: $("body").value.trim(),
        category: $("category").value,

        imageUrl: imageUrl,
        videoUrl: videoUrl,
        pdfUrl: $("pdfUrl").value.trim(),

        createdAt: serverTimestamp(),
        createdBy: user.uid

      });

      $("postForm").reset();

      status("వార్త విజయవంతంగా ప్రచురించబడింది.");

      await loadPosts();

    } catch (err) {

      status("Publish error: " + err.message);

    } finally {

      btn.disabled = false;

    }
  };
  // B NEWS LIVE TV ADMIN SETTINGS
  const liveSettingsRef = doc(db, "settings", "liveTv");

  async function loadLiveSettings() {
    try {
      const snap = await getDoc(liveSettingsRef);
      const data = snap.exists() ? snap.data() : {};

      $("liveUrl").value = data.liveUrl || "";
      $("liveLogo").value = data.logoUrl || "";
      $("breakingText").value = data.tickerText || "";
      $("liveEnabled").checked = data.enabled === true;
    } catch (e) {
      status("LIVE Settings Error: " + e.message);
    }
  }

  $("saveLiveBtn").onclick = async () => {
    try {
      await setDoc(liveSettingsRef, {
        liveUrl: $("liveUrl").value.trim(),
        logoUrl: $("liveLogo").value.trim(),
        tickerText: $("breakingText").value.trim(),
        enabled: $("liveEnabled").checked,
        updatedAt: serverTimestamp()
      });

      status("B NEWS LIVE TV Settings సేవ్ అయ్యాయి.");
    } catch (e) {
      status("LIVE Save Error: " + e.message);
    }
  };}
