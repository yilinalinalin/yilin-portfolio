import type { CaseStudy, Media } from "./types";

const demo = (file: string, label: string, aspect = "1/1"): Media => ({
  type: "video",
  src: `/videos/live-diagnosis/${file}.mp4`,
  label,
  aspect,
  controls: true,
});

const still = (file: string, label: string, aspect = "1/1"): Media => ({
  type: "image",
  src: `/images/live-diagnosis/${file}.jpg`,
  label,
  aspect,
});

export const liveDiagnosis: CaseStudy = {
  slug: "live-diagnosis",
  title: "LIVE Diagnosis",
  tagline: "Turning livestream data into real-time recommendations for creators.",
  intro: {
    projectMeta: "TikTok Shop · 2024",
    label: "TikTok Shop · LIVE Diagnosis",
    summary: "I worked with a senior designer on a suggestion card for TikTok Shop LIVE. When viewers add the same item to their carts, the card lets a moderator pin it in one click.",
  },
  sidebarBlurb: "One-click actions above LIVE chat.",
  hero: demo("hero-pin-product-demo", "A moderator pins a product directly from a LIVE suggestion above chat.", "16/9"),
  meta: [
    { label: "My role", value: ["Product designer", "Ideation, UX design and usability testing"] },
    { label: "Team", value: ["Jingyi Zhou, senior designer", "1 PM and 3 researchers"] },
    { label: "Timeline", value: ["2 months · 2024"] },
  ],
  sections: [
    {
      id: "problem",
      nav: "The challenge",
      blocks: [
        {
          kind: "heading",
          eyebrow: "The challenge",
          title: "A moderator can’t pause a livestream to interpret a dashboard.",
          body: [
            "While the host demonstrates a product, the moderator answers questions, manages promotions and decides what to pin next. A dip in a metric gives them one more problem to solve.",
            "Working with a PM and three researchers, we found that newer sellers struggled to judge which numbers needed attention. Even when they spotted a problem, they rarely had time to work out a response.",
          ],
        },
        {
          kind: "details",
          title: "What sellers had to manage during a LIVE",
          label: "See the analytics dashboard and research observations",
          blocks: [
            { kind: "media", media: still("analytics-dashboard", "TikTok Shop LIVE analytics dashboard", "2000/1275") },
            { kind: "cards", withMedia: true, items: [
              { title: "Reading the numbers", body: "New sellers lacked a benchmark for deciding when a metric called for action.", media: still("research-sellers", "Sellers running a livestream", "4/3") },
              { title: "Finding time to respond", body: "Chat, products and promotions already competed for the moderator’s attention.", media: still("research-studio", "A seller’s livestream setup", "4/3") },
            ] },
          ],
        },
      ],
    },
    {
      id: "solution-ideation",
      nav: "When to intervene",
      blocks: [
        {
          kind: "heading",
          eyebrow: "01 · Timing",
          title: "A post-stream report comes too late to help the viewers still watching.",
          body: ["We explored two moments for feedback. A recap could help sellers prepare for their next LIVE. But if viewers were adding a product to their carts right now, the moderator could pin it and ask the host to explain it while those viewers were still there."],
        },
        {
          kind: "captioned",
          media: { type: "video", src: "/videos/live-diagnosis-live-suggestion.mp4", label: "Different LIVE suggestions appear in the same space above chat", aspect: "1/1", controls: true },
          title: "LIVE Actions",
          body: "I worked on pairing each signal with a concrete response. A low follow rate calls for a reminder from the host. Interest in a particular item calls for a button to pin it.",
        },
        {
          kind: "details",
          title: "Two moments for feedback",
          label: "Compare the post-stream recap and the in-stream prototype",
          blocks: [
            { kind: "cards", withMedia: true, items: [
              { title: "LIVE Pulse · After the stream", body: "Review metrics that need attention before the next session.", media: demo("direction-1-live-pulse", "LIVE Pulse recap prototype") },
              { title: "LIVE Actions · During the stream", body: "Respond to a change while the audience is still watching.", media: demo("direction-2-live-actions", "LIVE Actions in-stream prototype") },
            ] },
          ],
        },
      ],
    },
    {
      id: "design-exploration",
      nav: "One suggestion",
      impact: { value: "20.8% → 26.9%", label: "Suggestion adoption", action: "Compare the two designs" },
      blocks: [
        {
          kind: "heading",
          eyebrow: "02 · Prioritization",
          title: "When we showed every suggestion, sellers often chose none.",
          body: ["Our first design gave each underperforming metric its own card. In usability testing, sellers spent time weighing the options while the stream moved on. We used the size of each metric’s drop to decide which suggestion to show first."],
        },
        { kind: "cards", withMedia: true, items: [
          { title: "Before · 20.8% adoption", body: "The moderator had to choose between pinning a product, starting a giveaway and creating a new one.", media: still("stacked-suggestions", "Three stacked cards for entry rate, purchase rate and retention") },
          { title: "After · 26.9% adoption", body: "One card explains why a product matters now and lets the moderator pin it immediately.", media: still("single-suggestion", "One card identifies the product viewers added to their carts and offers a Pin No. 3 button") },
        ] },
      ],
    },
    {
      id: "placement",
      nav: "Card placement",
      blocks: [
        {
          kind: "heading",
          eyebrow: "03 · Placement",
          title: "We put the suggestion where moderators already look.",
          body: ["A popover required an extra click to reveal the advice. A banner covered part of the broadcast. A fixed space above chat kept the action visible while leaving the video clear."],
        },
        {
          kind: "details",
          title: "Where should a suggestion appear?",
          label: "Explore the popover, banner and fixed chat placement",
          blocks: [
            { kind: "cards", withMedia: true, items: [
              { title: "Popover", body: "The moderator had to notice a change in the top bar and click to see the suggestion.", media: demo("option-a-popover", "Prototype showing a suggestion in a popover") },
              { title: "Banner", body: "The suggestion was hard to miss, but it obscured the host’s demonstration.", media: demo("option-b-banner", "Prototype showing a banner over the broadcast") },
            ] },
            { kind: "captioned", title: "Above chat", body: "The moderator could see both the suggestion and the broadcast without switching views.", media: still("module-above-chat", "Final placement directly above LIVE chat") },
          ],
        },
      ],
    },
    {
      id: "final-design",
      nav: "Final experience",
      impact: { value: "+1.5%", label: "Livestream length", action: "Watch the final flow" },
      blocks: [
        {
          kind: "heading",
          eyebrow: "Final experience",
          title: "From a viewer’s cart to a pinned product in one click.",
          body: ["In this example, 30 viewers have added the same product to their carts. The card tells the moderator which item to pin and prompts the host to explain it. The moderator can pin it directly above chat."],
        },
        { kind: "media", media: demo("final-flow", "A product suggestion appears above chat, the moderator pins the item, and the card confirms the action.", "16/9") },
        { kind: "heading", body: ["Across the feature as a whole, creators with access to suggestion cards streamed 1.5% longer."] },
      ],
    },
    {
      id: "key-learnings",
      nav: null,
      blocks: [
        { kind: "heading", eyebrow: "Reflection", title: "What decision can we take off the moderator’s plate?", body: ["I started by asking how to explain each metric. Watching sellers hesitate between cards changed my question. Choosing which issue deserved attention was already work, and the interface could do that part for them."] },
      ],
    },
  ],
};
