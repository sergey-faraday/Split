/** Registration, sign-in, sessions and invites. */
import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { describe, expect, it } from "vitest"
import {
  LOGIN_FAILURES_PER_SOURCE,
  MAX_MEMBERS,
  REGISTRATIONS_PER_NETWORK,
} from "@/core/limits"
import { login, logout, register } from "@/server/actions/auth"
import { createGroup } from "@/server/actions/groups"
import { join, openInvite } from "@/server/actions/invites"
import { listGroups } from "@/server/dal/groups"
import { describeInvite, loadInvite } from "@/server/dal/invites"
import { requireUser } from "@/server/auth/require-user"
import { readGroup } from "@/server/dal/access"
import { db } from "@/server/db/client"
import { invites, memberships, sessions, users } from "@/server/db/schema"
import { as, openBrowser } from "./support/browser"
import {
  inviteId,
  inviteToken,
  joinBy,
  newGroup,
  newPerson,
  PASSWORD,
  view,
} from "./support/people"

const GROUPS = { kind: "redirect", to: "/groups" }

describe("sign-in", () => {
  it("registers, signs out and signs in", async () => {
    const person = await newPerson("Аня")
    const stolen = {
      browser: { ...person.browser, cookies: new Map(person.browser.cookies) },
    }
    expect(await as(person, () => logout({}))).toEqual({ kind: "redirect", to: "/" })

    const key = randomUUID()
    const create = () => createGroup({ key, name: "Дача", countKopecks: false })
    expect(await as(stolen, create)).toEqual({ kind: "redirect", to: "/login" })

    const input = { email: ` ${person.email.toUpperCase()} `, password: PASSWORD }
    expect(await as(person, () => login(input))).toEqual(GROUPS)
    expect(await as(person, create)).toEqual({ kind: "redirect", to: `/g/${key}` })
    expect((await listGroups(person.id)).map((group) => group.id)).toEqual([key])
  })

  it("keeps only hashes of passwords and sessions", async () => {
    const person = await newPerson("Аня")
    const [user] = await db().select().from(users).where(eq(users.id, person.id))
    expect(user!.passwordHash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/)
    const [session] = await db()
      .select()
      .from(sessions)
      .where(eq(sessions.userId, person.id))
    expect(session!.tokenHash).not.toBe(person.browser.cookies.get("session"))
  })

  it("returns only to a page of this site", async () => {
    const person = await newPerson("Аня")
    const enter = (next: string) =>
      as(person, () => login({ email: person.email, password: PASSWORD, next }))
    expect(await enter("/g/1/expenses")).toEqual({
      kind: "redirect",
      to: "/g/1/expenses",
    })
    for (const next of ["https://evil.example", "//evil.example", "/\\evil.example"]) {
      expect(await enter(next)).toEqual(GROUPS)
    }
  })

  it("answers the same to a wrong password and to an unknown e-mail", async () => {
    const person = await newPerson("Аня")
    const wrong = await as(person, () =>
      login({ email: person.email, password: "неверный" })
    )
    const unknown = await as(person, () =>
      login({ email: `${randomUUID()}@test.local`, password: "неверный" })
    )
    expect(wrong).toEqual(unknown)
    expect(wrong).toMatchObject({ code: "bad_credentials" })
  })

  it("pauses after repeated failures from one network only", async () => {
    const person = await newPerson("Аня")
    const attacker = { browser: openBrowser() }
    const guess = (password: string) => () => login({ email: person.email, password })
    for (let i = 0; i < LOGIN_FAILURES_PER_SOURCE; i++) {
      expect(await as(attacker, guess("неверный"))).toMatchObject({
        code: "bad_credentials",
      })
    }
    expect(await as(attacker, guess(PASSWORD))).toMatchObject({
      code: "too_many_attempts",
    })
    const owner = { browser: openBrowser() }
    owner.browser.headers["x-forwarded-for"] = "198.51.100.1"
    expect(await as(owner, guess(PASSWORD))).toEqual(GROUPS)
  })

  it("does not let parallel guesses slip past the limit", async () => {
    const person = await newPerson("Аня")
    const attacker = { browser: openBrowser() }
    const outcomes = await Promise.all(
      Array.from({ length: LOGIN_FAILURES_PER_SOURCE * 3 }, () =>
        as(attacker, () => login({ email: person.email, password: "неверный" }))
      )
    )
    const checked = outcomes.filter(
      (outcome) => outcome.kind === "refused" && outcome.code === "bad_credentials"
    )
    expect(checked).toHaveLength(LOGIN_FAILURES_PER_SOURCE)
  })

  it("returns to the requested page with its filters", async () => {
    const guest = { browser: openBrowser() }
    const path = `/g/${randomUUID()}/expenses?show=voided&count=24`
    guest.browser.headers["x-path"] = path
    const read = async () => ({ ok: true as const, data: await requireUser() })
    expect(await as(guest, read)).toEqual({
      kind: "redirect",
      to: `/login?next=${encodeURIComponent(path)}`,
    })
    guest.browser.headers["x-path"] = "//evil.example"
    expect(await as(guest, read)).toEqual({ kind: "redirect", to: "/login" })
  })

  it("explains what is wrong with the registration form", async () => {
    const person = await newPerson("Аня")
    const attempt = (email: string, password: string) =>
      as({ browser: openBrowser() }, () => register({ name: " ", email, password }))
    expect(await attempt("не почта", "коротко")).toMatchObject({
      code: "validation",
      fields: {
        name: expect.any(String),
        email: expect.any(String),
        password: expect.any(String),
      },
    })
    const taken = await as({ browser: openBrowser() }, () =>
      register({ name: "Аня", email: person.email, password: PASSWORD })
    )
    expect(taken).toMatchObject({
      code: "email_taken",
      fields: { email: expect.any(String) },
    })
  })
})

