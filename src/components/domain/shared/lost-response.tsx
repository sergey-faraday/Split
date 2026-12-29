/**
 * Message for a request whose answer did not arrive.
 *
 * @module components/domain/shared/lost-response
 */

import { Alert } from "@/components/ui/alert"

/**
 * Says what is known and why pressing the button again is safe.
 *
 * @param props.switched - Another person has signed in, so the check itself was refused.
 * @param props.leaving - For forms that are lost with the page: where to look afterwards.
 */
export function LostResponse({
  switched,
  leaving,
}: {
  switched: boolean
  leaving?: string
}) {
  if (switched) {
    return (
      <Alert tone="error" title="Не удалось проверить запись">
        <p>
          В этом браузере вошли в другую учётную запись. Запись могла появиться, а могла и
          нет. Вернитесь в прежнюю учётную запись в другой вкладке и нажмите «Проверить»
          здесь{leaving ? "." : " или откройте историю."}
        </p>
        {leaving && <p>Если уйдёте без проверки, посмотрите из неё сами, {leaving}.</p>}
      </Alert>
    )
  }
  return (
    <Alert tone="error" title="Не удалось подтвердить сохранение">
      <p>
        Данные в форме сохранены. Ответ сервера не пришёл: запись могла появиться, а могла
        и нет. Проверка не создаст вторую запись.
      </p>
      {leaving && <p>Если уйдёте без проверки, посмотрите сами, {leaving}.</p>}
    </Alert>
  )
}
