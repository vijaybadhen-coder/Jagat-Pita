import { firebaseConfig } from "./firebase-config.js";

import {
  initializeApp, getApps
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";

import {
  getAuth, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

import {
  getFirestore, collection, addDoc,
  query, where, limit, onSnapshot,
  serverTimestamp, deleteDoc, doc
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const app = getApps().length
  ? getApps()[0]
  : initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);

function init() {
  const home = document.querySelector("#grb-home");
  if (!home || document.querySelector("#cloud-social")) return;

  const box = document.createElement("section");
  box.id = "cloud-social";

  box.innerHTML = `
    <h3>🙏 संगत की पोस्ट</h3>
    <textarea id="cloud-text"
      maxlength="2000"
      placeholder="जय गुरु रविदास जी 🙏">
    </textarea>
    <button id="cloud-publish">Publish Status</button>
    <p id="cloud-message" role="status"></p>
    <div id="cloud-feed"></div>
  `;

  const welcome = home.querySelector(".grb-welcome");

  if (welcome) {
    welcome.after(box);
  } else {
    home.prepend(box);
  }

  const text = box.querySelector("#cloud-text");
  const message = box.querySelector("#cloud-message");
  const feed = box.querySelector("#cloud-feed");
  const publish = box.querySelector("#cloud-publish");

  text.value = "";
  publish.disabled = true;

  let user = null;
  let unsubscribe = null;

  onAuthStateChanged(auth, current => {
    user = current;

    if (unsubscribe) unsubscribe();
    feed.replaceChildren();

    publish.disabled = !user;

    if (!user) {
      message.textContent = "पोस्ट करने के लिए Login करें।";

      const link = document.createElement("a");
      link.href = "./portal.html";
      link.textContent = " Login / Register";
      message.append(link);
      return;
    }

    message.textContent = "";

    const q = query(
      collection(db, "socialPosts"),
      where("approved", "==", true),
      limit(100)
    );

    unsubscribe = onSnapshot(q, snapshot => {
      feed.replaceChildren();

      const posts = snapshot.docs.sort((a,b) =>
        (b.data().createdAt?.seconds || 0) -
        (a.data().createdAt?.seconds || 0)
      );

      for (const item of posts) {
        const data = item.data();
        const card = document.createElement("article");
        card.className = "cloud-post";

        const title = document.createElement("strong");
        title.textContent = "🙏 संगत सदस्य";

        const content = document.createElement("p");
        content.textContent = data.text;

        card.append(title, content);

        if (data.uid === user?.uid) {
          const remove = document.createElement("button");
          remove.textContent = "Delete";

          remove.onclick = async () => {
            if (!confirm("Delete this post?")) return;

            try {
              await deleteDoc(doc(db,"socialPosts",item.id));
            } catch {
              message.textContent = "Delete failed.";
            }
          };

          card.append(remove);
        }

        feed.append(card);
      }
    }, () => {
      message.textContent = "Feed unavailable. Check Firebase rules.";
    });
  });

  publish.onclick = async () => {
    if (!user) return;

    const content = text.value.trim();
    if (!content || content.length > 2000) return;

    publish.disabled = true;

    try {
      await addDoc(collection(db,"socialPosts"), {
        uid: user.uid,
        text: content,
        approved: false,
        createdAt: serverTimestamp()
      });

      text.value = "";
      message.textContent =
        "पोस्ट Admin approval के लिए भेज दी गई है।";
    } catch {
      message.textContent = "Posting failed. Check Firebase rules.";
    } finally {
      publish.disabled = !user;
    }
  };
}

const observer = new MutationObserver(init);

observer.observe(document.body, {
  childList: true,
  subtree: true
});

init();
