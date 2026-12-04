# 13: PDF: Backstory, with an extra page when long

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** The PDF shows the backstory in the sheet's backstory box. If the text does not fit the box it moves to an added page after the sheet (the box says "continued on page N"), laid out in the print theme.

**Blocked by:** 12 Character page: Backstory & Notes with a Backstory box

**Status:** resolved

- [x] Short backstory fills the sheet box
- [x] Long backstory goes to an extra page and the box points to it
- [x] Empty backstory adds nothing
- [x] Tests for the fit decision and the extra page
