/** Learning quiz card: the LLM proposes a Kahoot-style inline quiz, records the user's answers, and lets the LLM check them later. */
import { readFile } from 'node:fs/promises'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { BUNDLED_SKILL_RANK } from '@deepseek-ai/dsh-skill'

/** Services this plugin uses; `actionCards` owns the card tool, state and user actions. */
export const inject = ['tools', 'skills', 'actionCards']

/** Card action registered with `actionCards`. */
const ACTION = 'start_quiz'
/** Skill whose instructions propose the card. */
const SKILL = 'learning-quiz'

// ---------------------------------------------------------------------------
// Tolerant input normalization (unwraps stringified JSON arrays & aliases)
// ---------------------------------------------------------------------------

function tryParseJson(value) {
  if (typeof value !== 'string') return value
  const trimmed = value.trim()
  if (
    (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
    (trimmed.startsWith('{') && trimmed.endsWith('}'))
  ) {
    try {
      return JSON.parse(trimmed)
    } catch {
      return value
    }
  }
  return value
}

function coerceArray(value) {
  const parsed = tryParseJson(value)
  if (Array.isArray(parsed)) return parsed
  if (parsed && typeof parsed === 'object') return [parsed]
  return parsed
}

function normalizeOption(raw) {
  const parsed = tryParseJson(raw)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return parsed
  return {
    text: typeof parsed.text === 'string' ? parsed.text : (typeof parsed.label === 'string' ? parsed.label : parsed.text),
    explanation: parsed.explanation,
  }
}

function normalizeQuestion(raw) {
  const parsed = tryParseJson(raw)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return parsed

  const rawAnswerSource = parsed.answer ?? parsed.answers
  const rawAnswer = rawAnswerSource === undefined ? [] : coerceArray(rawAnswerSource)
  const answer = Array.isArray(rawAnswer) ? rawAnswer.map(normalizeOption) : rawAnswer

  const rawIncorrectSource =
    parsed.incorrectOptions ?? parsed.incorrect_options ?? parsed.distractors ?? parsed.wrong_options
  const rawIncorrect = rawIncorrectSource === undefined ? [] : coerceArray(rawIncorrectSource)
  const incorrectOptions = Array.isArray(rawIncorrect) ? rawIncorrect.map(normalizeOption) : rawIncorrect

  return {
    prompt: parsed.prompt ?? parsed.question,
    answer,
    incorrectOptions,
  }
}

export function normalizeDetails(raw) {
  const root = tryParseJson(raw)
  if (!root || typeof root !== 'object' || Array.isArray(root)) return root

  const rawGroups = coerceArray(root.groups)
  const groups = Array.isArray(rawGroups)
    ? rawGroups.map((rawGroup, idx) => {
        const g = tryParseJson(rawGroup)
        if (!g || typeof g !== 'object' || Array.isArray(g)) return g
        const rawQuestions = coerceArray(g.questions)
        const questions = Array.isArray(rawQuestions) ? rawQuestions.map(normalizeQuestion) : rawQuestions
        const title = typeof g.title === 'string' && g.title.trim().length > 0 ? g.title : `Round ${idx + 1}`
        return { title, questions }
      })
    : rawGroups

  return { groups }
}

// ---------------------------------------------------------------------------
// Quiz data schemas
//
// These use a small built-in validator instead of zod so the bundle carries no
// runtime dependency: a linked local directory, a `file:` tarball and a GitHub
// install all resolve it the same way. The contract `dsh-action-cards` relies
// on is kept exactly — `safeParse(value)` answers `{ success: true, data }` or
// `{ success: false, error: { issues } }`, and every issue carries a `path`
// array plus a `message`, so DSH can render `details.groups.0.questions.0: ...`.
// ---------------------------------------------------------------------------

/** Render an unexpected value the way a type-mismatch message expects it. */
function describe(value) {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value)
  return typeof value
}

const issue = (path, message) => ({ path, message })

/** A value the validator accepted, carrying the data it may have cleaned up. */
const accepted = (data) => ({ data })

/** A rejection; `path` is relative to this node and prefixed by its parents. */
const rejected = (path, message) => ({ issues: [issue(path, message)] })

/** Prefix every issue path produced by a child validator with one segment. */
function at(result, segment) {
  if (!result.issues) return result
  return { issues: result.issues.map((entry) => issue([segment, ...entry.path], entry.message)) }
}

/** String of at least `min` characters. */
function string(min = 0) {
  return (value) => {
    if (typeof value !== 'string') return rejected([], `Invalid input: expected string, received ${describe(value)}`)
    if (value.length < min) return rejected([], `Too small: expected string to have >=${min} characters`)
    return accepted(value)
  }
}

/** Integer of at least `min`. */
function integer(min = Number.NEGATIVE_INFINITY) {
  return (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return rejected([], `Invalid input: expected number, received ${describe(value)}`)
    }
    // `value` is already known to be a finite number, which is how zod words it too.
    if (!Number.isInteger(value)) return rejected([], 'Invalid input: expected int, received number')
    if (value < min) return rejected([], `Too small: expected number to be >=${min}`)
    return accepted(value)
  }
}

