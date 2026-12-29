/**
 * Access matrix: who may do what. Every refusal checks two things: the answer and the journal,
 * which must stay the same. A refusal never says why: outsiders and members without the right
 * get the same 404.
 */
import { randomUUID } from "node:crypto"
import { readdirSync } from "node:fs"
import { beforeEach, describe, expect, it } from "vitest"
import { reissueInvite } from "@/server/actions/invites"
import {
  addExpense,
  markTransfer,
  reviseExpense,
  voidExpense,
  voidTransfer,
} from "@/server/actions/ledger"
import { getGroupPage } from "@/server/queries"
import { as, openBrowser } from "./support/browser"
import {
  balances,
  expenseInput,
  inviteToken,
  joinBy,
  journalSize,
  newPerson,
  reissueBy,
  trip,
  view,
} from "./support/people"

let t: Awaited<ReturnType<typeof trip>>
beforeEach(async () => {
  t = await trip()
})

const transfer = (
  from: number,
  to: number,
  amount: string,
  kind: "plan" | "actual" = "actual"
) => ({
  groupId: t.a,
  key: randomUUID(),
  kind,
  from,
  to,
  amount,
})

/** Records Дима → Петя 2 000 ₽ and returns its id. */
async function marked(): Promise<string> {
  const outcome = await as(t.dima, () => markTransfer(transfer(3, 2, "2000", "plan")))
  if (outcome.kind !== "ok") throw new Error(JSON.stringify(outcome))
  return outcome.data.id
}

/** All actions that change a group, with input that a member could send. */
const groupCalls = (groupId: string, transferId: string) => ({
  addExpense: () => addExpense(expenseInput(groupId)),
  reviseExpense: () =>
    reviseExpense({ ...expenseInput(groupId), expenseId: t.dinner, title: "Подмена" }),
  voidExpense: () => voidExpense({ groupId, expenseId: t.dinner }),
  markTransfer: () => markTransfer({ ...transfer(3, 2, "100"), groupId }),
  voidTransfer: () => voidTransfer({ groupId, transferId }),
  reissueInvite: () => reissueInvite({ groupId, previous: t.invite }),
})

describe("outsiders", () => {
  it("covers every exported action", async () => {
    const known = [
      ...Object.keys(groupCalls(t.a, t.a)),
      ...[
        "register",
        "login",
        "logout",
        "createGroup",
        "openInvite",
        "dismissInvite",
        "join",
      ],
    ]
    // Read from the disk: a file with new actions cannot be forgotten here.
    const files = readdirSync("src/server/actions").filter((f) => f !== "factory.ts")
    const modules = await Promise.all(
      files.map((file) => import(`../../src/server/actions/${file.slice(0, -3)}.ts`))
    )
    const exported = modules.flatMap(Object.keys)
    expect(exported.sort()).toEqual(known.sort())
  })

  it("sends anonymous visitors to the sign-in page", async () => {
    const transferId = await marked()
    const before = await journalSize(t.sasha, t.a)
    const anonymous = { browser: openBrowser() }
    for (const call of Object.values(groupCalls(t.a, transferId))) {
      expect(await as<unknown>(anonymous, call)).toEqual({
        kind: "redirect",
        to: "/login",
      })
    }
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
  })

  it("answers 404 to every action of another group", async () => {
    const transferId = await marked()
    const token = await inviteToken(t.sasha, t.a)
    const before = await journalSize(t.sasha, t.a)
    for (const [name, call] of Object.entries(groupCalls(t.a, transferId))) {
      expect(await as<unknown>(t.eva, call), name).toEqual({ kind: "not_found" })
    }
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
    expect(await inviteToken(t.sasha, t.a)).toBe(token)
  })

  it("does not reach foreign records through the own group", async () => {
    const transferId = await marked()
    const before = await journalSize(t.sasha, t.a)
    const calls = groupCalls(t.b, transferId)
    const revise = () =>
      reviseExpense({
        ...expenseInput(t.b, { split: { mode: "equal", members: [1] } }),
        expenseId: t.dinner,
      })
    for (const call of [revise, calls.voidExpense, calls.voidTransfer]) {
      expect(await as<unknown>(t.eva, call)).toEqual({ kind: "not_found" })
    }
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
    expect((await view(t.eva, t.b)).expenses).toEqual([])
  })

  it("does not tell a missing group from a foreign one, even for wrong input", async () => {
    for (const groupId of [t.a, randomUUID(), "not-a-uuid"]) {
      const wrong = { ...expenseInput(groupId, { amount: "" }), extra: 1 }
      expect(await as(t.eva, () => addExpense(wrong))).toEqual({ kind: "not_found" })
      expect(
        await as(t.eva, async () => ({ ok: true, data: await getGroupPage(groupId) }))
      ).toEqual({ kind: "not_found" })
    }
    const own = await as(t.petya, () => addExpense(expenseInput(t.a, { amount: "" })))
    expect(own).toMatchObject({ kind: "refused", fields: { amount: "Введите сумму" } })
  })

  it("refuses requests from another site or without Origin", async () => {
    const before = await journalSize(t.sasha, t.a)
    for (const origin of ["https://evil.example", "null", undefined]) {
      const headers = { ...t.sasha.browser.headers }
      if (origin) headers.origin = origin
      else delete headers.origin
      const forged = { browser: { ...t.sasha.browser, headers } }
      const outcome = await as(forged, () => addExpense(expenseInput(t.a)))
      expect(outcome).toMatchObject({ kind: "refused", code: "forbidden_origin" })
    }
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
  })
})

