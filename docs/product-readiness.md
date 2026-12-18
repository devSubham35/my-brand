# Pudina Makhana product readiness

Status: **blocked for commercial launch pending verified owner and manufacturer inputs**.

This is the master information structure for the first BROS MAKHANA product. Placeholder text must not be printed on a pack or shown as final customer information.

## Product master

| Field | Launch value |
| --- | --- |
| Product name | Pudina Makhana |
| Brand | BROS MAKHANA |
| Flavour | Pudina |
| Product description | `[OWNER INPUT REQUIRED: verified factual description]` |
| Ingredients, in required order | `[OWNER INPUT REQUIRED: recipe and verified ingredient declaration from manufacturer/food technologist]` |
| Allergens / cross-contamination declaration | `[OWNER INPUT REQUIRED: verified allergen assessment and facility statement]` |
| Net quantity | `[OWNER INPUT REQUIRED: final declared net quantity and unit]` |
| Nutrition information | `[OWNER INPUT REQUIRED: compliant nutrition panel based on approved formulation/testing]` |
| Serving size | `[OWNER INPUT REQUIRED: verified serving size]` |
| Storage instructions | `[OWNER INPUT REQUIRED: validated storage conditions]` |
| Shelf life | `[OWNER INPUT REQUIRED: validated shelf-life period and basis]` |
| Manufacturer details | `[OWNER INPUT REQUIRED: legal name and complete address]` |
| Packer details, if different | `[OWNER INPUT REQUIRED: legal name and complete address]` |
| Marketer details, if applicable | `[OWNER INPUT REQUIRED: legal name and complete address]` |
| Country of origin | `[OWNER INPUT REQUIRED: verified declaration]` |
| MRP | `[OWNER INPUT REQUIRED: MRP in INR, inclusive of applicable taxes]` |
| Consumer care | `[OWNER INPUT REQUIRED: name/designation, address, phone and email as applicable]` |
| FSSAI licence/registration number | `[OWNER INPUT REQUIRED: applicable verified number; do not display before verification]` |

## Batch-level record

Create one immutable record per manufactured/packed batch:

- Product/SKU and net quantity.
- Unique lot/batch/code number.
- Manufacturing or packing date, as applicable.
- Best-before/use-by declaration derived from the validated shelf life.
- Quantity produced, accepted, quarantined, rejected and released.
- Raw material and seasoning lot references.
- Packaging material lot/reference.
- Manufacturer/packer and production location.
- Quality/release checks and approver.
- Units dispatched, returned, damaged and destroyed.

Values: `[OWNER INPUT REQUIRED FOR EACH BATCH]`.

## Verification workflow

1. Freeze the approved formulation and supplier specifications.
2. Obtain allergen and nutrition review from a qualified food professional/laboratory as appropriate.
3. Validate shelf life and storage conditions for the actual product and pouch.
4. Confirm the legal manufacturer/packer/marketer declarations and applicable licence.
5. Confirm net quantity, MRP and consumer-care details.
6. Approve artwork against current FSSAI and Legal Metrology requirements.
7. Photograph the final sellable pack and update the website product record.
8. Have the owner sign and date a final product-data approval before activating sales.

## Current website/database warning

Existing seed/catalog content was created for application testing. Names, descriptions, pack sizes, prices, ingredients and nutrition currently stored in a development database are **not treated as verified commercial declarations** by this document. The owner must replace or approve every field before launch. Other demo flavours should remain inactive or be removed from the live catalogue unless separately verified.

