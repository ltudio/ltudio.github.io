(() => {
  const root = document.documentElement;
  const bar = document.querySelector(".scroll-progress");
  let scrollOffset = 0;

  // Reading progress is independent of all optional motion features.
  function updateProgress() {
    scrollOffset = Math.max(0, Math.min(1, scrollY / innerHeight));
    if (!bar) return;
    const distance = root.scrollHeight - root.clientHeight;
    const fraction = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
    bar.style.transform = `scaleX(${fraction})`;
  }

  updateProgress();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  window.addEventListener("pageshow", updateProgress);
  if (typeof ResizeObserver === "function") new ResizeObserver(updateProgress).observe(document.body);

  if (typeof window.matchMedia !== "function") return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  if (typeof reduced.addEventListener !== "function" || typeof fine.addEventListener !== "function") return;
  const canvas = document.querySelector(".hero-stage");
  const title = document.querySelector("#studio-name");
  if (canvas && typeof title?.replaceChildren !== "function") return;

  // Never replay an entrance over content the visitor has already seen.
  const painted = performance.getEntriesByName?.("first-contentful-paint").length;
  const opening = !painted && performance.now() < 1000 && !scrollY && !location.hash
    && !document.hidden && !reduced.matches;
  if (opening) root.classList.add("is-opening");
  if (canvas) prepareHome();

  function updateMotion() {
    if (reduced.matches) root.classList.remove("is-opening");
    root.classList.toggle("has-motion", !reduced.matches);
    updateProgress();
  }
  updateMotion();
  reduced.addEventListener("change", updateMotion);
  window.addEventListener("pageshow", updateMotion);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateMotion();
  });
  if (canvas && typeof Path2D === "function" && typeof AbortController === "function") setupStage();

  function prepareTicker() {
    const track = document.querySelector(".ticker-track");
    if (getComputedStyle(track.parentElement).overflowX !== "clip") return;
    const copy = track.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track.after(copy);
  }

  function prepareHome() {
    if (opening) {
      title.setAttribute("aria-label", title.textContent);
      title.replaceChildren(...Array.from(title.textContent, (letter, index) => {
        const span = document.createElement("span");
        span.setAttribute("aria-hidden", "true");
        span.style.setProperty("--index", index);
        span.textContent = letter;
        return span;
      }));
    }
    prepareTicker();

    if (typeof IntersectionObserver === "function") {
      const reveal = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (!reduced.matches) entry.target.classList.add("is-in");
          reveal.unobserve(entry.target);
        }
      });
      document.querySelectorAll(".home h2, .about-copy, .game, .contact-copy").forEach(element => {
        if (opening || element.getBoundingClientRect().top >= innerHeight) reveal.observe(element);
      });
    }

    for (const button of document.querySelectorAll(".button")) {
      function reset() {
        button.style.removeProperty("--pull-x");
        button.style.removeProperty("--pull-y");
      }
      button.addEventListener("pointermove", event => {
        if (!fine.matches || reduced.matches || event.pointerType === "touch") return;
        const box = button.getBoundingClientRect();
        const pull = fraction => Math.max(-6, Math.min(6, (fraction - 0.5) * 12)) + "px";
        button.style.setProperty("--pull-x", pull((event.clientX - box.left) / box.width));
        button.style.setProperty("--pull-y", pull((event.clientY - box.top) / box.height));
      });
      button.addEventListener("pointerleave", reset);
      button.addEventListener("pointercancel", reset);
      fine.addEventListener("change", reset);
      reduced.addEventListener("change", reset);
    }
  }

  function setupStage() {
    const slot = canvas.parentElement;
    const styles = getComputedStyle(document.documentElement);
    const color = name => styles.getPropertyValue("--color-" + name).trim();
    const gold = color("accent"), light = color("hover"), rule = color("rule"), muted = color("muted");
    if (!gold || !light || !rule || !muted || getComputedStyle(slot).position !== "relative") return;
    let ctx;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      return;
    }
    if (!ctx) return;
    const turn = 2 * Math.PI;
    let size, guides, intersections, sizes;
    let time = 0, last = 0, frame = 0;
    let x = 0, y = 0, targetX = 0, targetY = 0;
    let inView = false;
    const events = new AbortController();
    const options = { signal: events.signal };

    if (typeof IntersectionObserver === "function") {
      intersections = new IntersectionObserver(entries => {
        inView = entries[entries.length - 1].isIntersecting;
        syncLoop();
      });
      intersections.observe(canvas);
    } else {
      window.addEventListener("scroll", refresh, { ...options, passive: true });
    }
    if (typeof ResizeObserver === "function") {
      sizes = new ResizeObserver(resize);
      sizes.observe(slot);
    }
    window.addEventListener("resize", resize, options);
    window.addEventListener("pageshow", updateStageMotion, options);
    document.addEventListener("visibilitychange", updateStageMotion, options);
    reduced.addEventListener("change", updateStageMotion, options);
    function updateStageMotion() {
      refresh();
      if (reduced.matches && !document.hidden && !canvas.hidden) paint(0, 0, 0, 0);
    }

    window.addEventListener("pointermove", event => {
      if (!frame || !fine.matches || event.pointerType === "touch") return;
      targetX = event.clientX / innerWidth * 2 - 1;
      targetY = event.clientY / innerHeight * 2 - 1;
    }, options);
    function center() { targetX = targetY = 0; }
    document.addEventListener("pointerleave", center, options);
    window.addEventListener("blur", center, options);
    fine.addEventListener("change", center, options);
    resize();

    function refresh() {
      if (!intersections) {
        const box = slot.getBoundingClientRect();
        inView = box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
      }
      syncLoop();
    }

    function syncLoop() {
      if (!canvas.hidden && inView && !document.hidden && !reduced.matches) {
        if (!frame) frame = requestAnimationFrame(animate);
      } else {
        if (frame) cancelAnimationFrame(frame);
        frame = last = 0;
        center();
      }
    }

    function dispose() {
      canvas.hidden = true;
      syncLoop();
      events.abort();
      intersections?.disconnect();
      sizes?.disconnect();
    }

    function animate(now) {
      const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      time += delta;
      const follow = 1 - Math.exp(-7 * delta);
      x += (targetX - x) * follow;
      y += (targetY - y) * follow;
      paint(time, x, y, scrollOffset);
      if (!canvas.hidden) frame = requestAnimationFrame(animate);
    }

    function resize() {
      if (events.signal.aborted) return;
      // The slot is sized by CSS alone, never by the canvas backing store.
      const { width, height } = slot.getBoundingClientRect();
      if (!(width >= 1 && width <= innerWidth && Math.abs(width - height) < 1)) {
        if (!size) return dispose();
        // A valid slot can collapse briefly during a viewport change.
        canvas.hidden = true;
        syncLoop();
        return;
      }
      const pixels = Math.min(1800, Math.round(width * Math.min(devicePixelRatio || 1, 3)));
      const changed = width !== size || pixels !== canvas.width;
      if (changed) {
        size = width;
        try {
          canvas.width = canvas.height = pixels;
          const ratio = pixels / size;
          ctx.setTransform(ratio, 0, 0, ratio, pixels / 2, pixels / 2);
          guides = makeGuides(size * 0.4375);
        } catch {
          return dispose();
        }
      }
      if (canvas.hidden) canvas.hidden = false;
      if (changed && reduced.matches) paint(0, 0, 0, 0);
      refresh();
    }

    function paint(t, dx, dy, offset) {
      try {
        draw(t, dx, dy, offset);
      } catch {
        dispose();
      }
    }

    // Cache the dial, registration marks and axes in CSS pixel coordinates.
    function makeGuides(r) {
      const dial = new Path2D();
      dial.arc(0, 0, r, 0, turn);
      for (let i = 0; i < 120; i++) {
        const a = turn * i / 120;
        const tick = r + (i % 10 === 0 ? 10 : i % 5 === 0 ? 6 : 3);
        dial.moveTo(r * Math.cos(a), r * Math.sin(a));
        dial.lineTo(tick * Math.cos(a), tick * Math.sin(a));
      }
      for (const side of [-r, r]) {
        for (const end of [-r, r]) {
          dial.moveTo(side - 5, end);
          dial.lineTo(side + 5, end);
          dial.moveTo(side, end - 5);
          dial.lineTo(side, end + 5);
        }
      }
      dial.moveTo(-r, 0);
      dial.lineTo(r, 0);
      dial.moveTo(0, -r);
      dial.lineTo(0, r);
      return dial;
    }

    function square(px, py, width, fill, opacity) {
      ctx.fillStyle = fill;
      ctx.globalAlpha = opacity;
      ctx.fillRect(Math.round(px - width / 2), Math.round(py - width / 2), width, width);
    }

    function orbit(r, tilt, angle, phase) {
      ctx.save();
      ctx.rotate(angle);
      ctx.strokeStyle = gold;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * tilt, 0, i * Math.PI, (i + 1) * Math.PI);
        ctx.globalAlpha = i === 0 ? 0.72 : 0.32;
        ctx.stroke();
      }
      ctx.restore();
      const u = r * Math.cos(phase), v = r * tilt * Math.sin(phase);
      square(u * Math.cos(angle) - v * Math.sin(angle),
        u * Math.sin(angle) + v * Math.cos(angle), 5, light, 1);
    }

    function octahedron(r, yaw, pitch, roll, inner) {
      const c = Math.cos(pitch), s = Math.sin(pitch);
      const cos = Math.cos(roll), sin = Math.sin(roll);

      // Rotate a unit octahedron, then project with a weak perspective.
      function project(u, v, w) {
        const vertical = v * c - w * s;
        const depth = v * s + w * c;
        const scale = r / (1 - depth * 0.16);
        return {
          x: (u * cos - vertical * sin) * scale,
          y: (u * sin + vertical * cos) * scale,
          depth
        };
      }
      const top = project(0, -1, 0), bottom = project(0, 1, 0);
      const belt = [];
      for (let i = 0; i < 4; i++) {
        const a = yaw + i * Math.PI / 2;
        belt.push(project(0.84 * Math.cos(a), 0, 0.84 * Math.sin(a)));
      }
      function edge(a, b) {
        const z = (a.depth + b.depth) / 2;
        ctx.strokeStyle = z > 0.25 ? light : gold;
        ctx.globalAlpha = Math.min(1, (inner ? 0.58 : 0.72) + z * 0.45);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      belt.forEach((point, i) => {
        edge(point, top);
        edge(point, bottom);
        edge(point, belt[(i + 1) % 4]);
      });
      for (const point of [top, bottom, ...belt]) {
        const width = inner ? 4 : Math.max(5, Math.round(r / 23 + point.depth * 2));
        square(point.x, point.y, width, point.depth > 0.4 ? light : gold, point.depth < -0.2 ? 0.65 : 1);
      }
    }

    function draw(t, dx, dy, offset) {
      ctx.clearRect(-size / 2, -size / 2, size, size);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = rule;
      ctx.stroke(guides);
      const radius = size * 0.365 * (1 - offset * 0.09);
      ctx.save();
      ctx.translate(dx * size * 0.022, dy * size * 0.022);
      const pitch = -0.40 + Math.sin(t * 0.38) * 0.18 + dy * 0.24;
      const roll = 0.18 + Math.sin(t * 0.24) * 0.18 + dx * 0.15 + offset * 0.38;
      const yaw = 0.42 + t * 0.32 + dx * 0.42 + offset * 0.6;
      orbit(radius * 1.22, 0.38 + dy * 0.08, roll - 0.62, t * 0.58 + 2.1);
      orbit(radius * 1.12, 0.59 - dx * 0.08, roll + 0.94, -t * 0.45 + 0.6);
      octahedron(radius, yaw, pitch, roll, false);
      octahedron(radius * 0.49, -yaw, -pitch, -roll, true);
      square(0, 0, 4, muted, 1);
      ctx.restore();
    }
  }
})();
