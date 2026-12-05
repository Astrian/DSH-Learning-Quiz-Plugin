# Learning quiz

An interactive quiz card for the DeepSeek Harness chat. When the user wants to learn a concept from scratch or be quizzed on one, the assistant proposes a Kahoot-style card inline, below its answer.

## What it does

- The assistant writes one or more question groups, each with one or more questions.
- Every question has at least two options in total across `answer` and `incorrectOptions` (any option count is supported), with an explanation for every option.
- Choice mode is derived automatically: a single entry in `answer` renders as single-choice; multiple entries in `answer` render as multiple-choice.
- The user answers in the card, then each option reveals whether it was correct along with its explanation.
- Answers are recorded in the session; the assistant reports the score and can check the results later.

## How to use it

Say something like “我想入门 X”, “教我 X”, “考考我 X”, “出几道 X 的题”, “quiz me on X”, or “test my X”. The assistant loads the quiz skill and proposes the card.

## Notes

- The card records answers in the session log only; it stores no data outside the conversation.
- A quiz card is shown at most once per turn, below the assistant's answer.