describe("expenses", () => {
  it("lets the author, the payer and the creator change an expense", async () => {
    const ira = await newPerson("Ира")
    await joinBy(ira, t.token)
    // Дима records what Петя paid for the others: everybody has one role at most.
    const input = () =>
      expenseInput(t.a, { payer: 2, split: { mode: "equal", members: [1, 4] } })
    for (const [role, person, allowed] of [
      ["author", t.dima, true],
      ["payer", t.petya, true],
      ["creator", t.sasha, true],
      ["participant", ira, false],
    ] as const) {
      const added = await as(t.dima, () => addExpense(input()))
      if (added.kind !== "ok") throw new Error("not added")
      const target = { groupId: t.a, expenseId: added.data.id }
      const kind = allowed ? "ok" : "not_found"
      const revised = await as(person, () => reviseExpense({ ...input(), ...target }))
      expect(revised.kind, role).toBe(kind)
      if (revised.kind === "ok") target.expenseId = revised.data.id
      expect((await as(person, () => voidExpense(target))).kind, role).toBe(kind)
      const { expenses, me } = await view(person, t.a)
      const last = expenses.find((expense) => expense.id === target.expenseId)!
      expect(last.voided?.author, role).toBe(allowed ? me : undefined)
    }
  })

  it("answers 404 to a member who only shares the expense or is not in it", async () => {
    const before = await journalSize(t.sasha, t.a)
    for (const person of [t.dima, t.petya]) {
      const input = { groupId: t.a, expenseId: t.dinner }
      expect(await as(person, () => voidExpense(input))).toEqual({ kind: "not_found" })
      expect(
        await as(person, () =>
          reviseExpense({ ...expenseInput(t.a), expenseId: t.dinner })
        )
      ).toEqual({ kind: "not_found" })
    }
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
  })

  it("refuses people from outside the group in any role", async () => {
    const before = await journalSize(t.sasha, t.a)
    const payer = await as(t.petya, () => addExpense(expenseInput(t.a, { payer: 4 })))
    expect(payer).toMatchObject({
      code: "not_a_member",
      fields: { payer: expect.any(String) },
    })
    const shared = await as(t.petya, () =>
      addExpense(expenseInput(t.a, { split: { mode: "equal", members: [1, 4] } }))
    )
    expect(shared).toMatchObject({ code: "not_a_member" })
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
  })

  it("takes the author from the session and ignores extra fields", async () => {
    const forged = {
      ...expenseInput(t.a),
      author: 1,
      authorNo: 1,
      createdAt: "2020-01-01",
    }
    const outcome = await as(t.petya, () => addExpense(forged))
    if (outcome.kind !== "ok") throw new Error("not added")
    const saved = (await view(t.petya, t.a)).expenses.find(
      (e) => e.id === outcome.data.id
    )
    expect(saved?.author).toBe(2)
    expect(saved?.createdAt.startsWith("2020")).toBe(false)
  })
})

