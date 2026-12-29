/**
 * Several tabs of one browser: they share the cookies, so a tab may act for a person or an invite
 * that is not on its screen any more.
 */
import { randomUUID } from "node:crypto"
import { beforeEach, describe, expect, it } from "vitest"
import { login, logout, register } from "@/server/actions/auth"
import { createGroup } from "@/server/actions/groups"
import { join, openInvite } from "@/server/actions/invites"
import { addExpense, voidExpense } from "@/server/actions/ledger"
import { requireUser } from "@/server/auth/require-user"
import { getJoinPage } from "@/server/queries"
import { as, openBrowser } from "./support/browser"
import {
  expenseInput,
  inviteId,
  inviteToken,
  journalSize,
  newPerson,
  PASSWORD,
  reissueBy,
  trip,
  view,
  type Person,
} from "./support/people"

let t: Awaited<ReturnType<typeof trip>>
beforeEach(async () => {
  t = await trip()
})

type Browser = Pick<Person, "browser">

/** Mark of the reader that a page opened now would keep. */
async function markIn(person: Browser): Promise<string> {
  const outcome = await as(person, async () => ({
    ok: true,
    data: (await requireUser()).mark,
  }))
  if (outcome.kind !== "ok") throw new Error(outcome.kind)
  return outcome.data
}

const signIn = (where: Browser, { email }: Person, next?: string) =>
  as(where, () => login({ email, password: PASSWORD, ...(next && { next }) }))

/** What the join page shows in a browser. */
async function joinPage(where: Browser) {
  const page = await as(where, async () => ({ ok: true, data: await getJoinPage() }))
  if (page.kind !== "ok") throw new Error(page.kind)
  return page.data
}

describe("a page of another person", () => {
  it("cannot save anything after somebody else has signed in", async () => {
    const mark = await markIn(t.dima)
    await signIn(t.dima, t.petya)
    const before = await journalSize(t.sasha, t.a)
    const refused = { kind: "refused", code: "session_changed" }

    const calls = {
      add: () => addExpense(expenseInput(t.a), mark),
      cancel: () => voidExpense({ groupId: t.a, expenseId: t.tickets }, mark),
      group: () =>
        createGroup({ key: randomUUID(), name: "Г", countKopecks: false }, mark),
      join: () => join({ invite: t.invite }, mark),
      anonymous: () => addExpense(expenseInput(t.a), null),
    }
    for (const [name, call] of Object.entries(calls)) {
      expect(await as<unknown>(t.dima, call), name).toMatchObject(refused)
    }
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
  })

  it("does not join a group on behalf of the new person", async () => {
    const [ira, oleg] = await Promise.all([newPerson("Ира"), newPerson("Олег")])
    const mark = await markIn(ira)
    await signIn(ira, oleg)
    await as(ira, () => openInvite({ token: t.token }))
    const pressed = await as(ira, () => join({ invite: t.invite }, mark))
    expect(pressed).toMatchObject({ code: "session_changed" })
    expect((await view(t.sasha, t.a)).members).toHaveLength(3)
    const fresh = await markIn(ira)
    expect(await as(ira, () => join({ invite: t.invite }, fresh))).toEqual({
      kind: "redirect",
      to: `/g/${t.a}`,
    })
    const { members } = await view(t.sasha, t.a)
    expect(members.at(-1)!.name).toBe("Олег")
  })

  it("keeps working when the same person signs in again", async () => {
    const mark = await markIn(t.dima)
    await as(t.dima, () => logout({}))
    expect(await as(t.dima, () => addExpense(expenseInput(t.a), mark))).toMatchObject({
      kind: "redirect",
    })
    await signIn(t.dima, t.dima)
    expect(await as(t.dima, () => addExpense(expenseInput(t.a), mark))).toMatchObject({
      kind: "ok",
    })
  })

  it("does not sign the new person out", async () => {
    const mark = await markIn(t.dima)
    await signIn(t.dima, t.petya)
    const pressed = await as(t.dima, () => logout({}, mark))
    expect(pressed).toMatchObject({ code: "session_changed" })
    const fresh = await markIn(t.dima)
    expect(fresh).toBe(await markIn(t.petya))
    expect(await as(t.dima, () => logout({}, fresh))).toMatchObject({ kind: "redirect" })
    // Nobody is signed in any more: an old button has nothing to protect and does no harm.
    expect(await as(t.dima, () => logout({}, mark))).toMatchObject({ kind: "redirect" })
  })

  it("learns from the mark who is the same person, but not the id", async () => {
    const phone = { browser: openBrowser() }
    await signIn(phone, t.dima)
    const [mine, other] = [await markIn(t.dima), await markIn(t.petya)]
    expect(await markIn(phone)).toBe(mine)
    expect(mine).not.toBe(other)
    for (const part of t.dima.id.split("-")) expect(mine).not.toBe(part)
    expect(mine).not.toContain(t.dima.id.slice(0, 8))
  })
})

