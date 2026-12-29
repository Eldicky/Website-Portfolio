// Local preview only. The live site is served by Netlify.
const express = require("express");

const PORT = 3000;

express()
  .use(express.static(__dirname))
  .listen(PORT, "127.0.0.1", (error) => {
    if (error) {
      console.error(`Could not start the preview: ${error.message}`);
      process.exit(1);
    }
    console.log(`Preview ready: http://localhost:${PORT}  (press Ctrl + C to stop)`);
  });
