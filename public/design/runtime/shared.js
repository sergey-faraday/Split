/**
 * What every page and every copied example needs: the way of input and the setting of motion
 * (`SochMotion`), a short message (`feedback`), copying (`copyText`) and escaping (`safe`).
 *
 * A plain script without imports: it can be copied into another site.
 */
;(() => {
  // Moving a mouse deliberately returns to pointer mode after keyboard input.
  const root = document.documentElement
  const media = window.matchMedia?.("(prefers-reduced-motion: reduce)")
  const input = (value) => {
    if (root.dataset.input !== value) root.dataset.input = value
  }
  document.addEventListener("keydown", () => input("keyboard"), true)
  document.addEventListener("pointerdown", () => input("pointer"), true)
  document.addEventListener(
    "pointermove",
    (e) => {
      if (
        e.pointerType === "mouse" &&
        root.dataset.input === "keyboard" &&
        (e.movementX || e.movementY)
      )
        input("pointer")
    },
    { passive: true }
  )
  const notify = () => {
    document.dispatchEvent(new CustomEvent("soch-motion-change"))
    document.querySelectorAll(".ds-media,.mx-lab").forEach((el) => {
      el.dispatchEvent(new CustomEvent("soch-motion-change"))
    })
  }
  window.SochMotion = {
    get reduced() {
      return Boolean(media?.matches) || root.dataset.motion === "reduce"
    },
    get systemReduced() {
      return Boolean(media?.matches)
    },
    get keyboard() {
      return root.dataset.input === "keyboard"
    },
    setReduced(reduce) {
      if (reduce) root.dataset.motion = "reduce"
      else delete root.dataset.motion
      notify()
    },
  }
  media?.addEventListener?.("change", notify)

  // Native close() restores focus. During the discrete display transition,
  // remove any remaining controls from the tab order as well.
  document.addEventListener(
    "beforetoggle",
    (e) => {
      if (
        e.target.matches?.("dialog:is(.ds-dialog,.pr-dialog,.mx-dialog,#drawer,#artview)")
      ) {
        e.target.inert = e.newState === "closed"
      }
    },
    true
  )

  let timer
  const toast = () => document.getElementById("toast")
  function dismissLater() {
    clearTimeout(timer)
    if (!document.hidden)
      timer = setTimeout(() => toast()?.classList.remove("show"), 2200)
  }
  document.addEventListener("visibilitychange", () => {
    if (toast()?.classList.contains("show")) dismissLater()
  })
  window.feedback = (message) => {
    const el = toast()
    if (!el) return
    el.textContent = message
    el.classList.add("show")
    dismissLater()
  }
  window.copyText = async (value) => {
    let done = false
    try {
      await navigator.clipboard.writeText(String(value))
      done = true
    } catch {
      const previous = document.activeElement,
        field = document.createElement("textarea")
      field.style.cssText = "position:fixed;opacity:0;top:0;left:0"
      field.value = String(value)
      ;(document.querySelector("dialog[open]") || document.body).appendChild(field)
      field.select()
      try {
        done = document.execCommand("copy")
      } catch {}
      field.remove()
      previous?.focus({ preventScroll: true })
    }
    if (done) feedback("Скопировано")
    else window.prompt("Скопируйте вручную", String(value))
    return done
  }
  window.safe = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;")
})()
