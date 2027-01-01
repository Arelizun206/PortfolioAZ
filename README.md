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
Project cards use previews from the work itself; select a card to open its
full gallery.

The site uses locally installed typefaces from the portfolio's approved font
list, including SF Pro, New York, Times New Roman, and Georgia. Font availability
varies by device; the browser uses its generic fallback if none are installed.

The original look uses newspaper-inspired project cards and galleries, with a
soft tint on the process cards and its existing section backgrounds intact.
In the original, Creative, and Bold looks,
the How I work cards show simple illustrations first and can be flipped using
their buttons to reveal the descriptions. Calm & minimal keeps the text-only cards. The buttons work with
keyboard and touch, and reduced-motion preferences remove the flip animation.
The text remains available when JavaScript is disabled.

To replace a process illustration with a photo or logo, upload an image to the
repository and replace the corresponding `<svg>` inside `.process__back` in
`index.html` with an `<img src="path/to/image.jpg" alt="Description">`.
Keep the surrounding caption, card, and button in place.

Calm & minimal uses a right-pointing logo mark.

Bold & energetic pairs its original deep teal and gold with champagne, moss,
midnight blue, onyx, umber, and burgundy accents. Its portrait appears in a
tilted three-frame photo-booth strip, with black frames above and below it and
two blank strips behind it. Its process steps connect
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
Short-form video appears in a wide, cinema-inspired carousel with neighboring
previews.
Subtly textured matte teal backgrounds and restrained champagne trim bring the
video, projects, and skills sections together with the photo-booth portrait.
Use the arrows on either side to switch videos; a counter shows the current position.
Open a linked centered video on Instagram.
Other palettes show the current video with neighboring previews and side
arrows, like the original photography carousel. The video carousel also
supports arrow keys and swiping. Without JavaScript, the video grid remains
available.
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

The Campus dining accounts project shows a Stories carousel at the top of its
gallery. Browse it with its side arrows, arrow keys, or swipes.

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

To link an unlinked video card, add `href="https://example.com/video"` to its
`<a class="video-card">` tag, replacing the example URL with the official video
URL. You can also link text directly to a video without uploading an image;
some platforms provide embed code to display a video without a separate image.
Project cards are buttons that open their image galleries, so
don't wrap them in another link. To make a project card navigate somewhere,
change its button to an anchor and give it the destination URL.
