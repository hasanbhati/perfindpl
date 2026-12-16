# PerFind / Web implementation

Use `perfind.css` for component styles and `tokens.json` for raw values. Bundle `04-Fonts` with the CSS or update the four relative font URLs to match the deployed paths. The system font fallbacks are Arial and Consolas.

## Header

Copy the SVG to your public asset directory and link the symbol to the home page. Give the link one accessible name. Use the reverse SVG when the header surface is dark. The header background determines the version, even if the operating system uses a different theme.

```html
<a href="/" aria-label="PerFind home">
  <img src="/brand/PerFind-primary.svg" alt="" width="40" height="40">
</a>
```

Leave 10 px clear around the example 40 px canvas. Do not concatenate the company name into the artwork. Use the micro masters for 16–23 px.

## Components

```html
<section class="pf-surface pf-light">
  <span class="pf-label">PerFind / Services</span>
  <h1 class="pf-display">Request a project estimate</h1>
  <p>Tell us what people should be able to do on your site.</p>
  <a class="pf-button" href="#brief">Start a brief</a>
</section>
```

Connect actions to an existing section or route. Change `pf-light` to `pf-dark` for an Ink panel. Keep keyboard focus visible, especially against images. For inline icons, remove the root SVG colour attribute to inherit the parent text colour. Hide decorative icons from assistive technology and name icon-only buttons.

## Icons and metadata

Deploy the entire `icons` folder at the public root and insert the tags in `head-snippet.html` into the document head. For a subpath deployment adjust the href values and manifest scope. The manifest assumes the application starts one folder above the icons. The 512 px maskable icon includes additional space for shaped crops.

For a link preview, upload `07-Templates/Social/Share-card.png` and set og:image to its absolute HTTPS URL. Use og:image:width 1200, og:image:height 630 and a description such as “PerFind builds websites and small apps.”

## Quality checks

- Check keyboard navigation and a 320 px viewport. Test reduced motion.
- Use `contrast.csv` for the supplied colour pairs. Recheck ratios when changing backgrounds or opacity.
- Give decorative imagery an empty alt attribute. Write useful alt text for content images.
- The CMYK figures in `palette.csv` are arithmetic estimates. Convert with your printer’s ICC profile and proof the actual paper before a print run.
