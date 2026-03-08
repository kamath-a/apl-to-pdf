// ============================================================
// content.js — runs automatically on every antiquepatternlibrary.org page
//
// Chrome injects this file into the page. It has access to the
// same `document` and `window` objects as the page itself.
//
// `window`   — represents the browser tab. Gives you the current
//              URL (window.location), lets you open new tabs
//              (window.open), and trigger printing (window.print).
//
// `document` — represents the HTML of the current page. Lets you
//              read elements (document.querySelector) and create
//              or add new ones (document.createElement, appendChild).
// ============================================================


// Figure out what kind of page we're on ───────────────────────────
//
// `window.location.pathname` is the path part of the URL, e.g.
//   Full URL:  https://www.antiquepatternlibrary.org/html/warm/4A-ZB01-001.htm
//   pathname:  /html/warm/4A-ZB01-001.htm
//
// We use a "regex" (regular expression) to pattern-match the path.
// `.test(string)` returns true if the pattern matches, false otherwise.
//
// Detail page pattern:   ends in ANYTHING - DIGITS .htm
//   e.g. /html/warm/4A-ZB01-001.htm  ← has "-001" before .htm
//
// Overview page pattern: ends in ANYTHING .htm  (but NOT a detail page)
//   e.g. /html/warm/4A-ZB01.htm      ← no page number
(function () {
const DETAIL_PATTERN   = /\/html\/warm\/[^/]+-\d+\.htm$/;
const OVERVIEW_PATTERN = /\/html\/warm\/[^/]+\.htm$/;

const currentPath = window.location.pathname;

const isDetailPage = DETAIL_PATTERN.test(currentPath)

const isOverviewPage = !isDetailPage && OVERVIEW_PATTERN.test(currentPath);

// If we're on neither kind of page, stop immediately.
// `return` at the top level of a script exits the whole script.
if (!isDetailPage && !isOverviewPage) return;


// Create and inject a button ──────────────────────────────────────
//
// `document.createElement('button')` makes a new <button> HTML element.
// It exists in memory but isn't on the page yet.
//
// `element.id`          sets the HTML id attribute
// `element.textContent` sets the visible text inside the element
// `element.addEventListener('click', fn)` calls fn when the button is clicked
// `document.body.appendChild(element)` adds the element to the page
//
// `document.getElementById('apl-pdf-btn')` looks for an element with that id.
// We check this first so we never accidentally add the button twice.

function injectButton(label, onClickFn) {
  // Guard: don't add the button if it's already there
  if (document.getElementById('apl-pdf-btn') !== null) return;
  const btn = document.createElement('button'); 
  btn.id = 'apl-pdf-btn';
  btn.textContent = label
  btn.addEventListener('click', onClickFn)
  document.body.appendChild(btn)
}


// Detail page behaviour ───────────────────────────────────────────
//
// On a detail page we just need one button that prints the current page.
//
// `window.print()` opens the browser's Print dialog. The user can then
// choose "Save as PDF" as the destination. Our print.css stylesheet
// hides navigation noise so only the pattern image appears.

if (isDetailPage) {
  injectButton('Download PDF', function () {
    window.print();
  });
}


// Overview page behaviour ─────────────────────────────────────────
//
// On an overview page we want to collect all detail-page images and
// compile them into one printable document.
//
// The steps are:
//   A. Find every link on the page that points to a detail page
//   B. Fetch each detail page and extract its main image URL
//   C. Open a new tab containing all those images, then print it

if (isOverviewPage) {
  injectButton('Download All Pages as PDF', function () {

    // Collect detail-page links ──────────────────────────────────
    //
    // `document.querySelectorAll('a[href]')` returns a NodeList (like an array)
    // of every <a> element that has an href attribute.
    //
    // `Array.from(...)` converts the NodeList into a real Array so we can
    // use array methods like .map() and .filter().
    //
    // `.map(fn)`    transforms every item using fn, returning a new array
    // `.filter(fn)` keeps only items where fn returns true
    //
    // `new URL(a.href, location.href).href` converts a relative URL like
    // "../../html/warm/4A-ZB01-001.htm" into a full absolute URL.
    // `location.href` is the current page URL, used as the base.

    const detailLinks = Array.from(document.querySelectorAll('a[href]'));
    
    const mappedLinks = detailLinks.map(function(a) {return new URL(a.href, location.href).href})
    console.log(mappedLinks)
    const filteredLinks = [...new Set(mappedLinks.filter(function (href) {return DETAIL_PATTERN.test(href)}))].sort(function (a, b) {
        const numA = parseInt(a.match(/-(\d+)\.htm$/)[1]);
        const numB = parseInt(b.match(/-(\d+)\.htm$/)[1]);
        return numA - numB;
      });
    console.log(filteredLinks)

    if (filteredLinks.length === 0) {
        alert('No detail pages found.');
        return;
      }
    // Fetch each page and extract the image URL ──────────────────
    //
    // `fetch(url)` makes an HTTP request to a URL and returns a Promise.
    //
    // A Promise represents a value that isn't ready yet (the network response).
    // `.then(fn)` says "when it's ready, call fn with the result".
    // Promises can be chained: .then().then()
    //
    // `res.text()` reads the response body as a plain string of HTML.
    //
    // `new DOMParser().parseFromString(html, 'text/html')` turns that HTML
    // string into a real document object you can query, just like `document`.
    //
    // `doc.querySelector('img')` finds the first <img> in that document.
    // `img.getAttribute('src')` reads its src attribute (may be relative).
    //
    // `Promise.all([...])` takes an array of Promises and returns one Promise
    // that resolves when ALL of them have finished. The result is an array
    // of all their values, in the same order.

    Promise.all(
      filteredLinks.map(function (pageUrl) {
        return fetch(pageUrl)
          .then(function (response) {
            // `response.text()` returns another Promise — the HTML string
            return response.text();
          })
          .then(function (htmlString) {
            // Parse the HTML string into a queryable document
            const fetchedDoc = new DOMParser().parseFromString(htmlString, 'text/html');
            const img = fetchedDoc.querySelector('img[src*="pub/IMG"]'); 

            if (img === null) return null; // image not found — skip this page

            return new URL(img.getAttribute('src'), pageUrl).href; // replace with the absolute image URL string
          });
      })
    )
    .then(function (imageUrls) {

      // Remove any nulls (pages where no image was found) ────────
      //
      // `array.filter(Boolean)` keeps only truthy values (removes null, undefined, "")
      const validImageUrls = imageUrls.filter(Boolean);

      if (validImageUrls.length === 0) {
        alert('Could not find any images.');
        return;
      }

      // ── Step D: open a new tab and print all images ───────────────────────
      openPrintWindow(validImageUrls);
    });

  });
}


// Build a printable window from an array of image URLs ─────────────
//
// `window.open('', '_blank')` opens a new empty browser tab and returns
// a reference to its window object, so we can write into it.
//
// `win.document.write(html)` sets the HTML content of that new tab.
// `win.document.close()`    signals that we're done writing.
//
// `win.onload = fn` runs fn once everything in the new tab has loaded.
// We wait for load before printing so images aren't cut off.
//
// Template literals (backtick strings) let you embed variables with ${...}:
//   `<p>Hello ${name}</p>`
//
// `array.map(fn).join('')` transforms each item and concatenates them
// into one string with no separator between them.

function openPrintWindow(imageUrls) {
  const newTab = window.open('', '_blank');

  const imgHtml = imageUrls
    .map(function (src) {
      return '<img src="' + src + '">'; 
    })
    .join(''); // joins all strings together with nothing between them

  // Write a complete HTML page into the new tab
  newTab.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          /*
           * These styles only apply when printing.
           * page-break-after: always  starts a new PDF page after each image.
           * We also hide all default margins so the image fills the page.
           */

         @media print {
              body { margin: 0; }
              img  { width: 100%; page-break-after: always; display: block; }
            }
        </style>
      </head>
      <body>
        ${imgHtml}
      </body>
    </html>
  `);

  newTab.document.close();

  // Wait for all images to load, THEN print
  newTab.onload = function() {newTab.print()};
}
}) ();