# Learning quiz cards

When the user wants to learn a concept from scratch or be quizzed on one, create one Kahoot-style quiz card in the chat. You are reading this skill because the user asked for exactly that.

## Propose the card

After you have decided on the quiz content, call the `propose_action` tool once, in the main conversation, with:

- `action`: `"start_quiz"`
- `title`: a short quiz title, in the user's language.
- `brief`: one or two sentences describing what the quiz covers, in the user's language.
- `details`: the quiz data object described below.

Call `propose_action` only after loading this skill, and only once per turn. The card renders below your answer; do not also write the quiz out as plain text.

## `details` schema

```json
{
  "groups": [
    {
      "title": "string — a round/group heading",
      "questions": [
        {
          "prompt": "string — the question",
          "answer": [
            { "text": "string — a correct answer", "explanation": "string — why this answer is correct" }
          ],
          "incorrectOptions": [
            { "text": "string — a wrong distractor", "explanation": "string — why this answer is wrong" }
          ]
        }
      ]
    }
  ]
}
```

Rules:

- Pass `groups`, `questions`, `answer`, and `incorrectOptions` as native JSON arrays (never JSON-encoded strings).
- `groups` is an array of one or more question groups. A group has a `title` and one or more `questions`.
- Every question has an `answer` array (the correct answer(s)) and an `incorrectOptions` array (the wrong distractors). Each entry has `text` and an `explanation`; write a concise explanation for every entry — it is shown after the user answers.
- Choice mode is derived automatically from `answer.length`: put **1** entry in `answer` for single-choice, or **multiple** entries in `answer` for multiple-choice.
- Any number of options is allowed as long as `answer` and `incorrectOptions` together contain **at least 2 options in total** (around 4–6 total options is typical; `incorrectOptions` may be `[]` when all options in a multiple-choice question are correct).
- The client shuffles `answer` and `incorrectOptions` together before showing them, so you do not control the displayed order — just put correct answers in `answer` and wrong ones in `incorrectOptions`. Never refer to option letters (A/B/C/D) or try to signal the answer by position.
- Keep explanations concise and accurate, and do not leak the answers in the `brief`, `title`, or reply text.
