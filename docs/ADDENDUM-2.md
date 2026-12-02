Addendum 2 (Tue 1/12, 22:00): the look on stage. Apply it to the new light design.

1. The look stays light. 5b's dark colour values are retired.

2. Projector rules (11:40 in daylight, on a screen we have not seen):
   - text: contrast at least 4.5:1 against what is behind it;
   - big numbers: contrast at least 7:1 and weight 500 or more,
     because a thin or pale numeral disappears on a projector;
   - marks that carry meaning: at least 3:1, and lines at least 2px. That means
     the timeline points and their before-rings, the staffed-beds line,
     the short-shift marks and the bands in the network view.
     Hairlines that only separate areas can stay as they are;
   - amber, green, red and blue are fills with dark text on them,
     never text on a light background;
   - no glow.

3. New test: for every colour pair in style.css used for text or for the marks in 2,
   compute the WCAG contrast and fail below those limits. In the report, give the
   measured values for:
   - the big nurses number;
   - the «ينقص» pill;
   - the «العدد يكفي» pill;
   - the timeline points.

4. Stage:
   - the demo-path checklist is hidden by default and shown with one key (for example D),
     so the judges never see a script on screen;
   - a second run of the stage path, /reset then the preset call again
     (signal S002 or later), must match tests/lock.json exactly. Add it as a test
     if it is not in yet.

5. Run npm test. The lock must stay unchanged. Report as in §9.
