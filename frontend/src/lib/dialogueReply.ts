import type { DialogueQuestion } from '../data/encounterDialogues'
import type { EncounterId } from '../data/expedition'

export function dialogueReply(question: DialogueQuestion, optionIndex: number, answers: Partial<Record<EncounterId, number>>) {
  const option = question.options[optionIndex]
  if (!option) return ''
  const connection = option.connection
  return connection && answers[connection.encounter] === connection.answer ? connection.reply : option.reply
}
