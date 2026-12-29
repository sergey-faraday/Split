/** Names and titles typed by people: invisible text, look-alike names, stable order, limits. */
import { describe, expect, it } from "vitest"
import { operationsOf } from "@/components/domain/history/operations"
import { nextRange, readRange, writeRange } from "@/components/domain/history/show-more"
import type { GroupView } from "@/contract/views"
import { addExpenseSchema, createGroupSchema, registerSchema } from "@/contract/schemas"
import { memberLabels } from "@/lib/member-names"
import { cleanLine, hasVisibleText } from "@/lib/text"

const labels = (...names: string[]) => [
  ...memberLabels(names.map((name, i) => ({ no: i + 1, name }))).values(),
]

/** What the eye sees: letter case, kinds of spaces and invisible characters make no difference. */
const looks = (list: Iterable<string>) =>
  new Set([...list].map((s) => s.toLowerCase().replace(/\s|\p{Cf}/gu, "")))

describe("invisible text", () => {
  it.each(["", " ", "\u200b", "\u2060\ufeff", "\u3164", "\u2800", "\ufe0f", "\u202e"])(
    "%j is empty",
    (text) => {
      expect(hasVisibleText(cleanLine(text))).toBe(false)
    }
  )

  it.each(["Я", "№1", "👨‍👩‍👧", "Ёж", "é", "李", "محمد"])("%s is a name", (text) => {
    expect(cleanLine(text)).toBe(text)
    expect(hasVisibleText(text)).toBe(true)
  })

  /** Correct forms: only the text field is replaced, so nothing else can cause the refusal. */
  const forms = [
    [
      "a person",
      registerSchema,
      "name",
      { name: "Саша", email: "a@test.local", password: "длинный тестовый пароль" },
    ],
    [
      "a group",
      createGroupSchema,
      "name",
      { key: crypto.randomUUID(), name: "Минск", countKopecks: false },
    ],
    [
      "an expense",
      addExpenseSchema,
      "title",
      {
        key: crypto.randomUUID(),
        groupId: crypto.randomUUID(),
        title: "Ужин",
        amount: "600",
        category: "food",
        payer: 1,
        split: { mode: "equal", members: [1, 2] },
      },
    ],
  ] as const

  it.each(forms)("is refused as the name of %s", (_, schema, field, form) => {
    expect(schema.safeParse(form).success).toBe(true)
    for (const text of ["", " ", "\u200b", "\u2800", "\u3164"]) {
      const issues = schema.safeParse({ ...form, [field]: text }).error?.issues
      expect(issues?.map((issue) => issue.path)).toEqual([[field]])
    }
  })

  it("loses control characters and direction overrides", () => {
    expect(cleanLine(" Петя\0\n\u202eамиД ")).toBe("Петя амиД")
  })
})

describe("labels of members", () => {
  it("are plain names while everybody is called differently", () => {
    expect(labels("Саша", "Петя", "Дима")).toEqual(["Саша", "Петя", "Дима"])
  })

  it("get the join number when names look the same", () => {
    expect(labels("Саша", "Петя", "Дима", "петя", "Пе\u200bтя")).toEqual([
      "Саша",
      "Петя\u00a0№2",
      "Дима",
      "петя\u00a0№4",
      "Пе\u200bтя\u00a0№5",
    ])
  })

  it.each([
    ["Саша", "Cаша"],
    ["Саша", "Саша\u{e0100}"],
    ["Вова", "BoBa"],
    ["Фёдор", "Федоp"],
    ["Анна", "ΑННА"],
    ["Ilya", "llya"],
  ])("tell %s from the look-alike %s", (name, double) => {
    expect(labels(name, double)).toEqual([`${name}\u00a0№1`, `${double}\u00a0№2`])
  })

  it("stay plain for different names in both alphabets", () => {
    const names = ["Саша", "Маша", "Даша", "Anna", "Hanna", "Tom", "Tim", "李", "محمد"]
    expect(labels(...names)).toEqual(names)
  })

  it("stay different even if somebody imitates a label", () => {
    const list = labels("Петя", "Петя", "Петя №1", "петя\u00a0№2")
    expect(looks(list).size, list.join(", ")).toBe(4)
  })

  it("tell the reader from somebody who is called like the reader's label", () => {
    const people = ["Саша", "Саша (вы)", "саша (ВЫ)"].map((name, i) => ({
      no: i + 1,
      name,
    }))
    for (const me of [1, 2, 3]) {
      const list = [...memberLabels(people, me).values()]
      expect(looks(list).size, list.join(", ")).toBe(3)
      expect(memberLabels(people, me).get(me)).toMatch(/ \(вы\)$/)
    }
    expect([...memberLabels(people.slice(0, 1), 1).values()]).toEqual(["Саша (вы)"])
  })
})

describe("part of a list in the address", () => {
  it.each([
    [undefined, 0, 12],
    ["24", 0, 24],
    ["5", 0, 12],
    ["-1", 0, 12],
    ["1e9", 0, 12],
    ["0-0", 0, 12],
    ["99999", 0, 2_000],
    ["2001-2012", 2_000, 2_012],
    ["2001-9999", 2_000, 4_000],
    ["30-5", 29, 41],
    [["24", "36"], 0, 12],
  ])("%j gives %i to %i", (value, from, to) => {
    expect(readRange(value, 9_999)).toEqual({ from, to })
  })

  it("starts again when the list has become shorter than the old address", () => {
    expect(readRange("2001-2008", 2_001, 8)).toEqual({ from: 2_000, to: 2_008 })
    expect(readRange("2001-2008", 2_000, 8)).toEqual({ from: 0, to: 8 })
    expect(readRange("2001-2008", 0, 8)).toEqual({ from: 0, to: 8 })
  })

  it("starts a new page with the shortest part: 8 debts first, then 100 more", () => {
    const next = nextRange(readRange("2000", 38_000, 8), 100, 8)
    expect(writeRange(next)).toBe("2001-2008")
    expect(writeRange(nextRange(next, 100, 8))).toBe("2001-2108")
  })

  /** Operations grow by 12, separate debts start with 8 and grow by 100. */
  const lists = [0, 8, 12, 13, 2_000, 2_001, 9_908, 9_918, 10_001, 38_000].flatMap(
    (total) => [
      [total, 12, 12],
      [total, 8, 100],
    ]
  )

  it.each(lists)(
    "leads to every one of %i records, first %i, then %i more by a press",
    (total, base, added) => {
      const seen = new Set<number>()
      let range = readRange(undefined, total!, base)
      for (;;) {
        expect(readRange(writeRange(range), total!, base)).toEqual(range)
        expect(range.to - range.from).toBeLessThanOrEqual(2_000)
        for (let i = range.from; i < Math.min(range.to, total!); i++) seen.add(i)
        if (range.to >= total!) break
        const next = nextRange(range, added!, base)
        // Every press moves on, so the loop ends.
        expect(next.to).toBeGreaterThan(range.to)
        range = next
      }
      expect(seen.size).toBe(total)
    }
  )
})

describe("history", () => {
  it("keeps the order of the database for records of one moment", () => {
    const at = "2026-06-14T09:05:00.000Z"
    const later = "2026-06-14T09:06:00.000Z"
    const group = {
      expenses: [
        { id: "c", createdAt: at },
        { id: "b", createdAt: at },
        { id: "a", createdAt: at },
      ],
      transfers: [{ id: "t", createdAt: later }],
    } as unknown as GroupView
    const ids = () => operationsOf(group).map((operation) => operation.record.id)
    expect(ids()).toEqual(["t", "c", "b", "a"])
    expect(ids()).toEqual(ids())
  })
})
