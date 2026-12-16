# Mockup v1: Design Rationale
*Why the first mockup looks and works the way it does. Each decision is tied to Petra's brief, her design notes, or a pattern from her inspiration sites (see `01-research-and-brand-guide.md`).*

**Open the mockup:** `mockup/index.html` in any browser. There are 6 linked pages, and it works on desktop and phone.
Text **highlighted in yellow** is a placeholder for Petra to fill in or confirm. The yellow ribbon at the top explains this to her.

---

## 1. What changed from Petra's original mockup

Petra's 4-page PDF was a strong starting point, so v1 keeps its bones (the headline, the three-approach structure, the sage palette and the arched frames) and improves it where the research pointed somewhere better.

| Area | Original mockup | Mockup v1 | Why |
|---|---|---|---|
| **Addiction** | Not mentioned anywhere | In the hero sentence, first "I can help with" chip, a full section on Talk therapy, an FAQ, a footer link and the national AOD hotline | It's the *first* thing Petra listed ("healing from addictions…") and a high-intent search. Visitors who don't see it will assume she doesn't do it |
| **Breath & movement accent** | Brown + pale blue | **Terracotta**, as in her design notes | Matches the sage / terracotta / plum system she liked |
| **Trust** | None above the fold | **Credentials strip** under the hero | Temple of the Soul and Byron Private both answer "is this person qualified?" in the first scroll |
| **Empathy** | Went straight to services | **"Something isn't working the way it used to"** section in the visitor's words | Grounded Presence and Carmel Catanuto connect emotionally *before* explaining methods |
| **The "why"** | A placeholder paragraph | **Mind · Body · Spirit diagram** + draft copy | Her notes said "one idea that ties it together… without that thread the site can feel like three separate businesses" |
| **Energy medicine** | One placeholder paragraph | Plain-language explanation, **"If you're more of a sceptic"** panel, "what it can feel like", safety FAQ | She asked for language "that speaks to everybody" (the Deeper Well approach) |
| **Breath page** | Static | A working **one-minute breath exercise** | Lets visitors *feel* the modality instead of reading about it |
| **Fees & FAQs** | Scattered | One **Fees, FAQs & booking** page with a booking form | Fees and FAQs are among the most visited pages on therapy sites; the inspiration clinics all make fees easy to find |
| **About** | Teaser only | A full page: story, values, qualifications, "the person behind the practice" | Borrowed from House of Yoga Psychology's "personal behind the professional" |
| **Mobile** | Not designed | Responsive, with a **sticky "Book a free chat" button** | Most therapy-site visits are on phones, often late at night |
| **Footer safety** | Lifeline + 000 | + National Alcohol and Other Drug Hotline (1800 250 015) + energy medicine disclaimer | Matches her addiction focus and keeps her on safe professional ground |

---

## 2. Global decisions

### 2.1 Concept: "Many paths back to yourself"
I kept Petra's own headline because it does the job her notes asked for: one idea that explains *why* one person offers three very different approaches. Everything visual reinforces it:
- **Logo mark:** three lines (sage, terracotta, plum) rising from different places and meeting at a sun. Three paths, one destination.
- **Home hero illustration:** three paths winding through hills towards a rising sun, in the same three colours.
- **Mind · Body · Spirit diagram:** three overlapping circles meeting at "You".

### 2.2 Colour system
- **Base: Earth & sage** (her chosen palette). Calm and grounded, and avoids the two traps named in her notes: clinical white-and-blue (Tribe 180 shows how cold that feels) and heavy mystical purple (it undermines clinical credibility).
- **One accent per approach** (sage / terracotta / plum), exactly as her notes suggested. Each approach page tints its hero, section labels, ticks and buttons with its accent. **The logo, header, main "Book a free chat" button and footer stay identical**, so it always feels like one practice.
- **Small coloured dots in the menu** echo the accents, so visitors learn the colour code without being told.
- **Accessibility:** every text/background pair passes WCAG AA. Buttons use the *deep* shade of each accent because white text on mid-sage (4.3:1) or terracotta (3.1:1) fails; on the deep shades it's 6.9:1, 5.7:1 and 10:1.

