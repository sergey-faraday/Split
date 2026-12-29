/**
 * Lost answers, two tabs and two people at once. The same request sent again must not do the work
 * twice, and a request about something else must not pass for a repeated one.
 */
import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import type { MarkTransferInput } from "@/contract/schemas"
import { GROUPS_PER_USER } from "@/core/limits"
import { createGroup } from "@/server/actions/groups"
import { dismissInvite, join, openInvite, reissueInvite } from "@/server/actions/invites"
import {
  addExpense,
  markTransfer,
  reviseExpense,
  voidExpense,
  voidTransfer,
} from "@/server/actions/ledger"
import { listGroups } from "@/server/dal/groups"
import { db } from "@/server/db/client"
import { rateLimits } from "@/server/db/schema"
import { getJoinPage } from "@/server/queries"
import { as } from "./support/browser"
import {
  balances,
  expenseInput,
  inviteId,
  inviteToken,
  joinBy,
  journalSize,
  newPerson,
  trip,
  view,
  type Person,
} from "./support/people"

let t: Awaited<ReturnType<typeof trip>>
beforeEach(async () => {
  t = await trip()
})

const mark = (person: Person, fields: Partial<MarkTransferInput> = {}) =>
  as(person, () =>
    markTransfer({
      groupId: t.a,
      key: randomUUID(),
      kind: "plan",
      from: 3,
      to: 2,
      amount: "2000",
      ...fields,
    })
  )

/** Id of a transfer that must have been saved. */
async function marked(...args: Parameters<typeof mark>): Promise<string> {
  const outcome = await mark(...args)
  if (outcome.kind !== "ok") throw new Error(JSON.stringify(outcome))
  return outcome.data.id
}

/** What the join page shows to a person. */
const joinPage = async (person: Person) => {
  const page = await as(person, async () => ({ ok: true, data: await getJoinPage() }))
  if (page.kind !== "ok") throw new Error(JSON.stringify(page))
  return page.data
}

describe("group form", () => {
  it("refuses the same key with another name or another precision", async () => {
    const form = { key: randomUUID(), name: "Минск", countKopecks: false }
    const send = (fields = {}) => as(t.sasha, () => createGroup({ ...form, ...fields }))
    const first = await send()
    expect(first).toEqual({ kind: "redirect", to: `/g/${form.key}` })
    expect(await send()).toEqual(first)
    expect(await send({ name: "Казань" })).toMatchObject({ code: "key_reused" })
    expect(await send({ countKopecks: true })).toMatchObject({ code: "key_reused" })
    expect(await as(t.petya, () => createGroup(form))).toMatchObject({
      code: "key_reused",
    })
    expect(await view(t.sasha, form.key)).toMatchObject({ name: "Минск", step: 100 })
  })

  it("counts equal requests at once as one group", async () => {
    const author = await newPerson("Ира")
    const form = { key: randomUUID(), name: "Минск", countKopecks: false }
    const send = (fields = {}) => as(author, () => createGroup({ ...form, ...fields }))
    const target = { kind: "redirect", to: `/g/${form.key}` }
    const answers = await Promise.all(Array.from({ length: 12 }, () => send()))
    expect(answers).toEqual(answers.map(() => target))
    expect(await send({ name: "Казань" })).toMatchObject({ code: "key_reused" })
    const [counter] = await db()
      .select()
      .from(rateLimits)
      .where(eq(rateLimits.key, `group:${author.id}`))
    expect(counter!.hits).toBe(1)
  })

  it("gives one key to one person of two", async () => {
    const people = await Promise.all([newPerson("Ира"), newPerson("Олег")])
    const form = { key: randomUUID(), name: "Минск", countKopecks: false }
    const answers = await Promise.all(
      people.map((person) => as(person, () => createGroup(form)))
    )
    expect(answers.map((answer) => answer.kind).sort()).toEqual(["redirect", "refused"])
  })

  it("answers a repeated request even when the hourly limit is used up", async () => {
    const author = await newPerson("Ира")
    const form = { key: randomUUID(), name: "Минск", countKopecks: false }
    const send = (fields = {}) => as(author, () => createGroup({ ...form, ...fields }))
    const target = { kind: "redirect", to: `/g/${form.key}` }
    for (let i = 0; i <= GROUPS_PER_USER; i++) expect(await send()).toEqual(target)
    for (let i = 1; i < GROUPS_PER_USER; i++) {
      expect(await send({ key: randomUUID() })).toMatchObject({ kind: "redirect" })
    }
    expect(await send({ key: randomUUID() })).toMatchObject({ code: "too_many_requests" })
    expect(await send()).toEqual(target)
    expect(await listGroups(author.id)).toHaveLength(GROUPS_PER_USER)
    // The limit is personal.
    const own = { ...form, key: randomUUID() }
    expect((await as(t.eva, () => createGroup(own))).kind).toBe("redirect")
  })
})