describe("transfers", () => {
  it("is marked only by one of its sides, not even by the creator", async () => {
    const before = await journalSize(t.sasha, t.a)
    const outcome = await as(t.sasha, () => markTransfer(transfer(3, 2, "2000", "plan")))
    expect(outcome).toEqual({ kind: "not_found" })
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
    const byReceiver = await as(t.petya, () =>
      markTransfer(transfer(3, 2, "2000", "plan"))
    )
    expect(byReceiver.kind).toBe("ok")
  })

  it("refuses a stranger and oneself as a side", async () => {
    for (const to of [4, 3]) {
      const outcome = await as(t.dima, () => markTransfer(transfer(3, to, "100")))
      expect(outcome).toMatchObject({
        kind: "refused",
        code: to === 3 ? "self_transfer" : "not_a_member",
      })
    }
  })

  it.each([
    ["receiver", "petya"],
    ["sender", "dima"],
    ["creator", "sasha"],
  ] as const)("can be voided by the %s", async (_role, person) => {
    const transferId = await marked()
    const outcome = await as(t[person], () => voidTransfer({ groupId: t.a, transferId }))
    expect(outcome.kind).toBe("ok")
    expect(await balances(t.sasha, t.a)).toEqual([0, 2000, -2000])
  })

  it("cannot be voided by a member who is not a side", async () => {
    const outcome = await as(t.dima, () => markTransfer(transfer(3, 1, "100")))
    if (outcome.kind !== "ok") throw new Error("not marked")
    const input = { groupId: t.a, transferId: outcome.data.id }
    expect(await as(t.petya, () => voidTransfer(input))).toEqual({ kind: "not_found" })
  })
})

describe("group data", () => {
  it("never contains e-mails, user ids or password hashes", async () => {
    const page = JSON.stringify(await view(t.petya, t.a))
    for (const person of [t.sasha, t.petya, t.dima]) {
      expect(page).not.toContain(person.email)
      expect(page).not.toContain(person.id)
    }
    expect(page).not.toContain("argon2")
  })

  it("lets only the creator reissue the invite", async () => {
    const before = await inviteToken(t.sasha, t.a)
    expect(await reissueBy(t.petya, t.a)).toEqual({ kind: "not_found" })
    expect(await inviteToken(t.petya, t.a)).toBe(before)

    expect((await reissueBy(t.sasha, t.a)).kind).toBe("ok")
    const oleg = await newPerson("Олег")
    expect(await joinBy(oleg, before)).toMatchObject({ code: "invite_invalid" })
    expect(await joinBy(oleg, await inviteToken(t.sasha, t.a))).toEqual({
      kind: "redirect",
      to: `/g/${t.a}`,
    })
  })

  it("keeps groups of one person apart", async () => {
    await joinBy(t.sasha, await inviteToken(t.eva, t.b))
    const before = await journalSize(t.sasha, t.a)
    const outcome = await as(t.sasha, () =>
      voidExpense({ groupId: t.b, expenseId: t.dinner })
    )
    expect(outcome).toEqual({ kind: "not_found" })
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
    expect((await view(t.sasha, t.b)).members.map((m) => m.name)).toEqual(["Ева", "Саша"])
  })
})
