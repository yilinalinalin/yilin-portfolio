import type { CaseStudy } from "./types";

export const tapProductPool: CaseStudy = {
  slug: "tap-product-selection-pool",
  title: "TAP Product Selection Pool",
  tagline: "TikTok Shop agencies cut the steps per task in half.",
  intro: {
    projectMeta: "TikTok Shop · 2024",
    label: "TikTok Shop · Affiliate partners",
    summary: "I designed the interfaces for two connected product pools, helping agencies compare products across campaigns and share shortlists with creators.",
  },
  sidebarBlurb: "From finding a product to sharing it with creators.",
  hero: {
    type: "video",
    label: "A lipstick selected in the Opportunity Pool appears in the Pick-Up Pool. The agency shares it with a creator, who posts a shoppable video.",
    aspect: "8/5",
    src: "/videos/tap/pool-walkthrough.mp4",
    poster: "/images/tap/pool-walkthrough.jpg",
    controls: true,
  },
  meta: [
    { label: "My role", value: ["Product designer", "Research, UX and UI for both pools"] },
    { label: "Team", value: ["1 PM and 2 engineers"] },
    { label: "Timeline", value: ["4 weeks · Shipped August 2024"] },
  ],
  sections: [
    {
      id: "problem",
      nav: "The handoff",
      blocks: [
        {
          kind: "heading",
          eyebrow: "The handoff",
          title: "One team picked a product. The next had to find it all over again.",
          body: [
            "TikTok Shop affiliate agencies match sellers’ products with creators. My PM and I interviewed 22 people across four agencies and shadowed both sides of that work.",
            "We watched staff open campaigns one by one to compare products. After negotiating a commission, they passed a link to a colleague, who had to dig through the campaign again to find the item and send it to creators.",
          ],
        },
        {
          kind: "details",
          title: "The original marketplace and team needs",
          label: "See the original marketplace and what each team looked for",
          blocks: [
            { kind: "media", media: { type: "image", src: "/images/tap/campaign-marketplace-before.png", aspect: "1814/1336", label: "The marketplace listed 1,587 open campaigns by seller. Products were inside each campaign.", fit: "contain" } },
            { kind: "tldr", items: [
              { label: "11 seller-side interviews", body: "Commission came first, followed by sales, free sample availability and seller reputation. Comparing offers meant remembering details across campaigns." },
              { label: "11 creator-side interviews", body: "Staff checked the creator’s commission first. Price, ratings and samples mattered differently for each audience. They couldn’t share a single list across campaigns." },
            ] },
          ],
        },
      ],
    },
    {
      id: "pool-goals",
      nav: "Two pools",
      blocks: [
        {
          kind: "heading",
          eyebrow: "Design strategy",
          title: "When the seller team selects a product, it appears on the creator team’s shortlist.",
          body: [
            "The Product Management team proposed connecting the two pools. Together, we agreed on a workflow that would spare the creator team a second search. I designed the selection interaction in the Opportunity Pool to add each product to the Pick-Up Pool automatically.",
          ],
        },
        { kind: "flow", steps: [
          { label: "Sellers", detail: "Submit campaign offers", icon: "store" },
          { label: "Opportunity Pool", detail: "Compare and select products" },
          { label: "Pick-Up Pool", detail: "Manage and share the shortlist" },
          { label: "Creators", detail: "Receive curated lists", icon: "creator" },
        ] },
      ],
    },
    {
      id: "workflow",
      nav: "Before & after",
      impact: { value: "−50%", label: "Steps per task", action: "Compare workflows" },
      blocks: [
        { kind: "heading", eyebrow: "Before & after", title: "A shared shortlist removed the second search.", body: ["The old workflow made each colleague retrace the same path through a campaign. With the shortlist, the next person could start by setting commissions. Agencies completed tasks in half as many steps on average."] },
        {
          kind: "flowToggle",
          views: [
            { label: "Before", flows: [
              { title: "A link connects the two teams", steps: [
                { label: "Open campaigns", detail: "Compare offers from memory" },
                { label: "Negotiate with a seller", detail: "Wait for a revised offer" },
                { label: "Pass a link", detail: "Find the product again" },
                { label: "Send one at a time", detail: "Track outreach manually" },
              ] },
            ] },
            { label: "After", flows: [
              { title: "A shared shortlist connects the two teams", steps: [
                { label: "Compare products", detail: "Across all campaigns", group: "Opportunity Pool" },
                { label: "Select an item", detail: "Automatically added to the shortlist", group: "Opportunity Pool" },
                { label: "Set commissions", detail: "For multiple products at once", group: "Pick-Up Pool" },
                { label: "Share a list", detail: "Track creator outreach", group: "Pick-Up Pool" },
              ] },
            ] },
          ],
        },
      ],
    },
    {
      id: "structure",
      nav: "Grid & list",
      blocks: [
        { kind: "heading", eyebrow: "Two ways to work", title: "A grid for browsing. A list for managing.", body: ["The two teams shared products but needed different views. After launch, 90% of daily active agency users chose the pools over the old marketplace."] },
            { kind: "carousel", label: "Pool", compact: true, items: [
              { title: "A grid for discovery", body: "Cards let staff scan products side by side. I prioritized active offers with higher commissions and free samples, moving unavailable items down.", media: { type: "image", src: "/images/tap/structure-opportunity-grid.png", label: "Opportunity Pool grid wireframe", aspect: "1/1", fit: "contain", background: "#e7e9e9", padding: "4%" } },
              { title: "A list for outreach", body: "Once selected, each product gets a row with its details and actions together. Staff can share, duplicate or remove it from there.", media: { type: "image", src: "/images/tap/structure-pickup-list.png", label: "Pick-Up Pool list wireframe", aspect: "1/1", fit: "contain", background: "#e7e9e9", padding: "4%" } },
            ] },
      ],
    },
    {
      id: "highlight-filters",
      impact: { value: "90.4%", label: "Filter use among daily users", action: "Six quick filters" },
      nav: "Product discovery",
      blocks: [
        {
          kind: "heading",
          eyebrow: "01 · Opportunity Pool",
          title: "Six filters put the most common searches one click away.",
          body: ["The seller team weighed commission, sales and sample availability across campaigns. I kept the six most-used filters visible above the grid and tucked narrower criteria into Advanced filters."],
        },
        { kind: "media", media: { type: "video", src: "/videos/tap/filters-flow.mp4", label: "Using quick filters and advanced filters across campaigns", aspect: "16/9" } },
        {
          kind: "details",
          title: "Product details on hover",
          label: "Watch how product cards reveal more detail on hover",
          blocks: [
            { kind: "media", media: { type: "video", src: "/videos/tap/product-hover-flow.mp4", label: "Hovering over a product card to compare additional details", aspect: "16/9" } },
          ],
        },
      ],
    },
    {
      id: "highlight-commission",
      nav: "Bulk commission",
      impact: { value: "−20%", label: "Time spent on outreach", action: "Bulk commission" },
      blocks: [
        {
          kind: "heading",
          eyebrow: "02 · Pick-Up Pool",
          title: "One commission setup could cover an entire shortlist.",
          body: ["A list of ten products used to mean setting the agency and creator split ten times. I added a bulk action so staff could select products with the same terms, set the split once and share the list."],
        },
        { kind: "media", media: { type: "video", src: "/videos/tap/bulk-commission-setup.mp4", label: "Setting agency and creator commissions for multiple products at once", aspect: "16/9" } },
      ],
    },
    {
      id: "highlight-metrics",
      nav: "Creator outreach",
      impact: { value: "+18.9%", label: "Creators reached each week", action: "Tailored shortlists" },
      blocks: [
          { kind: "heading", eyebrow: "03 · Pick-Up Pool", title: "Agencies could tailor a list to each creator’s audience.", body: ["Everyone checked commission first. What came next depended on the audience, so I let agencies choose which columns to compare, from price to sample availability. Staff could then share products from several campaigns in one list. Across the new workflow, agencies reached 18.9% more creators each week."] },
          { kind: "media", media: { type: "video", src: "/videos/tap/customize-metrics-flow.mp4", label: "Choosing which product metrics appear in the list", aspect: "16/9" } },
      ],
    },
    {
      id: "reflection",
      nav: null,
      blocks: [
        { kind: "heading", title: "What I’d carry forward", body: ["Following a single product across both teams showed me where to focus. Making the first search faster would have helped one person. Saving their selection removed a second search for someone else."] },
      ],
    },
  ],
};
