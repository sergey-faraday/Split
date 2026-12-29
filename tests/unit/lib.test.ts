/** Texts, addresses, permissions and the draft of the expense form. */
import { describe, expect, it } from "vitest"
import { checkDraft, type ExpenseDraft } from "@/components/domain/expense/expense-draft"
import { STEP_KOPECK, STEP_ROUBLE } from "@/core/money"
import { readTransferAmount } from "@/lib/amount-field"
import { formatDate, formatDateTime } from "@/lib/dates"
import { balanceWord, formatAmountInput, formatMoney, formatPercent } from "@/lib/format"
import { localPath } from "@/lib/paths"
import { FORMS, plural } from "@/lib/plural"

/** Shows no-break spaces as "_" to keep the expectations readable. */
const visible = (text: string) => text.replaceAll("\u00a0", "_")

describe("money as text", () => {
  it("shows kopecks only in groups that count them", () => {
    expect(visible(formatMoney(1_350_000, STEP_ROUBLE))).toBe("13_500_₽")
    expect(visible(formatMoney(1_350_000, STEP_KOPECK))).toBe("13_500,00_₽")
    expect(visible(formatMoney(5, STEP_KOPECK))).toBe("0,05_₽")
  })

  it("uses a real minus and an explicit plus", () => {
    expect(visible(formatMoney(200_000, STEP_ROUBLE, "always"))).toBe("+2_000_₽")
    expect(visible(formatMoney(-200_000, STEP_ROUBLE, "always"))).toBe("−2_000_₽")
    expect(visible(formatMoney(0, STEP_ROUBLE, "always"))).toBe("0_₽")
  })

  it("fills a field with kopecks only when there are some", () => {
    expect(visible(formatAmountInput(150_000))).toBe("1_500")
    expect(visible(formatAmountInput(150_050))).toBe("1_500,50")
  })

  it("names the sign of a balance", () => {
    expect([1, -1, 0].map(balanceWord)).toEqual([
      "к получению",
      "к возврату",
      "в расчёте",
    ])
  })
})

describe("percentages and dates as text", () => {
  it("keeps one digit after the comma at most", () => {
    expect([0.5556, 0.25, 1].map(formatPercent)).toEqual(["55,6%", "25%", "100%"])
  })

  it("never calls a small part nothing or a large part everything", () => {
    const parts = [1 / 3001, 3000 / 3001, 0, 0.001, 0.999]
    expect(parts.map(formatPercent)).toEqual(["<0,1%", ">99,9%", "0%", "0,1%", "99,9%"])
  })

  it("shows the day in Moscow, whatever the zone of the machine", () => {
    expect(visible(formatDate("2026-12-28T20:59:00Z"))).toBe("28 дек. 2026")
    expect(visible(formatDate("2026-12-28T21:00:00Z"))).toBe("29 дек. 2026")
    expect(visible(formatDateTime("2026-06-14T09:05:00Z"))).toBe("14 июн. 2026, 12:05")
  })
})

describe("plural forms", () => {
  it.each([
    [1, "1_перевод"],
    [3, "3_перевода"],
    [5, "5_переводов"],
    [11, "11_переводов"],
    [21, "21_перевод"],
    [112, "112_переводов"],
  ])("%i", (count, text) => {
    expect(visible(plural(count, FORMS.transfer))).toBe(text)
  })
})

describe("amount of a transfer in the form", () => {
  const plan = [{ from: 2, to: 1, amount: 1_200_000_000 }]
  const read = (text: string, sides = { from: 2, to: 1 }) =>
    readTransferAmount(text, plan, sides, STEP_ROUBLE)

  it("follows the same rule as the server", () => {
    expect(read("10 000 000")).toEqual({ amount: 1_000_000_000 })
    expect(read("12 000 000")).toEqual({ amount: 1_200_000_000 })
    expect(read("11 999 999").error).toContain("или точную сумму из плана")
    expect(read("12 000 000", { from: 1, to: 2 }).error).toContain("Сумма больше предела")
  })
})

describe("address to return to after sign-in", () => {
  it("accepts pages of the site", () => {
    for (const path of ["/", "/g/1/expenses?show=voided", "/join"]) {
      expect(localPath(path)).toBe(path)
    }
  })

  it("refuses everything that could lead to another site", () => {
    for (const path of [
      "//evil.example",
      "/\\evil.example",
      "https://evil.example",
      "javascript:alert(1)",
      "/a\n//evil.example",
      "",
      undefined,
      ["/g/1"],
    ]) {
      expect(localPath(path)).toBeNull()
    }
  })
})

describe("draft of an expense", () => {
  const draft: ExpenseDraft = {
    title: "Такси",
    amount: "1 500",
    category: "transport",
    payer: 3,
    mode: "manual",
    members: [],
    shares: { 1: "", 2: "1000", 3: "500" },
  }

  it("accepts the taxi of the assignment", () => {
    const check = checkDraft(draft, STEP_ROUBLE)
    expect(check).toMatchObject({ amount: 150_000, assigned: 150_000, errors: {} })
  })

  it("says how much is missing or extra", () => {
    const less = checkDraft({ ...draft, shares: { 3: "500" } }, STEP_ROUBLE)
    expect(visible(less.errors.split!)).toContain("Распределите ещё 1_000_₽")
    const more = checkDraft({ ...draft, shares: { 2: "2000" } }, STEP_ROUBLE)
    expect(visible(more.errors.split!)).toContain("Уберите лишние 500_₽")
  })

  it("names only the wrong share and does not guess the remainder", () => {
    const wrong = { ...draft, amount: "2000", shares: { 1: "1000", 2: "1000,5" } }
    const check = checkDraft(wrong, STEP_ROUBLE)
    expect(Object.keys(check.errors)).toEqual(["shares.2"])
    expect(check.assigned).toBeNull()

    const corrected = checkDraft(
      { ...wrong, shares: { 1: "1000", 2: "900" } },
      STEP_ROUBLE
    )
    expect(Object.keys(corrected.errors)).toEqual(["split"])
    expect(visible(corrected.errors.split!)).toContain("Распределите ещё 100_₽")
  })

  it("lists every wrong field at once", () => {
    const empty: ExpenseDraft = {
      ...draft,
      title: " ",
      amount: "",
      category: null,
      mode: "equal",
    }
    expect(Object.keys(checkDraft(empty, STEP_ROUBLE).errors).sort()).toEqual([
      "amount",
      "category",
      "split",
      "title",
    ])
  })
})
