# Legal review of the Glintfox documents

Reviewed on 6 December 2026: Terms of service, Privacy policy, Data processing
addendum (DPA), Subprocessors, Cookies and browser storage, Accessibility
statement and Fair promotions guide (`app/legal/`), checked against what the app
actually does.

This is a careful review by an AI assistant, not legal advice. Before launch, have
a lawyer confirm it, above all the Indonesian points and the GDPR representative
question (section 4).

## 1. Verdict

The documents are well structured, written in plain language and unusually
honest about data use. They cover the GDPR, UK GDPR, Indonesian, US and Shopify
requirements that matter for an app like this. Two things stopped them from
being ready:

* **None of the legal settings are filled in yet** (company, address, support
  email, governing law, courts, hosting details). Every value in `.env` is still
  `""`. The pages show "Draft" with gaps, and Shopify will reject the listing.
* **Several statements did not match how the app works.** That matters more than
  style: a privacy policy that says less than the app does is the most common
  reason for complaints and fines. These are now fixed (section 3).

## 2. Blockers: fill these before launch

Set them in the production host's secrets (and in `.env` for local testing).

| Setting | What to put | Notes |
|---|---|---|
| `LEGAL_COMPANY` | Your company, or "Your Name, trading as Glintfox" | A PT Perorangan separates your personal assets (see `docs/COMPLIANCE.md` section 4) |
| `LEGAL_ADDRESS` | A postal address for legal notices | It is published; a business or virtual-office address is fine |
| `SUPPORT_EMAIL` | A dedicated mailbox you read daily | Also used for privacy requests and breach contact |
| `LEGAL_EFFECTIVE_DATE` | The launch date, for example "15 January 2027" | Change it whenever the documents change |
| `LEGAL_GOVERNING_LAW` / `LEGAL_COURTS` | "the Republic of Indonesia" / your district court | Easiest for you to defend. SIAC arbitration in Singapore is the neutral, costlier option |
| `LEGAL_SCC_COUNTRY` | **An EU member state**, for example "Ireland" | The Standard Contractual Clauses require EU law and EU courts here. Indonesia is not allowed |
| `LEGAL_HOSTING_PROVIDER` / `LEGAL_DATABASE_PROVIDER` | For example "Fly.io, Inc." and the Postgres provider | Sign each provider's DPA |
| `LEGAL_HOSTING_REGION` | Must match `fly.toml` | `fly.toml` still says `iad` (Virginia, USA). An EU region (`fra`, `ams`) avoids most transfer questions for EU merchants |
| `LEGAL_HOSTING_SAFEGUARD` | "None needed (EU)" for EU hosting by an EU entity; otherwise "Standard Contractual Clauses (provider's DPA)" or the EU-US Data Privacy Framework if the provider is certified | Check the provider's own DPA; Fly.io, Inc. is a US company even when the servers are in the EU |
| `LEGAL_LOG_RETENTION` | How long the host keeps access logs, for example "30 days" | Check the provider's setting |
| `LEGAL_EU_REPRESENTATIVE` | See section 4.1 | Optional placeholder; empty prints nothing |

## 3. What I changed

### Privacy policy, storage page, DPA, landing page (accuracy)

1. **Consent.** The documents said the impact test and booster numbers run "only
   for shoppers who have allowed analytics". In fact Glintfox follows Shopify's
   Customer Privacy API, which allows analytics by default in regions where the
   merchant's settings don't require consent (most of the US, for example). The
   text now says it follows the store's consent settings, and that in the EU, EEA,
   UK and Switzerland this means only after the shopper agrees. The legal basis
   outside consent regions is stated as the merchant's legitimate interest.
2. **Order ID.** The web pixel reads the order ID from a completed checkout, to
   count each order once. It is kept only in the browser's session storage inside
   Shopify's sandbox and never sent, but the DPA said the pixel reads "only the
   order total and currency". Now disclosed in the privacy policy, DPA, storage page
   and the pixel's own description.
3. **IP addresses.** The privacy policy said both "we neither store nor log" IP
   addresses and "server logs contain IP addresses". The app itself does not log
   them; the hosting provider's access logs can. Both places now say exactly that.
4. **"Never sent to our servers".** The storage page said no stored value is ever
   sent. The impact test does send the test group. Now stated as the one exception.
5. **Shopper privacy requests.** Shopify forwards shoppers' data and deletion
   requests, with their contact details, to every app. New section 3.4 says
   Glintfox receives them, stores nothing and has nothing to return.
