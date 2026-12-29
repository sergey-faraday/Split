/**
 * A list in the look of the system on top of a native select.
 *
 * The native element keeps the value and the events of the form. Without this script it simply
 * stays visible. After adding fields, changing options or a reset call
 * `SochSelect.init(container)`.
 *
 * A plain script without imports: it can be copied into another site.
 */
;(() => {
  "use strict"
  let current,
    sequence = 0
  const controls = new WeakMap()
  const span = (cls, text) => {
    const el = document.createElement("span")
    el.className = cls
    if (text) el.textContent = text
    return el
  }

  // The mark repeats the label. Names typed by people are always set as text.
  function content(option) {
    const lead = span("sc-badge")
    lead.setAttribute("aria-hidden", "true")
    if (option.dataset.color) {
      lead.classList.add("sc-swatch")
      lead.style.backgroundColor = option.dataset.color
    } else if (option.dataset.icon && window.icon) {
      lead.innerHTML = window.icon(option.dataset.icon, 17)
    } else if (option.parentElement.dataset.people && option.value) {
      lead.textContent = Array.from(option.label)[0]?.toLocaleUpperCase("ru") || ""
    } else return [span("sc-value", option.label)]
    lead.dataset.tone = option.dataset.tone || option.index % 6
    return [lead, span("sc-value", option.label)]
  }

  function mount(select) {
    if (controls.has(select)) return controls.get(select)()
    const label = select.labels?.[0],
      copy = label?.cloneNode(true)
    copy?.querySelectorAll("select,svg").forEach((node) => node.remove())
    const name = select.getAttribute("aria-label") || copy?.textContent.trim()
    if (!name || !select.options.length) return

    const trigger = span("sc-trigger"),
      id = "sc-list-" + ++sequence
    trigger.setAttribute("role", "combobox")
    trigger.setAttribute("aria-label", name)
    trigger.setAttribute("aria-expanded", "false")
    trigger.setAttribute("aria-haspopup", "listbox")
    const arrow = span("sc-arrow")
    arrow.setAttribute("aria-hidden", "true")
    select.after(trigger)
    select.hidden = true
    select.classList.add("sc-native")
    let panel,
      active,
      observer,
      prefix = "",
      typedAt = 0,
      cleanup

    function sync() {
      const selected = select.options[select.selectedIndex]
      trigger.replaceChildren(...(selected ? content(selected) : []), arrow)
      trigger.classList.toggle("sc-placeholder", !selected || selected.value === "")
      trigger.tabIndex = select.disabled ? -1 : 0
      trigger.setAttribute("aria-disabled", String(select.disabled))
      trigger.setAttribute("aria-required", String(select.required))
      for (const attr of ["aria-invalid", "aria-describedby"]) {
        if (select.hasAttribute(attr))
          trigger.setAttribute(attr, select.getAttribute(attr))
        else trigger.removeAttribute(attr)
      }
      if (panel) close()
    }
    function close() {
      if (!panel) return
      cleanup.abort()
      observer.disconnect()
      trigger.setAttribute("aria-expanded", "false")
      trigger.removeAttribute("aria-activedescendant")
      trigger.removeAttribute("aria-controls")
      panel.remove()
      panel = current = null
      prefix = ""
    }
    function choose(index) {
      const opt = select.options[index]
      if (!opt || opt.disabled || opt.hidden) return
      close()
      if (index === select.selectedIndex) return
      select.selectedIndex = index
      select.dispatchEvent(new Event("input", { bubbles: true }))
      select.dispatchEvent(new Event("change", { bubbles: true }))
    }

    // The panel follows the visible part of the window, also when a phone is zoomed in.
    function place(event) {
      if (!panel || event?.target === panel) return
      const rect = trigger.getBoundingClientRect(),
        viewport = window.visualViewport
      const left = viewport?.offsetLeft || 0,
        y0 = viewport?.offsetTop || 0
      const width = viewport?.width || window.innerWidth,
        bottom = y0 + (viewport?.height || window.innerHeight)
      const header =
        document.querySelector(".stage .demo-controls") ||
        document.getElementById("topbar")
      const top = Math.max(y0, header?.getBoundingClientRect().bottom || 0)
      if (
        rect.bottom < top ||
        rect.top > bottom ||
        rect.right < left ||
        rect.left > left + width
      )
        return close()
      const w = Math.min(Math.max(rect.width, 220), width - 24)
      panel.style.width = w + "px"
      panel.style.left =
        Math.max(left + 12, Math.min(rect.left, left + width - w - 12)) + "px"
      const below = bottom - rect.bottom - 18,
        above = rect.top - top - 18
      const up = below < Math.min(panel.scrollHeight + 2, 320) && above > below
      panel.dataset.side = up ? "top" : "bottom"
      panel.style.maxHeight = Math.max(48, Math.min(320, up ? above : below)) + "px"
      const y = up ? rect.top - panel.offsetHeight - 6 : rect.bottom + 6
      panel.style.top =
        Math.max(top + 8, Math.min(y, bottom - panel.offsetHeight - 8)) + "px"
    }
    function highlight(index, reveal = true) {
      const row = panel.children[index]
      if (!row || row.getAttribute("aria-disabled") === "true") return
      panel.children[active]?.classList.remove("sc-active")
      active = index
      row.classList.add("sc-active")
      trigger.setAttribute("aria-activedescendant", row.id)
      if (!reveal) return
      if (row.offsetTop < panel.scrollTop + 6) panel.scrollTop = row.offsetTop - 6
      else if (
        row.offsetTop + row.offsetHeight >
        panel.scrollTop + panel.clientHeight - 6
      )
        panel.scrollTop = row.offsetTop + row.offsetHeight - panel.clientHeight + 6
    }
    const enabled = () =>
      Array.from(select.options)
        .filter((o) => !o.disabled && !o.hidden)
        .map((o) => o.index)
    function open() {
      if (select.disabled || panel) return
      current?.()
      current = close
      panel = document.createElement("div")
      panel.className = "sc-list"
      panel.id = id
      panel.setAttribute("role", "listbox")
      panel.setAttribute("aria-label", name)
      for (const opt of select.options) {
        const row = span("sc-option")
        row.id = id + "-" + opt.index
        row.hidden = opt.hidden
        row.setAttribute("role", "option")
        row.setAttribute("aria-selected", String(opt.selected))
        if (opt.disabled) row.setAttribute("aria-disabled", "true")
        row.append(...content(opt))
        row.addEventListener("click", () => choose(opt.index))
        row.addEventListener("pointermove", (e) => {
          if (e.pointerType === "mouse" && panel && active !== opt.index)
            highlight(opt.index, false)
        })
        panel.append(row)
      }
      // A click or a scroll of the list leaves the focus on the field.
      panel.addEventListener("mousedown", (e) => e.preventDefault())
      panel.addEventListener("click", (e) => {
        if (panel && e.target === panel) trigger.focus({ preventScroll: true })
      })
      ;(trigger.closest("dialog[open]") || document.body).append(panel)
      trigger.setAttribute("aria-expanded", "true")
      trigger.setAttribute("aria-controls", id)
      cleanup = new AbortController()
      const opts = { signal: cleanup.signal }
      document.addEventListener(
        "pointerdown",
        (e) => {
          if (
            !panel.contains(e.target) &&
            !trigger.contains(e.target) &&
            !label?.contains(e.target)
          )
            close()
        },
        { ...opts, capture: true }
      )
      window.addEventListener("blur", close, opts)
      window.addEventListener("resize", place, opts)
      window.addEventListener("scroll", place, { ...opts, capture: true, passive: true })
      window.visualViewport?.addEventListener("resize", place, opts)
      window.visualViewport?.addEventListener("scroll", place, opts)
      observer = new MutationObserver(() => {
        if (!trigger.isConnected) close()
      })
      observer.observe(document.body, { childList: true, subtree: true })
      place()
      if (panel) {
        const choices = enabled()
        highlight(
          choices.includes(select.selectedIndex) ? select.selectedIndex : choices[0]
        )
      }
    }
    function toggle(e) {
      e.preventDefault()
      if (select.disabled) return
      trigger.focus({ preventScroll: true })
      if (panel) close()
      else open()
    }
    trigger.addEventListener("click", toggle)
    label?.addEventListener("click", (e) => {
      if (!trigger.contains(e.target) && e.target !== select) toggle(e)
    })
    trigger.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.isComposing || select.disabled) return
      const key = e.key,
        choices = enabled()
      if (key === "Tab") {
        close()
        return
      }
      if (key === "Escape" && !panel) return
      const move = ["ArrowDown", "ArrowUp", "Home", "End", "PageDown", "PageUp"].includes(
        key
      )
      if (!move && !["Enter", "Escape", " "].includes(key) && key.length !== 1) return
      e.stopPropagation()
      e.preventDefault()
      if (key === "Escape" || (key === "ArrowUp" && e.altKey)) return close()
      if (key === "Enter" || key === " ") return panel ? choose(active) : open()
      if (!choices.length) return
      if (move) {
        if (!panel) {
          open()
          if (!panel || key.startsWith("Arrow")) return
        }
        const delta = {
          ArrowDown: 1,
          ArrowUp: -1,
          Home: -Infinity,
          End: Infinity,
          PageDown: 5,
          PageUp: -5,
        }[key]
        const at = Math.max(
          0,
          Math.min(choices.length - 1, choices.indexOf(active) + delta)
        )
        highlight(choices[at])
        prefix = ""
        return
      }
      const now = performance.now(),
        char = key.toLocaleLowerCase("ru")
      prefix = now - typedAt < 650 && prefix !== char ? prefix + char : char
      typedAt = now
      const start =
        choices.indexOf(panel ? active : select.selectedIndex) +
        (prefix.length === 1 ? 1 : 0)
      const match = choices
        .slice(start)
        .concat(choices.slice(0, start))
        .find((n) => select.options[n].label.toLocaleLowerCase("ru").startsWith(prefix))
      if (match === undefined) return
      if (panel) highlight(match)
      else choose(match)
    })
    trigger.addEventListener("blur", close)
    select.addEventListener("invalid", (e) => {
      e.preventDefault()
      trigger.setAttribute("aria-invalid", "true")
      trigger.focus()
    })
    select.addEventListener("input", sync)
    select.addEventListener("change", sync)
    select.form?.addEventListener("reset", () => queueMicrotask(sync))
    controls.set(select, sync)
    sync()
  }
  window.SochSelect = {
    init(root) {
      root.querySelectorAll("select:not([multiple]):not([size])").forEach(mount)
    },
  }
})()
