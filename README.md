# Authorized Partner – Signup Automation (Playwright)

End-to-end automation of the multi-step agency signup on **https://authorized-partner.vercel.app/**, built with **Playwright Test (JavaScript)** and the Page Object Model.

The script completes every signup page on its own, including the e-mail OTP and the document upload. Nobody has to type a code, pick a value or click anything while it runs.

| Deliverable | File |
| --- | --- |
| Signup automation script | [`tests/signup_automation_script.spec.js`](tests/signup_automation_script.spec.js) |
| Execution steps, environment, test data | `README.md` (this file) |
| Test report | [`test_report.pdf`](test_report.pdf) |
| Demo video of a full run | [`demo_video.mp4`](demo_video.mp4) |

---

## 1. What the script covers

| # | Page | What the script does | How it checks the result |
| --- | --- | --- | --- |
| 0 | `/register` – Register Your Agency | Ticks *I agree to the Terms of Service and Privacy Policy*, clicks **Continue** | URL changes to `?step=setup` |
| 1 | Set up your Account | First/last name, e-mail, country code (Nepal +977), phone, password, confirm password → **Next** | E-mail verification screen appears |
| – | Email Verification code | Reads the 6-digit OTP from the inbox, enters it → **Verify Code** | Toast *"Your account has been created successfully"*, URL `?step=details` |
| 2 | Agency Details | Name, role, e-mail, website, address, Region of Operation (multi-select) → **Next** | Toast *"Agency Details Added Successfully"* |
| 3 | Professional Experience | Years of experience (dropdown), students per year, focus area, success %, services (checkboxes) → **Next** | Toast *"Professional Experience Added successfully"* |
| 4 | Verification and Preferences | Business registration no., preferred countries (multi-select), institution types, certification, **uploads 2 PDF documents** → **Submit** | Toast *"… Registration completed!"* |
| ✓ | My Profile (`/admin/profile`) | – | Name, e-mail, phone and agency are shown with status **Pending** |
| ✓ | Log out → `/login` | Logs out and logs back in with the new e-mail and password | Profile opens again for the same agent |

A second spec, `tests/signup_validation.spec.js`, holds four quick negative checks (terms not accepted, empty form, invalid e-mail/phone/password, password mismatch). None of them creates data on the server, so a run starts only one registration (see the rate-limit note below).

### How it runs with no manual intervention