describe("invites in two tabs", () => {
  it("never joins a group that the page did not show", async () => {
    const guest = await newPerson("Ира")
    const other = await inviteToken(t.eva, t.b)
    await as(guest, () => openInvite({ token: t.token }))
    const shown = (await joinPage(guest)).invite!
    await as(guest, () => openInvite({ token: other }))

    expect(await as(guest, () => join({ invite: shown }))).toMatchObject({
      code: "invite_changed",
    })
    expect((await view(t.eva, t.b)).members).toHaveLength(1)
    expect((await view(t.sasha, t.a)).members).toHaveLength(3)

    // "Not now" of the first tab does not close the invite of the second one.
    await as(guest, () => dismissInvite({ invite: shown }))
    expect((await joinPage(guest)).invite).toBe(await inviteId(other))
    expect(await as(guest, async () => join({ invite: await inviteId(other) }))).toEqual({
      kind: "redirect",
      to: `/g/${t.b}`,
    })
  })

  it("takes the second tab of one invite to the group, but only a member", async () => {
    const [guest, other] = await Promise.all([newPerson("Ира"), newPerson("Олег")])
    const press = (person: Person) => as(person, () => join({ invite: t.invite }))
    for (const person of [guest, other]) {
      await as(person, () => openInvite({ token: t.token }))
    }
    const target = { kind: "redirect", to: `/g/${t.a}` }
    expect([await press(guest), await press(guest)]).toEqual([target, target])

    await as(other, () => dismissInvite({ invite: t.invite }))
    expect(await press(other)).toMatchObject({ code: "invite_missing" })
    expect((await view(t.sasha, t.a)).members).toHaveLength(4)
  })

  it("joins once when two devices press the button together", async () => {
    const guest = await newPerson("Ира")
    await as(guest, () => openInvite({ token: t.token }))
    const twin = {
      browser: { ...guest.browser, cookies: new Map(guest.browser.cookies) },
    }
    const press = (person: Pick<Person, "browser">) =>
      as(person, () => join({ invite: t.invite }))
    const target = { kind: "redirect", to: `/g/${t.a}` }
    expect(await Promise.all([press(guest), press(twin)])).toEqual([target, target])
    expect((await view(t.sasha, t.a)).members).toHaveLength(4)
  })

  it("takes a member to the group and does not get in the way of the next link", async () => {
    const other = await inviteToken(t.eva, t.b)
    const opened = await as(t.petya, () => openInvite({ token: t.token }))
    expect(opened).toEqual({ kind: "redirect", to: `/g/${t.a}` })
    expect(await joinPage(t.petya)).toMatchObject({ status: "none" })
    await as(t.petya, () => openInvite({ token: other }))
    expect(await joinPage(t.petya)).toMatchObject({ status: "valid", memberOf: null })
  })

  it("keeps the new link when the request to replace the old one is repeated", async () => {
    const replace = () =>
      as(t.sasha, () => reissueInvite({ groupId: t.a, previous: t.invite }))
    expect((await replace()).kind).toBe("ok")
    const issued = await inviteToken(t.sasha, t.a)
    expect(issued).not.toBe(t.token)
    expect((await Promise.all([replace(), replace()])).map((o) => o.kind)).toEqual([
      "ok",
      "ok",
    ])
    expect(await inviteToken(t.sasha, t.a)).toBe(issued)
  })
})

describe("voids", () => {
  it("succeeds again for the person who voided the record", async () => {
    const transferId = await marked(t.dima)
    const target = { groupId: t.a, expenseId: t.dinner }
    const voids = [
      () => as(t.sasha, () => voidExpense(target)),
      () => as(t.dima, () => voidTransfer({ groupId: t.a, transferId })),
    ]
    for (const run of voids) expect((await run()).kind).toBe("ok")
    const before = await journalSize(t.sasha, t.a)
    for (const run of voids) expect((await run()).kind).toBe("ok")
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
  })

  it("does not call a corrected expense voided", async () => {
    const target = { groupId: t.a, expenseId: t.dinner }
    const input = expenseInput(t.a, { amount: "9000" })
    await as(t.sasha, () => reviseExpense({ ...input, ...target }))
    expect(await as(t.sasha, () => voidExpense(target))).toMatchObject({
      code: "already_voided",
    })
    expect((await view(t.sasha, t.a)).state.total).toBe(1_650_000)
  })
})

