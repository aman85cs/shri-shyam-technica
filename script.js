{
  // Change these two lines if the business number or email changes
  // (and the matching text in index.html).
  const PHONE = "919327015306";
  const EMAIL = "shrishyamtechnica@gmail.com";

  const $ = id => document.getElementById(id);
  const picks = [...document.querySelectorAll(".pick")].map(row => {
    const box = row.querySelector("[type=checkbox]");
    const slug = box.id.slice(2);
    return { slug, box, name: box.dataset.name, detail: $("d-" + slug), button: document.querySelector(`[data-add="${slug}"]`), tile: document.querySelector(`[data-go="${slug}"]`) };
  });
  const fields = [...document.querySelectorAll("#form input, #form textarea")];

  const message = () => {
    const val = id => $(id).value.trim();
    const chosen = picks.filter(p => p.box.checked);
    const own = val("f-note");
    const lines = ["Hello Shri Shyam Technica,", ""];
    if (own) {
      lines.push(own);
      if (chosen.length) lines.push("", "Products:");
    } else lines.push(chosen.length ? "Please send me a quotation for:" : "Please send me a quotation.");
    for (const p of chosen) lines.push("• " + p.name + (p.detail.value.trim() ? ": " + p.detail.value.trim() : ""));
    const extra = [["Deliver to", val("f-city")], ["Needed by", val("f-when")]].filter(x => x[1]);
    if (extra.length) lines.push("", ...extra.map(x => x.join(": ")));
    const from = [val("f-name"), val("f-company")].filter(Boolean).join(", ");
    if (from) lines.push("", from);
    return lines.join("\n");
  };

  const update = () => {
    let n = 0;
    for (const p of picks) {
      const on = p.box.checked;
      if (on) n++;
      p.detail.hidden = !on;
      p.button.setAttribute("aria-pressed", on);
      p.tile.classList.toggle("added", on);
      p.button.textContent = on ? "Added to enquiry" : "Add to enquiry";
    }
    for (const c of document.querySelectorAll(".count")) { c.hidden = !n; c.textContent = n; }
    const text = message();
    $("wa").href = `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
    $("mail").href = `mailto:${EMAIL}?subject=${encodeURIComponent($("f-note").value.trim() ? "Website enquiry" : "Quotation request")}&body=${encodeURIComponent(text.replace(/\n/g, "\r\n"))}`;
    $("status").textContent = "";
  };

  for (const p of picks) p.button.addEventListener("click", () => { p.box.checked = !p.box.checked; update(); });
  $("form").addEventListener("input", update);
  $("form").addEventListener("submit", e => e.preventDefault());
  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(message());
      $("status").textContent = "Message copied.";
    } catch {
      $("status").textContent = "Your browser blocked copying. Please use WhatsApp or email instead.";
    }
  });

  // Product showroom: shelf, arrows, swipe and the "What are you packing?" finder
  const stage = $("stage");
  const panels = [...stage.children];
  const tiles = picks.map(p => p.tile);
  const chips = [...document.querySelectorAll("[data-for]")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let at = 0, moving = 0;

  const mark = i => {
    if (i === at) return;
    at = i;
    panels.forEach((p, k) => p.classList.toggle("on", k === i));
    tiles.forEach((t, k) => k === i ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current"));
    const shelf = tiles[i].parentElement;
    shelf.scrollTo({ left: tiles[i].offsetLeft - shelf.clientWidth / 2 + tiles[i].offsetWidth / 2, behavior: "smooth" });
  };
  const go = i => {
    i = (i + panels.length) % panels.length;
    const far = Math.abs(i - at) > 1;
    mark(i);
    clearTimeout(moving);
    moving = setTimeout(() => { moving = 0; }, 700);
    stage.scrollTo({ left: panels[i].offsetLeft, behavior: far || calm.matches ? "instant" : "smooth" });
  };
  stage.addEventListener("scroll", () => {
    if (!moving) mark(Math.round(stage.scrollLeft / stage.clientWidth));
  }, { passive: true });
  addEventListener("resize", () => stage.scrollTo({ left: panels[at].offsetLeft, behavior: "instant" }));
  stage.addEventListener("keydown", e => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); go(at + step); }
  });
  $("prev").addEventListener("click", () => go(at - 1));
  $("next").addEventListener("click", () => go(at + 1));
  tiles.forEach((t, i) => t.addEventListener("click", () => go(i)));

  const hint = $("found").textContent;
  for (const chip of chips) chip.addEventListener("click", () => {
    const on = chip.getAttribute("aria-pressed") !== "true";
    for (const c of chips) c.setAttribute("aria-pressed", on && c === chip);
    const fits = chip.dataset.for.split(" ");
    picks.forEach(p => p.tile.classList.toggle("dim", on && !fits.includes(p.slug)));
    $("found").textContent = on ? "We suggest: " + picks.filter(p => fits.includes(p.slug)).map(p => p.name).join(" and ") + "." : hint;
    if (on) go(picks.findIndex(p => p.slug === fits[0]));
  });

  // Keeps a half-filled form when the claude.ai preview reloads. Does nothing on a normal host.
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => fields.map(f => [f.id, f.type === "checkbox" ? f.checked : f.value]));
  hot?.ready?.(saved => {
    if (Array.isArray(saved)) for (const [id, v] of saved) {
      const f = $(id);
      if (f) f.type === "checkbox" ? f.checked = v : f.value = v;
    }
    update();
  });
  update();
}