6. **Notices.** The DPA promises breach notices within 48 hours and the terms
   promise 30 days' notice of changes, but no channel was named and the app collects
   no staff emails. Notices now go to the store's contact email registered with
   Shopify, plus the app; the privacy policy lists that use.
7. **Email provider** added to "who receives data" (it holds the emails merchants
   send you).
8. **Indonesian deadlines.** Indonesia's PDP Law sets 3 × 24 hours for some requests,
   such as correcting data; the policy said only "one month". Now mentioned.

### DPA

9. **SCC appendices.** The Clauses need Annex I.A (parties), I.B (description),
   I.C (competent supervisory authority), II (security measures) and III
   (subprocessors). I.C was missing; now each is mapped to the part of the DPA that
   fills it.
10. The right to object to a new subprocessor now covers booster numbers as well as
    the impact test.

### Terms of service

11. **Liability cap.** It was "what you paid in the last 12 months", which is zero
    for Free users. It also capped the merchant's indemnity, which made the
    indemnity almost worthless. Now: the greater of 12 months' fees and USD 100, and
    the indemnity and amounts owed are outside the cap.
12. **Implied warranties.** US law expects merchantability and fitness for purpose
    to be disclaimed by name and conspicuously. Added in bold.
13. **Trials and passes.** Says that a trial becomes a paid subscription unless
    cancelled, and that the Holiday Pass does not renew.
14. **Refund on our termination.** If we end the agreement for convenience while a
    yearly plan or a pass is running, the unused part is refunded. Courts and app
    stores expect this.
15. **New section 9, events outside our control** (force majeure). Later sections
    renumbered; the survival clause updated.
16. **Notices clause** added (see 6).
17. **Language.** "English governs" now reads "to the extent the law allows" (see
    4.3).

### Accessibility statement

18. It said the European Accessibility Act uses WCAG 2.2. The EAA standard
    (EN 301 549) and the US ADA rule refer to **WCAG 2.1** AA. Glintfox's 2.2 AA
    includes 2.1 AA, so the statement now says that.

### Launch checklist

19. **Protected customer data.** `docs/LAUNCH.md` said to answer "not requested".
    Shopify's definition of protected customer data includes "total order value",
    which the pixel reads. The checklist now says to check the Partner Dashboard and,
    if asked, request level 1 only, with a reason given.

The Fair promotions guide was accurate (UCPD Annex I point 7, Price Indication
Directive Art. 6a, DMCC Act 2024, 16 CFR Part 233) and is unchanged.

## 4. Decisions for you (and a lawyer)

### 4.1 EU and UK representative (GDPR Art. 27, UK GDPR Art. 27)

You are outside the EU and offer the app to EU and UK businesses, so the GDPR
applies to the merchant data you hold. A controller outside the EU must name a
representative in the EU (and one in the UK) unless its processing is
"occasional" and low-risk. Your processing is low-risk, but it is continuous, not
occasional, so the exemption is arguable rather than safe. Representative services
cost roughly EUR 300–1,500 a year. Options: appoint one (safest), or launch without
and appoint one when EU and UK revenue justifies it (a common, modest risk for a
small B2B app). If you appoint one, put a full sentence in
`LEGAL_EU_REPRESENTATIVE` with the EU and UK representatives' names and addresses.

### 4.2 Indonesian business formalities

Covered in `docs/COMPLIANCE.md` section 4 and still open: NIB through OSS, PSE
registration with Komdigi, and tax registration. Not part of the documents, but a
lawyer will ask.

### 4.3 Indonesian-language version of the terms

Law 24/2009 requires agreements with Indonesian parties to be in Bahasa Indonesia.
Presidential Regulation 63/2019 allows a parallel version in another language and
lets the parties choose which one prevails. If you expect Indonesian merchants, add
an Indonesian translation of the terms (and ideally the privacy policy). English
can stay the governing version.

### 4.4 Merchant-facing app text

The in-app line under the impact test ("Only shoppers who allow analytics in your
cookie banner take part") is short for merchants and fine for the EU. If you want it
exact for the US as well, it should match point 1 above. It is in 13 languages, so I
left it for now.

### 4.5 Things a lawyer should look at

* The liability cap amount (USD 100 floor) and whether you want an IP indemnity for
  your artwork (merchants sometimes ask; you own all the art, so the risk is low).
* Whether Indonesian law and courts suit you, or arbitration.
* Australian Consumer Law can treat small businesses as consumers. "To the extent the
  law allows" covers this, but an Australian merchant could still claim statutory
  guarantees.
* Insurance: professional indemnity / cyber cover once revenue starts.
