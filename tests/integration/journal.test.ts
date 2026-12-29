/**
 * The journal defends itself: what PostgreSQL refuses even when the application is bypassed.
 */
import { sql, type SQL } from "drizzle-orm"
import { beforeAll, describe, expect, it } from "vitest"
import { markTransfer, voidExpense, voidTransfer } from "@/server/actions/ledger"
import { db, type Db } from "@/server/db/client"
import { as } from "./support/browser"
import { balances, journalSize, trip } from "./support/people"

const FORBIDDEN = "42501"
const CHECK = "23514"

let t: Awaited<ReturnType<typeof trip>>
beforeAll(async () => {
  t = await trip()
  const marked = await as(t.dima, () =>
    markTransfer({
      groupId: t.a,
      key: crypto.randomUUID(),
      kind: "actual",
      from: 3,
      to: 2,
      amount: "100",
    })
  )
  if (marked.kind !== "ok") throw new Error("not marked")
  const transferId = marked.data.id
  await as(t.dima, () => voidTransfer({ groupId: t.a, transferId }))
  await as(t.dima, () => voidExpense({ groupId: t.a, expenseId: t.taxi }))
})

/** Runs statements in one transaction and returns the code of the refusal, if there was one. */
async function attempt(...statements: SQL[]): Promise<string | undefined> {
  try {
    await db().transaction(async (tx: Db) => {
      for (const statement of statements) await tx.execute(statement)
    })
  } catch (error) {
    return (error as { cause?: { code?: string } }).cause?.code
  }
}

const maintenance = sql`set local sochtemsya.maintenance = 'on'`
const JOURNAL = [
  "expenses",
  "expense_shares",
  "expense_voids",
  "transfers",
  "transfer_voids",
].map((name) => ({ name, table: sql.identifier(name) }))

describe("append-only journal", () => {
  it.each(JOURNAL)("$name: no update, delete or truncate", async ({ table }) => {
    const before = await journalSize(t.sasha, t.a)
    const here = sql`where group_id = ${t.a}`
    expect(await attempt(sql`update ${table} set group_id = group_id ${here}`)).toBe(
      FORBIDDEN
    )
    expect(await attempt(sql`delete from ${table} ${here}`)).toBe(FORBIDDEN)
    expect(await attempt(sql`truncate ${table} cascade`)).toBe(FORBIDDEN)
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
  })
})

describe("sum of shares, even during maintenance", () => {
  const ofDinner = () => sql`where expense_id = ${t.dinner} and member_no = 1`

  it("refuses a changed, a missing and a moved share", async () => {
    const before = await balances(t.sasha, t.a)
    const changes = [
      sql`update expense_shares set amount = amount + 1 ${ofDinner()}`,
      sql`delete from expense_shares ${ofDinner()}`,
      sql`update expense_shares set expense_id = ${t.tickets}, member_no = 3 ${ofDinner()}`,
    ]
    for (const change of changes) expect(await attempt(maintenance, change)).toBe(CHECK)
    expect(await balances(t.sasha, t.a)).toEqual(before)
  })

  /** A share of 3 000 ₽ moves from the dinner to the tickets, then one of the two is put right. */
  const shareOf = (record: "dinner" | "tickets", member: number, amount: number) =>
    sql`update expense_shares set amount = ${amount}
      where expense_id = ${t[record]} and member_no = ${member}`
  it.each([
    ["tickets", () => [shareOf("dinner", 3, 600_000)]],
    ["dinner", () => [shareOf("tickets", 1, 150_000), shareOf("tickets", 2, 150_000)]],
  ] as const)("finds that only the sum of the %s is wrong", async (wrong, putRight) => {
    const before = await balances(t.sasha, t.a)
    const move = sql`update expense_shares
      set expense_id = ${t.tickets}, member_no = 3 ${ofDinner()}`
    const change = db().transaction(async (tx) => {
      for (const step of [maintenance, move, ...putRight()]) await tx.execute(step)
    })
    await expect(change).rejects.toMatchObject({
      cause: {
        code: CHECK,
        message: expect.stringContaining(`expense ${t[wrong]} amounts to`),
      },
    })
    expect(await balances(t.sasha, t.a)).toEqual(before)
  })

  it("refuses an expense without shares", async () => {
    const bare = sql`
      insert into expenses (group_id, title, category, amount, payer_no, split_mode, author_no, key)
      values (${t.a}, 'Без долей', 'other', 100, 1, 'equal', 1, gen_random_uuid())`
    expect(await attempt(bare)).toBe(CHECK)
  })
})
