/**
 * Command line of the demo data.
 *
 * - `pnpm db:seed` creates them once and adds the group to accounts without it. On a repeated run
 *   it only checks them, and fails when an earlier run was interrupted halfway.
 * - `pnpm demo:reset` brings them back to the assignment. The password is new, or the one from
 *   `DEMO_PASSWORD`.
 */
import { env } from "@/server/env"
import {
  addDemoGroup,
  inspectDemo,
  PEOPLE,
  resetDemo,
  seedDemo,
  type DemoAccess,
} from "./data"
import { loadEnv } from "../env"

loadEnv()

const addressOf = (groupId: string) => `Группа: ${env().APP_URL}/g/${groupId}`

const FORGOTTEN =
  "Забыли пароль: pnpm demo:reset создаст данные заново с новым или с DEMO_PASSWORD из .env."

/** Prints how to sign in. The password is shown only here: the database keeps its hash. */
function printAccess({ password, groupId }: DemoAccess): void {
  console.log("Демо-группа «Поездка в Минск» создана, расчёт совпал с заданием.")
  console.log(addressOf(groupId))
  console.log(`Учётки: ${PEOPLE.map((person) => person.email).join(", ")}`)
  console.log(`Пароль: ${password}`)
}

/** Creates the data or explains what is there. Returns the exit code. */
async function seed(): Promise<number> {
  const state = await inspectDemo()
  switch (state.kind) {
    case "absent":
      printAccess(await seedDemo())
      return 0
    case "ready":
      console.log("Демо-данные на месте, расчёт совпадает с заданием.")
      console.log(addressOf(state.groupId))
      console.log(FORGOTTEN)
      return 0
    case "no_group":
      console.log("Учётки уже были, добавлена демо-группа. Пароль прежний.")
      console.log(addressOf(await addDemoGroup()))
      if (state.others > 0) {
        console.log("Прежние группы сохранены. Актуальный пример по адресу выше.")
      }
      console.log(FORGOTTEN)
      return 0
    case "changed":
      console.log("Демо-данные на месте, но после создания их меняли.")
      console.log(addressOf(state.groupId))
      if (state.joined > 0) {
        console.log(`Вступили ещё: ${state.joined}. Эту группу сброс не удалит.`)
      }
      console.log("Создать исходные заново: pnpm demo:reset")
      return 0
    case "incomplete":
      console.error("Демо-данные созданы не полностью: прошлый запуск прервался.")
      console.error(`Не хватает: ${state.missing.join(", ")}`)
      console.error("Создать их заново: pnpm demo:reset")
      return 1
  }
}

try {
  if (process.argv[2] === "reset") {
    printAccess(await resetDemo())
    process.exit(0)
  }
  process.exit(await seed())
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
