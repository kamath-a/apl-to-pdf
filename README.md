# Purpose
The Antique Pattern Library is a resource that documents publications in the public domain for crochet, embroidery, and other crafts. 
Some materials do not have a PDF available, only the individually scanned images. This Chrome extension, written in JavaScript,
collates these images into a PDF for ease of use.

Current functionality:
- Extracts all images for a given material and opens a print window where the user can save the document as a pdf.

Further improvements:
- Generate a pdf of the same dimensions as the images to improve sizing and formatting issues
- Where the material has multiple PDFs available, compile them into a single PDF
- Detect and report when the provided PDF does not include all the images from the material (eg. it only includes the patterns,
  not the supporting text)
