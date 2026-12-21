import type { CaseStudy, Media } from "./types";

const screen = (file: string, label: string, aspect: string): Media => ({
  type: "image", src: `/images/responsive/${file}.webp`, label, aspect,
});

export const responsiveDesktop: CaseStudy = {
  slug: "tiktok-responsive-design",
  title: "Responsive Desktop",
  sidebarBlurb: "One workspace for products, live video and chat.",
  tagline: "Keeping products, video and chat in view as a livestream window resizes.",
  intro: {
    label: "TikTok Shop · LIVE console",
    projectMeta: "TikTok Shop · 2024",
    summary: "I noticed sellers scrolling sideways to read product names despite the empty space on both sides of the LIVE console. That’s what led me to start the redesign. The project grew to cover 12 page types across three teams.",
  },
  overviewLabel: "Design scope",
  hero: screen("design-2", "The LIVE console at 1440 × 780", "1440/780"),
  meta: [
    { label: "My role", value: ["Project initiator & product designer", "Affiliate desktop experience"] },
    { label: "Collaboration", value: ["Design and engineering across Affiliate, Analytics and Account Health"] },
    { label: "Year", value: ["2024"] },
  ],
  sections: [
    {
      id: "fixed-width",
      nav: "How it started",
      impact: { value: "12", label: "Page types in scope", action: "See what I found" },
      blocks: [
        { kind: "heading", eyebrow: "How it started", title: "The monitor got wider. The product list stayed the same.",
          body: ["The red outline shows what caught my attention. A seller trying to pin the right product couldn’t see its full name. Widening the browser only made the margins bigger because the workspace had a fixed width."] },
        { kind: "media", media: screen("console-before", "Original fixed-width LIVE console with unused margins and a red outline around a clipped product name", "1280/622") },
        { kind: "heading", body: ["I wanted to address the layout constraint behind that clipped label. The same issue showed up in translated analytics tables, where headings wrapped across several lines. We defined shared rules for Affiliate, Analytics and Account Health, with my design work focused on Affiliate."] },
        { kind: "details", label: "See the 12 page types and a localization issue", title: "The same constraint across three product areas", blocks: [
          { kind: "tldr", items: [
            { label: "Affiliate · 6", body: "LIVE console, events, product sets, giveaways, campaigns and Showcase products." },
            { label: "Analytics · 4", body: "Overview, LIVE, video and product analytics." },
            { label: "Account Health · 2", body: "Product selection score and account standing." },
          ] },
          { kind: "media", media: screen("localization", "Long translated labels wrapping in analytics cards and table headers", "1280/621") },
          { kind: "heading", body: ["In Analytics, longer translations pushed column headings onto several lines. Giving a table more room helped, but each component still needed a rule for when the space ran out."] },
        ] },
      ],
    },
    {
      id: "width-rule",
      nav: "Layout rules",
      impact: { value: "1280–1920 px", label: "Browser width range", action: "Try the width rule" },
      blocks: [
        { kind: "heading", eyebrow: "01 · Layout rules", title: "Start with the smallest window, then give extra space to the work.",
          body: ["We started at 1280 × 680. On pages with a sidebar, navigation takes 220 px and the two margins take 24 px each. That leaves 1012 px for content. At 1920 px, the same layout gives content 1652 px.", "Drag the slider to see how the workspace expands while the navigation stays fixed."] },
        { kind: "containerRule" },
        { kind: "heading", body: ["The layout stops growing at 1920 px and holds its minimum below 1280 px. Keeping text, icons and navigation stable let the team address wasted space without rebuilding every control."] },
        { kind: "details", label: "Explore columns, fixed panels and empty states", title: "How the rules apply inside a page", blocks: [
          { kind: "media", media: screen("column-layout", "A two-column layout becomes three columns when the container has room", "2336/1250") },
          { kind: "tldr", items: [
            { label: "Equal columns", body: "Split available width across comparable cards after subtracting the gaps. Add another column when the available space allows." },
            { label: "Mixed widths", body: "Keep a supporting panel fixed and let the primary workspace take the remaining width." },
            { label: "Short and long lists", body: "Size the container to its content. A long list scrolls with the page and ends with 24 px of space." },
            { label: "Empty states", body: "Fill the available height beneath the 60 px header, down to the minimum browser height of 680 px." },
          ] },
        ] },
      ],
    },
    {
      id: "priorities",
      nav: "Control priority",
      blocks: [
        { kind: "heading", eyebrow: "02 · Control priority", title: "A long creator name can shorten. “End LIVE” has to stay readable.",
          body: ["In the video header, the creator’s name competes with the audio controls and the button that ends the broadcast. We gave the name a minimum width of 76 px and truncated it first, keeping the action label intact."] },
        { kind: "controlPriority", media: screen("action-priority", "At the minimum width of 76 px, truncate the creator’s name with an ellipsis. Leave at least 24 px between the audio control and End LIVE.", "1044/536") },
      ],
    },
    {
      id: "long-text",
      nav: "Longer labels",
      blocks: [
        { kind: "heading", eyebrow: "03 · Localization", title: "A product name and a warning need different overflow rules.",
          body: ["In a dense list, the seller needs to scan several products quickly. In a warning, missing a line could change what the seller understands. We chose the behavior based on what the reader needed to do next."] },
        { kind: "captioned", media: screen("product-name", "Hover reveals the complete product name while the Flash Sale button stays visible", "1252/622"), title: "Product list · Reveal on hover", body: "Limit the title to the available space and reveal the full name on hover. The action stays in the same place across rows." },
        { kind: "captioned", media: screen("wrap", "A warning grows vertically at narrower widths, keeping the message and Details button visible", "1758/636"), title: "Warning · Let the container grow", body: "Wrap the message onto more lines and let the alert grow taller. The full explanation stays visible alongside the Details button." },
      ],
    },
    {
      id: "acceptance",
      nav: "Design QA",
      blocks: [
        { kind: "heading", eyebrow: "Design QA", title: "What happens between the mockups?",
          body: ["The acceptance checklist paired browser resizing with realistic content changes. It called for designers to log issues for engineering and verify each fix in a second review."] },
        { kind: "tldr", items: [
          { label: "Resize", body: "Change width and height independently. Check the smallest supported window and both width limits." },
          { label: "Translate", body: "Compare English with longer translations. Check which labels wrap, which truncate and whether the full text is accessible." },
          { label: "Change content", body: "Switch between an empty view, a short list and a list longer than the screen. Check the bottom spacing and reachability of actions." },
        ] },
        { kind: "heading", small: true, title: "What I took away", body: ["I learned to set priorities before choosing breakpoints. When a row runs out of room, which words does the person running the stream still need to see?"] },
      ],
    },
  ],
};