const boolean = (value) =>
  typeof value === 'boolean' ? accepted(value) : rejected([], `Invalid input: expected boolean, received ${describe(value)}`)

/** Array of `item`, at least `min` entries. */
function array(item, min = 0) {
  return (value) => {
    if (!Array.isArray(value)) return rejected([], `Invalid input: expected array, received ${describe(value)}`)
    const issues = []
    if (value.length < min) issues.push(issue([], `Too small: expected array to have >=${min} items`))
    const data = []
    value.forEach((entry, index) => {
      const result = item(entry)
      if (result.issues) issues.push(...at(result, index).issues)
      else data.push(result.data)
    })
    return issues.length ? { issues } : accepted(data)
  }
}

/** Object of `shape`; unknown keys are dropped, as zod's default object does. */
function object(shape) {
  return (value) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return rejected([], `Invalid input: expected object, received ${describe(value)}`)
    }
    const issues = []
    const data = {}
    for (const [key, validator] of Object.entries(shape)) {
      const result = validator(value[key])
      if (result.issues) issues.push(...at(result, key).issues)
      else data[key] = result.data
    }
    return issues.length ? { issues } : accepted(data)
  }
}

/** Apply `fallback` when the key is missing, as zod's `.default` does. */
function defaulted(validator, fallback) {
  return (value) => (value === undefined ? accepted(fallback) : validator(value))
}

/** Reject a value the shape accepted; the issue stays at this node's path. */
function refine(validator, test, message) {
  return (value) => {
    const result = validator(value)
    if (result.issues) return result
    return test(result.data) ? result : rejected([], message)
  }
}

/** Normalize the input before validating it, as zod's `z.preprocess` does. */
function preprocess(transform, validator) {
  return (value) => validator(transform(value))
}

/** Wrap a validator in the `safeParse` surface DSH calls. */
function schema(validator) {
  return {
    safeParse(value) {
      const result = validator(value)
      return result.issues ? { success: false, error: { issues: result.issues } } : { success: true, data: result.data }
    },
  }
}

const optionSchema = object({
  text: string(1),
  explanation: string(1),
})

const questionSchema = refine(
  object({
    prompt: string(1),
    answer: defaulted(array(optionSchema), []),
    incorrectOptions: defaulted(array(optionSchema), []),
  }),
  (q) => q.answer.length + q.incorrectOptions.length >= 2,
  'Each question must have at least 2 options in total across answer and incorrectOptions',
)

const groupSchema = object({
  title: string(1),
  questions: array(questionSchema, 1),
})

/** Validated `details` of a `start_quiz` card. */
export const detailsSchema = schema(
  preprocess(normalizeDetails, object({ groups: array(groupSchema, 1) })),
)

const answerSchema = object({
  group: integer(0),
  question: integer(0),
  selected: array(integer(0)),
})

export const submitPayloadSchema = schema(
  object({
    answers: array(answerSchema, 1),
    finished: defaulted(boolean, false),
  }),
)

function totalQuestions(details) {
  return details.groups.reduce((count, group) => count + group.questions.length, 0)
}

/** Total displayed options of one question: correct answers followed by distractors. */
function optionCount(question) {
  return question.answer.length + question.incorrectOptions.length
}

/** Text of the option at a canonical index (`[...answer, ...incorrectOptions]`). */
function optionText(question, index) {
  const n = question.answer.length
  return index < n ? question.answer[index].text : question.incorrectOptions[index - n].text
}

/** Grade one answer snapshot (deduplicating repeated question entries) and return a compact JSON-safe record. */
export function computeResults(rawDetails, answers) {
  const details = normalizeDetails(rawDetails)
  if (!details || !Array.isArray(details.groups)) throw new Error('invalid-answers')

  // Deduplicate by `(group, question)`, keeping the latest entry if repeated
  const selectedByKey = new Map()
  for (const answer of answers) {
    const group = details.groups[answer.group]
    const question = group?.questions?.[answer.question]
    if (!question) throw new Error('invalid-answers')

    const selected = [...new Set(answer.selected)].sort((a, b) => a - b)
    const isSingleChoice = question.answer.length === 1
    if (isSingleChoice && selected.length !== 1) throw new Error('invalid-answers')
    if (!isSingleChoice && question.answer.length > 0 && selected.length === 0) throw new Error('invalid-answers')
    if (selected.some((index) => index < 0 || index >= optionCount(question))) throw new Error('invalid-answers')

    selectedByKey.set(`${answer.group}:${answer.question}`, selected)
  }

  const results = []
  let score = 0

  details.groups.forEach((group, gi) => {
    group.questions.forEach((question, qi) => {
      const selected = selectedByKey.get(`${gi}:${qi}`)
      if (!selected) return

      // Canonical order is `[...answer, ...incorrectOptions]`; the first `answer.length` indices are correct.
      const correct = question.answer.map((_, i) => i)
      const isCorrect = selected.length === correct.length && selected.every((value, i) => value === correct[i])
      if (isCorrect) score += 1
      results.push({
        group: gi,
        question: qi,
        prompt: question.prompt,
        selected,
        correct,
        isCorrect,
        selectedText: selected.map((i) => optionText(question, i)),
        correctText: correct.map((i) => optionText(question, i)),
      })
    })
  })

  return { score, total: totalQuestions(details), results }
}