### 2.3 Typography
- **Fraunces** for headings, a soft serif with its "Soft" setting turned up so the letters have rounded edges. It feels human and warm, matching her note ("soft serif for headings"). Temple of the Soul uses the same family, which shows it works in this field.
- **Nunito Sans** for body text: clean, friendly and very readable at 17px with generous 1.7 line spacing (her note: "generous line spacing").
- No script fonts. Michelle Garbutt's and Deeper Well's handwritten fonts look personal but are hard to read, especially for anxious or tired visitors.

### 2.4 Shapes & space
- **Arches** (home hero, portrait), a **leaf shape** (talk therapy), a **circle** (breath) and a **drop/arch** (energy). Each page has its own frame shape, but they're all soft and organic, following her note about "rounded corners, soft organic curves".
- **Lots of white space** and one idea per section. Her note: "a cluttered page can feel anxious, which is the opposite of what you're offering."

### 2.5 Imagery
- **Illustrations, not stock photos**, in v1. They set the mood without falling back on the "head in hands" stock her notes warned against, and they never look generic. Each one carries a small label ("Could become a photo: …") so Petra can choose: keep illustrations, use real photos, or mix (a real portrait plus illustrated modality heroes works well).
- **Portrait placeholders** are prominent on purpose. A real, warm photo of Petra is the single biggest trust-builder on every inspiration site.

### 2.6 Conversion: one action everywhere
- **"Book a free 15-minute chat"** is the only primary action on the whole site: in the header, every hero, every closing band, and as a sticky button on mobile. Every strong inspiration site uses a free short call; it's the least scary first step for someone nervous about therapy.
- **Reassurance microcopy** under hero buttons ("No referral needed · In person or online · Confidential"), as Byron Private does with "Confidential · No obligation".
- Each page closes with a CTA band in its own accent, using reassuring lines from her notes ("Not sure which approach is right for you? Let's talk.").

### 2.7 Navigation
- Menu labels are exactly the plain names from her notes: **Talk therapy · Breath & movement · Energy medicine · About · Fees & FAQs**. "Let people go straight to what they came for": someone looking for CBT never has to read about energy work first, and the reverse.
- On screens narrower than 1180px it collapses into a "Menu" button.

### 2.8 Safety & professionalism
- **Footer crisis box** on every page (Lifeline, 000, AOD hotline), plus the line "I'm not an emergency service".
- **Acknowledgement of Country** (her original mockup had it; Embodied Minds and Carmel Catanuto do too).
- **Energy medicine disclaimer** in the footer and on its page.
- **No testimonials in v1.** If Petra is AHPRA-registered they're banned in advertising; if she's a PACFA/ACA counsellor her code still asks for care. We add them only once this is confirmed (see guide, section 8).

---

## 3. Page by page

### Home (`index.html`)
1. **Hero:** headline + one sentence that names the four main issues (anxiety, depression, trauma, *addiction*) and the three approaches, ending with a promise of partnership ("You choose the path. I'll walk it with you."). Visitors know within 5 seconds who it's for and what she does.
2. **Credentials strip** (Temple of the Soul / Byron Private pattern). It answers "is she qualified?" before any doubt sets in.
3. **"You might be here because…"** Five feelings in the visitor's own words, including addiction ("A drink, a pill, a bet or a habit…") and the spiritual seeker ("there's more to heal than words can reach"). Each of the three visitor types sees themselves.
4. **Three ways we can work together:** colour-coded cards, each with a *tagline* that frames it honestly (**"evidence-based" / "yoga-based" / "complementary"**) and "good for" examples. The note "Most people start with talk therapy…" reassures sceptics that energy work is never pushed.
5. **Why I work this way:** the mind/body/spirit diagram plus draft copy for Petra to rewrite in her own voice.
6. **I can help with** chips, with **Addiction & recovery** first and highlighted.
7. **About teaser** with a portrait and a quote slot. Grounded Presence's "I have been where you are" quote shows how powerful a personal line can be.
8. **How to get started:** three numbered steps that remove fear of the unknown.
9. **Common questions:** four FAQs that answer the biggest objections (referral, "do I have to do the spiritual stuff?", addiction, online).
10. **Closing CTA** using the line from her notes.

