/* ==========================================================================
   站点数据：链接、BibTeX、近期动态 —— 以后只改这一个文件
   --------------------------------------------------------------------------
   · 原则：只挂已经公开的成果（已发表 / 预印本），进行中的工作不上网站。
   · 网站不托管 PDF，论文一律指向 arXiv 或期刊 DOI。
   · arXiv 只填编号，例如 arxiv: "2610.34507"；doi 只填 10. 开头的部分。
   · 留空 "" 的链接会自动隐藏，不会出现死链。
   · 加一篇新成果：这里加一条 papers，research.html 加一行，news 加一条。
   · 预印本被录用：research.html 里把它挪到"已发表"，这里补 doi、改 bibtex。
   ========================================================================== */

window.SITE_DATA = {
  profile: {
    email: "smallboychen@gmail.com",
    github: "https://github.com/RiverChenStillCompiling",
    scholar: "https://scholar.google.com/citations?user=HJMvxUYAAAAJ",
    orcid: "0009-0004-4515-3390",
    semanticscholar: "https://www.semanticscholar.org/author/Yi-Chuan-Chen/2475521866",
    cv: ""  // 暂不提供 PDF；以后做网页版简历可填 "cv.html"
  },

  /* 近期动态：新的写在最上面，首页显示前 6 条 */
  news: [
    {
      date: "2026.12",
      zh: "《Sharp variance bounds for random contiguous-block averages on paths and cycles》在 Statistics & Probability Letters 正式发表。",
      en: "“Sharp variance bounds for random contiguous-block averages on paths and cycles” is published in Statistics & Probability Letters."
    },
    {
      date: "2026.11",
      zh: "身份论文的预印本在 Zenodo 公开，同时写了一篇随笔《我最讨厌不告而别》。",
      en: "Posted the identity preprint on Zenodo, along with an essay about the fictional persona behind it (in Chinese)."
    },
    {
      date: "2026.10",
      zh: "主动回忆规模代价的预印本（arXiv:2610.34507）和评测代码 price-of-scale 公开。",
      en: "Released the Price of Scale preprint (arXiv:2610.34507) and the price-of-scale benchmark code."
    },
    {
      date: "2026.10",
      zh: "复读循环锁死的预印本公开（arXiv:2610.24715）。",
      en: "Posted the repetition-loop preprint (arXiv:2610.24715)."
    },
    {
      date: "2025.09",
      zh: "进入浙江理工大学艺术与设计学院攻读设计学硕士。",
      en: "Started my M.A. in Design at Zhejiang Sci-Tech University."
    }
  ],

  /* 每篇成果：arxiv / doi / code 有就填 */
  papers: {
    "graph-var": {
      arxiv: "", doi: "10.1016/j.spl.2026.111051", code: "",
      bibtex:
`@article{chen2027contiguous,
  author  = {Chen, Yichuan},
  title   = {Sharp variance bounds for random contiguous-block averages on paths and cycles},
  journal = {Statistics \\& Probability Letters},
  volume  = {243},
  pages   = {111051},
  year    = {2027},
  doi     = {10.1016/j.spl.2026.111051}
}`
    },
    "price-of-scale": {
      arxiv: "2610.34507", doi: "",
      code: "https://github.com/RiverChenStillCompiling/price-of-scale",
      bibtex:
`@misc{chen2026priceofscale,
  author        = {Chen, Yichuan and Wang, Xin},
  title         = {The Price of Scale in Proactive Memory Recall},
  year          = {2026},
  eprint        = {2610.34507},
  archivePrefix = {arXiv},
  doi           = {10.48550/arXiv.2610.34507}
}`
    },
    "identity": {
      arxiv: "", doi: "10.5281/zenodo.24249956", code: "",  // Zenodo 概念 DOI，总是指向最新版本
      bibtex:
`@misc{chen2026assistantcard,
  author    = {Chen, Yichuan and Wang, Xin and Zhang, Huizi},
  title     = {The Assistant Is Just Another Card: Identity Anchors in Fine-Tuned Language Models},
  year      = {2026},
  publisher = {Zenodo},
  doi       = {10.5281/zenodo.24249956}
}`
    },
    "repetition-lock": {
      arxiv: "2610.24715", doi: "", code: "",
      bibtex:
`@misc{chen2026repetition,
  author        = {Chen, Yichuan and Wang, Xin},
  title         = {When Do Repetition Loops Lock? Truncation Sampling, Bounded Penalties, and a Blind Spot in DRY},
  year          = {2026},
  eprint        = {2610.24715},
  archivePrefix = {arXiv},
  doi           = {10.48550/arXiv.2610.24715}
}`
    }
  }
};