describe("the same money marked by both sides", () => {
  it("shows the mark of the other side instead of counting the money twice", async () => {
    const fact = { kind: "actual", amount: "1500" } as const
    const outcomes = await Promise.all([mark(t.dima, fact), mark(t.petya, fact)])
    const saved = outcomes.find((outcome) => outcome.kind === "ok")!
    const refused = outcomes.find((outcome) => outcome.kind === "refused")!
    expect(refused).toMatchObject({
      code: "possible_duplicate",
      duplicate: { id: saved.data.id, amount: 150_000, createdAt: expect.any(String) },
    })
    expect(await balances(t.sasha, t.a)).toEqual([0, 500, -500])
  })

  it("records the second one after the person confirms it", async () => {
    const fact = { kind: "actual", amount: "500" } as const
    const first = await marked(t.dima, fact)
    expect(await mark(t.petya, fact)).toMatchObject({ code: "possible_duplicate" })
    await marked(t.petya, { ...fact, lastSeen: first })
    expect(await balances(t.sasha, t.a)).toEqual([0, 1000, -1000])
  })

  it("does not ask about a transfer that was on the page already or is voided", async () => {
    const fact = { kind: "actual", amount: "500" } as const
    const first = await marked(t.dima, fact)
    const second = await marked(t.dima, { ...fact, amount: "10", lastSeen: first })
    const third = await marked(t.dima, { ...fact, lastSeen: second })
    await as(t.dima, () => voidTransfer({ groupId: t.a, transferId: third }))
    await marked(t.dima, { ...fact, lastSeen: second })
    expect(await balances(t.sasha, t.a)).toEqual([0, 990, -990])
  })
})

describe("a mark of the other side far down the list", () => {
  it("is found among any number of transfers that the form has not seen", async () => {
    const fact = { kind: "actual", amount: "500" } as const
    const first = await marked(t.dima, fact)
    for (let i = 1; i <= 10; i++) await marked(t.dima, { ...fact, amount: String(i) })
    expect(await mark(t.petya, fact)).toMatchObject({
      code: "possible_duplicate",
      duplicate: { id: first },
    })
    expect((await view(t.sasha, t.a)).transfers).toHaveLength(11)
  })
})

describe("identity of a repeated request", () => {
  it("is the money of a transfer, not the button that sent it", async () => {
    const key = randomUUID()
    const first = await marked(t.dima, { key })
    expect(await marked(t.dima, { key })).toBe(first)
    // After a lost answer the plan is empty, so the form sends the same money as a fact.
    expect(await marked(t.dima, { key, kind: "actual" })).toBe(first)
    expect(await mark(t.dima, { key, amount: "100" })).toMatchObject({
      code: "key_reused",
    })
    expect(await mark(t.petya, { key })).toMatchObject({ code: "key_reused" })
    expect((await view(t.sasha, t.a)).transfers).toHaveLength(1)
    expect(await balances(t.sasha, t.a)).toEqual([0, 0, 0])
  })

  it("is every field of an expense", async () => {
    const manual = (...amounts: [number, string][]) => ({
      mode: "manual" as const,
      shares: amounts.map(([member, amount]) => ({ member, amount })),
    })
    const input = expenseInput(t.a, {
      amount: "600",
      split: manual([1, "300"], [2, "300"]),
    })
    const saved = await as(t.sasha, () => addExpense(input))
    expect(saved.kind).toBe("ok")
    expect(await as(t.sasha, () => addExpense(input))).toEqual(saved)
    const before = await view(t.sasha, t.a)

    const others = {
      title: { title: "Обед" },
      category: { category: "fun" as const },
      payer: { payer: 2 },
      amount: { amount: "601", split: manual([1, "300"], [2, "301"]) },
      shares: { split: manual([1, "200"], [2, "400"]) },
      participants: { split: manual([1, "300"], [3, "300"]) },
      "number of shares": { split: manual([1, "600"]) },
      mode: { split: { mode: "equal" as const, members: [1, 2] } },
    }
    for (const [field, change] of Object.entries(others)) {
      const outcome = await as(t.sasha, () => addExpense({ ...input, ...change }))
      expect(outcome, field).toMatchObject({ kind: "refused", code: "key_reused" })
    }
    const revise = () => reviseExpense({ ...input, expenseId: t.dinner })
    expect(await as(t.sasha, revise)).toMatchObject({ code: "key_reused" })
    expect(await view(t.sasha, t.a)).toEqual(before)
  })

  it("includes the author of an expense", async () => {
    const input = expenseInput(t.a, { payer: 2 })
    const first = await as(t.petya, () => addExpense(input))
    expect(await as(t.petya, () => addExpense(input))).toEqual(first)
    expect(await as(t.dima, () => addExpense(input))).toMatchObject({
      code: "key_reused",
    })
  })
})

describe("largest amounts", () => {
  it("accepts the exact row of the plan above the cap as a fact, nothing else", async () => {
    const big = { amount: "6000000", split: { mode: "equal" as const, members: [2] } }
    await joinBy(t.petya, await inviteToken(t.eva, t.b))
    for (let i = 0; i < 2; i++) {
      const added = await as(t.eva, () => addExpense(expenseInput(t.b, big)))
      expect(added.kind).toBe("ok")
    }
    const send = (amount: string) =>
      mark(t.petya, { groupId: t.b, kind: "actual", from: 2, to: 1, amount })
    expect(await send("11999999")).toMatchObject({
      code: "too_large",
      fields: { amount: expect.stringContaining("или точную сумму из плана") },
    })
    expect((await send("12000000")).kind).toBe("ok")
  })
})
