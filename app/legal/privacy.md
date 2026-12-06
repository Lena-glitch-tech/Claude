# Privacy policy

**Effective date:** {{EFFECTIVE_DATE}}

This policy explains what personal data the Glintfox Shopify app ("Glintfox", "we", "us") processes, why, and what rights you have. Glintfox is provided by {{COMPANY}}, {{ADDRESS}} ({{COMPANY}} is the "controller" for the data described in section 2). Contact: {{EMAIL}}.

Glintfox adds seasonal decorations and optional sales features ("boosters") to Shopify stores through a Shopify theme app extension. We built it to collect as little data as possible: Glintfox has no shopper accounts, sets no tracking cookies, sends no marketing email, uses no advertising or third-party analytics services, and does not sell or share personal data.

## 1. Who this policy covers

* **Merchants**: Shopify store owners and staff who install and use Glintfox.
* **Shoppers**: people who visit a store that uses Glintfox.

## 2. Data about merchants (we are the controller)

| Data | Source | Why | Legal basis (GDPR / UK GDPR) | Kept for |
|---|---|---|---|---|
| Store domain, Shopify access token (offline, store-level) | Shopify, when you install | To run the app for your store | Contract (Art. 6(1)(b)) | Until 48 hours after you uninstall, when Shopify sends the `shop/redact` request |
| Your Glintfox settings: decoration packs, schedules, booster settings, store timezone, admin language | You, in the app | To show your decorations as you set them up | Contract | As above |
| Plan and billing status (plan name, charge status, test flag) | Shopify Billing API | To give you the features you pay for; accounting and support | Contract; legal obligation (Art. 6(1)(c)) for records we must keep | As above, unless the law requires us to keep accounting records longer |
| Images you upload | You | To use them in your decorations. The files are stored in your own Shopify Files; we keep only their addresses | Contract | As above |
| Public storefront pages, fetched when you open the placement editor | Your public storefront | To show a live preview. They are not stored | Contract | Not stored |
| A preference cookie `glintfox_lang` in the admin | You, when you pick an admin language | To remember your language | Legitimate interest (Art. 6(1)(f)); strictly necessary for a function you asked for | 1 year |
| Server logs (time, path, status and, in our hosting provider's access logs, IP address) | Your browser and Shopify's servers | Security, abuse prevention and fixing errors | Legitimate interest | {{LOG_RETENTION}} |
| Emails you send us | You | To answer you | Legitimate interest / contract | Up to 2 years after the conversation ends |
| Your store's contact email, as registered with Shopify | Shopify, only when we need it | To send you notices we must give (for example a data breach notice or a change to these documents) | Contract; legal obligation | Not stored; read from Shopify each time |

We do not ask Shopify for staff names or staff email addresses. Glintfox uses only store-level ("offline") access, not staff-level ("online") sessions.

## 3. Data about shoppers

Glintfox runs on stores **for the merchant**. For shopper data, the merchant is the controller and we act as the merchant's processor under our [Data processing addendum](/legal/dpa).

### 3.1 Decorations and boosters

The decorations and boosters run in the shopper's browser. Apart from the optional counts in sections 3.2 and 3.3, which run only when analytics is allowed for the shopper, Glintfox **does not send shopper data to our servers** for them. To work, they store a few small values in the shopper's browser (`localStorage`), listed in [Cookies and browser storage](/legal/storage). Examples are "the shopper paused the animations", "the shopper closed this message" and "the shopper already caught today's gift". These values never leave the browser. They serve only functions the shopper used, so they are exempt from consent under Art. 5(3) of the ePrivacy Directive and the equivalent national rules (for example PECR in the UK).

The free-shipping booster reads the cart total from the store's own `/cart.js` address, in the shopper's browser, and does not send it anywhere.

The store's country and language, which Shopify knows, are used in the browser to show the right language, deadline and season. Glintfox does not determine the shopper's location itself.

### 3.2 The optional decoration impact test (Growth plan)

If the merchant turns on the impact test:

* It applies only when the store **allows analytics for that shopper** under the store's consent settings (Shopify's Customer Privacy API). Where the law requires consent, for example in the EU, EEA, UK and Switzerland, that means only after the shopper agrees in the store's cookie or consent banner. Shoppers who decline, or who have not decided where a decision is required, are not part of the test and are not counted.
* A participating shopper's browser randomly gets a group: "with decorations" or "without decorations". The group and a test number are stored in `localStorage` under `glintfox_ab`. The value is deleted if the shopper withdraws consent.
* A Shopify web pixel from Glintfox, which Shopify runs only when analytics is allowed as above, sends our server a few short messages per browsing session. They say that a session in group X of test Y on store Z took place, whether it added something to the cart and whether it completed an order, with that order's total and currency. The messages contain **no** identifier, order number, name, email, address, product or cart contents. To count each order only once, the pixel keeps the order's ID in the browser's session storage, inside Shopify's sandbox; the ID is never sent.
* Our server stores only **daily totals per store, test and group** (for example, "12 December, test 7, group 'with decorations': 812 visits, 61 added to cart, 19 orders, 1,140.00 USD"). Every receiving server inevitably sees the IP address of the request. Glintfox uses it briefly in memory to limit abuse and does not store it or write it to its logs. Our hosting provider's access logs may record it for {{LOG_RETENTION}} (see section 2).
* Totals are deleted after 13 months, or 48 hours after the merchant uninstalls Glintfox.

