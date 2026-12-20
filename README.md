# Wanderglambites

Robin Leslie is a UGC creator based in Malaysia. Her portfolio brings together filter-free 4K product demos, beauty routines, fashion videos, and lifestyle content.

## Run locally

With Git and Node.js installed, run these commands in a terminal.

```sh
git clone https://github.com/robinleslieportfolio/wanderglambites.git
cd wanderglambites
node server.cjs
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). The site uses plain HTML, CSS, and JavaScript with a local copy of Three.js. There are no packages to install or build steps to run.

Use the local server so the 3D scene can load its worker and the video player can seek through MP4 files. Press **Ctrl+C** to stop it.

## Update the portfolio

| What to change | Where to edit |
| --- | --- |
| Introduction, About, brand links, and testimonials | [index.html](index.html) |
| Contact email | Update both the `mailto:` link and the text inside `#email-address` in [index.html](index.html) |
| Social profiles and Reel categories | The `socials` and `reels` lists in [portfolio.js](portfolio.js) |
| Typography, colors, layout, and animations | [portfolio.css](portfolio.css) |
| Playback, seeking, volume, and fullscreen controls | [player.js](player.js) and [player.css](player.css) |
| Interactive vanity and its loading preview | [scenes.js](scenes.js) and [vanity.js](vanity.js) |

### Add a Reel

The gallery uses the Instagram Reel ID to match each local video with its cover and original post. For example, the ID in `instagram.com/reel/DeY-aXIyGVj/` is `DeY-aXIyGVj`.

1. Save a vertical 9:16 MP4 in [assets/reels](assets/reels/) as `<id>.mp4`.
2. Add the matching `<id>.webp` thumbnail and `<id>.jpg` fallback to [assets/covers](assets/covers/).
3. Add the ID to the appropriate category in `reels`. Keep the original capitalization, hyphens, and underscores.
4. Refresh the page. Check the category filter, playback, seeking, and **View original post** link.

The **All** filter shows the IDs listed in `featuredReels` first, in the order given in [portfolio.js](portfolio.js). It shuffles the remaining videos each time you select **All**. Individual category filters follow the order in `reels`.

### Testimonials

Add one `figure` per brand inside the testimonial track in [index.html](index.html). Keep the sender’s name in the caption and each message in its own `blockquote`. The script repeats the cards for the continuous loop. Visitors can drag, swipe, or focus the row and use the arrow keys.

Store the brand’s profile image in [assets/images](assets/images/). If a logo is unavailable, reuse the red `anonymous-profile` icon. The review texts stay readable with reduced motion enabled.

### Contact inquiries

**Request my rates** validates the form and opens a draft in the visitor’s email app. The visitor sends the draft from that app. The site has no email backend or submission database.

## Publish

Production runs on [Cloudflare Pages](https://wanderglambites.pages.dev/) in the `wanderglambites` project. The source lives on the `main` branch of [Robin's GitHub repository](https://github.com/robinleslieportfolio/wanderglambites). This is a direct upload project. Pushing to GitHub alone does not update production.

From the project root, use PowerShell to publish a reviewed commit. Sign in to Robin's Cloudflare account when prompted and verify the account before deploying. The temporary folder contains only public assets from the commit.

```powershell
npx wrangler login --scopes account:read user:read pages:write
npx wrangler whoami
$site = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
git archive --format=tar --output="$site.tar" HEAD index.html robots.txt sitemap.xml portfolio.css player.css portfolio.js player.js scenes.js vanity.js assets
tar -xf "$site.tar" -C $site.FullName
npx wrangler pages deploy $site.FullName --project-name wanderglambites --branch main
```

When changing domains, replace the production origin in `index.html`, `robots.txt` and `sitemap.xml`. Check the canonical link, social preview and structured data. Submit the sitemap to Google Search Console after verifying ownership.

After publishing, test the mobile layout, play a Reel, drag the 3D scene, and check that the contact form addresses the draft to Robin.

Third-party font, icon, and Three.js license files are in [assets](assets/).
