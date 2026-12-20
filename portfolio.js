{
  const stack = document.querySelector(".cover-portrait");
  const outfits = ["center", "right", "left"].map(slot =>
    stack.querySelector('[data-slot="' + slot + '"]')
  );
  outfits.splice(2, 0, ...stack.querySelectorAll("[hidden]"));
  let currentOutfit = 0;

  // Hand control back to the carousel immediately if someone interacts mid-entrance.
  const finishEntrance = () => stack.classList.add("opened");
  stack.addEventListener("animationend", event => {
    if (event.animationName === "outfit-fan") finishEntrance();
  });
  stack.addEventListener("pointerdown", finishEntrance, {once:true});
  stack.addEventListener("focusin", finishEntrance, {once:true});

  function rotateOutfits(step) {
    currentOutfit = (currentOutfit + step + outfits.length) % outfits.length;
    outfits.forEach((photo, index) => {
      const offset = (index - currentOutfit + outfits.length) % outfits.length;
      const slot = offset === 0 ? "center" : offset === 1 ? "right" :
        offset === outfits.length - 1 ? "left" : null;
      const entering = photo.hidden;
      photo.hidden = !slot;
      photo.setAttribute("aria-pressed", String(offset === 0));
      if (!slot) {
        delete photo.dataset.slot;
        return;
      }
      photo.dataset.slot = slot;
      if (entering && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        photo.animate([{opacity:0,translate:Math.sign(step) * -12 + "% 0"},{opacity:1,translate:"0 0"}],
          {duration:450,easing:"ease-out"});
      }
    });
    outfits[currentOutfit].focus({preventScroll:true});
  }
  let drag = null;
  let suppressClick = false;
  stack.addEventListener("pointerdown", event => {
    if (drag || !event.isPrimary || event.button !== 0 || !event.target.closest(".intro-photo")) return;
    suppressClick = false;
    drag = {
      id:event.pointerId, x:event.clientX, y:event.clientY, start:event.timeStamp,
      distance:outfits[currentOutfit].offsetWidth * .62, progress:0, active:false
    };
  });
  stack.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.active) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        drag = null;
        return;
      }
      stack.setPointerCapture(event.pointerId);
      stack.classList.add("is-dragging");
      drag.active = true;
      suppressClick = true;
    }
    drag.progress = Math.max(-1, Math.min(1, dx / drag.distance));
    for (const photo of outfits) {
      if (photo.hidden) continue;
      const base = {left:-1, center:0, right:1}[photo.dataset.slot];
      const position = base + drag.progress;
      const depth = Math.abs(position);
      const slide = Math.max(-1, Math.min(1, position));
      photo.style.setProperty("--shift", slide * 62 + "%");
      photo.style.setProperty("--tilt", slide * 6 + "deg");
      photo.style.setProperty("--size", 1 - depth * .16);
      photo.style.opacity = Math.min(1, 2 - depth);
      photo.style.zIndex = depth <= .5 ? 2 : 1;
    }
  });
  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    // Touch capture moves from the tapped button to the stack during a swipe.
    if (event.type === "lostpointercapture" && event.target !== stack) return;
    const gesture = drag;
    drag = null;
    if (!gesture.active) return;
    const dx = gesture.progress * gesture.distance;
    const flick = Math.abs(dx) > 20 && Math.abs(dx) / Math.max(1, event.timeStamp - gesture.start) > .45;
    stack.classList.remove("is-dragging");
    for (const photo of outfits) {
      for (const key of ["--shift","--tilt","--size","opacity","z-index"]) photo.style.removeProperty(key);
    }
    if (event.type === "pointerup" && (Math.abs(gesture.progress) >= .28 || flick)) {
      rotateOutfits(-Math.sign(dx));
    }
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    window.addEventListener(type, finishDrag);
  }
  stack.addEventListener("click", event => {
    if (suppressClick && event.detail) return;
    const photo = event.target.closest(".intro-photo");
    if (photo) rotateOutfits(photo.dataset.slot === "left" ? -1 : 1);
  });
  stack.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      rotateOutfits(event.key === "ArrowLeft" ? -1 : 1);
    }
    if (event.key === "Escape") rotateOutfits(-currentOutfit);
  });

  const socials = [
    ["Instagram", "https://www.instagram.com/wanderglambites"],
    ["TikTok", "https://www.tiktok.com/@wanderglambites"],
    ["Threads", "https://www.threads.com/@wanderglambites"]
  ];
  const reels = {
    "Body Care": ["DeY-aXIyGVj", "DZw9jc7zTsT", "DdVYJ4SzyjG"],
    "Skincare": ["DTkvRiDEpwG", "DeRTDjaz1Kg", "Dfv33L7zWxS"],
    "Hair Care": ["DdqnxbST4X3", "DewJJ5lzIZa", "DfrXjShy8K0"],
    "Fashion": ["DZB3FfWzhma", "DafM5HmTKPO", "DbM6GE9T7Ra"],
    "Beauty": ["DZ91eYvTmVh", "Dd068NdTZ9d", "DbkuYQwTObD"],
    "Lifestyle": ["Db0LJNYTGf7", "DcXlJ42zHyt", "DdtMj5XzgFx"]
  };
  const featuredReels = ["Dfv33L7zWxS", "DfrXjShy8K0", "DZB3FfWzhma"];
  const $ = id => document.getElementById(id);

  const clock = $("malaysia-time");
  const malaysiaTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kuala_Lumpur", hour12: true,
    hour: "numeric", minute: "2-digit", second: "2-digit"
  });
  let tick;
  function updateClock() {
    clearTimeout(tick);
    if (document.hidden) return;
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = malaysiaTime.format(now);
    tick = setTimeout(updateClock, 1000 - now.getMilliseconds());
  }
  document.addEventListener("visibilitychange", updateClock);
  updateClock();

  // Original-color platform marks from homarr-labs/dashboard-icons.
  const socialIcons = {
    Instagram: "assets/images/instagram.png",
    TikTok: "assets/images/tiktok.png",
    Threads: "assets/images/threads.png"
  };
  $("soc").innerHTML = socials.map(([name,url]) => `
    <a href="${url}" aria-label="${name}" target="_blank" rel="noopener">
      <img src="${socialIcons[name]}" width="30" height="30" alt="">
    </a>`).join("");

  // Outline paths from Phosphor Icons. See assets/phosphor.LICENSE.txt.
  const footerMarks = {
    Instagram: "M176,24H80A56.06,56.06,0,0,0,24,80v96a56.06,56.06,0,0,0,56,56h96a56.06,56.06,0,0,0,56-56V80A56.06,56.06,0,0,0,176,24Zm40,152a40,40,0,0,1-40,40H80a40,40,0,0,1-40-40V80A40,40,0,0,1,80,40h96a40,40,0,0,1,40,40ZM128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm64-84a12,12,0,1,1-12-12A12,12,0,0,1,192,76Z",
    TikTok: "M224,72a48.05,48.05,0,0,1-48-48,8,8,0,0,0-8-8H128a8,8,0,0,0-8,8V156a20,20,0,1,1-28.57-18.08A8,8,0,0,0,96,130.69V88a8,8,0,0,0-9.4-7.88C50.91,86.48,24,119.1,24,156a76,76,0,0,0,152,0V116.29A103.25,103.25,0,0,0,224,128a8,8,0,0,0,8-8V80A8,8,0,0,0,224,72Zm-8,39.64a87.19,87.19,0,0,1-43.33-16.15A8,8,0,0,0,160,102v54a60,60,0,0,1-120,0c0-25.9,16.64-49.13,40-57.6v27.67A36,36,0,1,0,136,156V32h24.5A64.14,64.14,0,0,0,216,87.5Z",
    Threads: "M186.42,123.65a63.81,63.81,0,0,0-11.13-6.72c-4-29.89-24-39.31-33.1-42.07-19.78-6-42.51,1.19-52.85,16.7a8,8,0,0,0,13.32,8.88c6.37-9.56,22-14.16,34.89-10.27,9.95,3,16.82,10.3,20.15,21a81.05,81.05,0,0,0-15.29-1.43c-13.92,0-26.95,3.59-36.67,10.1C94.3,127.57,88,139,88,152c0,20.58,15.86,35.52,37.71,35.52a48,48,0,0,0,34.35-14.81c6.44-6.7,14-18.36,15.61-37.1.38.26.74.53,1.1.8C186.88,144.05,192,154.68,192,168c0,19.36-20.34,48-64,48-26.73,0-45.48-8.65-57.34-26.44C60.93,175,56,154.26,56,128s4.93-47,14.66-61.56C82.52,48.65,101.27,40,128,40c32.93,0,54,13.25,64.53,40.52a8,8,0,1,0,14.93-5.75C194.68,41.56,167.2,24,128,24,96,24,72.19,35.29,57.34,57.56,45.83,74.83,40,98.52,40,128s5.83,53.17,17.34,70.44C72.19,220.71,96,232,128,232c30.07,0,48.9-11.48,59.4-21.1C200.3,199.08,208,183,208,168,208,149.66,200.54,134.32,186.42,123.65Zm-37.89,38a31.94,31.94,0,0,1-22.82,9.9c-10.81,0-21.71-6-21.71-19.52,0-12.63,12-26.21,38.41-26.21A63.88,63.88,0,0,1,160,128.24C160,142.32,156,153.86,148.53,161.62Z"
  };
  $("footer-socials").insertAdjacentHTML("beforeend", socials.map(([name, url]) => `
    <a href="${url}" aria-label="${name}" target="_blank" rel="noopener">
      <svg aria-hidden="true" viewBox="0 0 256 256"><path d="${footerMarks[name]}"/></svg>
    </a>`).join(""));

  // Keep a brief trail of outlined letters behind a moving pointer.
  const wordmark = document.querySelector(".footer-name");
  const letters = Array.from(wordmark.textContent, char => {
    const cell = document.createElement("span");
    const glyph = document.createElement("span");
    cell.className = "footer-letter";
    glyph.textContent = char;
    cell.append(glyph);
    if (char === " ") return cell;

    let timer;
    cell.addEventListener("pointerenter", () => {
      clearTimeout(timer);
      cell.classList.add("turned");
    });
    cell.addEventListener("pointerleave", () => {
      timer = setTimeout(() => cell.classList.remove("turned"), 640);
    });
    return cell;
  });
  wordmark.replaceChildren(...letters);
  // A swipe can start on a letter or in the space between the words.
  wordmark.addEventListener("pointerdown", ({target, pointerId}) => {
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
  });

  // Same-page navigation stays in sync with both manual scrolling and deep links.
  const nav = $("navigation");
  const links = Array.from(nav.querySelectorAll("a"));
  const sections = links.map(link => $(link.hash.slice(1)));
  const header = document.querySelector(".bar");
  const mobile = matchMedia("(max-width:760px)");
  const menu = $("mobile-menu");
  const opener = header.querySelector(".menu-open");
  const aboutTitle = document.querySelector(".about-copy h2");
  function arrangePage() {
    if (menu.open) menu.close();
    if (mobile.matches) {
      menu.append(nav);
      document.querySelector(".intro-specialties").after(stack);
      document.querySelector(".about-photos").before(aboutTitle);
    } else {
      header.querySelector(".masthead").append(nav);
      document.querySelector(".intro-copy").after(stack);
      document.querySelector(".about-copy").prepend(aboutTitle);
    }
    centerNavigation();
  }
  opener.addEventListener("click", () => {
    menu.showModal();
    opener.setAttribute("aria-expanded", "true");
  });
  menu.addEventListener("close", () => opener.setAttribute("aria-expanded", "false"));
  menu.addEventListener("click", event => {
    if (event.target.closest("a,button") || event.clientX < menu.getBoundingClientRect().left) menu.close();
  });
  let current = 0;
  function centerNavigation() {
    if (mobile.matches) {
      nav.style.transform = "";
      links.forEach((link,i) => {
        link.inert = false;
        delete link.dataset.distance;
        if (i === current) link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      });
      return;
    }
    const width = nav.parentElement.clientWidth;
    const sizes = links.map(link => ({width:link.offsetWidth, left:link.offsetLeft}));
    const active = sizes[current];
    const offset = (width - active.width) / 2 - active.left;
    nav.style.transform = `translateX(${offset}px)`;
    links.forEach((link, i) => {
      const distance = Math.abs(i - current);
      const left = offset + sizes[i].left;
      link.dataset.distance = distance;
      // Suppress partial labels at the edges of narrow screens.
      link.inert = distance > 2 || left < 0 || left + sizes[i].width > width;
      if (i === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  arrangePage();
  mobile.addEventListener("change", arrangePage);
  const navSize = new ResizeObserver(centerNavigation);
  navSize.observe(nav);
  navSize.observe(header);
  document.fonts.ready.then(() => {
    centerNavigation();
    requestAnimationFrame(() => nav.classList.add("ready"));
  });
  // Center the selected link once, even when smooth scrolling crosses several sections.
  let jumpTimer = null;
  // Resolve the browser's initial hash/restored position before enabling smooth
  // navigation. Otherwise a direct link can play every entrance on its way down.
  window.addEventListener("pageshow", () => {
    requestAnimationFrame(() => document.documentElement.classList.add("smooth-nav"));
  });
  function finishJump() {
    clearTimeout(jumpTimer);
    jumpTimer = null;
    trackSection();
    revealVisibleRows();
    revealDetails();
  }
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const target = links.findIndex(link => link.hash === anchor.hash);
    if (target < 0) return;
    current = target;
    centerNavigation();
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(finishJump, 350);
  });
  nav.addEventListener("keydown", event => {
    if (mobile.matches) return;
    const i = links.indexOf(event.target);
    if (i < 0) return;
    const target = {ArrowLeft:i - 1, ArrowRight:i + 1, Home:0, End:links.length - 1}[event.key];
    if (!links[target]) return;
    event.preventDefault();
    current = target;
    centerNavigation();
    links[target].focus({preventScroll:true});
    links[target].click();
  });
  let updating = false, sectionTops = [], marker = 0, bottomLimit = 0;
  function measureSections() {
    const top = scrollY;
    sectionTops = sections.map(section => section.getBoundingClientRect().top + top);
    marker = header.offsetHeight + Math.min(170, innerHeight * .2);
    bottomLimit = document.documentElement.scrollHeight - innerHeight - 1;
    trackSection();
  }
  function trackSection() {
    if (updating) return;
    updating = true;
    requestAnimationFrame(() => {
      const top = scrollY;
      let index = 0;
      sectionTops.forEach((position, i) => {
        if (position <= top + marker) index = i;
      });
      if (Math.ceil(top) >= bottomLimit) index = links.length - 1;
      if (index !== current) {
        current = index;
        centerNavigation();
      }
      updating = false;
    });
  }
  addEventListener("scroll", () => {
    if (jumpTimer === null) return trackSection();
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(finishJump, 180);
  }, {passive:true});
  addEventListener("resize", measureSections);
  const sectionSize = new ResizeObserver(measureSections);
  for (const node of [document.body, header, ...sections]) sectionSize.observe(node);
  measureSections();

  // Each edge follows its own passage through the viewport, in either direction.
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  // Loading an asset doesn't start its animation. Keep loops at their last
  // position when they leave the viewport, including in a background tab.
  const visibleElements = new Set();
  function syncMotion(element) {
    const active = visibleElements.has(element) && !document.hidden;
    if (active) element.classList.add("has-entered");
    element.classList.toggle("in-view", active);
  }
  const motionObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= .05) visibleElements.add(entry.target);
      else visibleElements.delete(entry.target);
      syncMotion(entry.target);
    }
  }, {threshold:.05});
  for (const el of document.querySelectorAll(".intro-copy, .cover-portrait, .trow, .back-top")) {
    if (el.closest("#intro") && !location.hash) {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > header.offsetHeight) {
        visibleElements.add(el);
        syncMotion(el);
      }
    }
    motionObserver.observe(el);
  }
  document.addEventListener("visibilitychange", () => {
    visibleElements.forEach(syncMotion);
    if (!document.hidden) revealVisibleRows();
  });
  const about = $("about");
  const photos = about.querySelector(".about-photos");
  photos.replaceChildren(...shuffled(photos.children));
  // Keep media loading independent of the one-time entrance for each visible item.
  const pendingDetails = new Set();
  function revealDetails() {
    if (document.hidden) return;
    const top = header.offsetHeight;
    const visible = [...pendingDetails].filter(el => {
      if (jumpTimer !== null && !sections[current].contains(el)) return false;
      const rect = el.getBoundingClientRect();
      return Math.min(innerHeight,rect.bottom) - Math.max(top,rect.top) >= rect.height * .15;
    });
    visible.forEach((el,i) => {
      detailObserver.unobserve(el);
      pendingDetails.delete(el);
      el.style.setProperty("--entry-delay", Math.min(i,6) * 65 + "ms");
      el.classList.replace("detail-waiting","detail-enter");
    });
  }
  const detailObserver = new IntersectionObserver(revealDetails, {threshold:[0,.16,.5,1]});
  if (!motion.matches) {
    for (const el of document.querySelectorAll("#about h2, .about-photos img, .about-copy > :not(h2), #contact .wrap > div > *, #form > *")) {
      el.classList.add("detail-waiting");
      pendingDetails.add(el);
      detailObserver.observe(el);
    }
    document.addEventListener("visibilitychange", revealDetails);
    window.addEventListener("scrollend", revealDetails);
  }
  const blush = $("wave-blush");
  const topEdge = {band: $("wave-band"), thread: $("wave-thread"), side: 1};
  const bottomEdge = {band: $("wave-band-bottom"), thread: $("wave-thread-bottom"), side: -1};
  let waveFrame = null;

  // Match the slope at every join. Both fills reuse exactly the same curve.
  function waveCurve(center, amplitude, phase) {
    const step = 1440 / 6;
    const angle = Math.PI * 2.1 / 6;
    let forward = "", reverse = "";
    let previous, outgoing;
    for (let i = 0; i <= 6; i++) {
      const x = i * step;
      const theta = phase + angle * i;
      const y = center + amplitude * Math.sin(theta);
      const tangent = amplitude * Math.cos(theta) * angle / 3;
      const point = `${x} ${y.toFixed(2)}`;
      if (i === 0) {
        forward = point;
      } else {
        const incoming = `${x - step / 3} ${(y - tangent).toFixed(2)}`;
        forward += ` C${outgoing} ${incoming} ${point}`;
        reverse = ` C${incoming} ${outgoing} ${previous}` + reverse;
      }
      previous = point;
      outgoing = `${x + step / 3} ${(y + tangent).toFixed(2)}`;
    }
    return {forward, reverse: previous + reverse};
  }

  function updateEdge(edge, position, headerHeight, amplitude) {
    const start = Math.min(innerHeight, position + scrollY);
    const distance = Math.max(1, start - headerHeight);
    const progress = motion.matches ? 0 : Math.min(1, Math.max(0, (start - position) / distance));
    if (edge.progress === progress && edge.amplitude === amplitude) return false;
    edge.progress = progress;
    edge.amplitude = amplitude;

    const {side} = edge;
    const center = side === 1 ? amplitude + 20 : 980 - amplitude;
    const phase = -.5 + side * progress * Math.PI * 1.6;
    edge.curve = waveCurve(center, amplitude, phase);
    const trim = waveCurve(center - 7 * side, amplitude - 2, phase + .22 * side);
    const line = waveCurve(center, amplitude + 3, phase + .62 * side);
    edge.band.setAttribute("d", `M${trim.forward} L${edge.curve.reverse}Z`);
    edge.thread.setAttribute("d", `M${line.forward}`);
    return true;
  }

  function drawWave() {
    waveFrame = null;
    const {top, bottom, width} = about.getBoundingClientRect();
    const headerHeight = header.offsetHeight;
    const amplitude = Math.max(27, Math.min(43, width * .038));
    const upperChanged = updateEdge(topEdge, top, headerHeight, amplitude);
    const lowerChanged = updateEdge(bottomEdge, bottom, headerHeight, amplitude);
    if (upperChanged || lowerChanged) {
      blush.setAttribute("d", `M${topEdge.curve.forward} L${bottomEdge.curve.reverse}Z`);
    }
  }
  function scheduleWave() {
    if (waveFrame === null) waveFrame = requestAnimationFrame(drawWave);
  }
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) addEventListener("scroll", scheduleWave, {passive:true});
    else removeEventListener("scroll", scheduleWave);
    scheduleWave();
  }, {rootMargin:"120px 0px"}).observe(about);
  addEventListener("resize", scheduleWave);
  motion.addEventListener("change", scheduleWave);
  const waveSize = new ResizeObserver(scheduleWave);
  waveSize.observe($("intro"));
  waveSize.observe(about);
  scheduleWave();

  const gallery = $("roll");
  const albums = $("albums");
  const rollToggle = $("roll-toggle");
  let album = "All";
  let expanded = false;
  let columnCount = 0;
  albums.innerHTML = ["All", ...Object.keys(reels)].map(name =>
    `<button type="button" aria-pressed="${name === album}" aria-controls="roll">${name}</button>`
  ).join("");

  function shuffled(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function albumVideos() {
    if (album !== "All") return reels[album].map(id => ({id, label:album}));
    const groups = Object.entries(reels).map(([label, ids]) =>
      shuffled(ids).map(id => ({id, label}))
    );
    const videos = groups.flat();
    const ordered = featuredReels.map(id => videos.find(video => video.id === id)).filter(Boolean);
    const remaining = groups.map(group => group.filter(video => !ordered.includes(video)));

    // Mix categories across the widest desktop row, shuffling equally full groups.
    while (remaining.some(group => group.length)) {
      const recent = ordered.slice(-4).map(video => video.label);
      const choices = shuffled(remaining.filter(group => group.length)).sort((a, b) => b.length - a.length);
      const next = choices.find(group => !recent.includes(group[0].label)) || choices[0];
      ordered.push(next.pop());
    }
    return ordered;
  }

  // Keep Instagram as an on-demand fallback if a local video can't be decoded.
  function showPreview(frame, id, label) {
    const cover = document.createElement("button");
    cover.className = "cover";
    cover.type = "button";
    cover.setAttribute("aria-label", "Open Instagram preview for " + label);
    cover.innerHTML = `<img loading="lazy" alt="" src="assets/covers/${id}.jpg"><span>Instagram preview</span>`;
    frame.className = "reel-media";
    frame.removeAttribute("role");
    frame.removeAttribute("aria-label");
    frame.replaceChildren(cover);
    cover.addEventListener("click", () => {
      const embed = document.createElement("iframe");
      embed.title = "Robin Leslie — " + label + " on Instagram";
      embed.src = `https://www.instagram.com/reel/${id}/embed/`;
      embed.allow = "autoplay; fullscreen; picture-in-picture";
      embed.allowFullscreen = true;
      embed.scrolling = "no";
      const close = document.createElement("button");
      close.className = "embed-close";
      close.textContent = "Close";
      close.addEventListener("click", () => {
        frame.replaceChildren(cover);
        cover.focus({preventScroll:true});
      });
      frame.replaceChildren(embed, close);
      close.focus({preventScroll:true});
    });
  }

  // Fetch cover images first, then prepare durations and seeking independently
  // of scroll. Playback still requires a click or tap.
  window.addEventListener("load", () => {
    for (const video of gallery.querySelectorAll("video")) video.preload = "metadata";
  }, {once:true});
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && !entry.target.closest(":fullscreen")) entry.target.pause();
    }
  });
  gallery.addEventListener("play", event => {
    if (event.target.paused) return;
    for (const video of gallery.querySelectorAll("video")) {
      if (video !== event.target) video.pause();
    }
  }, true);

  // Wait for a meaningful slice of a row, not just an edge touching the screen.
  // A navigation jump past Works must not consume its first entrance.
  const pendingRows = new Map();
  const rowThreshold = .16;
  function revealVisibleRows() {
    if (document.hidden || !pendingRows.size || (jumpTimer !== null && sections[current] !== $("work"))) return;
    const top = header.offsetHeight;
    const visible = [];
    for (const target of pendingRows.keys()) {
      const rect = target.getBoundingClientRect();
      const shown = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, top);
      if (rect.height && shown >= rect.height * rowThreshold - 1) visible.push(target);
    }
    let delay = 0;
    for (const target of visible) {
      const row = pendingRows.get(target);
      rowObserver.unobserve(target);
      pendingRows.delete(target);
      for (const card of row) {
        card.style.setProperty("--row-delay", delay + "ms");
        card.classList.replace("row-waiting", "row-revealed");
      }
      delay += 100;
    }
  }
  let rowObserver;
  function watchRowEdges() {
    rowObserver?.disconnect();
    rowObserver = new IntersectionObserver(revealVisibleRows, {
      threshold:rowThreshold, rootMargin:`-${header.offsetHeight}px 0px 0px`
    });
    for (const target of pendingRows.keys()) rowObserver.observe(target);
  }
  watchRowEdges();
  new ResizeObserver(watchRowEdges).observe(header);

  function queueRows(cards, replayFrom) {
    rowObserver.disconnect();
    rowObserver.takeRecords();
    pendingRows.clear();
    for (let i = 0; i < cards.length; i += columnCount) {
      const row = cards.slice(i, i + columnCount);
      const waiting = !row[0].hidden && !motion.matches &&
        (i >= replayFrom || !row.some(card => card.classList.contains("row-revealed")));
      for (const card of row) {
        if (waiting || card.hidden) card.classList.remove("row-revealed");
        card.classList.toggle("row-waiting", waiting);
      }
      if (waiting) {
        pendingRows.set(row[0], row);
        rowObserver.observe(row[0]);
      }
    }
  }

  function updateRows(replayFrom = 0) {
    const cards = Array.from(gallery.children);
    const limit = 2 * columnCount;
    const collapsible = album === "All" && cards.length > limit;
    const preview = collapsible && !expanded;
    cards.forEach((card, i) => {
      const partial = preview && i >= limit && i < limit + columnCount;
      card.hidden = preview && i >= limit + columnCount;
      card.inert = partial;
      card.classList.toggle("preview", partial);
      if (partial || card.hidden) card.querySelector("video")?.pause();
    });
    rollToggle.hidden = !collapsible;
    rollToggle.setAttribute("aria-expanded", String(expanded));
    rollToggle.textContent = expanded ? "Show less" : "View more";
    $("filter-status").textContent = preview
      ? `Showing ${limit} of ${cards.length} reels` : `${album} · ${cards.length} reels`;
    queueRows(cards, replayFrom);
  }

  // Read the actual grid so the preview remains at row three across breakpoints.
  function measureColumns() {
    return getComputedStyle(gallery).gridTemplateColumns.split(" ").length;
  }
  new ResizeObserver(() => {
    const columns = measureColumns();
    if (columns === columnCount) return;
    columnCount = columns;
    updateRows(Infinity); // Regroup pending cards without replaying visible ones.
  }).observe(gallery);

  rollToggle.addEventListener("click", event => {
    expanded = !expanded;
    updateRows(expanded ? 2 * columnCount : 0);
    if (expanded) {
      const next = gallery.children[2 * columnCount];
      if (event.detail === 0) next.querySelector("button, a")?.focus({preventScroll:true});
      else rollToggle.blur();
    } else {
      rollToggle.scrollIntoView({block:"center", behavior:"instant"});
    }
  });

  function drawRoll() {
    expanded = false;
    visibility.disconnect();
    for (const video of gallery.querySelectorAll("video")) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    gallery.replaceChildren();
    for (const button of albums.children) {
      button.setAttribute("aria-pressed", button.textContent === album);
    }
    const items = albumVideos();
    for (const {id, label} of items) {
      const card = document.createElement("article");
      card.className = "reel";
      card.innerHTML = `
        <div class="reel-media"></div>
        <footer><span>${label}</span>
          <a href="https://www.instagram.com/reel/${id}/" target="_blank" rel="noopener noreferrer"
             aria-label="View original post on Instagram — ${label}">View original post</a>
        </footer>`;
      const frame = card.firstElementChild;
      const video = document.createElement("video");
      video.title = "Robin Leslie — " + label;
      video.controls = true;
      video.playsInline = true;
      video.preload = document.readyState === "complete" ? "metadata" : "none";
      video.poster = `assets/covers/${id}.webp`;
      video.addEventListener("error", () => {
        if (!video.isConnected) return;
        visibility.unobserve(video);
        showPreview(frame, id, label);
      }, {once:true});
      video.src = `assets/reels/${id}.mp4`;
      frame.append(video);
      gallery.append(card);
      window.enhanceReel?.(video);
      visibility.observe(video);
    }
    columnCount = measureColumns();
    updateRows();
  }
  let filterFrame;
  function stopFilterMotion() {
    cancelAnimationFrame(filterFrame);
  }
  albums.addEventListener("pointerdown", stopFilterMotion);
  albums.addEventListener("wheel", stopFilterMotion, {passive:true});
  function centerFilter(button, animate = false) {
    stopFilterMotion();
    if (!mobile.matches) return;
    const row = albums.getBoundingClientRect();
    const item = button.getBoundingClientRect();
    const start = albums.scrollLeft;
    const distance = item.left - row.left + (item.width - row.width) / 2;
    if (!animate || motion.matches) {
      albums.scrollLeft = start + distance;
      return;
    }
    const begin = performance.now();
    function glide(now) {
      const t = Math.min(1, Math.max(0, (now - begin) / 320));
      albums.scrollLeft = start + distance * (1 - (1 - t) ** 3);
      if (t < 1) filterFrame = requestAnimationFrame(glide);
    }
    filterFrame = requestAnimationFrame(glide);
  }
  const filterSize = new ResizeObserver(() => {
    if (!mobile.matches) return;
    // Leave enough room to center even the two end filters.
    albums.style.setProperty("--first-half", albums.firstElementChild.offsetWidth / 2 + "px");
    albums.style.setProperty("--last-half", albums.lastElementChild.offsetWidth / 2 + "px");
    centerFilter(albums.querySelector('[aria-pressed="true"]'));
  });
  filterSize.observe(albums);
  for (const button of albums.children) filterSize.observe(button);
  albums.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.textContent !== album || album === "All") {
      album = button.textContent;
      drawRoll();
    }
    requestAnimationFrame(() => centerFilter(button, true));
  });
  drawRoll();
  motion.addEventListener("change", () => queueRows([...gallery.children], Infinity));

  // Repeat each row for the continuous loop, keeping one accessible copy.
  for (const track of document.querySelectorAll(".tcards .track")) {
    const cards = [...track.children];
    const review = document.createElement("dialog");
    review.className = "full-review";
    review.setAttribute("aria-label", "Full testimonial");
    const closeReview = document.createElement("button");
    closeReview.type = "button";
    closeReview.textContent = "Close";
    closeReview.addEventListener("click", () => review.close());
    document.body.append(review);
    for (const card of cards.filter(card => card.classList.contains("tc-letter"))) {
      const excerpt = document.createElement("div");
      excerpt.className = "review-text";
      excerpt.append(...card.querySelectorAll("blockquote"));
      const read = document.createElement("button");
      read.type = "button";
      read.className = "read-review";
      read.textContent = "Read full review";
      read.setAttribute("aria-haspopup", "dialog");
      card.append(excerpt, read);
    }
    track.addEventListener("click", event => {
      const read = event.target.closest(".read-review");
      if (!read) return;
      const full = read.closest("figure").cloneNode(true);
      full.removeAttribute("aria-hidden");
      full.querySelector("button").remove();
      review.replaceChildren(closeReview, full);
      review.showModal();
      review.scrollTop = 0;
    });
    for (const card of cards) {
      const copy = card.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      copy.querySelector("button")?.setAttribute("tabindex", "-1");
      track.append(copy);
    }

    const fallbackIcon = track.querySelector('figcaption svg use[href="#anonymous-profile"]')?.parentElement;
    if (fallbackIcon) {
      for (const image of track.querySelectorAll("figcaption img")) {
        const useFallback = () => image.replaceWith(fallbackIcon.cloneNode(true));
        if (image.complete && !image.naturalWidth) useFallback();
        else image.addEventListener("error", useFallback, {once:true});
      }
    }

    const row = track.parentElement;
    let drag = null;

    // Keep the original six cards' 124-second pace as more reviews are added.
    if (cards.length > 6) {
      new ResizeObserver(() => {
        const start = cards[0].getBoundingClientRect().left;
        const originalWidth = cards[6].getBoundingClientRect().left - start;
        const loopWidth = track.getBoundingClientRect().width / 2;
        if (originalWidth > 0) track.style.setProperty("--loop-time", 124 * loopWidth / originalWidth + "s");
      }).observe(track);
    }

    // Seek the existing animation so releasing a drag preserves its position and speed.
    function startScrub() {
      const animation = track.getAnimations().find(a => a.animationName === "slide-left");
      if (!animation) {
        const left = row.scrollLeft;
        return distance => { row.scrollLeft = left + distance; };
      }
      const width = track.getBoundingClientRect().width / 2;
      const duration = animation.effect.getTiming().duration;
      const start = animation.currentTime;
      return distance => {
        const time = start + distance * duration / width;
        animation.currentTime = ((time % duration) + duration) % duration;
      };
    }

    row.addEventListener("pointerdown", event => {
      if (event.target.closest(".read-review")) return;
      if (!event.isPrimary || event.button !== 0 || drag) return;
      if (motion.matches && event.pointerType === "touch") return;
      row.setPointerCapture(event.pointerId);
      row.classList.add("is-dragging");
      drag = {id: event.pointerId, x: event.clientX, seek: startScrub()};
    });
    row.addEventListener("pointermove", event => {
      if (drag?.id === event.pointerId) drag.seek(drag.x - event.clientX);
    });
    row.addEventListener("lostpointercapture", event => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      row.classList.remove("is-dragging");
    });
    row.addEventListener("keydown", event => {
      if (drag || motion.matches || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
      startScrub()(event.key === "ArrowRight" ? step : -step);
    });
  }

  const copyEmail = $("copy-email");
  const copyFeedback = $("copy-feedback");
  const address = $("email-address");
  let feedbackTimer;
  copyEmail.addEventListener("click", async () => {
    clearTimeout(feedbackTimer);
    try {
      await navigator.clipboard.writeText(address.textContent);
      copyEmail.classList.add("copied");
      copyFeedback.textContent = "Copied!";
    } catch {
      window.getSelection()?.selectAllChildren(address);
      copyEmail.classList.remove("copied");
      copyFeedback.textContent = "Copy the selected email";
    }
    feedbackTimer = setTimeout(() => {
      copyEmail.classList.remove("copied");
      copyFeedback.textContent = "";
    }, 2200);
  });

  const message = $("e-msg");
  const messageCount = $("message-count");
  function updateMessageCount() {
    const used = message.value.length;
    messageCount.textContent = used.toLocaleString("en-US") + " / " + message.maxLength.toLocaleString("en-US");
    messageCount.classList.toggle("at-limit", used >= message.maxLength);
  }
  message.addEventListener("input", updateMessageCount);
  addEventListener("pageshow", updateMessageCount);
  updateMessageCount();

  $("form").addEventListener("submit", e => {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const brand = fields.get("brand").trim();
    const subject = brand ? `UGC collaboration inquiry from ${brand}` : "UGC collaboration inquiry";
    const details = [`Name: ${fields.get("name").trim()}`, `Email: ${fields.get("email").trim()}`];
    if (brand) details.push(`Brand: ${brand}`);
    const inquiry = fields.get("message").trim().replace(/\r?\n/g, "\r\n");
    const body = [...details, "", inquiry].join("\r\n");
    $("status").textContent = "Send the draft from your email app to complete your inquiry.";
    location.href = `${document.querySelector(".mail").href}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}