describe("an invite on the way through the sign-in", () => {
  it("is the one shown in the tab, not the one opened later", async () => {
    const other = await inviteToken(t.eva, t.b)
    const where = { browser: openBrowser() }
    const oleg = await newPerson("Олег")
    await as(where, () => openInvite({ token: t.token }))
    const next = `/join?invite=${t.invite}`
    await as(where, () => openInvite({ token: other }))
    expect(await signIn(where, oleg, next)).toEqual({ kind: "redirect", to: next })
    // The browser keeps the later invite, so the page of the first tab asks to open its link.
    expect((await joinPage(where)).invite).toBe(await inviteId(other))
    expect((await joinPage(where)).invite).not.toBe(t.invite)
  })

  it("leads a new person to the same invite and a member to the group", async () => {
    const next = `/join?invite=${t.invite}`
    const guest = { browser: openBrowser() }
    await as(guest, () => openInvite({ token: t.token }))
    const email = `${randomUUID()}@test.local`
    const signedUp = await as(guest, () =>
      register({ name: "Ира", email, password: PASSWORD, next })
    )
    expect(signedUp).toEqual({ kind: "redirect", to: next })

    const member = { browser: openBrowser() }
    await as(member, () => openInvite({ token: t.token }))
    const target = { kind: "redirect", to: `/g/${t.a}` }
    expect(await signIn(member, t.petya, next)).toEqual(target)
    expect(await joinPage(member)).toMatchObject({ status: "none" })
  })

  it("does not get in the way when it is old or when another page was asked for", async () => {
    const where = { browser: openBrowser() }
    await as(where, () => openInvite({ token: t.token }))
    const page = `/g/${t.b}/expenses`
    expect(await signIn(where, t.eva, page)).toEqual({ kind: "redirect", to: page })
    expect(await as(where, () => logout({}))).toEqual({
      kind: "redirect",
      to: `/join?invite=${t.invite}`,
    })

    await reissueBy(t.sasha, t.a)
    expect(await signIn(where, t.eva)).toEqual({ kind: "redirect", to: "/groups" })
    expect(await as(where, () => logout({}))).toEqual({ kind: "redirect", to: "/" })
  })

  it("stays the same when the account is changed on its page", async () => {
    const other = await inviteToken(t.eva, t.b)
    const ira = await newPerson("Ира")
    await as(ira, () => openInvite({ token: t.token }))
    await as(ira, () => openInvite({ token: other }))
    const shown = { kind: "redirect", to: `/join?invite=${t.invite}` }
    expect(await as(ira, () => logout({ invite: t.invite }))).toEqual(shown)
    expect(await signIn(ira, await newPerson("Олег"), shown.to)).toEqual(shown)
    expect((await joinPage(ira)).invite).not.toBe(t.invite)
    expect((await view(t.eva, t.b)).members).toHaveLength(1)
  })

  it("is named for the tab, even when the link does not exist", async () => {
    const guest = { browser: openBrowser() }
    const open = (token: string) => as(guest, () => openInvite({ token }))
    expect(await open(t.token)).toMatchObject({ data: { invite: t.invite } })
    const wrong = t.token.split("").reverse().join("")
    expect(await open(wrong)).toMatchObject({ data: { invite: null } })
  })

  it("explains a link that was revoked meanwhile", async () => {
    const where = { browser: openBrowser() }
    await as(where, () => openInvite({ token: t.token }))
    await reissueBy(t.sasha, t.a)
    const next = `/join?invite=${t.invite}`
    expect(await signIn(where, t.eva, next)).toEqual({ kind: "redirect", to: next })
    expect(await joinPage(where)).toMatchObject({ status: "invalid", invite: t.invite })
  })
})