// ---------------------------------------------------------------------------
// Skill
// ---------------------------------------------------------------------------

function registerSkill(ctx) {
  const candidate = {
    name: SKILL,
    description:
      'Offer an interactive quiz card when the user wants to learn a concept from scratch or be quizzed on one — e.g. "我想入门 X", "教我 X", "入门 X", "考考我 X", "出几道 X 的题", "quiz me on X", "test my X". Load this skill before writing any quiz content; it says exactly how to propose the card. Not for ordinary explanations, general chat, or questions the user wants answered directly without a quiz.',
    invocation: { modelInvocable: true, userInvocable: false },
    provider: 'dsh-learning-quiz',
    source: 'bundled',
    rank: BUNDLED_SKILL_RANK,
    locator: null,
  }
  ctx.skills.registerProvider(() => ({
    name: candidate.provider,
    list: () => Promise.resolve([candidate]),
    async get(_candidate, { signal }) {
      const instructions = await readFile(new URL('./skills/learning-quiz.md', import.meta.url), {
        encoding: 'utf8',
        signal,
      })
      const { rank: _rank, locator: _locator, ...summary } = candidate
      return { ...summary, content: instructions }
    },
  }))
}

// ---------------------------------------------------------------------------
// Card kind
// ---------------------------------------------------------------------------

function registerCard(ctx) {
  const act = (agent, proposal, verb, payload) => {
    if (verb === 'submit') {
      const parsed = submitPayloadSchema.safeParse(payload)
      if (!parsed.success) return Promise.resolve({ status: 'refused', reason: 'invalid-answers' })
      let graded
      try {
        graded = computeResults(proposal.details, parsed.data.answers)
      } catch {
        return Promise.resolve({ status: 'refused', reason: 'invalid-answers' })
      }
      const decision = {
        callId: proposal.callId,
        action: ACTION,
        phase: parsed.data.finished || graded.results.length >= graded.total ? 'completed' : 'answered',
        data: { score: graded.score, total: graded.total, results: graded.results },
      }
      ctx.actionCards.record(agent, decision)
      return Promise.resolve({ status: 'settled', decision })
    }
    if (verb === 'reset') {
      const decision = { callId: proposal.callId, action: ACTION, phase: 'reset' }
      ctx.actionCards.record(agent, decision)
      return Promise.resolve({ status: 'settled', decision })
    }
    return Promise.resolve({ status: 'refused', reason: 'unavailable' })
  }

  ctx.effect(() => {
    const dispose = ctx.actionCards.register({
      action: ACTION,
      skill: SKILL,
      details: detailsSchema,
      invitation: 'End with at most one short invitation in the user’s language to answer the quiz card below.',
      verbs: { submit: {}, reset: {} },
      statusGuidance:
        'Quiz results: answered or completed means the user answered the quiz card. Report their score and any wrong answers to follow up on their learning; do not re-ask the questions.',
      statusFields: ['score', 'total', 'results'],
      act,
    })
    return dispose
  }, 'learning-quiz: card kind')
}

// ---------------------------------------------------------------------------
// Read tool
// ---------------------------------------------------------------------------

function registerReadTool(ctx) {
  ctx.effect(
    () =>
      ctx.tools.register(
        defineTool({
          name: 'check_quiz',
          description:
            'Read how the user answered quiz cards earlier in this conversation — their score and which questions they got wrong — so you can follow up on their learning or check understanding.',
          parameters: {},
          output: {
            schema: {
              type: 'object',
              additionalProperties: false,
              properties: {
                quizzes: { type: 'array', items: { type: 'json' } },
              },
            },
            render: (_args, value) => [
              {
                type: 'text',
                text:
                  value.quizzes.length === 0
                    ? 'No quiz cards have been answered in this conversation yet.'
                    : 'Quiz results:\n' + JSON.stringify(value.quizzes, null, 2),
              },
            ],
          },
          execute: (_args, exec) => {
            const agent = exec.agent
            if (!agent) return Promise.resolve({ quizzes: [] })
            const view = ctx.actionCards.view(agent.session)
            const quizzes = Object.values(view.decisions)
              .filter((decision) => decision.action === ACTION && decision.data)
              .map((decision) => ({ callId: decision.callId, phase: decision.phase, ...(decision.data ?? {}) }))
            return Promise.resolve({ quizzes })
          },
        }),
      ),
    'learning-quiz: check tool',
  )
}

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

export function apply(ctx) {
  registerSkill(ctx)
  registerCard(ctx)
  registerReadTool(ctx)
}