### Talk therapy (`talk-therapy.html`, sage)
- Hero framed as **evidence-based**, with an illustration of two armchairs by a window (the image idea from her original mockup).
- **"What we can work on"** list leads with addiction.
- **Addiction & recovery section** (anchor `#addiction`, linked from the footer): non-judgemental ("You don't need to have hit rock bottom"), practical (triggers, cravings, relapse prevention), whole-person ("the pain underneath the habit"), and **safe**: a note that she'll connect people with a GP or detox service if medical withdrawal support is needed.
- **Six approach cards** (CBT, ACT, trauma-informed, MI, mindfulness, body-aware), each in one plain sentence, with a reminder to edit them to match her actual training. Motivational interviewing was added because it's central to addiction work.
- **Fees & rebates panel** with careful placeholder wording, because rebate eligibility depends on her registration.

### Breath & movement (`breath-movement.html`, terracotta)
- Hero reassures the biggest worry ("No yoga experience needed · Any body").
- **"Your body often knows before your mind does":** explains the *why* with concrete body signs (tight chest, racing heart), the Embodied Minds approach, and calls it a "helpful companion to talk therapy" rather than making medical claims.
- **Interactive one-minute breath** (4 in, 6 out). It's a memorable, shareable moment that shows her care, and it gives an anxious visitor a moment of calm on the page. It respects the "reduce motion" accessibility setting.
- "Is this a yoga class?" FAQ: positions it as one-to-one therapy, not fitness.

### Energy medicine (`energy-medicine.html`, plum)
This is the page Petra cared most about getting right, so it has the most careful copy.
- **Dusk illustration** (moon, mountains, still water): reflective and a little mystical, but calm and flat-coloured rather than a purple gradient with cosmic effects.
- **Hero copy states the boundary up front:** "offered alongside evidence-based therapy, never instead of it."
- **"In plain words":** explains the tradition's view (feeling that part of us is missing after painful experiences) in everyday language.
- **"If you're more of a sceptic"** panel: the Deeper Well strategy of building a bridge for people who think in psychological terms. You don't need to believe; many experience it as deep rest; therapists use imagery and ritual too. This is what makes it "speak to everybody".
- **"What it can feel like"** sets honest expectations (restful, sometimes emotional, nothing expected).
- **Session steps + consent statement** ("Nothing happens without your consent").
- **Safety FAQ:** "Is it right for me if I'm in early recovery or living with trauma?" answered with "sometimes it's wiser to build stability first". This shows clinical judgement and is reassuring to clients and to colleagues who might refer to her.
- "Is it covered by Medicare or health funds? No." Being honest about this prevents disappointment.

### About (`about.html`)
- Portrait-first hero (people buy the person).
- **Story in four guided paragraphs.** Placeholders tell Petra *what* to write rather than inventing a biography.
- **"What you can expect from me":** four values (safety, consent, whole person, no judgement) that apply to all three approaches.
- **Qualifications list** + **"The person behind the practice"** (House of Yoga Psychology idea): small human details that make her approachable.

### Fees, FAQs & booking (`start.html`)
- **Fee cards colour-coded by approach** (fee transparency, like The Feel Good Clinic).
- **Eight FAQs** covering referral, first session, confidentiality, number of sessions, optional modalities, addiction, crisis and cancellation.
- **Booking form** (`#book`): minimal fields, a "Which approach interests you?" choice that defaults to **"Not sure yet"** (so nobody feels they must know), and a privacy note not to include detailed health information. It's a mockup, so nothing is sent; it shows a confirmation message. An optional embedded calendar (Halaxy/Cliniko/Calendly) is noted.

---

## 4. Things deliberately left out of v1

- **Testimonials and reviews:** pending her registration type (see guide, section 8).
- **Blog, shop, courses, newsletter:** too much for launch. Several inspiration sites lose focus this way. Phase 2.
- **A separate Addiction page:** covered as a section for now; recommended for phase 2 for search.
- **Real photos:** waiting for a shoot or Petra's own images. Illustrations hold the space and set the mood.
- **Dark mode:** the brand is defined by its warm light palette.

---

## 5. Suggested next steps

1. Walk Petra through the mockup, then send her the **questions list** (guide, section 2) and the **content checklist** (guide, section 9).
2. Confirm her registration → finalise fees, rebates, testimonials and wording.
3. Decide photos vs illustrations → book a shoot if needed.
4. Mockup v2 with real copy → build on her chosen platform (WordPress, Squarespace, Webflow, etc.). The colours, fonts and spacing in `mockup/css/site.css` can be copied straight into the build.
