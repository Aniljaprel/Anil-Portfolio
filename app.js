(() => {
  const $ = (s) => document.querySelector(s);
  const progress = $("#progress");
  const nav = $("#nav");
  const menuToggle = $("#menuToggle");
  $("#year").textContent = new Date().getFullYear();
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? scrollY / max * 100 : 0) + "%";
  };
  addEventListener("scroll", updateProgress, { passive: true }); updateProgress();
  menuToggle.addEventListener("click", () => nav.classList.toggle("open"));
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add("visible"); observer.unobserve(entry.target); }
  }), { threshold: .12 });
  document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

  const modal = $("#adminModal");
  const openModal = () => { modal.classList.add("open"); modal.setAttribute("aria-hidden","false"); };
  const closeModal = () => { modal.classList.remove("open"); modal.setAttribute("aria-hidden","true"); };
  $("#adminOpen").addEventListener("click", openModal);
  $("#adminClose").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  const defaultContent = {
    heroIntro: "I build thoughtful digital experiences through clean interfaces, practical problem-solving and a passion for technology.",
    aboutText: "I am an IT professional with a Bachelor of Computer Applications background and hands-on experience in frontend development and IT support."
  };
  let supabase = null, currentUser = null;
  const config = window.PORTFOLIO_CONFIG || {};
  const configured = config.supabaseUrl && config.supabaseAnonKey &&
    !config.supabaseUrl.includes("YOUR_") && !config.supabaseAnonKey.includes("YOUR_");
  if (configured && window.supabase) supabase = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);

  async function loadPublicContent() {
    if (!supabase) return;
    const { data, error } = await supabase.from("site_content").select("content").eq("id","portfolio").maybeSingle();
    if (!error && data?.content) applyContent(data.content);
  }
  function applyContent(content) {
    if (typeof content.heroIntro === "string") $("#heroIntro").textContent = content.heroIntro;
    if (typeof content.aboutText === "string") $("#aboutText").textContent = content.aboutText;
  }
  const message = (el, text, isError = false) => { el.textContent = text; el.style.color = isError ? "#ff9d9d" : "var(--accent)"; };
  async function checkAdmin(user) {
    const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
    if (error || !data) throw new Error("This account does not have administrator access.");
  }
  function showEditor(content) {
    $("#loginForm").hidden = true; $("#adminEditor").hidden = false;
    $("#contentEditor").value = JSON.stringify(content || defaultContent, null, 2);
  }
  function showLogin() { $("#loginForm").hidden = false; $("#adminEditor").hidden = true; }
  $("#loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("#loginMessage");
    if (!supabase) { message(msg,"Admin login is not configured yet. Add your Supabase URL and anon key in config.js, then run supabase/schema.sql.",true); return; }
    const email = $("#adminEmail").value.trim(), password = $("#adminPassword").value;
    message(msg,"Signing in…");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { message(msg,error.message,true); return; }
    try {
      await checkAdmin(data.user); currentUser = data.user;
      const { data: row } = await supabase.from("site_content").select("content").eq("id","portfolio").maybeSingle();
      showEditor(row?.content || defaultContent); message(msg,"Signed in successfully.");
    } catch (err) {
      await supabase.auth.signOut(); message(msg,err.message,true);
    }
  });
  $("#saveContent").addEventListener("click", async () => {
    const msg = $("#saveMessage");
    if (!supabase || !currentUser) return message(msg,"Please sign in again.",true);
    let content;
    try { content = JSON.parse($("#contentEditor").value); }
    catch { return message(msg,"Invalid JSON. Please check the editor content.",true); }
    if (typeof content.heroIntro !== "string" || typeof content.aboutText !== "string")
      return message(msg,"Content must include heroIntro and aboutText text fields.",true);
    const { error } = await supabase.from("site_content").upsert({ id:"portfolio", content, updated_at:new Date().toISOString() });
    if (error) return message(msg,error.message,true);
    applyContent(content); message(msg,"Changes saved and published.");
  });
  $("#signOut").addEventListener("click", async () => {
    if (supabase) await supabase.auth.signOut();
    currentUser = null; showLogin(); $("#loginForm").reset(); message($("#loginMessage"),"You have signed out.");
  });
  if (supabase) loadPublicContent();
})();