# Data processing addendum

**Effective date:** {{EFFECTIVE_DATE}}

This addendum ("DPA") forms part of the [Terms of service](/legal/terms) between the merchant ("Controller") and {{COMPANY}} ("Processor"). It applies when Glintfox processes personal data of the Controller's shoppers on the Controller's behalf. It is written to meet:

* Article 28 of the GDPR;
* the UK GDPR;
* the Swiss FADP;
* US state privacy laws, which treat Glintfox as a "service provider" or "processor".

## 1. Details of the processing

| | |
|---|---|
| **Subject matter** | The optional decoration impact test (A/B test) and the optional booster numbers |
| **Duration** | While the impact test or booster numbers are used, plus the retention set out below |
| **Nature and purpose** | Impact test: counting, per day and per test group, browsing sessions, sessions with an add-to-cart and completed orders with their total. This lets the Controller see whether decorations change shopper behaviour. Booster numbers: counting, per day, visits that saw or used each booster or the promotion bar |
| **Data subjects** | Shoppers of the Controller's store for whom analytics is allowed under the store's consent settings |
| **Personal data** | Pseudonymous test group assignment stored in the shopper's browser. The total and currency of a completed order, not linked to the order or the shopper (the order ID is read only inside Shopify's pixel sandbox, to count the order once, and is never sent). The IP address of requests to our server, used only transiently in memory and not stored. Stored results are aggregate counts and sums with no identifiers |
| **Special categories** | None |
| **Retention** | Aggregate counts are kept 13 months, then deleted. Everything is deleted when the Controller's store data is erased (Shopify `shop/redact`, 48 hours after uninstall) |

Apart from the impact test and booster numbers, the decorations and boosters do not send shopper personal data to the Processor. Values stored in the shopper's browser for them are listed in [Cookies and browser storage](/legal/storage).

## 2. Processor obligations

The Processor will:

1. process personal data only on the Controller's documented instructions. These terms and the Controller's settings in Glintfox are the instructions. The Processor will tell the Controller if an instruction appears to break the law;
2. ensure that the people authorised to process the data are bound by confidentiality;
3. take the technical and organisational measures in Annex 1;
4. engage subprocessors only as set out in section 3;
5. help the Controller answer data subject requests and meet its obligations under Articles 32–36 GDPR, taking into account the nature of the processing. The data is aggregate and not linked to individuals, so most requests can be answered by pointing to section 1;
6. notify the Controller of a personal data breach without undue delay, and in any case within 48 hours of becoming aware of it, with the information Article 33(3) GDPR requires as it becomes available. Notices go to the store's contact email registered with Shopify and appear in the app;
7. delete the personal data at the end of the service, as described in section 1, unless the law requires storage;
8. make available the information needed to demonstrate compliance, and allow audits. An audit happens at most once a year, with 30 days' notice, at the Controller's cost, and in a way that protects other customers' data and our security. It may first be answered with documentation;
9. not sell or share the personal data, or use it for any purpose other than providing the service (CCPA/CPRA service provider terms). It will not combine it with other data, and will tell the Controller if it can no longer meet these obligations.

## 3. Subprocessors

The Controller gives general authorisation for the subprocessors listed at [Subprocessors](/legal/subprocessors). The Processor will announce a new subprocessor at least 30 days in advance on that page and in the app. The Controller may object on reasonable data protection grounds; if no solution is found, the Controller may stop using the impact test and booster numbers, or Glintfox. The Processor binds each subprocessor to data protection terms no less protective than this DPA and remains responsible for it.

## 4. International transfers

Where personal data is transferred to a country without an adequacy decision, the parties agree to the following, which are incorporated by reference:

* the Standard Contractual Clauses in Commission Implementing Decision (EU) 2021/914, Module 2 (controller to processor), with:
  * Clause 7 included;
  * option 2 of Clause 9(a), with 30 days' notice;
  * the optional wording of Clause 11 deleted;
  * Clauses 17 and 18 governed by the law and courts of {{SCC_COUNTRY}};
* the UK International Data Transfer Addendum and the Swiss amendments, where they apply.

The appendices of the Clauses are filled in as follows: Annex I.A (the parties) by Annex 2 of this DPA, with the Controller as data exporter and the Processor as data importer; Annex I.B (description of the transfer) by section 1; Annex I.C (competent supervisory authority) by the supervisory authority competent for the Controller under Clause 13; Annex II (technical and organisational measures) by Annex 1; Annex III (subprocessors) by the [Subprocessors](/legal/subprocessors) page.

## 5. Controller obligations

The Controller is responsible for having a lawful basis for the processing. Concretely, the Controller must:

* collect valid shopper consent for analytics through a consent banner that uses Shopify's Customer Privacy API or a compatible consent management platform;
* tell shoppers about the processing in its privacy policy.

## 6. Order of precedence

If this DPA conflicts with the Terms of service, this DPA applies. If it conflicts with the Standard Contractual Clauses, the Clauses apply.

## Annex 1: Technical and organisational measures

* **Data minimisation by design:**
  * the test and booster numbers run only for consenting shoppers;
  * they send no identifiers: the test sends shop domain, test number, group, event kind and, for an order, its total and currency; booster numbers send shop domain and event names, each at most once per visit;
  * only daily aggregates are stored;
  * IP addresses are not stored.
* **Consent enforcement in two places:**
  * the storefront script checks Shopify's Customer Privacy API before assigning a group, and removes the group when consent is withdrawn;
  * the web pixel is declared to Shopify as analytics-only, so Shopify runs it only when analytics is allowed.
* **Pixel scope:** the web pixel runs in Shopify's strict sandbox. It listens only to page views, add-to-cart and completed-checkout events. From a completed checkout it reads the order total and currency, and the order ID only to count the order once inside the sandbox; the ID is never sent. It never listens to customer events. It is created only while a test runs and deleted when the test is turned off.
* **Transport and storage:**
  * HTTPS/TLS for all traffic;
  * encryption at rest by the hosting provider;
  * Shopify access tokens kept server-side only.
* **Input validation and abuse controls:**
  * strict schema checks on every request;
  * counts are accepted only for a store's currently running test;
  * per-source and per-store rate limits.
* **Access control:**
  * production access is limited to the people who operate the service, using individual accounts and multi-factor authentication;
  * least privilege throughout.
* **Retention and deletion:** automatic deletion after 13 months; deletion of all store data on Shopify's `shop/redact` request.
* **Resilience:** the storefront does not depend on our servers to display decorations.
* **Incident response:** a documented process to detect, contain and notify (see section 2.6).

## Annex 2: Parties

* **Controller:** the merchant identified by its Shopify store.
* **Processor:** {{COMPANY}}, {{ADDRESS}}, {{EMAIL}}.
