# Daymark 2.3 verification

Run from the parent build directory. Python 3, PHP with PDO SQLite, and Node.js are required.

1. Run `python verify.py` to check theme PHP, JavaScript, regression tests and six asset budgets. It rebuilds the theme and Core ZIPs. Deploy the ZIPs, since the plugin source directory alone lacks the shared modules added by packaging.
2. Run `python tests/switch.py` with the local SQLite demo in the system temporary directory under `daymark-preview150/wordpress`. It uses a database snapshot and temporary content directory, disables external WordPress HTTP calls and cron, and exercises the theme alone, with Core, under Twenty Twenty-Five and after switching back. The demo must have the original four studio posts and a local administrator with ID 1.
3. For browser tests, install Chrome and make `playwright-core` and `axe-core` available through Node's module search path. Run `python tests/switch.py --browser` with the local server on port 8992 available for uploads and WordPress assets. The test uses HTML rendered by the isolated WordPress copy and the packaged CSS and JavaScript. It checks one recipe with the centered header and stacked footer at 390 and 1280 pixels. It does not publish to a live site.

For a separate mobile Lighthouse run, use the URL `http://127.0.0.1:8992/?p=80&edition=recipe`. Record the module configuration and use the same machine for comparisons. Timing from this PHP development server varies considerably. Test production caching, media and host response time separately.
