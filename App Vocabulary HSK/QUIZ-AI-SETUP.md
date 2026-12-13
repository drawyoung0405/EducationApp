# HSK 1 practice test setup

The test uses the vocabulary in `hsk-exam-data.js` for HSK 1 (300 entries), from the Chinese Test Service Website's syllabus published in November 2025 and effective July 2026. The app creates original multiple-choice practice prompts and uses the browser's Chinese speech synthesis for the listening section; it does not include official exam questions or recordings. The English glosses are editorial. The source website does not state an open license; the source and its attribution notice are recorded in the data file and shown in the quiz.

The 40-question practice test (20 listening, 20 reading) is on the standalone `hsk1-test.html` page. Local scoring works without a server. To enable AI feedback, deploy this app to Vercel so `api/analyze-quiz.js` runs as a server function, then set this environment variable:

- `OPENAI_API_KEY` — an OpenAI API key. Keep it in Vercel's server environment; do not add it to browser files.

Redeploy after changing the environment variable. On a local file or static-only host, AI feedback is unavailable; the score, section breakdown, and local review still work.

The function uses `gpt-6-luna` and sends only the answered items needed for feedback. It requests `store: false` from the OpenAI Responses API. ChatGPT Free does not include API calls; AI feedback still needs an API key and API billing configured separately. The 40-question test score itself is local and does not require an API call until the results screen requests AI feedback.

The endpoint also applies an in-memory limit of eight analyses per minute per client IP. On serverless hosting this limit is best-effort per running function instance; configure a shared or edge-level rate limit before exposing the AI endpoint to a large public audience.
