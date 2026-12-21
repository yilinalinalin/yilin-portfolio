import type { CaseStudy, Media } from "./types";

const still = (file: string, label: string, aspect = "1/1"): Media => ({
  type: "image",
  src: `/images/capybara/${file}`,
  label,
  aspect,
});

const demo = (file: string, label: string, aspect = "1/1"): Media => ({
  type: "video",
  src: `/videos/capybara/${file}.mp4`,
  label,
  aspect,
  controls: true,
  fit: "contain",
  background: "#1F1D19",
});

export const capybaraAi: CaseStudy = {
  slug: "capybara-ai",
  title: "Capybara.AI",
  tagline: "Helping investors understand what market news means for their portfolio.",
  intro: {
    label: "Capybara.AI · Mobile investing app",
    projectMeta: "Startup · 2023–2025",
    summary: "I designed Capybara.AI from the brand to the first version of the app. Investors can trace a price move to a headline, see which stocks it affects and ask Capy a follow-up question.",
  },
  sidebarBlurb: "Personalized news and an AI assistant for retail investors.",
  hero: demo("app-opening", "Capybara.AI product walkthrough, from portfolio performance to news and Ask Capy", "16/9"),
  meta: [
    { label: "My role", value: ["Product designer", "Brand, mobile UX and AI interactions"] },
    { label: "Team", value: ["3 product managers", "8 AI engineers"] },
    { label: "Timeline", value: ["2023–2025"] },
  ],
  sections: [
    {
      id: "core-flow",
      nav: "The first release",
      impact: { value: "10K", label: "Daily active users within a month", action: "Explore the MVP" },
      blocks: [
        {
          kind: "heading",
          eyebrow: "The first release",
          title: "A price change was easy to spot. The reason was harder to find.",
          body: [
            "Investors checked a brokerage app for prices, searched news sites for explanations and turned to social media for context. We brought those steps together so they could start with their holdings and follow a story without switching apps.",
          ],
        },
        { kind: "cards", withMedia: true, items: [
          { title: "What moved?", body: "The portfolio view pairs performance with news about the investor’s holdings.", media: demo("core-flow-1", "Portfolio performance and related market news") },
          { title: "Why did it move?", body: "Ask Capy lets investors dig into a stock or event while the question is fresh.", media: demo("core-flow-2", "Asking Capy about a stock from the app") },
        ] },
        {
          kind: "details",
          label: "Explore findings from 20+ investor interviews",
          title: "How investors made sense of market news",
          blocks: [
            { kind: "heading", body: ["I worked with the founder and three engineers to synthesize interview transcripts using internal AI tools. Four patterns shaped the product."] },
            { kind: "carousel", label: "Finding", items: [
              { title: "Scattered sources", media: still("insight-sources-square.jpg", "Investors check multiple sources for news about their holdings"), body: "People had to piece together coverage across sites for every company they followed.", opportunity: "Bring stories about their holdings into one feed." },
              { title: "Missing context", media: still("insight-funnel-square.jpg", "A funnel from reading a headline to understanding its implications"), body: "Recognizing a headline was easier than explaining what it meant for a portfolio.", opportunity: "Identify the affected stocks and explain the connection." },
              { title: "Anxious checking", media: still("insight-price-swings.jpg", "How price swings relate to investor anxiety"), body: "Rapid price changes prompted repeated checking.", opportunity: "Give investors a comparison so they can judge the size of a move." },
              { title: "Trust in AI", compare: {
                left: { title: "Claim only", quote: "“Intel dropped because of weak guidance.”", note: "No source or date" },
                right: { title: "A verifiable answer", lead: "Add context to the claim", items: ["Named sources", "Time of the last update", "An AI disclosure"] },
                takeaway: "Investors wanted to verify the explanation.",
              }, body: "Interviewees were skeptical of financial commentary they couldn’t check for themselves." },
            ] },
          ],
        },
      ],
    },
    {
      id: "news-solution",
      nav: "News feed",
      blocks: [
        {
          kind: "heading",
          eyebrow: "01 · News feed",
          title: "One story can move several stocks.",
          body: ["Our first layout grouped stories by company, with the largest holdings first. In testing, investors read headlines before checking prices. Engineers also pointed out that a single event could affect several companies. I made the headline the starting point and grouped the affected stocks beneath it."],
        },
        { kind: "cards", withMedia: true, items: [
          { title: "Before · Company first", body: "A story about several companies was hard to place under just one ticker.", media: still("explore-by-company.jpg", "Initial feed organized by company and portfolio weight") },
          { title: "After · Headline first", body: "Each story shows the companies it affects and its sentiment. Stories are ranked by relevance to the portfolio and the wider market.", media: still("news-feed-by-headline.jpg", "Headline cards with multiple ticker icons and sentiment") },
        ] },
        { kind: "details", label: "See the wireframe and how one story connects to other stocks", title: "From a headline to related holdings", blocks: [
          { kind: "captioned", title: "Early card structure", body: "We started with a headline, sentiment, time frame and summary from verified financial sources.", media: still("news-card-wireframe.jpg", "Early news card layout", "2619/2151") },
          { kind: "captioned", title: "Beyond the watchlist", body: "Investors also followed companies they didn’t own. The article’s “Also impacted” row gives them a way to explore those connections.", media: still("news-detail-also-impacted.jpg", "Article detail with META, NVDA and TSLA in the Also impacted row") },
        ] },
      ],
    },
    {
      id: "ask-capy-solution",
      nav: "Ask Capy",
      blocks: [
        {
          kind: "heading",
          eyebrow: "02 · Ask Capy",
          title: "The question came up while reading a story.",
          body: ["We first gave Ask Capy its own tab. In testing, people had questions while checking their portfolio, looking at a stock or reading news. I placed suggested questions in each of those views so investors could ask about what was already on screen."],
        },
        { kind: "media", media: still("ask-capy-prompts-3up.jpg", "Contextual prompts in Portfolio, stock detail and Explore", "2400/1697") },
        { kind: "details", title: "Where Ask Capy gets its context", label: "Watch the original tab and see how prompts are tailored", blocks: [
          { kind: "captioned", title: "The dedicated tab", body: "Opening a separate tab took investors away from the chart or story that prompted their question.", media: demo("ask-capy-bottom-tab", "Earlier prototype with Ask Capy in the bottom navigation") },
          { kind: "captioned", title: "Prompts tied to the current view", body: "The assistant draws on holdings, recently viewed stocks, market news and live data to suggest relevant questions.", media: still("ask-capy-inputs-outputs-cream.jpg", "Inputs and outputs for the Ask Capy assistant", "1125/844") },
        ] },
      ],
    },
    {
      id: "ask-capy-ai-design",
      nav: "Visual answers",
      impact: { value: "35.3%", label: "Follow-up rate, up from 20.8%", action: "See the AI charts" },
      blocks: [
        {
          kind: "heading",
          eyebrow: "03 · Visual answers",
          title: "Was the sell-off specific to Intel, or did the whole market fall?",
          body: ["Capy’s original answers buried comparisons in paragraphs. I built an AI skill that turns comparative data into charts, so readers can see the difference before asking their next question."],
        },
        { kind: "captioned", title: "Intel, its peers and the Nasdaq 100", body: "This answer puts the price moves on one chart. After we added visualizations to Ask Capy, the follow-up rate rose from 20.8% to 35.3%.", media: demo("ask-capy-solution", "Ask Capy compares Intel’s price movement with peers and the Nasdaq 100") },
        { kind: "details", title: "How Ask Capy renders a chart", label: "Explore the rules and checks behind an AI answer", blocks: [
          { kind: "media", media: still("ask-capy-ai-output-pipeline.png", "Design rules and the process for filling, validating, repairing and rendering answer cards", "775/526") },
        ] },
      ],
    },
    {
      id: "brand-identity",
      nav: "Design system",
      impact: { value: "40+", label: "Reusable components", action: "View both themes" },
      blocks: [
        { kind: "heading", eyebrow: "04 · Design system", title: "The same visual language carries from a stock chart to an AI answer.", body: ["I built the brand and component library from scratch. Shared type styles, market colors and chart elements keep financial data consistent across light and dark themes."] },
        { kind: "pair", items: [
          still("brand-light.jpg", "Light theme color, typography and chart foundations", "4640/4016"),
          still("brand-dark.jpg", "Dark theme color, typography and chart foundations", "4640/4016"),
        ] },
      ],
    },
    {
      id: "retention",
      nav: "Retention",
      impact: { value: "24%", label: "Day 30 app retention", action: "See retention over time" },
      blocks: [
        { kind: "heading", eyebrow: "After launch", title: "Nearly one in four users returned on day 30.", body: ["These figures measure retention across the entire app, including both the news feed and Ask Capy."] },
        { kind: "retention", items: [
          { day: 1, percent: 40 },
          { day: 7, percent: 32 },
          { day: 30, percent: 24 },
        ] },
      ],
    },
    {
      id: "key-learnings",
      nav: null,
      blocks: [
        { kind: "heading", eyebrow: "Reflection", title: "Start with the question an investor is already asking.", body: ["I made the same assumption twice. I organized the feed around companies and gave the assistant its own tab. Watching investors move from a headline to a question showed me where those two experiences belonged together."] },
      ],
    },
  ],
};
