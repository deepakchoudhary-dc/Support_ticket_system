### Iterative Prompts

These are some of the prompt style I follow, although there are some more, but they were about the 
functionlity and working. I have written some of the prompt here..

These prompts are ready to send to an LLM (or use as internal task templates) to iteratively improve, fix, and finalize the Support Ticket System. Each prompt is explicit about inputs, expected outputs, files to change, tests to run, error handling, security considerations, and the single commit message to use.


### 1) Fix a runtime error or unused import
Context: A failing test or lint warning indicates an unused import or small runtime error in a backend file (example: `backend/tickets/views.py` importing `timedelta` but not using it).

Prompt:

You are a senior Python/Django developer. Inspect the repository and locate any unused imports or small runtime errors in the backend that cause lint failures or runtime warnings. For each issue you find do the following:
- Identify the exact file and line(s) showing the problem.
- Provide a minimal patch that removes the unused import or fixes the runtime error without changing API behavior.
- Run (or describe exactly) the unit tests to verify no regressions. If tests exist, run `pytest` or `python manage.py test` and show failing tests before and passing tests after.
- Commit with message: "fix(backend): remove unused import and resolve runtime warning in <file>"

Return: A unified patch (diff) for the repository and the test results output. Do not change unrelated code. Keep changes minimal and add no new dependencies.


### 2) Add an LLM-retry UX with accessible controls
Context: The frontend currently shows `llmNote` when classification fails. Add a clear retry action and accessible UI so users can re-run classification without retyping.

Prompt:

Implement a robust retry UX for the ticket classification feature in `frontend/src/components/TicketForm.js`.
Requirements:
- Add a small accessible `Retry suggestion` button next to the `llmNote` message that re-invokes the `/api/tickets/classify/` call for the current description.
- While retrying, show the same loading spinner and disable the retry button to prevent duplicate calls.
- Preserve manual user selections: if the user already selected a category or priority, do not overwrite them when the retry returns suggestions; only pre-fill empty fields.
- Add minimal unit tests or integration test guidelines explaining how to validate the retry action (e.g., mocking `axios.post` to simulate a 503 then 200).
- Commit message: "feat(frontend): add retry button for LLM classification in TicketForm"

Return: patch for `TicketForm.js`, any added test files (or test instructions), and a brief QA checklist.


### 3) Add unit tests for the LLM classify service (mock Anthropic)
Context: The LLM path is critical and must be tested for success, parse edge cases, and error handling.

Prompt:

You are a senior backend engineer. Add unit tests for `backend/tickets/services.py::classify_ticket` using pytest and pytest-mock (or Django TestCase + monkeypatch) that cover these scenarios:
1. Successful response: Anthropic returns well-formed JSON `{"category":"technical","priority":"high"}`; assert the function returns expected keys.
2. Code-fence wrapped JSON: response contains ```json ... ```; assert parsing succeeds.
3. Malformed JSON: API returns text that cannot be parsed; assert `LLMServiceError` is raised and fallback behavior is correct if used by views.
4. Rate limit / auth errors: mock `anthropic.RateLimitError` and `anthropic.AuthenticationError` and assert `LLMServiceError` is raised with appropriate messages.

Implementation details:
- Add tests to `backend/tickets/test_services.py` (or similar).
- Use monkeypatch to replace `anthropic.Anthropic` and its `.messages.create()` response.
- Ensure `requirements.txt` test extras mention `pytest` if not present.
- Commit message: "test(backend): add unit tests for LLM classification service (anthropic mocks)"

Return: test file content and example test run output (`pytest -q`).


### 4) Add `.dockerignore` files to speed builds and keep images clean
Context: Docker builds copy the workspace; large or sensitive files should be excluded.

Prompt:

You are a DevOps-savvy engineer. Create two `.dockerignore` files: one for `backend/` and one for `frontend/`.
Each file should exclude common build artifacts, local environment files, and node_modules where applicable. Recommended entries:
- .git
- node_modules
- frontend/build
- __pycache__
- *.pyc
- .env
- .venv
- venv
- *.log

Place `backend/.dockerignore` and `frontend/.dockerignore` and commit with message: "chore(docker): add .dockerignore to backend and frontend to optimize builds".

Return: the two `.dockerignore` files and brief rationale.


### 5) Make production-ready toggle: set `DJANGO_DEBUG` default to False and document
Context: `docker-compose.yml` currently sets `DJANGO_DEBUG: "True"` for dev convenience. Make it safe for reviewers and production toggling.

Prompt:

You are a senior operations engineer. Adjust `docker-compose.yml` and `README.md` so that:
- `DJANGO_DEBUG` environment variable in `docker-compose.yml` defaults to "False" for safety, but the README documents how to enable debug for local dev (override in `.env`).
- Add a short note in README under Quick Start: explain the difference and recommend keeping `DJANGO_DEBUG=False` when submitting.
- Commit message: "chore(config): set DJANGO_DEBUG default to False and document dev override"

Return: patch for `docker-compose.yml` and `README.md` snippet to add.


### 6) Create a submission packaging script (PowerShell + cross-platform guidance)
Context: Reviewers require a zip including `.git` but excluding large artifacts. Provide a reliable, repeatable script.

Prompt:

You are a senior release engineer. Add a `scripts/package_submission.ps1` (PowerShell) that:
- Creates a temporary copy of the repo root, excludes `node_modules`, `frontend/build`, `.env`, `.venv`, and any OS-specific caches.
- Ensures the `.git` directory is included in the archive.
- Produces `support_ticket_system.zip` beside the repo root and prints a manifest of included files and zip size.
- The script must be idempotent and safe to run multiple times.
- Include a short cross-platform note in `README.md` showing equivalent `zip` commands for macOS/Linux.
- Commit message: "chore(release): add packaging script for submission zip including .git"

Return: `scripts/package_submission.ps1` content and README snippet.


### 7) Improve prompt robustness and add explicit examples to the prompt
Context: The classification prompt should include explicit examples, strict JSON format, and guidance to avoid extra text.

Prompt:

You are an LLM-prompt engineer. Update `backend/tickets/services.py` prompt content to be more robust and include:
- Two explicit examples (one per category/priority combination) showing input and exact JSON output.
- A strict instruction: "Respond with only the JSON object with keys `category` and `priority`, no markdown, no explanation, no code fences".
- A short note about defensively returning valid categories/priorities if uncertain.
- Update tests or add a short test snippet demonstrating the updated prompt is parsed correctly by `_parse_llm_response()`.
- Commit message: "chore(prompt): strengthen classification prompt with examples and strict JSON requirement"

Return: patch for `services.py` and updated test snippet.


