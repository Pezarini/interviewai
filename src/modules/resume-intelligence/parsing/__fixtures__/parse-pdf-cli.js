// Helper for file-parser.service.spec.ts: parses a PDF in a real Node process.
// pdf.js (used by pdf-parse) relies on dynamic import for its worker, which
// jest's VM cannot execute without --experimental-vm-modules — so the spec
// shells out to this script instead of parsing inside the jest sandbox.
const { readFileSync } = require('fs');
const { PDFParse } = require('pdf-parse');

(async () => {
  const parser = new PDFParse({ data: readFileSync(process.argv[2]) });
  try {
    const data = await parser.getText();
    process.stdout.write(data.text);
  } finally {
    await parser.destroy();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
