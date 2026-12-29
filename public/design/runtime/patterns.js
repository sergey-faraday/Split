/**
 * Behaviour of the patterns: forms, tabs, the carousel, progress and copying.
 *
 * A plain script without imports: it is copied into another site together with the HTML of a
 * pattern. `Patterns.bind(element)` wires everything inside the element.
 */
;(() => {
  "use strict"

  // The two label rows share a grid, so the mask stays aligned even after a font or width change.
  /** Cuts the highlight to the chosen tab. */
  const tabMask = (index, total) =>
    `inset(0 ${(100 * (total - index - 1)) / total}% 0 ${(100 * index) / total}% round 999px)`

  /** The message for friends. */
  const shareText =
    "Давайте в поездке записывать общие расходы в «Сочтёмся». В конце посмотрим, кто кому должен."

  /** Kopecks as a sum in roubles. */
  const rub = (value) =>
    (value / 100)
      .toLocaleString("ru-RU", {
        minimumFractionDigits: value % 100 ? 2 : 0,
        maximumFractionDigits: 2,
      })
      .replace(/\s/g, "\u00a0") + "\u00a0₽"

  function splitInput(input, count) {
    const raw = input.value.trim()
    if (!raw) return { error: "Введите сумму чека." }
    if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d{1,2})?$/.test(raw)) {
      return { error: "Введите сумму в рублях и копейках, например 125,50." }
    }
    const [whole, cents = ""] = raw.replace(/\s/g, "").split(/[.,]/)
    const amount = Number(whole) * 100 + Number(cents.padEnd(2, "0"))
    if (amount > 1_000_000_000)
      return { error: "Один расход не может превышать 10 000 000 ₽." }
    if (amount < count)
      return { error: `Для такого деления нужно хотя бы ${rub(count)}. Увеличьте сумму.` }
    return { each: Math.floor(amount / count), extra: amount % count }
  }

  function setupForm(form) {
    const input = form.querySelector("input")
    const hint = form.querySelector(".pt-hint")
    hint.id = "pt-hint-" + ++serial
    input.setAttribute("aria-describedby", hint.id)
    const parts = form.querySelector(".pt-parts")
    const counter = form.querySelector(".pt-counter")
    let count = counter ? 2 : 3
    function update(confirm) {
      const { error, each, extra } = splitInput(input, count)
      input.setAttribute("aria-invalid", String(Boolean(error)))
      if (parts) {
        parts.hidden = true
        if (error) {
          hint.textContent = error
          if (confirm) input.focus()
        } else if (confirm) {
          hint.textContent = "Доли рассчитаны. Саша платит за всех."
          parts.innerHTML = ["Саша", "Петя", "Дима"]
            .map(
              (name, i) =>
                `<div class="pt-total"><span>${name}</span><b>${rub(each + (i < extra ? 1 : 0))}</b></div>`
            )
            .join("")
          parts.hidden = false
        } else {
          hint.textContent = "Сумма подходит. Можно проверить доли."
        }
      } else {
        counter.querySelector("b").textContent = count
        counter.querySelector('[data-pt="minus"]').disabled = count <= 2
        counter.querySelector('[data-pt="plus"]').disabled = count >= 20
        if (error) hint.textContent = error
        else if (extra)
          hint.innerHTML = `<b>${extra} × ${rub(each + 1)}</b> и <b>${count - extra} × ${rub(each)}</b><small>Лишние копейки распределены по одной.</small>`
        else hint.innerHTML = `<strong>${rub(each)}</strong><small>с каждого</small>`
      }
    }
    input.addEventListener("input", () => update(false))
    form.addEventListener("submit", (e) => {
      e.preventDefault()
      update(true)
    })
    if (counter) {
      counter.addEventListener("click", (e) => {
        const target = e.target.closest("button")
        if (!target || target.disabled) return
        count += target.dataset.pt === "plus" ? 1 : -1
        update(false)
      })
      update(false)
    }
  }
  let serial = 0
  const bound = new WeakSet()

  function setupTabs(tabs) {
    const triggers = Array.from(tabs.querySelectorAll('[role="tab"]'))
    const panels = tabs.querySelectorAll('[role="tabpanel"]')
    const mask = tabs.querySelector(".pt-tab-mask")
    // Only the shared chart moves. The rows always present the selected data immediately.
    const distribution = tabs.parentElement.querySelector(".pt-distribution")
    function syncChart(index) {
      if (!distribution) return
      const rows = panels[index].querySelectorAll(".pt-bar")
      Array.from(distribution.children).forEach((segment, i) => {
        segment.style.transform = `translateX(${rows[i]?.dataset.offset ?? 100}%)`
      })
    }
    syncChart(triggers.findIndex((t) => t.getAttribute("aria-selected") === "true"))
    const choose = (selected) => {
      if (mask) mask.style.clipPath = tabMask(selected, triggers.length)
      syncChart(selected)
      triggers.forEach((button, i) => {
        button.tabIndex = i === selected ? 0 : -1
        button.setAttribute("aria-selected", String(i === selected))
        panels[i].hidden = i !== selected
      })
      triggers[selected].focus()
    }
    triggers.forEach((button, i) => {
      const id = "pt-tab-" + ++serial
      button.id = id
      panels[i].id = id + "-panel"
      button.setAttribute("aria-controls", panels[i].id)
      panels[i].setAttribute("aria-labelledby", id)
      button.addEventListener("click", () => choose(i))
      button.addEventListener("keydown", (e) => {
        const keys = {
          ArrowRight: i + 1,
          ArrowLeft: i - 1,
          Home: 0,
          End: triggers.length - 1,
        }
        if (!(e.key in keys)) return
        e.preventDefault()
        choose((keys[e.key] + triggers.length) % triggers.length)
      })
    })
  }

  function setupCarousel(carousel) {
    const slides = carousel.querySelectorAll(".pt-slides > div")
    const caption = carousel.querySelector(".pt-controls span")
    const controls = carousel.querySelectorAll('[data-pt="jump"]')
    let current = 0,
      touch = null
    const move = (delta) => {
      const moveFocus = slides[current].contains(document.activeElement)
      const focusStep =
        document.activeElement.closest(".pt-jump")?.closest(".pt-carousel") === carousel
      current = (current + delta + slides.length) % slides.length
      const active = slides[current]
      active.removeAttribute("inert")
      active.removeAttribute("aria-hidden")
      if (moveFocus) active.querySelector("a").focus({ preventScroll: true })
      slides.forEach((item) => {
        if (item === active) return
        item.setAttribute("inert", "")
        item.setAttribute("aria-hidden", "true")
      })
      caption.textContent = current + 1 + " / " + slides.length
      controls.forEach((btn, index) =>
        btn.setAttribute("aria-pressed", String(index === current))
      )
      if (focusStep) controls[current].focus({ preventScroll: true })
      carousel.style.setProperty("--pt-index", current)
    }
    controls.forEach((btn, index) => (btn.onclick = () => move(index - current)))
    carousel.querySelector('[data-pt="prev"]').onclick = () => move(-1)
    carousel.querySelector('[data-pt="next"]').onclick = () => move(1)
    carousel.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
      e.preventDefault()
      move(e.key === "ArrowLeft" ? -1 : 1)
    })
    carousel.addEventListener(
      "touchstart",
      (e) => {
        touch = e.touches.length === 1 ? e.touches[0] : null
      },
      { passive: true }
    )
    carousel.addEventListener(
      "touchcancel",
      () => {
        touch = null
      },
      { passive: true }
    )
    carousel.addEventListener(
      "touchend",
      (e) => {
        if (!touch) return
        const delta = e.changedTouches[0].clientX - touch.clientX
        if (
          Math.abs(delta) > 50 &&
          Math.abs(delta) > Math.abs(e.changedTouches[0].clientY - touch.clientY)
        )
          move(delta < 0 ? 1 : -1)
        touch = null
      },
      { passive: true }
    )
    // Dragging starts on a picture, leaving text selectable and links clickable.
    const finePointer = window.matchMedia?.("(hover:hover) and (pointer:fine)")
    slides.forEach((slide) => {
      const photo = slide.querySelector(".pt-img")
      let drag = null
      photo.draggable = false
      photo.addEventListener("pointerdown", (e) => {
        if (!finePointer?.matches || e.pointerType !== "mouse" || e.button !== 0 || drag)
          return
        photo.setPointerCapture(e.pointerId)
        drag = {
          id: e.pointerId,
          start: e.clientX,
          x: e.clientX,
          time: e.timeStamp,
          velocity: 0,
        }
        slide.dataset.dragging = ""
      })
      photo.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return
        const time = e.timeStamp - drag.time
        if (time > 0) drag.velocity = (e.clientX - drag.x) / time
        drag.time = e.timeStamp
        drag.x = e.clientX
        slide.style.setProperty("--pt-distance", drag.x - drag.start + "px")
      })
      function release(e) {
        if (!drag || e.pointerId !== drag.id) return
        const distance = e.clientX - drag.start
        const velocity = e.timeStamp - drag.time < 85 ? drag.velocity : 0
        drag = null
        delete slide.dataset.dragging
        slide.style.removeProperty("--pt-distance")
        if (e.type !== "pointerup" || slide !== slides[current]) return
        if (
          Math.abs(distance) >= 50 ||
          (Math.abs(distance) >= 12 && Math.abs(velocity) > 0.5)
        ) {
          const direction = Math.abs(velocity) > 0.5 ? velocity : distance
          move(direction < 0 ? 1 : -1)
        }
      }
      ;["pointerup", "pointercancel", "lostpointercapture"].forEach((type) =>
        photo.addEventListener(type, release)
      )
    })
  }

  function setupProgress(progress) {
    const bar = progress.querySelector("progress")
    const fill = progress.querySelector(".pt-track span")
    const message = progress.querySelector("p")
    const replay = progress.parentElement.querySelector('[data-pt="replay"]')
    const link = progress.parentElement.querySelector("a")
    const steps = [
      "Собираем записи группы",
      "Проверяем доли",
      "Сводим встречные долги",
      "Готово. Дима должен Пете 2 000 ₽.",
    ]
    replay.onclick = () => {
      let step = 0
      function render() {
        replay.disabled = step !== steps.length - 1
        link.hidden = replay.disabled
        bar.value = step
        if (fill) fill.style.transform = `translateX(${100 * (bar.position - 1)}%)`
        message.textContent = steps[step]
        if (replay.disabled) {
          step += 1
          setTimeout(() => {
            if (progress.isConnected) render()
          }, 1050)
        }
      }
      render()
    }
    replay.onclick()
  }
  const copiedTimers = new WeakMap()

  /** Copies a text and shows the tick for two seconds. */
  async function copyMessage(button, value) {
    if (button.hasAttribute("aria-busy")) return
    clearTimeout(copiedTimers.get(button))
    button.setAttribute("aria-busy", "true")
    button.removeAttribute("data-copied")
    try {
      if (window.copyText) {
        if (!(await window.copyText(value))) return
      } else await navigator.clipboard.writeText(value)
      button.setAttribute("data-copied", "")
      copiedTimers.set(
        button,
        setTimeout(() => button.removeAttribute("data-copied"), 2000)
      )
    } catch {
      window.prompt("Скопируйте сообщение", value)
    } finally {
      button.removeAttribute("aria-busy")
    }
  }

  /** Wires every interactive part inside the element. */
  function bind(root) {
    if (bound.has(root)) return
    bound.add(root)
    const find = (selector) => root.querySelector(selector)
    const on = (action, fn) => {
      const el = find(`[data-pt="${action}"]`)
      if (el) el.addEventListener("click", () => fn(el))
    }
    root.querySelectorAll(".pt-form").forEach(setupForm)
    root.querySelectorAll(".pt-tabs").forEach(setupTabs)
    root.querySelectorAll(".pt-carousel").forEach(setupCarousel)
    root.querySelectorAll(".pt-progress").forEach(setupProgress)
    on("verify", (trigger) => {
      const box = find(".pt-alert")
      box.classList.add("pt-verified")
      box.innerHTML =
        "<b>Расход уже в истории</b><p>Такси учтено один раз. Повторно добавлять его не нужно.</p>"
      trigger.hidden = true
      const history = find(".pt-paper a")
      history.hidden = false
      history.focus()
    })
    on("ask", (btn) =>
      copyMessage(
        btn,
        "Пришли, пожалуйста, новую ссылку в «Сочтёмся». У прошлой закончился срок действия."
      )
    )
    const notices = root.querySelectorAll(".pt-notice")
    if (notices.length) {
      const restore = find('[data-pt="restore"]')
      const empty = document.createElement("p")
      empty.textContent = "Новых уведомлений нет"
      empty.hidden = restore.hidden = true
      find(".pt-notices").append(empty)
      notices.forEach((notice) => {
        notice.querySelector("button").onclick = () => {
          notice.hidden = true
          restore.hidden = false
          const next = find(".pt-notice:not([hidden]) button")
          empty.hidden = Boolean(next)
          ;(next || restore).focus()
        }
      })
      restore.onclick = () => {
        notices.forEach((n) => {
          n.hidden = false
        })
        empty.hidden = restore.hidden = true
        notices[0].querySelector("a").focus()
      }
    }
    on("copy-message", (btn) => copyMessage(btn, shareText))
    on("share", async () => {
      const status = find(".pt-share-status")
      status.textContent = ""
      if (navigator.share) {
        try {
          await navigator.share({ text: shareText })
          return
        } catch (e) {
          if (e.name === "AbortError") return
        }
      }
      status.textContent =
        "Системное меню недоступно. Скопируйте сообщение или отправьте его по почте."
    })
  }

  window.Patterns = { bind, copyMessage, rub, shareText, tabMask }
})()
