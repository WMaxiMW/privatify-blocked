# Privatify blocked page

[Open the page](https://privatify-blocked.info5331.workers.dev/)

A standalone, accessible SVG and CSS page. The Worker serves the same index.html as a text module from this repository with no-store and no-referrer headers. It needs no external fonts, scripts, cookies or API. Only the fixed root URL is used. Never append the original destination or a user identifier. This page does not perform filtering or intercept TLS.

Run the local checks with `node --test test.mjs`. Deploy worker.mjs as the main ES module and index.html as a text module.