Legal basis: where consent is required, the shopper's consent, collected by the merchant (Art. 6(1)(a) GDPR; Art. 5(3) ePrivacy Directive); elsewhere, the merchant's legitimate interest in measuring its store, as the merchant decides. Withdrawing consent in the store's banner stops participation at once.

### 3.3 Optional booster numbers (paid plans)

If the merchant leaves booster numbers on, the store's pages count how often shoppers see and use the boosters and the promotion bar (for example "saw the free-shipping lights", "opened an advent door", "copied the discount code"):

* Only when the store **allows analytics for that shopper** under the store's consent settings (Shopify's Customer Privacy API). Where the law requires consent, for example in the EU, EEA, UK and Switzerland, that means only after the shopper agrees in the store's cookie or consent banner. For everyone else nothing is sent.
* The browser sends our server the store's domain and short event names, each at most once per visit. It sends **no** identifier, cart contents, product, order or page address.
* Our server stores only **daily totals per store and event** (for example, "12 December: 640 visits saw the free-shipping lights"). As in 3.2, Glintfox uses the IP address of the request briefly in memory to limit abuse and does not store or log it.
* Totals are deleted after 13 months, or 48 hours after the merchant uninstalls Glintfox.

Legal basis: as in 3.2.

### 3.4 Privacy requests about shoppers

When a shopper asks a store for their data or for its deletion, Shopify forwards the request to every app on the store (`customers/data_request` and `customers/redact`). These requests contain the shopper's contact details and order numbers. Glintfox does not store them: it holds no data linked to a shopper, so there is nothing to return or delete.

### 3.5 What Glintfox never does

* No cookies for tracking, advertising or profiling.
* No reading of names, emails, addresses, payment details or customer accounts. From orders, only the impact test reads the total and currency, and the order ID only to count the order once (3.2).
* No sale or "sharing" of personal data in the sense of the CCPA/CPRA.
* No automated decisions with legal or similarly significant effects.
* No collection of data from children on purpose. Glintfox does not target anyone.

## 4. Who receives data

* **Shopify**: the platform Glintfox runs on. Shopify's own privacy policy applies to what Shopify does.
* **Our service providers** (processors): hosting and database, listed in [Subprocessors](/legal/subprocessors), and our email provider for messages you send us. They may use the data only to provide their services to us.
* **Authorities**, only where the law requires it.

We do not sell personal data and do not give it to advertisers or data brokers.

## 5. International transfers

Glintfox is operated from Indonesia, and our servers are located in {{HOSTING_REGION}}. If personal data from the EEA, the UK or Switzerland is processed in a country without an adequacy decision, we use the European Commission's Standard Contractual Clauses (with the UK Addendum and Swiss amendments where relevant) and additional safeguards where needed. For transfers out of Indonesia, we take the measures required by Article 56 of Indonesia's Personal Data Protection Law (Law No. 27 of 2022): adequate protection in the destination country, or binding contractual safeguards with our providers, or your consent.

## 6. Security

We use the following measures:

* encryption in transit (HTTPS/TLS);
* encryption at rest offered by our hosting provider;
* access tokens stored only on the server;
* least-privilege access;
* validation of everything the storefront sends;
* rate limiting;
* deletion of data we no longer need.

No system is perfectly secure. If a personal data breach affects you, we will tell you and the authorities as the law requires (under Indonesian law, within 3 × 24 hours).

## 7. Your rights

Depending on where you live (for example under the GDPR, UK GDPR, Swiss FADP, Indonesia's Personal Data Protection Law, or the CCPA/CPRA and other US state laws), you can ask to:

* access your data;
* correct it;
* delete it;
* restrict or object to its processing;
* receive it in a portable form;
* withdraw consent.

You can also complain to your data protection authority. To use these rights, email {{EMAIL}}. We answer within one month (GDPR), 45 days (CCPA), or the shorter time Indonesia's Personal Data Protection Law sets for some requests, such as 3 × 24 hours to correct data. We will not discriminate against you for using them.

* **Shoppers:** the data in our systems (sections 3.2 and 3.3) contains nothing that identifies you, so we usually cannot link it to you. The values in your browser can be deleted by clearing your site data. For anything else, contact the store you visited: it is the controller.
* **Merchants:** uninstalling Glintfox removes its storefront code at once. Shopify then asks us to delete your store's data 48 hours later, and we do.

**California:** we do not sell or share personal information and do not use sensitive personal information. In the past 12 months we collected the categories in sections 2 and 3: identifiers (store domain), commercial information (plan), and internet activity (the aggregated counts in 3.2 and 3.3).

## 8. Changes

We will post any change here with a new effective date. If a change is significant, we will tell merchants in the app before it applies.

## 9. Contact

{{COMPANY}}, {{ADDRESS}}. Email: {{EMAIL}}.
{{EU_REP}}
