# armenianheritagecenter.org

Fundraising site for the Armenian Community Center in Redmond, WA.
Plain HTML and CSS, hosted on GitHub Pages. No build step.

## Wording

Describe the building as a community center. For the first floor, say
"learning spaces" or "learning rooms for up to 130 people", and describe the
programs: language classes for children in Armenian and other languages spoken
across the Redmond community, plus clubs for chess, arts and crafts, music and
computers.

## Pages

- `index.html`: the project story with a "Make a gift today" box, the plan,
  the building, videos with the architect, the team, financials and FAQ
- `donate.html`: the payment page (amount, frequency, payment method)
- `404.html`: not-found page
- `thank-you.html`: where Stripe and PayPal send donors after giving
  (https://armenianheritagecenter.org/thank-you.html). Not listed in Google.

The home page box sends people to the donate page with their choices filled in:

```
donate.html?frequency=monthly&amount=100
donate.html?frequency=one-time&amount=500
donate.html?method=check        (or card, paypal, employer, zelle)
```

Checks are for one-time gifts only: "Check by mail" is hidden while Monthly is
chosen, and `?method=check` opens the one-time form.

Use the same links in emails, social posts or QR codes.

## Updating

- **Raised / spent figures:** the Transparency section of `index.html`
  (search for `money-num` and `ledger-row`). Update the "Last updated" line too.
- **Preset amounts:** `AMOUNTS` in `assets/js/give.js`. Monthly: $50, $100,
  $150, $200, each with its own Stripe link in `STRIPE.monthly` (Stripe can't
  take a typed-in monthly amount). One-time: $50, $100, $150 plus the "Other
  amount" box in the fourth slot. The default is $100. Switching frequency keeps
  a button both lists share ($50, $100, $150). A monthly $200 doesn't carry
  over: the one-time "Other amount" box stays empty for the donor to fill. A
  typed one-time amount waits while Monthly is shown and comes back on return.
- **Stripe (card, Apple Pay, Google Pay, bank account):** paste Stripe Payment Links into
  `STRIPE` at the top of `assets/js/give.js`: one "customers choose what to
  pay" link for one-time gifts (the page passes the amount to it), one
  fixed-price monthly link per monthly amount, and the customer portal login
  link. Payment Links are public by design, so they are safe in this repo.
  Never put a Stripe secret key (`sk_live_…`, `rk_live_…`) anywhere here.
  If every link is empty, the card option shows as "Coming soon".
  Monthly Stripe gifts repeat until the donor cancels. Donors cancel or update
  their card themselves through the customer portal login link (`STRIPE.portal`):
  the donate page and an FAQ answer link to it as "Manage my gift". Until that
  link is pasted in, both stay hidden. The committee can also cancel a gift in
  the Stripe Dashboard.
- **Donor names and recognition:** each Stripe link has one required field,
  "Public name (e.g. Petrosyan Family or Anonymous)". The answer is on each
  payment in the Stripe Dashboard; treat "Anon", "N/A" and the like as
  anonymous. The paper pledge form asks the same question. The site has no form
  of its own for this.
- **PayPal:** paste the Fund's PayPal donate link into `PAYPAL` in
  `assets/js/give.js`. While it's empty, PayPal shows as "Coming soon".
- **Legal entity:** every gift goes to the Armenian Community Fund of State of
  Washington, a 501(c)(3), EIN 33-4152659. Stripe, PayPal, checks and Benevity
  must all pay that entity, and the site should name no other.
- **Videos:** the `videos` section of `index.html`. Each video is a link with
  `data-yt="<YouTube ID>"` around a thumbnail saved in `assets/img/videos/`
  (`<ID>.jpg`). Get a thumbnail from `https://i.ytimg.com/vi/<ID>/maxresdefault.jpg`
  for a regular video or `https://i.ytimg.com/vi/<ID>/oardefault.jpg` for a
  Short. Copy an existing entry, change the ID, image and title, and put the
  newest first. Clicking plays the video in place (`assets/js/videos.js`);
  nothing loads from YouTube until then. Past about 8 videos, move the full
  list to its own page and keep the newest few here.
- **Team:** the `team` section of `index.html`. Each person is an `<li class="person">`
  with their initials, name, an optional role line and one profile link. Copy an
  entry to add someone.
- **Donate QR:** the home page gift box shows
  `assets/img/donate-qr.svg`, which opens `donate.html`. Large screens say "Give
  from your phone"; phones and tablets say "Scan to donate", for showing the code
  to a friend. Print versions are in `brand/qr/`. Keep `donate.html` at that
  name so printed codes keep working.
- **Payment QR codes on the donate page:** the PayPal panel shows
  `assets/img/paypal-qr.svg` (our PayPal donation link) and the Zelle panel shows
  `assets/img/zelle-qr.svg` (Zelle pays give@armenianheritagecenter.org). Print
  copies are in `brand/qr/`.
- **Menu:** below 1000px wide the section links move behind the menu button
  (`assets/js/site.js`). Add a section link inside `<div class="nav-links">` on
  both `index.html` and `donate.html`.
- **Donor wall:** the "Building it together" section on the home page reads a
  Google Sheet that Zapier fills from Stripe, published to the web as CSV. Paste
  the published CSV link into `DONORS_CSV` at the top of `assets/js/donors.js`;
  while it's empty, the section stays hidden. Sheet columns: Date, Public name,
  Type, Show, Display as (`brand/donor-sheet-template.csv`). Every row is shown
  unless Show says "No"; "Display as" replaces the name. Blank and "Anonymous"
  names are counted, not listed. Monthly donors are marked in gold. Add PayPal,
  Zelle and check donors as rows by hand.
- **Payment details:** the `panel-card`, `panel-paypal`, `panel-check` and
  `panel-employer` blocks in `donate.html`. Zelle is one-time only (like checks, it's
  hidden while Monthly is chosen, since Zelle can't pull a monthly gift). Donors
  send to give@armenianheritagecenter.org, the Fund's Columbia Bank Zelle email
  (Zelle shows the recipient as "Armenian Community Fund of State of…"); it is in
  `panel-zelle` in `donate.html`, the Zelle FAQ in `index.html` and the pledge form.
- **Search and sharing:** each page's `<title>` and `<meta name="description">`
  set what Google shows (keep titles under ~60 characters, descriptions under
  ~155). The `og:` lines set link previews in WhatsApp, Facebook and iMessage.
  The home page's JSON-LD block tells Google the site name and the nonprofit.
  `sitemap.xml` lists the pages; update its `lastmod` dates after big changes.

Upload changed files to `main` and GitHub Pages republishes in about a minute.

When you change `styles.css` or `give.js`, raise the `?v=` number where the
pages load them (`index.html`, `donate.html`, and `404.html` for the stylesheet).
Browsers keep these files for about 10 minutes, and the new number makes them
fetch the new copy along with the new page.

## Preview locally

```bash
python3 -m http.server 8123
```

Then open http://localhost:8123.