describe("limits of mass creation", () => {
  it("pauses registrations of one network and lets the others through", async () => {
    const network = "198.51.100"
    const attempt = (ip: string) => {
      const guest = { browser: openBrowser() }
      guest.browser.headers["x-forwarded-for"] = ip
      const email = `${randomUUID()}@test.local`
      return as(guest, () => register({ name: "Аня", email, password: PASSWORD }))
    }
    const outcomes = await Promise.all(
      Array.from({ length: REGISTRATIONS_PER_NETWORK + 3 }, (_, i) =>
        attempt(`${network}.${i + 1}`)
      )
    )
    expect(outcomes.filter((outcome) => outcome.kind === "redirect")).toHaveLength(
      REGISTRATIONS_PER_NETWORK
    )
    expect(outcomes).toContainEqual(
      expect.objectContaining({ code: "too_many_requests" })
    )
    expect((await attempt("192.0.2.1")).kind).toBe("redirect")
    expect((await attempt("127.0.0.1")).kind).toBe("redirect")
  })
})

describe("groups", () => {
  it("are listed from the one joined last, however old it is", async () => {
    const [one, two] = [await newPerson("Аня"), await newPerson("Боря")]
    const oldest = await newGroup(two)
    const [first, second] = [await newGroup(one), await newGroup(one)]
    await joinBy(one, await inviteToken(two, oldest))
    const list = await listGroups(one.id)
    expect(list.map((group) => group.id)).toEqual([oldest, second, first])
  })
})

describe("invites", () => {
  it("tells nothing about the group before joining", async () => {
    const [one, two] = [await newPerson("Аня"), await newPerson("Боря")]
    const token = await inviteToken(one, await newGroup(one))
    const known = { id: expect.any(String), status: "valid", memberOf: null }
    expect(await describeInvite(token, two.id)).toEqual(known)
    expect(await describeInvite(token, null)).toEqual(known)
  })

  it("does not count a member who joins again", async () => {
    const [one, two] = [await newPerson("Аня"), await newPerson("Боря")]
    const group = await newGroup(one)
    const token = await inviteToken(one, group)
    await joinBy(two, token)
    expect(await joinBy(two, token)).toEqual({ kind: "redirect", to: `/g/${group}` })
    const invite = await readGroup(one.id, group, (ctx) => loadInvite(ctx, 2))
    expect(invite).toMatchObject({ status: "active", joins: 1 })
    expect((await view(one, group)).members).toHaveLength(2)
  })

  it("answers the same to expired, used up, revoked and unknown links", async () => {
    const [one, two] = [await newPerson("Аня"), await newPerson("Боря")]
    const group = await newGroup(one)
    const token = await inviteToken(one, group)
    const set = (values: Partial<typeof invites.$inferInsert>) =>
      db().update(invites).set(values).where(eq(invites.groupId, group))
    const refusal = { kind: "refused", code: "invite_invalid", fields: {} }

    await set({ joins: 10 })
    expect(await joinBy(two, token)).toEqual(refusal)
    await set({ joins: 0, expiresAt: new Date(0) })
    expect(await joinBy(two, token)).toEqual(refusal)
    await set({ expiresAt: new Date(Date.now() + 60_000), revokedAt: new Date() })
    expect(await joinBy(two, token)).toEqual(refusal)
    const unknown = { id: null, status: "invalid", memberOf: null }
    expect(await describeInvite("random", two.id)).toEqual(unknown)
  })

  it("lets exactly one of two people take the last seat", async () => {
    const one = await newPerson("Аня")
    const group = await newGroup(one)
    const token = await inviteToken(one, group)
    const others = await Promise.all(
      Array.from({ length: MAX_MEMBERS - 2 }, (_, i) => newPerson(`Участник ${i}`))
    )
    await db()
      .insert(memberships)
      .values(
        others.map((person, i) => ({
          groupId: group,
          memberNo: i + 2,
          userId: person.id,
          name: person.name,
          isCreator: false,
        }))
      )
    const rivals = await Promise.all([newPerson("Вера"), newPerson("Глеб")])
    for (const rival of rivals) await as(rival, () => openInvite({ token }))
    const invite = await inviteId(token)
    const outcomes = await Promise.all(
      rivals.map((rival) => as(rival, () => join({ invite })))
    )
    expect(outcomes.map((outcome) => outcome.kind).sort()).toEqual([
      "redirect",
      "refused",
    ])
    expect(outcomes).toContainEqual(expect.objectContaining({ code: "group_full" }))
    expect((await view(one, group)).members).toHaveLength(MAX_MEMBERS)
  })
})