- **OTP e-mail:** each run creates a fresh disposable inbox through the free [mail.tm](https://docs.mail.tm) API and signs up with that address. The script polls the inbox, pulls the 6-digit code out of the *"Signup Confirm OTP"* e-mail and types it in. If mail.tm is down it falls back to mail.gw (same API). If no e-mail arrives within 90 s it clicks **Resend Code** and waits again.
- **Unique data:** the backend rejects an e-mail or mobile number that was used before, so every run uses a new inbox address and a random valid Nepal mobile number. If the number happens to be taken, the script picks another one and resubmits.
- **Custom widgets:** the country-code picker, the Radix dropdowns, the multi-select popovers, the custom checkboxes and the file upload are all driven through accessible roles and labels, not screen coordinates.

---

## 2. Prerequisites

- **Node.js 18 or newer** (LTS 20 / 22 recommended) with npm → check with `node -v`
- **Git**
- Internet access to `authorized-partner.vercel.app`, `stage.cloudedu.com.au` (the site's API) and `api.mail.tm` (`api.mail.gw` as fallback)

No WebDriver/ChromeDriver is needed: Playwright downloads and drives its own Chromium.

## 3. Setup and execution steps

```bash
# 1. Get the code
git clone https://github.com/mazumeyyy/authorized-partner-signup-automation.git
cd authorized-partner-signup-automation

# 2. Install dependencies and the Chromium browser
npm install
npx playwright install chromium

# 3. Run
npm test                  # everything: full signup + validation checks (headless)
npm run test:signup       # only the full signup flow
npm run test:headed       # full signup in a visible browser window
npm run test:validation   # only the negative checks

# 4. Open the HTML report (steps, screenshots, video)
npm run report
```

To watch it in slow motion, set `SLOW_MO` (milliseconds between actions):

```bash
SLOW_MO=300 npm run test:headed            # macOS / Linux / Git Bash
$env:SLOW_MO=300; npm run test:headed      # Windows PowerShell
```

Optional settings: `BASE_URL` to point at another deployment, `HTTPS_PROXY` when behind a corporate proxy.

### Output of a run

| Location | Content |
| --- | --- |
| Console | Pass/fail per test, plus the name, e-mail, phone and agency that were registered |
| `playwright-report/index.html` | HTML report: every step, a screenshot of each filled page, the video, the account details |
| `test-results/` | Videos (`video.webm`), `results.json`, traces of failed tests |

---

## 4. Environment / setup

| Item | Used for this submission |
| --- | --- |
| Language | JavaScript (Node.js) |
| Test framework | Playwright Test **1.63.0** (pinned in `package.json`) |
| Browser | Chromium installed by `npx playwright install chromium` (Chromium 153 for Playwright 1.63) |
| Driver | None needed: Playwright talks to the browser directly |
| Design | Page Object Model (`pages/`), helpers in `utils/` |
| OTP inbox | mail.tm REST API (fallback mail.gw), called with Playwright's `APIRequestContext` |
| Config | `playwright.config.js` – 1280×720 viewport, video on, screenshots and trace on failure, 5 min test timeout, 1 worker |
| Last verified run | 19 Dec 2026 on Windows (x64), Node.js 26.8.1, Chrome for Testing 153.0.8010.12: **5 passed, 0 failed** (full signup 33.4 s) – details in `test_report.pdf` |

## 5. Test data and accounts

All data is generated by [`utils/testData.js`](utils/testData.js) on every run, so no account has to exist beforehand.

| Field | Value used |
| --- | --- |
| First / last name | Random from a list of common Nepali names (e.g. *Sita Gurung*) |
| E-mail | New disposable inbox, e.g. `tapqa<random>@<mail.tm domain>` |
| Phone | Nepal (+977), random 10-digit mobile starting 980/981/982/984/986 |
| Password | `Qa@` + 6 random digits + `Tap` (upper, lower, digit, symbol) |
| Agency | `<Last name> Education Consultancy <RUN-ID>`, role *Managing Director*, website `www.<lastname>-edu-<run-id>.com`, address *Putalisadak, Kathmandu*, regions *Nepal, Australia* |
| Experience | 5 years, 120 students/year, focus *Undergraduate admissions to Australia and Canada*, 92 % success, services *Career Counseling, Admission Applications, Visa Processing* |
| Verification | Registration no. `BRN-<8 digits>`, preferred countries *Australia, Canada*, institution types *Universities, Colleges*, certification *ICEF Certified Education Agent* |
| Documents | [`test-data/company_registration_certificate.pdf`](test-data), [`test-data/educational_certificate.pdf`](test-data) (dummy sample files) |

The account created during the recorded demo run is listed in `test_report.pdf`. Every run prints its own account in the console and attaches it to the HTML report as `registered-account.json`.

---

## 6. Project structure

```
├── tests/
│   ├── signup_automation_script.spec.js   # full signup flow (main script)
│   └── signup_validation.spec.js          # negative checks
├── pages/                                 # one page object per signup screen
│   ├── TermsPage.js
│   ├── AccountSetupPage.js
│   ├── EmailVerificationPage.js
│   ├── AgencyDetailsPage.js
│   ├── ProfessionalExperiencePage.js
│   ├── VerificationPreferencesPage.js
│   ├── ProfilePage.js
│   └── LoginPage.js
├── utils/
│   ├── tempMail.js                        # disposable inbox + OTP reader (mail.tm API)
│   ├── testData.js                        # unique test data per run
│   └── ui.js                              # toast + multi-select helpers
├── test-data/                             # PDFs uploaded in step 4
├── playwright.config.js
├── test_report.pdf
└── demo_video.mp4
```

## 7. Notes

- Every full run registers a real agent (status *Pending*) on the site's staging backend.
- **One OTP attempt only:** a single wrong code makes the server discard the OTP (the next verify returns `410 Gone`), so the script never tries a wrong code before the real one. This is listed as an observation in `test_report.pdf`.
- **Rate limit:** the site's API accepts only a few signups per IP address in a short period. After that it answers `429 Too Many Requests` with `Retry-After: 600` (the page itself shows nothing). If that happens the test stops with a clear message; wait about 10 minutes before running it again.
- The OTP step depends on the public mail.tm API being reachable.
- Bugs and observations found while building the tests are listed in `test_report.pdf`.
