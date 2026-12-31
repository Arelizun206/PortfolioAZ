# PortfolioAZ

## Light and dark themes

Visitors can use the Dark mode button in the header to switch themes, then
select Default to return to light mode. Their choice is saved in browser
storage when available; the site defaults to light.

## Portfolio color palettes

On a first visit, the original design appears immediately. Explore looks in
the header or hero opens a palette chooser, including a surprise option.
Visitors' selections are saved in browser storage when available and restored
on later visits. Without JavaScript, the original design remains available.
Each palette gives the portrait its own treatment: an editorial photo for
Creative, a photo-booth print for Bold, and a quiet circle for Calm.

The original look combines editorial headings and understated card details with
its existing colors and backgrounds. In the original, Creative, and Bold looks,
the How I work cards can be flipped using their buttons to reveal simple
illustrations. Calm & minimal keeps the text-only cards. The buttons work with
keyboard and touch, and reduced-motion preferences remove the flip animation.
The text remains available when JavaScript is disabled.

To replace a process illustration with a photo or logo, upload an image to the
repository and replace the corresponding `<svg>` inside `.process__back` in
`index.html` with an `<img src="path/to/image.jpg" alt="Description">`.
Keep the surrounding caption, card, and button in place.

Calm & minimal uses a right-pointing logo mark.

Bold & energetic pairs its original deep teal and gold with champagne, moss,
midnight blue, onyx, umber, and burgundy accents. Its process steps connect
inside a continuous film strip, while key results scroll in a refined dark-and-gold
layout and pause on hover. Photography appears in a vertically scrollable collage of square and
rectangular image tiles, with each full photo centered and fitted without
cropping or upscaling.
Click or keyboard-activate a tile to see it centered at a larger size. Its logo
mark points left. These changes are limited to Bold & energetic; visitors who
prefer reduced motion see a static results layout.
Project cards use a champagne-trimmed premiere-poster treatment against a
deep teal backdrop, and galleries open in a receipt-inspired layout in both
light and dark mode.
Short-form video appears in a cinema-inspired carousel with neighboring previews,
a refined marquee heading, and a softly lit theater-screen frame. Its dark teal
edges and champagne accents coordinate with the photo-booth portrait. Serif
headings, softened champagne details, softer shadows, and restrained motion carry the same
understated luxury through the Bold page.
Use the arrows on either side to switch videos; a counter shows the current position.
Open the centered video on Instagram.
The original video grid remains available in other palettes and without JavaScript.
Skills are grouped with social media and content first in every palette; Bold
uses a cinema-credits-inspired treatment with champagne dividers.

Creative & warm uses rosy pink with forest green and deep red accents. It presents the photography gallery as a magazine, with a
single-page Photography cover, two-photo spreads and a final photograph. Landscape
photos fit fully within their pages. Visitors can flip through and wrap back
to the cover using the buttons, keyboard arrows, or swipe gestures;
reduced-motion settings disable the page-turn animation. Each photograph has
a white line alternating between the left and right edge.
Its hero has cover details and a portrait caption, projects read as editorial
features, skills as a numbered contents page, and contact as a personal note.
Existing section backgrounds remain in place. Project galleries open as
menu-inspired pages, including in dark mode.
The process steps resemble sticky notes and short-form videos appear as
Polaroid-style cards in both light and dark mode.
Key results appear as labeled file folders that expand inline when clicked.
Softer shadows and flatter cards keep the editorial details harmonious. The
stats stay collapsed to their tabs only in Creative & warm.

## Adding links

Edit `index.html` and wrap the text or image you want to link in an anchor:

```html
<a href="https://example.com">Descriptive link text</a>
```

For a clickable image, wrap its existing `<img>` element:

```html
<a href="https://example.com">
  <img src="ASSETS/photo.jpg" alt="Description of the photo">
</a>
```

Links can point to a full URL, a page section such as `#contact`, an email
address such as `mailto:name@example.com`, or a phone number such as
`tel:+15551234567`. Use descriptive link text and keep the image's `alt`
description meaningful.

The video cards are already links; replace their placeholder `href="#"` with
the video URL. Project cards are buttons that open their image galleries, so
don't wrap them in another link. To make a project card navigate somewhere,
change its button to an anchor and give it the destination URL.
