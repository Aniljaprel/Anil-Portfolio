(() => {
  const $ = (s) => document.querySelector(s);
  const progress = $("#progress"), nav = $("#nav"), menuToggle = $("#menuToggle");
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
  const openModal = () => { modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); };
  const closeModal = () => { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); };
  $("#adminOpen").addEventListener("click", openModal);
  $("#adminClose").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  const defaults = {
    heroIntro: "I build thoughtful digital experiences through clean interfaces, practical problem-solving and a passion for technology.",
    aboutText: "I am an IT professional with a Bachelor of Computer Applications background and hands-on experience in frontend development and IT support.",
    profilePhoto: ""
  };
  let supabase = null, currentUser = null, contentState = { ...defaults };
  const config = window.PORTFOLIO_CONFIG || {};
  const configured = config.supabaseUrl && config.supabaseAnonKey &&
    !config.supabaseUrl.includes("YOUR_") && !config.supabaseAnonKey.includes("YOUR_");
  if (configured && window.supabase) supabase = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);

  const message = (el, text, isError = false) => {
    el.textContent = text;
    el.style.color = isError ? "#ff9d9d" : "var(--accent)";
  };
  function applyContent(data = {}) {
    contentState = { ...defaults, ...data };
    $("#heroIntro").textContent = contentState.heroIntro;
    $("#aboutText").textContent = contentState.aboutText;
    const img = $("#profilePhoto"), initials = $(".avatar-initials");
    if (contentState.profilePhoto) {
      img.src = contentState.profilePhoto; img.hidden = false; initials.hidden = true;
    } else {
      img.removeAttribute("src"); img.hidden = true; initials.hidden = false;
    }
  }
  async function loadPublicContent() {
    if (!supabase) return;
    const { data, error } = await supabase.from("site_content").select("content").eq("id", "portfolio").maybeSingle();
    if (!error && data?.content) applyContent(data.content);
  }
  async function checkAdmin(user) {
    const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
    if (error || !data) throw new Error("This account does not have administrator access.");
  }
  function showEditor(data) {
    $("#loginForm").hidden = true; $("#adminEditor").hidden = false;
    $("#editHeroIntro").value = data.heroIntro || "";
    $("#editAboutText").value = data.aboutText || "";
    $("#profilePhotoInput").value = "";
  }
  function showLogin() { $("#loginForm").hidden = false; $("#adminEditor").hidden = true; }

  $("#loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("#loginMessage");
    if (!supabase) {
      message(msg, "Admin login setup is incomplete. Configure Supabase in config.js and run supabase/schema.sql first.", true);
      return;
    }
    message(msg, "Signing in…");
    const { data, error } = await supabase.auth.signInWithPassword({
      email: $("#adminEmail").value.trim(), password: $("#adminPassword").value
    });
    if (error) return message(msg, error.message, true);
    try {
      await checkAdmin(data.user); currentUser = data.user;
      const { data: row, error: readError } = await supabase.from("site_content").select("content").eq("id", "portfolio").maybeSingle();
      if (readError) throw readError;
      const saved = { ...defaults, ...(row?.content || {}) };
      applyContent(saved); showEditor(saved); message(msg, "Signed in successfully.");
    } catch (err) {
      await supabase.auth.signOut(); currentUser = null; message(msg, err.message, true);
    }
  });

  $("#saveContent").addEventListener("click", async () => {
    const msg = $("#saveMessage");
    if (!supabase || !currentUser) return message(msg, "Please sign in again.", true);
    const next = {
      ...contentState,
      heroIntro: $("#editHeroIntro").value.trim(),
      aboutText: $("#editAboutText").value.trim()
    };
    if (!next.heroIntro || !next.aboutText) return message(msg, "Please fill in both text fields.", true);
    const file = $("#profilePhotoInput").files[0];
    if (file) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
        return message(msg, "Please choose a JPG, PNG or WebP image.", true);
      if (file.size > 5 * 1024 * 1024) return message(msg, "Photo must be 5 MB or smaller.", true);
      message(msg, "Uploading profile photo…");
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = "profile/" + currentUser.id + "-" + Date.now() + "." + ext;
      const { error: uploadError } = await supabase.storage.from("portfolio-assets").upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) return message(msg, "Photo upload failed: " + uploadError.message, true);
      const { data: publicData } = supabase.storage.from("portfolio-assets").getPublicUrl(path);
      next.profilePhoto = publicData.publicUrl;
    }
    message(msg, "Saving changes…");
    const { error } = await supabase.from("site_content").upsert({
      id: "portfolio", content: next, updated_at: new Date().toISOString()
    });
    if (error) return message(msg, "Save failed: " + error.message, true);
    applyContent(next); message(msg, "Saved and published successfully.");
  });

  $("#signOut").addEventListener("click", async () => {
    if (supabase) await supabase.auth.signOut();
    currentUser = null; showLogin(); $("#loginForm").reset();
    message($("#loginMessage"), "You have signed out.");
  });
  if (supabase) loadPublicContent();
})();