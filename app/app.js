const state = {
  file: null,
  sourceDocs: [],
  plainGoal: "",
  bookType: "illustrated",
  selectedFormats: new Set(["paperback", "ebook", "localPdf", "localEpub"]),
  text: "",
  metrics: null,
  issues: [],
  sourceIssues: [],
  bookMap: [],
  cleanupActions: [],
  cleanedText: "",
  assets: [],
  sourceAssets: [],
  qualityFindings: [],
  platformChecks: [],
  requiredOutputs: [],
  exportChecks: [],
  generatedAssets: [],
  changeLog: [],
  chatMessages: [],
  chatPlan: null,
  priceAdvice: null,
  cover: null,
  profile: {
    platform: "kdp",
    format: "ebook",
    trim: "6x9",
    interior: "bw",
    bleed: "none",
    ebookLayout: "reflowable"
  },
  approvals: {
    cleanup: false,
    structure: false,
    assets: false,
    matter: false,
    platform: false,
    quality: false
  }
};

const PLATFORM_RULES = {
  lastReviewed: "2026-08-02",
  sources: {
    kdpMargins: "https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6",
    kdpSubmission: "https://kdp.amazon.com/en_US/help/topic/G202145060",
    ingramEbook: "https://www.ingramspark.com/plan-your-book/ebooks",
    ingramFileRequirements: "https://www.ingramspark.com/blog/file-requirements-for-ebooks"
  },
  trims: {
    "5x8": { width: 5, height: 8 },
    "5.25x8": { width: 5.25, height: 8 },
    "5.5x8.5": { width: 5.5, height: 8.5 },
    "6x9": { width: 6, height: 9 },
    "7x10": { width: 7, height: 10 },
    "8.5x11": { width: 8.5, height: 11 }
  },
  kdpInsideMargins: [
    { min: 24, max: 150, inside: 0.375 },
    { min: 151, max: 300, inside: 0.5 },
    { min: 301, max: 500, inside: 0.625 },
    { min: 501, max: 700, inside: 0.75 },
    { min: 701, max: 828, inside: 0.875 }
  ]
};

const SAMPLE_MANUSCRIPTS = {
  clean: {
    fileName: "clean-test-manuscript.txt",
    text: `THE RIVER AT LANTERN HILL

By Eleanor Vale

Copyright 2026 Eleanor Vale

All rights reserved.

CHAPTER 1

The river below Lantern Hill moved like a sheet of dark glass, carrying the last of the sunset toward the old mill. Clara stood on the bridge with her satchel pressed against her ribs and listened for the bell that always rang before rain.

It did not ring.

That was the first sign that something had changed. The second was the letter in her pocket, written in her father's careful hand, though he had been gone for seven years.

CHAPTER 2

The letter contained only three lines.

Come before midnight.

Bring the silver key.

Trust no map drawn in green ink.

Clara read the lines twice, then folded the page along its old creases. The silver key had hung above the kitchen stove since she was small, and nobody in the village had ever admitted knowing what it opened.

CHAPTER 3

At half past ten, Clara reached the mill. Its windows were dark, but the wheel was turning against the current. Water climbed the paddles and fell upward into the night.

Inside, a lamp burned on a table set for two. Beside it lay a map, and every road on it had been drawn in green ink.

CHAPTER 4

She did not touch the map.

Instead, she took the silver key from her pocket and held it toward the locked door behind the millstones. The key warmed in her palm. Somewhere beyond the door, a clock began to strike thirteen.

Clara smiled despite herself.

Her father had always been terrible at giving simple instructions.

ACKNOWLEDGEMENTS

Thank you to the readers who still believe small doors can open into large worlds.

ABOUT THE AUTHOR

Eleanor Vale writes quiet mysteries about maps, clocks, rivers, and the people who follow impossible instructions.`
  },
  messy: {
    fileName: "messy-manuscript.txt",
    text: `THE CLOCKMAKER'S MAP

By Ada Vale



CHAPTER 1

The brass clock above the railway office had stopped at thirteen minutes past four.

"That's impossible," Mara said. "It was working ten minutes ago."

Nobody answered. The station master had gone pale, and the map on the wall was moving.



CHAPTER 2

Mara pulled the old timetable from her coat pocket. The paper smelled of coal smoke and rain.

At the bottom of the page, in a hand she did not recognize, someone had written:

Find the city before the hour repeats.



CHAPTER THREE

The first image should appear here.

[image: clock-tower.jpg]

The streets outside the station had rearranged themselves into a perfect circle.



ACKNOWLEDGEMENTS

Thanks to everyone who believed the map was real.`
  }
};

const panels = {
  home: document.querySelector("#homePanel"),
  import: document.querySelector("#importPanel"),
  scan: document.querySelector("#scanPanel"),
  clean: document.querySelector("#cleanPanel"),
  structure: document.querySelector("#structurePanel"),
  assets: document.querySelector("#assetsPanel"),
  matter: document.querySelector("#matterPanel"),
  platform: document.querySelector("#platformPanel"),
  quality: document.querySelector("#qualityPanel"),
  proof: document.querySelector("#proofPanel"),
  pricing: document.querySelector("#pricingPanel"),
  export: document.querySelector("#exportPanel"),
  publish: document.querySelector("#publishPanel")
};

const titles = {
  home: "Start your book",
  import: "Import manuscript",
  scan: "Check manuscript",
  clean: "Suggested text fixes",
  structure: "Book parts",
  assets: "Images, cover and decoration",
  matter: "Book details",
  platform: "Publishing plan",
  quality: "Deep review",
  proof: "Draft proof",
  pricing: "Price advice",
  export: "Files",
  publish: "Publish guide"
};

document.querySelectorAll(".step").forEach((button) => {
  button.addEventListener("click", () => showPanel(button.dataset.step));
});

document.querySelector("#fileInput").addEventListener("change", handleFiles);
document.querySelector("#startWizardButton").addEventListener("click", startWizard);
document.querySelector("#newProjectButton").addEventListener("click", resetProject);
document.querySelector("#loadCleanSampleButton").addEventListener("click", () => loadSample("clean"));
document.querySelector("#loadMessySampleButton").addEventListener("click", () => loadSample("messy"));
document.querySelector("#loadOmnibusSampleButton").addEventListener("click", loadOmnibusSample);
document.querySelector("#compileSourcesButton").addEventListener("click", compileSourceDocuments);
document.querySelector("#sendChatButton").addEventListener("click", sendChatMessage);
document.querySelector("#applyChatPlanButton").addEventListener("click", applyChatPlan);
document.querySelector("#runScanButton").addEventListener("click", runScan);
document.querySelector("#continueToCleanButton").addEventListener("click", () => showPanel("clean"));
document.querySelector("#approveCleanupButton").addEventListener("click", approveCleanup);
document.querySelector("#approveStructureButton").addEventListener("click", approveStructure);
document.querySelector("#approveAssetsButton").addEventListener("click", approveAssets);
document.querySelector("#approveMatterButton").addEventListener("click", approveMatter);
document.querySelector("#approvePlatformButton").addEventListener("click", approvePlatform);
document.querySelector("#runQualityButton").addEventListener("click", runQualityReview);
document.querySelector("#applySafeFixesButton").addEventListener("click", applySafeQualityFixes);
document.querySelector("#approveQualityButton").addEventListener("click", approveQuality);
document.querySelector("#generateReportButton").addEventListener("click", generateReport);
document.querySelector("#downloadReportButton").addEventListener("click", downloadReport);
document.querySelector("#downloadProofButton").addEventListener("click", downloadProof);
document.querySelector("#validateExportButton").addEventListener("click", validateExport);
document.querySelector("#downloadManifestButton").addEventListener("click", downloadManifest);
document.querySelector("#downloadEpubButton").addEventListener("click", downloadEpub);
document.querySelector("#downloadLocalPdfButton").addEventListener("click", downloadLocalPdf);
document.querySelector("#downloadPrintLayoutButton").addEventListener("click", downloadPrintLayout);
document.querySelector("#downloadTestPackageButton").addEventListener("click", downloadTestPackage);
document.querySelector("#resetButton").addEventListener("click", resetProject);
document.querySelector("#coverFileInput").addEventListener("change", handleCoverFile);
document.querySelector("#generateTestCoverButton").addEventListener("click", generateTestCover);
document.querySelector("#createCoverButton").addEventListener("click", createSimpleCover);
document.querySelector("#createDecorationButton").addEventListener("click", createChapterDecoration);
document.querySelector("#prepareImagesButton").addEventListener("click", prepareImageNotes);
document.querySelector("#runPricingButton").addEventListener("click", runPricingAdvisor);
document.querySelector("#preparePublishingButton").addEventListener("click", preparePublishingGuide);
["platformSelect", "formatSelect", "trimSelect", "interiorSelect", "bleedSelect", "ebookLayoutSelect"].forEach((id) => {
  document.querySelector(`#${id}`).addEventListener("change", updateProfileFromForm);
});
["plainGoal", "bookTypeSelect", "simplePlatformSelect", "simpleFormatSelect", "simpleImageSelect"].forEach((id) => {
  document.querySelector(`#${id}`).addEventListener("input", syncSimplePlan);
});
document.querySelectorAll(".format-choice").forEach((button) => {
  button.addEventListener("click", () => toggleFormatChoice(button));
});

function showPanel(name) {
  Object.entries(panels).forEach(([key, panel]) => {
    panel.classList.toggle("is-visible", key === name);
  });

  document.querySelectorAll(".step").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.step === name);
  });

  document.querySelector("#panelTitle").textContent = titles[name];
  renderDashboard();
  renderNextSteps();
}

function startWizard() {
  syncSimplePlan();
  addChange("Publishing choices saved", describeSimplePlan());
  showPanel("import");
}

function syncSimplePlan() {
  state.plainGoal = document.querySelector("#plainGoal").value.trim();
  state.bookType = document.querySelector("#bookTypeSelect").value;

  const platform = document.querySelector("#simplePlatformSelect").value;
  const format = document.querySelector("#simpleFormatSelect").value;
  const imageMode = document.querySelector("#simpleImageSelect").value;

  document.querySelector("#platformSelect").value = platform === "ingram" ? "ingram" : "kdp";
  document.querySelector("#formatSelect").value = format === "special" ? "paperback" : format;
  document.querySelector("#interiorSelect").value = imageMode;

  if (["graphicNovel", "photoBook"].includes(state.bookType)) {
    document.querySelector("#trimSelect").value = "7x10";
    document.querySelector("#bleedSelect").value = "bleed";
    document.querySelector("#ebookLayoutSelect").value = "fixed";
    state.selectedFormats.add("fixedEpub");
    state.selectedFormats.add("comicPackage");
    state.selectedFormats.add("podPackage");
  } else if (state.bookType === "illustrated" || state.bookType === "children" || state.bookType === "cookbook") {
    document.querySelector("#trimSelect").value = "7x10";
    document.querySelector("#bleedSelect").value = imageMode === "color" ? "bleed" : "none";
    document.querySelector("#ebookLayoutSelect").value = "fixed";
  } else if (state.bookType === "workbook") {
    document.querySelector("#trimSelect").value = "8.5x11";
    document.querySelector("#bleedSelect").value = "none";
    document.querySelector("#ebookLayoutSelect").value = "fixed";
  } else if (state.bookType === "largePrint") {
    document.querySelector("#trimSelect").value = "6x9";
    document.querySelector("#bleedSelect").value = "none";
    document.querySelector("#ebookLayoutSelect").value = "reflowable";
  } else if (state.bookType === "academic") {
    document.querySelector("#trimSelect").value = "6x9";
    document.querySelector("#bleedSelect").value = "none";
    document.querySelector("#ebookLayoutSelect").value = "reflowable";
  } else {
    document.querySelector("#trimSelect").value = "6x9";
    document.querySelector("#bleedSelect").value = "none";
    document.querySelector("#ebookLayoutSelect").value = "reflowable";
  }

  if (platform === "local") {
    state.selectedFormats.add("localPdf");
    state.selectedFormats.add("localEpub");
  }

  updateProfileFromForm();
}

function toggleFormatChoice(button) {
  const value = button.dataset.formatChoice;
  if (state.selectedFormats.has(value)) {
    state.selectedFormats.delete(value);
  } else {
    state.selectedFormats.add(value);
  }
  button.classList.toggle("is-selected", state.selectedFormats.has(value));
  renderDashboard();
  renderFriendlyPlan();
}

function describeSimplePlan() {
  const platform = document.querySelector("#simplePlatformSelect").selectedOptions[0].textContent;
  const format = document.querySelector("#simpleFormatSelect").selectedOptions[0].textContent;
  const images = document.querySelector("#simpleImageSelect").selectedOptions[0].textContent;
  return `${format}, ${images}, ${platform}.`;
}

function sendChatMessage() {
  const input = document.querySelector("#chatInput");
  const message = input.value.trim();
  if (!message) return;

  state.chatMessages.push({ role: "user", text: message });
  if (isPlatformSuitabilityQuestion(message)) {
    const advice = buildPlatformSuitabilityAdvice(message);
    state.chatPlan = advice.plan;
    state.chatMessages.push({ role: "assistant", text: buildPlatformSuitabilityReply(advice) });
  } else {
    state.chatPlan = inferPlanFromChat(message);
    state.chatMessages.push({ role: "assistant", text: buildChatReply(state.chatPlan) });
  }
  input.value = "";
  renderChatMessages();
  addChange("Chat guidance prepared", "PressReady interpreted the request and prepared guidance for review.");
}

function isPlatformSuitabilityQuestion(message) {
  const lower = message.toLowerCase();
  const asksAboutPlatform = lower.includes("platform") || lower.includes("where") || lower.includes("publish") || lower.includes("distribution");
  const asksForFit = lower.includes("suit") || lower.includes("best") || lower.includes("right") || lower.includes("recommend") || lower.includes("should");
  return asksAboutPlatform && asksForFit;
}

function inferPlanFromChat(message) {
  const lower = message.toLowerCase();
  const mentionsKdp = lower.includes("kdp") || lower.includes("amazon") || lower.includes("kindle");
  const mentionsIngram = lower.includes("ingram");
  const mentionsLocalOnly = lower.includes("local") && !mentionsKdp && !mentionsIngram;
  const bookType = inferBookType(lower);
  const plan = {
    platform: mentionsIngram && mentionsKdp ? "both" : mentionsIngram ? "ingram" : mentionsLocalOnly ? "local" : "kdp",
    format: lower.includes("special") || ["graphicNovel", "photoBook"].includes(bookType) ? "special" : lower.includes("paperback") || lower.includes("print") ? "paperback" : lower.includes("hardback") || lower.includes("hardcover") ? "hardcover" : lower.includes("ebook") || lower.includes("kindle") ? "ebook" : "paperback",
    imageMode: lower.includes("colour") || lower.includes("color") || lower.includes("illustration") || lower.includes("image") || ["graphicNovel", "photoBook", "children", "cookbook"].includes(bookType) ? "color" : "bw",
    bookType,
    formats: new Set()
  };

  if (lower.includes("paperback") || lower.includes("print")) plan.formats.add("paperback");
  if (lower.includes("ebook") || lower.includes("kindle")) plan.formats.add("ebook");
  if (lower.includes("hardback") || lower.includes("hardcover")) plan.formats.add("hardcover");
  if (lower.includes("pdf")) plan.formats.add("localPdf");
  if (lower.includes("epub")) plan.formats.add("localEpub");
  if (lower.includes("web")) plan.formats.add("webBook");
  if (["graphicNovel", "photoBook"].includes(bookType)) {
    plan.formats.add("fixedEpub");
    plan.formats.add("comicPackage");
    plan.formats.add("podPackage");
  }
  if (plan.formats.size === 0) plan.formats.add(plan.format);
  if (plan.platform === "local") {
    plan.formats.add("localPdf");
    plan.formats.add("localEpub");
  }

  plan.structure = lower.includes("omnibus") || lower.includes("collected") || lower.includes("separate part")
    ? "Treat each uploaded file as a separate part unless you change the source order."
    : "Inspect the files and suggest the book structure.";

  return plan;
}

function buildPlatformSuitabilityAdvice(message) {
  const plan = inferPlanFromChat(message);
  const lower = message.toLowerCase();
  const mentionedSpecificBookType = [
    "graphic novel",
    "comic",
    "manga",
    "photo book",
    "photobook",
    "art book",
    "cookbook",
    "recipe",
    "children",
    "poetry",
    "poem",
    "academic",
    "footnote",
    "endnote",
    "reference",
    "large print",
    "audio",
    "narration",
    "script",
    "workbook",
    "manual",
    "omnibus",
    "collected",
    "illustrat",
    "non-fiction",
    "nonfiction"
  ].some((term) => lower.includes(term));

  if (!mentionedSpecificBookType && state.bookType) {
    plan.bookType = state.bookType;
  }
  if (!lower.includes("colour") && !lower.includes("color") && !lower.includes("illustration") && !lower.includes("image") && (state.assets.length > 0 || state.sourceAssets.length > 0)) {
    plan.imageMode = document.querySelector("#simpleImageSelect")?.value || "color";
  }
  if (state.selectedFormats.size > 0 && !lower.includes("paperback") && !lower.includes("ebook") && !lower.includes("kindle") && !lower.includes("hardback") && !lower.includes("hardcover") && !lower.includes("pdf") && !lower.includes("epub") && !lower.includes("web")) {
    plan.formats = new Set(state.selectedFormats);
  }

  const recommendations = getPlatformRecommendations(plan);
  const primaryPlatforms = recommendations.slice(0, 2).map((item) => item.platform);
  plan.platform = primaryPlatforms.includes("kdp") && primaryPlatforms.includes("ingram")
    ? "both"
    : primaryPlatforms.includes("ingram")
      ? "ingram"
      : primaryPlatforms.includes("kdp")
        ? "kdp"
        : "local";

  return {
    plan,
    recommendations,
    caution: getPlatformCaution(plan)
  };
}

function inferBookType(lower) {
  if (lower.includes("graphic novel") || lower.includes("comic") || lower.includes("manga")) return "graphicNovel";
  if (lower.includes("photo book") || lower.includes("photobook") || lower.includes("art book") || lower.includes("catalogue") || lower.includes("catalog")) return "photoBook";
  if (lower.includes("cookbook") || lower.includes("recipe")) return "cookbook";
  if (lower.includes("children")) return "children";
  if (lower.includes("poetry") || lower.includes("poem")) return "poetry";
  if (lower.includes("academic") || lower.includes("footnote") || lower.includes("endnote") || lower.includes("reference")) return "academic";
  if (lower.includes("large print")) return "largePrint";
  if (lower.includes("audio") || lower.includes("narration") || lower.includes("script")) return "audiobook";
  if (lower.includes("workbook") || lower.includes("manual")) return "workbook";
  if (lower.includes("omnibus") || lower.includes("collected") || lower.includes("illustrat")) return "illustrated";
  if (lower.includes("non-fiction") || lower.includes("nonfiction")) return "nonfiction";
  return "novel";
}

function getPlatformRecommendations(plan) {
  const visualTypes = ["graphicNovel", "photoBook", "illustrated", "children", "cookbook"];
  const isVisual = visualTypes.includes(plan.bookType) || plan.imageMode === "color";
  const wantsPrint = ["paperback", "hardcover", "special"].includes(plan.format) || plan.formats.has("paperback") || plan.formats.has("hardcover") || plan.formats.has("podPackage");
  const wantsEbook = plan.format === "ebook" || plan.formats.has("ebook") || plan.formats.has("localEpub") || plan.formats.has("fixedEpub");
  const wantsLocal = plan.platform === "local" || plan.formats.has("localPdf") || plan.formats.has("localEpub") || plan.formats.has("webBook");
  const recommendations = [];

  if (wantsPrint || wantsEbook) {
    recommendations.push({
      platform: "kdp",
      name: "Amazon KDP",
      reason: wantsEbook
        ? "the strongest first stop for Kindle and Amazon readers, and still useful for paperback or hardback editions"
        : "the simplest first stop for Amazon paperback and hardback reach"
    });
  }

  if (wantsPrint) {
    recommendations.push({
      platform: "ingram",
      name: "IngramSpark",
      reason: "best added when you want wider print distribution, bookshop ordering, library availability, or a more trade-facing route"
    });
  }

  if (isVisual) {
    recommendations.push({
      platform: "blurb",
      name: "Blurb",
      reason: "worth considering for image-heavy work such as graphic novels, art books, photo books, magazines, and other visual editions"
    });
  }

  if (wantsLocal || isVisual) {
    recommendations.push({
      platform: "lulu",
      name: "Lulu",
      reason: "useful for direct sales, private editions, author websites, local distribution, and flexible print-on-demand versions"
    });
  }

  if (wantsLocal) {
    recommendations.push({
      platform: "local",
      name: "Local PDF, EPUB, and web book",
      reason: "right for direct distribution, review copies, courses, newsletters, private readers, and non-store publication"
    });
  }

  if (wantsEbook) {
    recommendations.push({
      platform: "ebookRetailers",
      name: "Kobo, Apple Books, Google Play Books, or Draft2Digital",
      reason: "good secondary ebook routes once the main Kindle or local EPUB version is clean"
    });
  }

  return recommendations.slice(0, 5);
}

function getPlatformCaution(plan) {
  if (plan.bookType === "graphicNovel") {
    return "For a graphic novel, I would treat image quality and page-by-page layout as first-class checks before choosing any store route.";
  }
  if (plan.bookType === "photoBook") {
    return "For a photo or art book, I would test print quality and colour handling before committing to a sales platform.";
  }
  if (plan.bookType === "academic") {
    return "For academic or notes-heavy work, I would check footnotes, references, indexes, and ebook navigation before upload.";
  }
  if (plan.bookType === "children") {
    return "For a children's book, I would check image placement, reading order, and fixed-layout ebook suitability early.";
  }
  return "I would start with the simplest route, produce a clean proof, then add wider platforms only after the proof passes review.";
}

function buildChatReply(plan) {
  const formatLabels = Array.from(plan.formats).map((key) => ({
    paperback: "paperback",
    ebook: "ebook",
    hardcover: "hardback",
    localPdf: "local PDF",
    localEpub: "local EPUB",
    fixedEpub: "fixed-layout EPUB",
    webBook: "web book",
    comicPackage: "comic/image package",
    podPackage: "print upload package"
  }[key])).filter(Boolean).join(", ");
  const platformLabels = {
    kdp: "Amazon KDP",
    ingram: "IngramSpark",
    both: "KDP and IngramSpark",
    local: "local distribution"
  };
  return `I think you want ${formatLabels || "a book"} for ${platformLabels[plan.platform]}. ${plan.structure} I will ask for missing book details, check the manuscript, prepare a draft proof, then guide you through review and file preparation.`;
}

function buildPlatformSuitabilityReply(advice) {
  const bookTypeLabel = getBookTypeLabel(advice.plan.bookType).toLowerCase();
  const recommendedFormats = getFormatList(advice.plan.formats);
  const lines = [
    `For this ${bookTypeLabel}, I would consider these routes:`,
    ...advice.recommendations.map((item, index) => `${index + 1}. ${item.name} - ${item.reason}.`),
    "",
    `My suggested starting plan is ${recommendedFormats || "a clean proof"} with ${getPlatformLabel(advice.plan.platform)} as the main publishing path.`,
    advice.caution,
    "If you use this plan, I will apply the settings first, then keep asking plain-English questions before any proof or upload file is prepared."
  ];
  return lines.join("\n");
}

function applyChatPlan() {
  if (!state.chatPlan) {
    state.chatMessages.push({ role: "assistant", text: "Tell me what you want to make first, then I can suggest a plan." });
    renderChatMessages();
    return;
  }

  document.querySelector("#bookTypeSelect").value = state.chatPlan.bookType;
  document.querySelector("#simplePlatformSelect").value = state.chatPlan.platform;
  document.querySelector("#simpleFormatSelect").value = state.chatPlan.format;
  document.querySelector("#simpleImageSelect").value = state.chatPlan.imageMode;
  state.selectedFormats = new Set(state.chatPlan.formats);
  document.querySelectorAll(".format-choice").forEach((button) => {
    button.classList.toggle("is-selected", state.selectedFormats.has(button.dataset.formatChoice));
  });
  syncSimplePlan();
  addChange("Chat plan accepted", describeSimplePlan());
  renderChatMessages();
  showPanel("import");
}

function renderChatMessages() {
  const chatMessages = document.querySelector("#chatMessages");
  if (!chatMessages) return;

  if (state.chatMessages.length === 0) {
    chatMessages.innerHTML = `
      <article class="chat-message assistant">
        <strong>PressReady</strong>
        <p>Ask what your book suits, or describe what you want to make. I will explain the options before applying a plan.</p>
      </article>
    `;
    return;
  }

  chatMessages.innerHTML = state.chatMessages.map((message) => `
    <article class="chat-message ${message.role}">
      <strong>${message.role === "user" ? "You" : "PressReady"}</strong>
      <p>${formatChatText(message.text)}</p>
    </article>
  `).join("");
}

function formatChatText(value) {
  return escapeHtml(value).replace(/\n/g, "<br>");
}

async function handleFiles(event) {
  const files = Array.from(event.target.files || []);
  if (files.length === 0) return;

  state.sourceDocs = [];
  resetImportedContent();
  state.approvals.cleanup = false;
  state.approvals.structure = false;
  state.approvals.assets = false;
  state.approvals.matter = false;
  state.approvals.platform = false;
  state.approvals.quality = false;

  for (const [index, file] of files.entries()) {
    state.sourceDocs.push(await readSourceDocument(file, index));
  }

  compileSourceDocuments();
  addChange("Manuscript files uploaded", `${files.length} source file${files.length === 1 ? "" : "s"} added to this book.`);
  showPanel("scan");
}

async function readSourceDocument(file, index) {
  const lowerName = file.name.toLowerCase();
  const source = {
    id: `source-${Date.now()}-${index}`,
    fileName: file.name,
    size: file.size,
    role: index === 0 ? "Opening section" : "Book section",
    status: "Ready",
    text: "",
    metrics: null,
    assets: [],
    warnings: []
  };

  if (lowerName.endsWith(".pdf")) {
    source.status = "Needs text extraction";
    source.warnings.push("PDF text extraction is not implemented in this browser prototype.");
    source.metrics = { fileName: file.name, fileType: "PDF", wordCount: 0, paragraphCount: 0, characterCount: file.size };
    return source;
  }

  if (lowerName.endsWith(".docx")) {
    try {
      const extracted = await extractDocx(file);
      source.text = extracted.text;
      source.assets = extracted.assets;
      source.warnings = extracted.warnings;
      source.metrics = { ...getMetrics(file, source.text), fileType: "DOCX" };
      return source;
    } catch (error) {
      source.status = "Could not read";
      source.warnings.push(error.message || "PressReady could not read this Word file.");
      source.metrics = { fileName: file.name, fileType: "DOCX", wordCount: 0, paragraphCount: 0, characterCount: file.size };
      return source;
    }
  }

  source.text = await file.text();
  source.metrics = getMetrics(file, source.text);
  return source;
}

function compileSourceDocuments() {
  const readableSources = state.sourceDocs.filter((source) => source.text.trim());
  const blockedSources = state.sourceDocs.filter((source) => !source.text.trim());
  const compiledText = readableSources.map((source, index) => {
    const title = source.text.split(/\r?\n/).map((line) => line.trim()).find(Boolean) || stripExtension(source.fileName);
    const heading = readableSources.length > 1 ? `PART ${index + 1}\n\n${title}` : "";
    return [heading, source.text.trim()].filter(Boolean).join("\n\n");
  }).join("\n\n\n");

  state.text = compiledText;
  state.file = state.sourceDocs.length === 1
    ? { name: state.sourceDocs[0].fileName, size: state.sourceDocs[0].size }
    : { name: `${state.sourceDocs.length} source documents`, size: state.sourceDocs.reduce((sum, source) => sum + source.size, 0) };
  state.metrics = getMetrics(state.file, state.text);
  if (state.sourceDocs.length > 1) {
    state.metrics.fileType = "COMPILED";
  }
  state.sourceAssets = state.sourceDocs.flatMap((source) => source.assets.map((asset) => ({
    ...asset,
    label: `${asset.label} (${source.fileName})`
  })));
  state.assets = [...state.sourceAssets];
  state.sourceIssues = blockedSources.map((source) => blocker("Source file needs attention", `${source.fileName}: ${source.warnings[0] || "This file could not be included in the compiled manuscript."}`));
  state.issues = [...state.sourceIssues];
  state.bookMap = [];
  state.cleanupActions = [];
  state.cleanedText = "";
  state.qualityFindings = [];
  state.exportChecks = [];
  state.generatedAssets = [];

  renderSourceDocs();
  renderMetadata();
  runScan();
  if (state.sourceDocs.length > 1) {
    addChange("Sources compiled", `${readableSources.length} readable file${readableSources.length === 1 ? "" : "s"} compiled into one working manuscript.`);
  }
}

function loadSample(sampleKey) {
  const sample = SAMPLE_MANUSCRIPTS[sampleKey];
  if (!sample) return;

  state.sourceDocs = [{
    id: `sample-${sampleKey}`,
    fileName: sample.fileName,
    size: sample.text.length,
    role: "Complete manuscript",
    status: "Ready",
    text: sample.text,
    metrics: getMetrics({ name: sample.fileName, size: sample.text.length }, sample.text),
    assets: [],
    warnings: []
  }];
  state.file = {
    name: sample.fileName,
    size: sample.text.length
  };
  state.text = sample.text;
  state.metrics = getMetrics(state.file, state.text);
  state.issues = [];
  state.bookMap = [];
  state.cleanupActions = [];
  state.cleanedText = "";
  state.assets = [];
  state.sourceAssets = [];
  state.sourceIssues = [];
  state.qualityFindings = [];
  state.exportChecks = [];
  state.generatedAssets = [];
  state.approvals.cleanup = false;
  state.approvals.structure = false;
  state.approvals.assets = false;
  state.approvals.matter = false;
  state.approvals.platform = false;
  state.approvals.quality = false;

  document.querySelector("#fileInput").value = "";
  document.querySelector("#qualityText").value = "";

  renderSourceDocs();
  renderMetadata();
  addChange("Sample manuscript loaded", `${sample.fileName} is ready for checking.`);
  runScan();
  prefillMatterFromSample(sampleKey);
  showPanel("scan");
}

function loadOmnibusSample() {
  state.sourceDocs = [
    {
      id: "sample-omnibus-1",
      fileName: "part-one-clockmaker.txt",
      size: SAMPLE_MANUSCRIPTS.messy.text.length,
      role: "Part 1",
      status: "Ready",
      text: SAMPLE_MANUSCRIPTS.messy.text,
      metrics: getMetrics({ name: "part-one-clockmaker.txt" }, SAMPLE_MANUSCRIPTS.messy.text),
      assets: [],
      warnings: []
    },
    {
      id: "sample-omnibus-2",
      fileName: "part-two-lantern-hill.txt",
      size: SAMPLE_MANUSCRIPTS.clean.text.length,
      role: "Part 2",
      status: "Ready",
      text: SAMPLE_MANUSCRIPTS.clean.text,
      metrics: getMetrics({ name: "part-two-lantern-hill.txt" }, SAMPLE_MANUSCRIPTS.clean.text),
      assets: [],
      warnings: []
    }
  ];

  document.querySelector("#bookTitle").value = "Two Impossible Maps";
  document.querySelector("#authorName").value = "Ada Vale and Eleanor Vale";
  document.querySelector("#imprintName").value = "PressReady Test Imprint";
  document.querySelector("#copyrightYear").value = "2026";
  document.querySelector("#languageSelect").value = "en";
  document.querySelector("#fileInput").value = "";
  document.querySelector("#qualityText").value = "";

  compileSourceDocuments();
  addChange("Omnibus sample loaded", "Two source files were compiled into one test manuscript.");
  showPanel("scan");
}

function prefillMatterFromSample(sampleKey) {
  if (sampleKey === "clean") {
    document.querySelector("#bookTitle").value = "The River at Lantern Hill";
    document.querySelector("#authorName").value = "Eleanor Vale";
    document.querySelector("#imprintName").value = "PressReady Test Imprint";
    document.querySelector("#copyrightYear").value = "2026";
    document.querySelector("#languageSelect").value = "en";
    document.querySelector("#authorBio").value = "Eleanor Vale writes quiet mysteries about maps, clocks, rivers, and impossible instructions.";
  } else {
    document.querySelector("#bookTitle").value = "The Clockmaker's Map";
    document.querySelector("#authorName").value = "Ada Vale";
    document.querySelector("#imprintName").value = "PressReady Test Imprint";
    document.querySelector("#copyrightYear").value = "2026";
    document.querySelector("#languageSelect").value = "en";
  }
}

async function handleDocxFile(file) {
  resetImportedContent();

  try {
    const extracted = await extractDocx(file);
    state.text = extracted.text;
    state.metrics = {
      ...getMetrics(file, state.text),
      fileType: "DOCX"
    };
    state.issues = extracted.warnings.map((warningText) => warning("DOCX extraction note", warningText));
    state.bookMap = [];
    state.cleanupActions = [];
    state.cleanedText = "";
    state.assets = extracted.assets;

    renderMetadata();
    runScan();
    showPanel("scan");
  } catch (error) {
    state.text = "";
    state.metrics = {
      fileName: file.name,
      fileType: "DOCX",
      wordCount: 0,
      paragraphCount: 0,
      characterCount: file.size
    };
    state.issues = [blocker("DOCX could not be read", error.message || "PressReady could not extract manuscript text from this Word file.")];
    renderMetadata();
    renderIssues();
    renderCleanup();
    renderBookMap();
    renderAssets();
    updateReadiness();
    showPanel("scan");
  }
}

function resetImportedContent() {
  state.text = "";
  state.metrics = null;
  state.issues = [];
  state.sourceIssues = [];
  state.bookMap = [];
  state.cleanupActions = [];
  state.cleanedText = "";
  state.assets = [];
  state.sourceAssets = [];
  state.qualityFindings = [];
  state.platformChecks = [];
  state.requiredOutputs = [];
  state.exportChecks = [];
  state.generatedAssets = [];
  state.cover = null;
}

async function handleCoverFile(event) {
  const [file] = event.target.files;
  if (!file) {
    state.cover = null;
    renderCoverMetadata();
    updateProfileFromForm();
    return;
  }

  state.cover = {
    fileName: file.name,
    type: file.type || inferMimeType(file.name),
    size: file.size,
    width: null,
    height: null
  };

  if ((file.type || "").startsWith("image/")) {
    const dimensions = await readImageDimensions(file);
    state.cover.width = dimensions.width;
    state.cover.height = dimensions.height;
  }

  renderCoverMetadata();
  updateProfileFromForm();
}

function inferMimeType(fileName) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".pdf")) return "application/pdf";
  return "application/octet-stream";
}

function readImageDimensions(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const dimensions = { width: image.naturalWidth, height: image.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(dimensions);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: null, height: null });
    };
    image.src = url;
  });
}

function generateTestCover() {
  const title = document.querySelector("#bookTitle").value.trim() || "PressReady Test Book";
  const author = document.querySelector("#authorName").value.trim() || "Test Author";
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 2560;
  const context = canvas.getContext("2d");

  context.fillStyle = "#17313a";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#f4efe5";
  context.fillRect(120, 120, canvas.width - 240, canvas.height - 240);
  context.fillStyle = "#17313a";
  context.textAlign = "center";
  context.font = "bold 104px Georgia";
  wrapCanvasText(context, title, canvas.width / 2, 900, 1180, 124);
  context.font = "52px Georgia";
  wrapCanvasText(context, author, canvas.width / 2, 1540, 1180, 72);
  context.font = "34px Arial";
  context.fillText("PressReady test cover", canvas.width / 2, 2300);

  canvas.toBlob((blob) => {
    state.cover = {
      fileName: "pressready-test-cover.jpg",
      type: "image/jpeg",
      size: blob?.size || 0,
      width: canvas.width,
      height: canvas.height,
      generated: true
    };
    renderCoverMetadata();
    updateProfileFromForm();
  }, "image/jpeg", 0.92);
}

function wrapCanvasText(context, text, x, y, maxWidth, lineHeight) {
  const words = text.split(/\s+/);
  let line = "";
  words.forEach((word) => {
    const testLine = line ? `${line} ${word}` : word;
    if (context.measureText(testLine).width > maxWidth && line) {
      context.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = testLine;
    }
  });
  if (line) {
    context.fillText(line, x, y);
  }
}

async function extractDocx(file) {
  const buffer = await file.arrayBuffer();
  const entries = parseZipDirectory(buffer);
  const documentEntry = entries.get("word/document.xml");

  if (!documentEntry) {
    throw new Error("This DOCX does not contain word/document.xml.");
  }

  const documentXml = await readZipText(buffer, documentEntry);
  const parsed = parseDocxDocument(documentXml);

  if (!parsed.text.trim()) {
    throw new Error("The DOCX was readable, but no manuscript text was found.");
  }

  return parsed;
}

function parseZipDirectory(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder("utf-8");
  const eocdOffset = findEndOfCentralDirectory(view);

  if (eocdOffset < 0) {
    throw new Error("This does not appear to be a valid DOCX zip file.");
  }

  const entryCount = view.getUint16(eocdOffset + 10, true);
  const centralDirectoryOffset = view.getUint32(eocdOffset + 16, true);
  const entries = new Map();
  let offset = centralDirectoryOffset;

  for (let index = 0; index < entryCount; index += 1) {
    if (view.getUint32(offset, true) !== 0x02014b50) {
      throw new Error("The DOCX central directory could not be read.");
    }

    const compressionMethod = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const uncompressedSize = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);
    const nameBytes = bytes.slice(offset + 46, offset + 46 + nameLength);
    const name = decoder.decode(nameBytes);

    entries.set(name, {
      name,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset
    });

    offset += 46 + nameLength + extraLength + commentLength;
  }

  return entries;
}

function findEndOfCentralDirectory(view) {
  const minimumOffset = Math.max(0, view.byteLength - 65557);

  for (let offset = view.byteLength - 22; offset >= minimumOffset; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      return offset;
    }
  }

  return -1;
}

async function readZipText(buffer, entry) {
  const view = new DataView(buffer);

  if (view.getUint32(entry.localHeaderOffset, true) !== 0x04034b50) {
    throw new Error(`The DOCX entry ${entry.name} has an invalid local header.`);
  }

  const nameLength = view.getUint16(entry.localHeaderOffset + 26, true);
  const extraLength = view.getUint16(entry.localHeaderOffset + 28, true);
  const dataStart = entry.localHeaderOffset + 30 + nameLength + extraLength;
  const compressedData = buffer.slice(dataStart, dataStart + entry.compressedSize);
  let outputBuffer;

  if (entry.compressionMethod === 0) {
    outputBuffer = compressedData;
  } else if (entry.compressionMethod === 8) {
    outputBuffer = await inflateRaw(compressedData);
  } else {
    throw new Error(`Unsupported DOCX compression method ${entry.compressionMethod}.`);
  }

  return new TextDecoder("utf-8").decode(outputBuffer);
}

async function inflateRaw(buffer) {
  if (!("DecompressionStream" in window)) {
    throw new Error("This browser cannot decompress DOCX files. Try a current Chrome or Edge build.");
  }

  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return await new Response(stream).arrayBuffer();
}

function parseDocxDocument(xml) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");
  const parseError = doc.querySelector("parsererror");

  if (parseError) {
    throw new Error("The Word document XML could not be parsed.");
  }

  const paragraphs = Array.from(doc.getElementsByTagNameNS("*", "p"));
  const output = [];
  const assets = [];
  const warnings = [];

  paragraphs.forEach((paragraph) => {
    const style = getParagraphStyle(paragraph);
    const text = getParagraphText(paragraph).trim();
    const drawingCount = paragraph.getElementsByTagNameNS("*", "drawing").length;

    if (text) {
      output.push(formatDocxParagraph(text, style));
    }

    for (let index = 0; index < drawingCount; index += 1) {
      const label = `embedded image ${assets.length + 1}`;
      output.push(`[image: ${label}]`);
      assets.push({
        id: assets.length + 1,
        type: "image",
        label,
        status: "Embedded in DOCX",
        detail: "This image was detected inside the Word file. PressReady still needs a later pass to extract the original image, check print resolution, caption, alt text, placement, and rights."
      });
    }
  });

  if (assets.length > 0) {
    warnings.push(`${assets.length} embedded image${assets.length === 1 ? "" : "s"} found. Image extraction and resolution checks are still required.`);
  }

  return {
    text: output.join("\n\n"),
    assets,
    warnings
  };
}

function getParagraphStyle(paragraph) {
  const style = paragraph.getElementsByTagNameNS("*", "pStyle")[0];
  return style?.getAttribute("w:val") || style?.getAttribute("val") || "";
}

function getParagraphText(paragraph) {
  const parts = [];

  walkDocxNodes(paragraph, (node) => {
    if (node.localName === "t") {
      parts.push(node.textContent || "");
    } else if (node.localName === "tab") {
      parts.push("\t");
    } else if (node.localName === "br") {
      parts.push("\n");
    }
  });

  return parts.join("");
}

function walkDocxNodes(node, visitor) {
  Array.from(node.childNodes).forEach((child) => {
    if (child.nodeType === Node.ELEMENT_NODE) {
      visitor(child);
      walkDocxNodes(child, visitor);
    }
  });
}

function formatDocxParagraph(text, style) {
  const normalizedStyle = style.toLowerCase();
  const looksLikeHeading = normalizedStyle.includes("heading") || normalizedStyle.includes("title");

  if (looksLikeHeading && text.length < 120) {
    return text.toUpperCase();
  }

  return text;
}

function getMetrics(file, text) {
  const words = text.trim().match(/\b[\w'-]+\b/g) || [];
  const paragraphs = text.split(/\n\s*\n/g).filter((block) => block.trim().length > 0);

  return {
    fileName: file.name,
    fileType: file.name.split(".").pop().toUpperCase(),
    wordCount: words.length,
    paragraphCount: paragraphs.length,
    characterCount: text.length
  };
}

function runScan() {
  if (!state.file) {
    state.issues = [{
      severity: "blocker",
      title: "No manuscript imported",
      detail: "Choose a text manuscript before running the preflight scan."
    }];
    renderIssues();
    updateReadiness();
    return;
  }

  if (!state.text && state.file.name.toLowerCase().endsWith(".docx")) {
    renderIssues();
    updateReadiness();
    return;
  }

  state.metrics = getMetrics(state.file, state.text);
  if (state.sourceDocs.length > 1) {
    state.metrics.fileType = "COMPILED";
  }
  state.bookMap = detectBookMap(state.text);
  state.cleanupActions = detectCleanupActions(state.text);
  state.cleanedText = applyCleanup(state.text);
  state.assets = [...state.sourceAssets, ...detectAssets(state.text)];
  state.issues = [...state.sourceIssues, ...detectIssues(state.text, state.metrics, state.bookMap)];
  updateProfileFromForm();
  runQualityReview(false);

  renderMetadata();
  renderIssues();
  renderCleanup();
  renderBookMap();
  renderAssets();
  renderPlatformRules();
  renderQualityFindings();
  updateReadiness();
}

function detectBookMap(text) {
  const lines = text.split(/\r?\n/);
  const items = [];
  const chapterPattern = /^(chapter\s+[\divxlc]+|chapter\s+\d+|part\s+[\divxlc]+|part\s+\d+|prologue|epilogue|introduction|preface|foreword|acknowledgements|acknowledgments|about the author|bibliography|notes)\b/i;

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length > 90) return;

    const isAllCaps = trimmed.length > 3 && trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed);
    const looksNumbered = /^(\d+|[ivxlc]+)\.?\s+[\w"']+/i.test(trimmed);
    const looksLikeChapter = chapterPattern.test(trimmed);

    if (looksLikeChapter || isAllCaps || looksNumbered) {
      items.push({
        title: trimmed,
        line: index + 1,
        type: classifySection(trimmed)
      });
    }
  });

  return dedupeBookMap(items).slice(0, 80);
}

function classifySection(title) {
  const lower = title.toLowerCase();
  if (/copyright|dedication|epigraph|foreword|preface|introduction/.test(lower)) return "front matter";
  if (/acknowledgements|acknowledgments|about the author|bibliography|notes|also by/.test(lower)) return "back matter";
  if (/part\b/.test(lower)) return "part";
  if (/prologue|epilogue/.test(lower)) return "special";
  return "chapter";
}

function dedupeBookMap(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = `${item.title.toLowerCase()}-${item.line}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function detectIssues(text, metrics, bookMap) {
  const issues = [];
  const hasTitleCandidate = text.split(/\r?\n/).slice(0, 12).some((line) => line.trim().length > 3);
  const chapterCount = bookMap.filter((item) => item.type === "chapter").length;
  const hasCopyright = /copyright|all rights reserved|isbn/i.test(text);
  const hasFrontMatter = bookMap.some((item) => item.type === "front matter");
  const longLines = text.split(/\r?\n/).filter((line) => line.length > 160).length;
  const fakeSpacing = (text.match(/\n{4,}/g) || []).length;
  const straightQuotes = (text.match(/"/g) || []).length;
  const imageRefs = (text.match(/\[(image|figure|photo)[^\]]*\]/gi) || []).length;

  if (!hasTitleCandidate) {
    issues.push(blocker("Missing title candidate", "The first page does not appear to contain a usable title."));
  }

  if (metrics.wordCount < 1000) {
    issues.push(warning("Very short manuscript", "The file may be a sample or incomplete manuscript."));
  }

  if (chapterCount === 0) {
    issues.push(blocker("No chapters detected", "PressReady needs an approved book structure before it can build a TOC or proof."));
  } else if (chapterCount < 3) {
    issues.push(warning("Few chapters detected", "The structure may be correct, but it should be reviewed carefully."));
  }

  if (!hasCopyright) {
    issues.push(blocker("Copyright matter missing", "A final upload package should include approved copyright and imprint details."));
  }

  if (!hasFrontMatter) {
    issues.push(warning("No front matter detected", "PressReady can help generate title, copyright, dedication, and imprint pages."));
  }

  if (fakeSpacing > 0) {
    issues.push(warning("Manual spacing detected", "Large runs of blank lines should become semantic section breaks or page breaks."));
  }

  if (longLines > 0) {
    issues.push(warning("Long paragraphs or lines detected", "Some lines may be pasted text, tables, or formatting that needs review."));
  }

  if (straightQuotes > 20) {
    issues.push(warning("Straight quotes detected", "The cleanup step can normalize quotation marks before proof generation."));
  }

  if (imageRefs > 0) {
    issues.push(warning("Image references found", "Images need a separate asset check for print resolution, captions, alt text, and rights."));
  }

  if (/page\s+\d+|\bp\.\s*\d+/i.test(text)) {
    issues.push(warning("Possible page number references", "Ebooks should not rely on fixed page numbers, and print page references need validation after layout."));
  }

  if (issues.length === 0) {
    issues.push({
      severity: "ok",
      title: "No immediate blockers found",
      detail: "The manuscript still needs author approval before proof generation."
    });
  }

  return issues;
}

function estimatePageCount() {
  const words = state.metrics?.wordCount || 0;
  if (words === 0) return 0;
  return Math.max(1, Math.ceil(words / 280));
}

function updateProfileFromForm() {
  state.profile = {
    platform: document.querySelector("#platformSelect").value,
    format: document.querySelector("#formatSelect").value,
    trim: document.querySelector("#trimSelect").value,
    interior: document.querySelector("#interiorSelect").value,
    bleed: document.querySelector("#bleedSelect").value,
    ebookLayout: document.querySelector("#ebookLayoutSelect").value
  };
  state.approvals.platform = false;
  state.requiredOutputs = getRequiredOutputs(state.profile);
  state.platformChecks = runPlatformChecks(state.profile);
  renderPlatformRules();
  updateReadiness();
}

function getRequiredOutputs(profile) {
  const extras = [];
  if (state.selectedFormats.has("localPdf")) extras.push("Local PDF proof source");
  if (state.selectedFormats.has("localEpub")) extras.push("Local EPUB");
  if (state.selectedFormats.has("fixedEpub")) extras.push("Fixed-layout EPUB source for visual pages");
  if (state.selectedFormats.has("webBook")) extras.push("Web book package");
  if (state.selectedFormats.has("comicPackage")) extras.push("Ordered image/comic page package");
  if (state.selectedFormats.has("podPackage")) extras.push("Print upload package checklist");

  if (profile.platform === "kdp" && profile.format === "ebook") {
    return ["EPUB ebook interior", "Cover image for store display", "Metadata matched to title and author", ...extras];
  }

  if (profile.platform === "ingram" && profile.format === "ebook") {
    return ["EPUB 2 or EPUB 3 interior, 100MB or less", "Front cover JPG", "Metadata matched to cover and interior", ...extras];
  }

  if (profile.platform === "kdp") {
    return ["Print-ready interior PDF", `${profile.format === "hardcover" ? "Hardcover" : "Paperback"} cover PDF`, "Single-page interior file, not spreads", ...extras];
  }

  return ["Print-ready interior PDF", "Print cover PDF", profile.format === "hardcover" ? "Hardcover case or jacket cover assets as required" : "Paperback cover PDF", ...extras];
}

function runPlatformChecks(profile) {
  const checks = [];
  const pageCount = estimatePageCount();
  const trim = PLATFORM_RULES.trims[profile.trim];
  const hasImages = state.assets.length > 0;
  const missingMatter = !document.querySelector("#bookTitle").value.trim() || !document.querySelector("#authorName").value.trim();

  if (profile.format === "ebook") {
    checks.push(ruleCheck("Output format", "EPUB is required for IngramSpark ebook and suitable for KDP ebook upload.", "pass"));

    if (profile.platform === "ingram" && profile.ebookLayout === "fixed") {
      checks.push(ruleCheck("Fixed layout distribution", "IngramSpark fixed-layout EPUB distribution is limited. Use reflowable for text-heavy books.", "warning"));
    }

    if (/page\s+\d+|\bp\.\s*\d+/i.test(state.text)) {
      checks.push(ruleCheck("Page references", "Ebooks should not include page-number-based navigation or TOC entries.", "warning"));
    }

    if (missingMatter) {
      checks.push(ruleCheck("Metadata match", "Title and author must be approved before ebook export.", "blocker"));
    }

    if (profile.platform === "ingram") {
      checks.push(...checkEbookCover());
    } else {
      checks.push(...checkOptionalEbookCover());
    }

    return [...checks, ...runSpecialFormatChecks(profile)];
  }

  checks.push(ruleCheck("Interior file", "Print output should be generated as a single-page interior PDF, not spreads. PressReady currently generates print-layout HTML for testing.", "warning"));

  if (profile.bleed === "bleed") {
    checks.push(ruleCheck("Bleed sizing", `Interior page size must be ${formatNumber(trim.width + 0.125)} x ${formatNumber(trim.height + 0.25)} in for ${profile.trim} with bleed. The generated print-layout source uses this size.`, "pass"));
  } else {
    checks.push(ruleCheck("Trim sizing", `Interior page size should match the selected ${profile.trim} trim size. The generated print-layout source uses this size.`, "pass"));
  }

  if (profile.platform === "kdp") {
    const margin = getKdpInsideMargin(pageCount);
    checks.push(ruleCheck("Inside margin", pageCount ? `Estimated ${pageCount} pages. KDP inside margin should be at least ${margin} in.` : "Page count will be calculated after layout.", pageCount ? "warning" : "blocker"));
    checks.push(ruleCheck("Outside margin", profile.bleed === "bleed" ? "KDP outside margins must be at least 0.375 in with bleed." : "KDP outside margins must be at least 0.25 in without bleed.", "warning"));
  } else {
    checks.push(ruleCheck("PDF compliance", "IngramSpark print should be checked with PDF preflight before upload.", "warning"));
  }

  if (hasImages) {
    checks.push(ruleCheck("Image resolution", "Every print image needs effective DPI and rights/caption/alt text review before final export.", "blocker"));
  }

  if (pageCount > 0 && pageCount < 24) {
    checks.push(ruleCheck("Page count", "Estimated page count is below common print minimums and must be verified after layout.", "warning"));
  }

  checks.push(...checkPrintCover());

  return [...checks, ...runSpecialFormatChecks(profile)];
}

function runSpecialFormatChecks(profile) {
  const checks = [];
  const visualTypes = ["graphicNovel", "photoBook", "children", "illustrated", "cookbook", "workbook"];
  const visualBook = visualTypes.includes(state.bookType);
  const imageCount = state.assets.filter((asset) => ["image", "decoration"].includes(asset.type)).length;

  if (!visualBook && state.selectedFormats.has("fixedEpub")) {
    checks.push(ruleCheck("Fixed-page ebook", "Fixed-page ebooks are best for visual books. For ordinary prose, a flexible ebook is usually safer.", "warning"));
  }

  if (["graphicNovel", "photoBook"].includes(state.bookType)) {
    checks.push(ruleCheck("Page image sequence", "Visual books need every page image in the correct order before the final proof.", imageCount > 0 ? "warning" : "blocker"));
    checks.push(ruleCheck("Text inside images", "Speech bubbles, captions and labels must stay readable on phone screens and in print.", "warning"));
    checks.push(ruleCheck("Full-page artwork", "Full-page art may be cropped at the page edge. PressReady should ask you to approve every important crop.", "warning"));
    checks.push(ruleCheck("Colour consistency", "Artwork should be checked for dark pages, low contrast, colour shifts and mismatched black levels.", "warning"));
    checks.push(ruleCheck("Image rights", "Every page image, cover image and decorative element needs an ownership or licence decision.", "blocker"));
  }

  if (state.bookType === "photoBook") {
    checks.push(ruleCheck("Photo quality", "Photo books need larger source images than text-heavy books. Small images may look soft in print.", "blocker"));
  }

  if (state.bookType === "cookbook") {
    checks.push(ruleCheck("Recipe layout", "Recipes should keep ingredients, method steps, timings and serving notes together across page breaks.", "warning"));
    checks.push(ruleCheck("Food image match", "Each recipe image should be linked to the correct recipe and checked for credits.", "warning"));
  }

  if (state.bookType === "academic") {
    checks.push(ruleCheck("Notes and references", "Footnotes, endnotes, bibliography and image permissions need a dedicated review before export.", "warning"));
  }

  if (state.bookType === "largePrint") {
    checks.push(ruleCheck("Large print readability", "Large print editions need larger body text, generous spacing and a fresh page-count check.", "warning"));
  }

  if (state.bookType === "audiobook") {
    checks.push(ruleCheck("Audio/script package", "Audiobook output needs a narration script, chapter audio list and audio platform checks. File generation is not implemented yet.", "blocker"));
  }

  return checks;
}

function checkEbookCover() {
  if (!state.cover) {
    return [ruleCheck("Cover requirement", "IngramSpark ebook requires a separate front cover JPG.", "blocker")];
  }

  const checks = [];
  if (state.cover.type !== "image/jpeg") {
    checks.push(ruleCheck("Cover format", "IngramSpark ebook cover should be a JPG file.", "blocker"));
  }

  if (state.cover.width && state.cover.height) {
    const shortest = Math.min(state.cover.width, state.cover.height);
    const longest = Math.max(state.cover.width, state.cover.height);
    if (shortest < 1600 || longest < 2560) {
      checks.push(ruleCheck("Cover dimensions", "IngramSpark recommends at least 1600 px on the shortest side and 2560 px on the longest side.", "blocker"));
    } else {
      checks.push(ruleCheck("Cover dimensions", `${state.cover.width} x ${state.cover.height}px detected.`, "pass"));
    }
  } else {
    checks.push(ruleCheck("Cover dimensions", "Cover dimensions could not be read in this browser.", "warning"));
  }

  return checks.length ? checks : [ruleCheck("Cover asset", "Cover JPG supplied for ebook validation.", "pass")];
}

function checkOptionalEbookCover() {
  if (!state.cover) {
    return [ruleCheck("Cover asset", "No cover supplied yet. KDP ebook upload will still require cover handling in the publishing workflow.", "warning")];
  }

  if (state.cover.type.startsWith("image/")) {
    return [ruleCheck("Cover asset", `${state.cover.fileName} supplied for ebook testing.`, "pass")];
  }

  return [ruleCheck("Cover asset", "Ebook cover should be an image file, not a PDF.", "warning")];
}

function checkPrintCover() {
  if (!state.cover) {
    return [ruleCheck("Print cover", "Print publishing requires a platform-specific cover PDF. No cover file supplied yet.", "warning")];
  }

  if (state.cover.type === "application/pdf") {
    return [ruleCheck("Print cover", `${state.cover.fileName} supplied. Full spread dimensions still require PDF preflight.`, "warning")];
  }

  return [ruleCheck("Print cover", "Print cover should be a platform-specific PDF, not a front-cover image.", "warning")];
}

function getKdpInsideMargin(pageCount) {
  const rule = PLATFORM_RULES.kdpInsideMargins.find((item) => pageCount >= item.min && pageCount <= item.max);
  return rule ? rule.inside : 0.875;
}

function ruleCheck(title, detail, severity) {
  return { title, detail, severity };
}

function formatNumber(value) {
  return Number(value.toFixed(3)).toString();
}

function detectCleanupActions(text) {
  const actions = [];
  const blankRuns = (text.match(/\n{4,}/g) || []).length;
  const trailingSpaces = (text.match(/[ \t]+$/gm) || []).length;
  const straightQuotes = (text.match(/"/g) || []).length;
  const repeatedSpaces = (text.match(/[^\n] {2,}[^\n]/g) || []).length;
  const spacedEllipses = (text.match(/\. \. \./g) || []).length;

  if (trailingSpaces > 0) {
    actions.push(cleanupAction("Trim trailing spaces", `${trailingSpaces} line${trailingSpaces === 1 ? "" : "s"} contain trailing spaces.`, true));
  }

  if (blankRuns > 0) {
    actions.push(cleanupAction("Collapse excessive blank lines", `${blankRuns} large blank-line run${blankRuns === 1 ? "" : "s"} should be reviewed as section breaks.`, true));
  }

  if (repeatedSpaces > 0) {
    actions.push(cleanupAction("Normalize repeated spaces", `${repeatedSpaces} repeated spacing pattern${repeatedSpaces === 1 ? "" : "s"} found inside lines.`, true));
  }

  if (spacedEllipses > 0) {
    actions.push(cleanupAction("Normalize spaced ellipses", `${spacedEllipses} spaced ellipsis pattern${spacedEllipses === 1 ? "" : "s"} found.`, true));
  }

  if (straightQuotes > 20) {
    actions.push(cleanupAction("Review straight quotes", `${straightQuotes} straight quote characters found. This prototype flags them but does not rewrite dialogue punctuation automatically.`, false));
  }

  if (actions.length === 0) {
    actions.push(cleanupAction("No automatic cleanup proposed", "No obvious whitespace cleanup actions were found.", false));
  }

  return actions;
}

function cleanupAction(title, detail, selected) {
  return { title, detail, selected };
}

function applyCleanup(text) {
  return text
    .replace(/[ \t]+$/gm, "")
    .replace(/([^\n]) {2,}([^\n])/g, "$1 $2")
    .replace(/\. \. \./g, "...")
    .replace(/\n{4,}/g, "\n\n\n");
}

function detectAssets(text) {
  const matches = [...text.matchAll(/\[(image|figure|photo):?\s*([^\]]*)\]/gi)];

  const textAssets = matches.map((match, index) => ({
    id: index + 1,
    type: match[1].toLowerCase(),
    label: match[2].trim() || `Referenced asset ${index + 1}`,
    status: "Needs source file",
    detail: "Before print export, PressReady should collect the image file and check resolution, caption, alt text, placement, and rights."
  }));

  return mergeAssets(state.assets, textAssets);
}

function mergeAssets(existingAssets, textAssets) {
  const assets = [...existingAssets];
  const existingLabels = new Set(assets.map((asset) => asset.label.toLowerCase()));

  textAssets.forEach((asset) => {
    if (!existingLabels.has(asset.label.toLowerCase())) {
      assets.push({
        ...asset,
        id: assets.length + 1
      });
      existingLabels.add(asset.label.toLowerCase());
    }
  });

  return assets;
}

function blocker(title, detail) {
  return { severity: "blocker", title, detail };
}

function warning(title, detail) {
  return { severity: "warning", title, detail };
}

function renderMetadata() {
  const metadata = document.querySelector("#fileMetadata");
  if (!state.metrics) {
    metadata.innerHTML = "";
    renderDashboard();
    return;
  }

  metadata.innerHTML = [
    metric("File", state.metrics.fileName),
    metric("Type", state.metrics.fileType),
    metric("Words", state.metrics.wordCount.toLocaleString()),
    metric("Paragraphs", state.metrics.paragraphCount.toLocaleString())
  ].join("");
  renderDashboard();
}

function renderSourceDocs() {
  const sourceList = document.querySelector("#sourceList");
  if (!sourceList) return;

  if (state.sourceDocs.length === 0) {
    sourceList.innerHTML = `<article class="source-item"><div><strong>No source documents yet</strong><p>Upload one manuscript file, or several files for an omnibus or collected edition.</p></div></article>`;
    return;
  }

  sourceList.innerHTML = state.sourceDocs.map((source, index) => `
    <article class="source-item ${source.text ? "ready" : "blocked"}">
      <div>
        <strong>${index + 1}. ${escapeHtml(source.fileName)}</strong>
        <p>${escapeHtml(source.role)} - ${source.metrics?.wordCount || 0} words - ${escapeHtml(source.status)}</p>
        ${source.warnings.length ? `<p>${escapeHtml(source.warnings.join(" "))}</p>` : ""}
      </div>
      <div class="source-actions">
        <button class="secondary small-button" type="button" data-source-action="up" data-source-index="${index}" ${index === 0 ? "disabled" : ""}>Up</button>
        <button class="secondary small-button" type="button" data-source-action="down" data-source-index="${index}" ${index === state.sourceDocs.length - 1 ? "disabled" : ""}>Down</button>
      </div>
    </article>
  `).join("");

  sourceList.querySelectorAll("[data-source-action]").forEach((button) => {
    button.addEventListener("click", () => moveSourceDocument(Number(button.dataset.sourceIndex), button.dataset.sourceAction));
  });
}

function moveSourceDocument(index, direction) {
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= state.sourceDocs.length) return;
  const docs = [...state.sourceDocs];
  [docs[index], docs[target]] = [docs[target], docs[index]];
  state.sourceDocs = docs.map((source, newIndex) => ({
    ...source,
    role: source.role.startsWith("Part ") ? `Part ${newIndex + 1}` : source.role
  }));
  addChange("Source order changed", "The working manuscript was recompiled in the new order.");
  compileSourceDocuments();
}

function renderCoverMetadata() {
  const metadata = document.querySelector("#coverMetadata");
  if (!metadata) return;

  if (!state.cover) {
    metadata.innerHTML = "";
    return;
  }

  metadata.innerHTML = [
    metric("Cover", state.cover.fileName),
    metric("Type", state.cover.type),
    metric("Size", `${Math.ceil(state.cover.size / 1024).toLocaleString()} KB`),
    metric("Dimensions", state.cover.width && state.cover.height ? `${state.cover.width} x ${state.cover.height}` : "Not available")
  ].join("");
  renderDashboard();
}

function metric(label, value) {
  return `<div class="metric"><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value))}</strong></div>`;
}

function renderDashboard() {
  const title = document.querySelector("#bookTitle")?.value.trim() || inferTitleFromText() || "Untitled book";
  const author = document.querySelector("#authorName")?.value.trim();
  const platform = document.querySelector("#simplePlatformSelect")?.selectedOptions[0]?.textContent || "Choose where to publish";
  const formats = getSelectedFormatLabels();
  const blockers = getBlockingDecisions();
  const next = getNextAction();

  setText("#dashboardTitle", title);
  setText("#dashboardSubtitle", state.metrics ? `${state.metrics.wordCount.toLocaleString()} words${author ? ` by ${author}` : ""}` : "No manuscript uploaded yet");
  setText("#dashboardFormats", formats || "Not chosen");
  setText("#dashboardPlatform", platform);
  setText("#dashboardNextAction", next.title);
  setText("#dashboardOpenIssues", blockers.length ? `${blockers.length} item${blockers.length === 1 ? "" : "s"} need attention` : "Ready for the next step");
  setText("#sidebarBookTitle", title);
  setText("#sidebarBookStatus", next.title);
  renderChangeLog();
}

function renderFriendlyPlan() {
  const friendlyPlan = document.querySelector("#friendlyPlan");
  if (!friendlyPlan) return;

  const selected = getSelectedFormatLabels() || "No formats selected";
  const platform = document.querySelector("#simplePlatformSelect").selectedOptions[0].textContent;
  const bookType = document.querySelector("#bookTypeSelect").selectedOptions[0].textContent;
  const images = document.querySelector("#simpleImageSelect").selectedOptions[0].textContent;
  const title = document.querySelector("#bookTitle").value.trim() || "this book";

  friendlyPlan.innerHTML = `
    <article class="issue pass">
      <strong>${escapeHtml(title)} will be prepared as ${escapeHtml(selected)}</strong>
      <p>${escapeHtml(bookType)} for ${escapeHtml(platform)}, with ${escapeHtml(images.toLowerCase())}. PressReady keeps the production details behind this plan unless you open them.</p>
    </article>
  `;
}

function renderNextSteps() {
  const list = document.querySelector("#nextStepList");
  if (!list) return;

  const steps = [
    { key: "home", label: "Describe the book", done: Boolean(state.plainGoal || state.selectedFormats.size) },
    { key: "import", label: "Upload manuscript", done: Boolean(state.file) },
    { key: "scan", label: "Check manuscript", done: state.issues.length > 0 },
    { key: "clean", label: "Approve text fixes", done: state.approvals.cleanup },
    { key: "structure", label: "Approve book parts", done: state.approvals.structure },
    { key: "assets", label: "Approve images and cover", done: state.approvals.assets },
    { key: "matter", label: "Approve book details", done: state.approvals.matter },
    { key: "proof", label: "Review draft proof", done: getBlockingDecisions().length === 0 },
    { key: "pricing", label: "Review price advice", done: Boolean(state.priceAdvice) },
    { key: "export", label: "Prepare files", done: state.generatedAssets.length > 0 }
  ];

  list.innerHTML = steps.map((step) => `
    <li class="${step.done ? "is-done" : ""}">
      <button class="text-button" type="button" data-next-step="${step.key}">${escapeHtml(step.label)}</button>
    </li>
  `).join("");

  list.querySelectorAll("[data-next-step]").forEach((button) => {
    button.addEventListener("click", () => showPanel(button.dataset.nextStep));
  });
}

function renderChangeLog() {
  const list = document.querySelector("#changeLogList");
  if (!list) return;

  if (state.changeLog.length === 0) {
    list.innerHTML = `<article class="change-item"><span><strong>No changes yet</strong><small>Actions will appear here as you work.</small></span></article>`;
    return;
  }

  list.innerHTML = state.changeLog.slice(0, 6).map((item) => `
    <article class="change-item">
      <span>
        <strong>${escapeHtml(item.title)}</strong>
        <small>${escapeHtml(item.detail)}</small>
      </span>
      <small>${escapeHtml(item.time)}</small>
    </article>
  `).join("");
}

function addChange(title, detail) {
  state.changeLog.unshift({
    title,
    detail,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  renderChangeLog();
}

function getFormatList(formats) {
  const labels = {
    paperback: "Paperback",
    ebook: "Ebook",
    hardcover: "Hardback",
    localPdf: "Local PDF",
    localEpub: "Local EPUB",
    fixedEpub: "Fixed-layout EPUB",
    webBook: "Web book",
    comicPackage: "Comic/image package",
    podPackage: "Print upload package"
  };
  return Array.from(formats || []).map((key) => labels[key]).filter(Boolean).join(", ");
}

function getSelectedFormatLabels() {
  return getFormatList(state.selectedFormats);
}

function getBookTypeLabel(bookType) {
  const labels = {
    novel: "Novel or memoir",
    nonfiction: "Non-fiction",
    illustrated: "Illustrated book",
    graphicNovel: "Graphic novel or comic",
    photoBook: "Photo or art book",
    cookbook: "Cookbook",
    poetry: "Poetry",
    children: "Children's book",
    academic: "Academic or notes-heavy book",
    workbook: "Workbook or manual",
    largePrint: "Large print edition",
    audiobook: "Audiobook or script package"
  };
  if (bookType && labels[bookType]) return labels[bookType];
  const option = document.querySelector("#bookTypeSelect")?.selectedOptions[0];
  return option ? option.textContent : "Book";
}

function getPlatformLabel(platform) {
  const labels = {
    kdp: "Amazon KDP",
    ingram: "IngramSpark",
    both: "KDP and IngramSpark",
    local: "local distribution"
  };
  return labels[platform] || "the chosen platform";
}

function getNextAction() {
  if (!state.file) return { key: "import", title: "Upload manuscript" };
  if (!state.approvals.cleanup) return { key: "clean", title: "Approve text fixes" };
  if (!state.approvals.structure) return { key: "structure", title: "Approve book parts" };
  if (!state.approvals.assets) return { key: "assets", title: "Check images" };
  if (!state.approvals.matter) return { key: "matter", title: "Add book details" };
  if (!state.approvals.platform) return { key: "platform", title: "Approve publishing plan" };
  if (!state.approvals.quality) return { key: "quality", title: "Run deep review" };
  if (!state.priceAdvice) return { key: "pricing", title: "Review price advice" };
  return { key: "export", title: "Prepare files" };
}

function inferTitleFromText() {
  const firstLine = (state.text || "").split(/\r?\n/).map((line) => line.trim()).find(Boolean);
  if (!firstLine || firstLine.length > 80) return "";
  return titleCase(firstLine);
}

function titleCase(value) {
  return value.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function renderIssues() {
  const issueList = document.querySelector("#issueList");
  issueList.innerHTML = state.issues.map((issue) => `
    <article class="issue ${issue.severity}">
      <strong>${escapeHtml(issue.title)}</strong>
      <p>${escapeHtml(issue.detail)}</p>
    </article>
  `).join("");
}

function renderCleanup() {
  const cleanupList = document.querySelector("#cleanupList");
  const originalPreview = document.querySelector("#originalPreview");
  const cleanedPreview = document.querySelector("#cleanedPreview");

  cleanupList.innerHTML = state.cleanupActions.map((action, index) => `
    <article class="cleanup-item">
      <div>
        <strong>${escapeHtml(action.title)}</strong>
        <p>${escapeHtml(action.detail)}</p>
      </div>
      <input type="checkbox" ${action.selected ? "checked" : ""} data-cleanup-index="${index}" aria-label="Approve ${escapeHtml(action.title)}">
    </article>
  `).join("");

  originalPreview.textContent = sampleText(state.text);
  cleanedPreview.textContent = sampleText(state.cleanedText);
}

function renderBookMap() {
  const bookMap = document.querySelector("#bookMap");
  if (state.bookMap.length === 0) {
    bookMap.innerHTML = `<article class="book-item"><strong>No structure yet</strong><p>Run a scan after importing a plain text manuscript.</p><span class="badge">Pending</span></article>`;
    return;
  }

  bookMap.innerHTML = state.bookMap.map((item, index) => `
    <article class="book-item">
      <span class="badge">${escapeHtml(item.type)}</span>
      <div>
        <strong>${index + 1}. ${escapeHtml(item.title)}</strong>
        <p>Detected at line ${item.line}. Review before approving the table of contents.</p>
      </div>
      <input type="checkbox" checked aria-label="Include ${escapeHtml(item.title)}">
    </article>
  `).join("");
}

function renderAssets() {
  const assetList = document.querySelector("#assetList");
  renderSpecialImageChecks();
  if (state.assets.length === 0) {
    assetList.innerHTML = `<article class="asset-item"><span class="badge">None</span><div><strong>No image references detected</strong><p>This prototype did not find bracketed image, figure, or photo references.</p></div><input type="checkbox" checked aria-label="No assets to review"></article>`;
    return;
  }

  assetList.innerHTML = state.assets.map((asset) => `
    <article class="asset-item">
      <span class="badge">${escapeHtml(asset.type)}</span>
      <div>
        <strong>${escapeHtml(asset.label)}</strong>
        <p>${escapeHtml(asset.detail)}</p>
      </div>
      <input type="checkbox" aria-label="Asset source supplied for ${escapeHtml(asset.label)}">
    </article>
  `).join("");
}

function renderSpecialImageChecks() {
  const container = document.querySelector("#specialImageChecks");
  if (!container) return;

  const checks = getSpecialImageCheckCards();
  if (checks.length === 0) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = `
    <div class="section-header compact">
      <h3>Special image checks</h3>
    </div>
    <div class="check-grid">
      ${checks.map((check) => `
        <article class="issue ${check.severity}">
          <strong>${escapeHtml(check.title)}</strong>
          <p>${escapeHtml(check.detail)}</p>
        </article>
      `).join("")}
    </div>
  `;
}

function getSpecialImageCheckCards() {
  const checks = [];
  const imageCount = state.assets.filter((asset) => ["image", "decoration"].includes(asset.type)).length;

  if (["graphicNovel", "photoBook"].includes(state.bookType)) {
    checks.push(warning("Page order matters", "Each page image needs to be in the exact reading order before the proof is made."));
    checks.push(warning("Important art may be cropped", "Full-page art can lose edges in print. PressReady should ask you to approve every crop."));
    checks.push(warning("Text inside images must stay readable", "Speech bubbles, labels and captions need to be legible on a phone and in print."));
    checks.push(blocker("Image rights must be confirmed", "Every cover, page image and decorative element needs an ownership or licence answer."));
    if (imageCount === 0) checks.push(blocker("No page images found", "A visual book needs page images or placed illustrations before a meaningful proof can be made."));
  }

  if (state.bookType === "cookbook") {
    checks.push(warning("Recipes need grouped layout", "Ingredients, method, timings and notes should stay with the correct recipe."));
    checks.push(warning("Food images need matching", "Each photo should be linked to the right recipe and checked for credit."));
  }

  if (state.bookType === "academic") {
    checks.push(warning("Notes need review", "Footnotes, endnotes, bibliography and figure credits need a separate pass."));
  }

  if (state.bookType === "largePrint") {
    checks.push(warning("Large print changes page count", "Large print needs bigger type and a fresh proof, not just the same file enlarged."));
  }

  return checks;
}

function renderPlatformRules() {
  const requiredAssetsList = document.querySelector("#requiredAssetsList");
  const platformRulesList = document.querySelector("#platformRulesList");
  if (!requiredAssetsList || !platformRulesList) return;

  renderFriendlyPlan();

  requiredAssetsList.innerHTML = state.requiredOutputs.length
    ? state.requiredOutputs.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
    : "<li>Select a publishing target to see required outputs.</li>";

  platformRulesList.innerHTML = state.platformChecks.length
    ? state.platformChecks.map((check) => `
      <article class="issue ${check.severity}">
        <strong>${escapeHtml(check.title)}</strong>
        <p>${escapeHtml(check.detail)}</p>
      </article>
    `).join("")
    : `<article class="issue warning"><strong>No profile selected</strong><p>Choose a publishing target before final proof gating.</p></article>`;
}

function runQualityReview(showQualityPanel = true) {
  const qualityText = document.querySelector("#qualityText");
  if (qualityText && state.text && !qualityText.value.trim()) {
    qualityText.value = state.cleanedText || state.text;
  }

  const text = qualityText?.value || state.cleanedText || state.text;
  state.qualityFindings = detectQualityFindings(text);
  state.approvals.quality = false;
  renderQualityFindings();
  updateReadiness();

  if (showQualityPanel) {
    showPanel("quality");
  }
}

function applySafeQualityFixes() {
  const qualityText = document.querySelector("#qualityText");
  const source = qualityText.value || state.cleanedText || state.text;
  const fixed = applySafeTextFixes(source);
  qualityText.value = fixed;
  state.cleanedText = fixed;
  state.qualityFindings = detectQualityFindings(fixed);
  state.approvals.quality = false;
  renderQualityFindings();
  updateReadiness();
}

function applySafeTextFixes(text) {
  const typoMap = new Map([
    ["teh", "the"],
    ["recieve", "receive"],
    ["seperate", "separate"],
    ["definately", "definitely"],
    ["occured", "occurred"],
    ["accomodate", "accommodate"],
    ["wich", "which"],
    ["untill", "until"]
  ]);

  let fixed = text
    .replace(/[ \t]+$/gm, "")
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/([^\n]) {2,}([^\n])/g, "$1 $2")
    .replace(/\. \. \./g, "...")
    .replace(/\b([A-Za-z]+)\s+\1\b/gi, "$1");

  typoMap.forEach((replacement, typo) => {
    fixed = fixed.replace(new RegExp(`\\b${typo}\\b`, "gi"), (match) => preserveCase(match, replacement));
  });

  return fixed;
}

function preserveCase(original, replacement) {
  if (original === original.toUpperCase()) return replacement.toUpperCase();
  if (original[0] === original[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
}

function detectQualityFindings(text) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  const commonTypos = [
    ["teh", "the"],
    ["recieve", "receive"],
    ["seperate", "separate"],
    ["definately", "definitely"],
    ["occured", "occurred"],
    ["accomodate", "accommodate"],
    ["wich", "which"],
    ["untill", "until"]
  ];

  commonTypos.forEach(([typo, correction]) => {
    const regex = new RegExp(`\\b${typo}\\b`, "gi");
    const count = (text.match(regex) || []).length;
    if (count > 0) {
      findings.push(qualityFinding("Possible spelling error", `${count} instance${count === 1 ? "" : "s"} of "${typo}" found. Suggested correction: "${correction}".`, "warning"));
    }
  });

  const repeatedWords = [...text.matchAll(/\b([A-Za-z]+)\s+\1\b/gi)].slice(0, 20);
  if (repeatedWords.length > 0) {
    findings.push(qualityFinding("Repeated words", `${repeatedWords.length} repeated word pattern${repeatedWords.length === 1 ? "" : "s"} found, such as "${repeatedWords[0][0]}".`, "warning"));
  }

  const spaceBeforePunctuation = (text.match(/\s+[,.!?;:]/g) || []).length;
  if (spaceBeforePunctuation > 0) {
    findings.push(qualityFinding("Spacing before punctuation", `${spaceBeforePunctuation} punctuation spacing issue${spaceBeforePunctuation === 1 ? "" : "s"} found.`, "warning"));
  }

  const doubleSpaces = (text.match(/[^\n] {2,}[^\n]/g) || []).length;
  if (doubleSpaces > 0) {
    findings.push(qualityFinding("Repeated spaces", `${doubleSpaces} repeated spacing pattern${doubleSpaces === 1 ? "" : "s"} found inside lines.`, "warning"));
  }

  const unmatchedDoubleQuotes = ((text.match(/"/g) || []).length % 2) !== 0;
  if (unmatchedDoubleQuotes) {
    findings.push(qualityFinding("Unmatched quotation marks", "The manuscript has an odd number of straight double quotes.", "blocker"));
  }

  const placeholderLines = lines.filter((line) => /\b(todo|fixme|insert|placeholder|xxx)\b/i.test(line)).length;
  if (placeholderLines > 0) {
    findings.push(qualityFinding("Placeholder text", `${placeholderLines} line${placeholderLines === 1 ? "" : "s"} may contain unfinished placeholder text.`, "blocker"));
  }

  const suspiciousSentences = lines.filter((line) => {
    const trimmed = line.trim();
    if (trimmed.length < 80 || trimmed.length > 280) return false;
    if (/^(chapter|part|acknowledg|about the author|bibliography|notes)\b/i.test(trimmed)) return false;
    return !/[.!?'"”’)]$/.test(trimmed);
  }).length;
  if (suspiciousSentences > 0) {
    findings.push(qualityFinding("Possible missing terminal punctuation", `${suspiciousSentences} paragraph${suspiciousSentences === 1 ? "" : "s"} may end without sentence punctuation.`, "warning"));
  }

  if (findings.length === 0) {
    findings.push(qualityFinding("No quality issues found by prototype checks", "This is not a substitute for proofreading, but no built-in checks fired.", "ok"));
  }

  return findings;
}

function qualityFinding(title, detail, severity) {
  return { title, detail, severity };
}

function renderQualityFindings() {
  const qualityList = document.querySelector("#qualityList");
  if (!qualityList) return;

  qualityList.innerHTML = state.qualityFindings.map((finding) => `
    <article class="issue ${finding.severity}">
      <strong>${escapeHtml(finding.title)}</strong>
      <p>${escapeHtml(finding.detail)}</p>
    </article>
  `).join("");
}

function sampleText(text) {
  if (!text) return "No manuscript text available.";
  return text.trim().slice(0, 900);
}

function approveCleanup() {
  state.approvals.cleanup = Boolean(state.file && state.text);
  addChange("Text fixes approved", "Suggested cleanup changes were accepted for the draft proof.");
  updateReadiness();
  showPanel("structure");
}

function approveStructure() {
  state.approvals.structure = state.bookMap.length > 0;
  addChange("Book parts approved", state.bookMap.length ? `${state.bookMap.length} sections will be used for the table of contents.` : "No sections were detected.");
  updateReadiness();
  showPanel("assets");
}

function approveAssets() {
  const requiredAssets = state.assets.length;
  const suppliedAssets = document.querySelectorAll("#assetList input[type='checkbox']:checked").length;
  state.approvals.assets = requiredAssets === 0 || suppliedAssets === requiredAssets;
  addChange("Asset plan reviewed", state.approvals.assets ? "Images, cover and decoration are acceptable for this draft." : "Some image or cover items still need attention.");
  updateReadiness();
  showPanel("matter");
}

function approveMatter() {
  state.approvals.matter = Boolean(document.querySelector("#bookTitle").value.trim() && document.querySelector("#authorName").value.trim());
  addChange("Book details reviewed", state.approvals.matter ? "Title and author details are ready for proofing." : "Title and author are still needed.");
  updateReadiness();
  showPanel("platform");
}

function approvePlatform() {
  updateProfileFromForm();
  state.approvals.platform = Boolean(state.profile.platform && state.profile.format);
  addChange("Publishing plan approved", `${getProfileLabel(state.profile)} is the active plan.`);
  updateReadiness();
  showPanel("quality");
}

function approveQuality() {
  const qualityText = document.querySelector("#qualityText").value;
  state.cleanedText = qualityText.trim() ? qualityText : state.cleanedText;
  state.qualityFindings = detectQualityFindings(state.cleanedText || state.text);
  const qualityBlockers = state.qualityFindings.filter((finding) => finding.severity === "blocker");
  state.approvals.quality = qualityBlockers.length === 0;
  addChange("Deep review completed", state.approvals.quality ? "No blocking quality issues remain in this prototype review." : `${qualityBlockers.length} blocking quality issue(s) remain.`);
  renderQualityFindings();
  updateReadiness();
  showPanel("proof");
}

function getBlockingDecisions() {
  const blockers = [];
  const bookTitle = document.querySelector("#bookTitle").value.trim();
  const authorName = document.querySelector("#authorName").value.trim();
  const imprintName = document.querySelector("#imprintName").value.trim();
  const copyrightYear = document.querySelector("#copyrightYear").value.trim();

  const unresolvedIssues = state.issues.filter((issue) => {
    if (issue.severity !== "blocker") return false;
    if (issue.title === "Copyright matter missing") {
      return !(bookTitle && authorName && imprintName && copyrightYear);
    }
    if (issue.title === "Missing title candidate") {
      return !bookTitle;
    }
    return true;
  });

  unresolvedIssues.forEach((issue) => blockers.push(issue.title));

  if (!state.approvals.cleanup) blockers.push("Cleanup changes have not been approved");
  if (!state.approvals.structure) blockers.push("Book structure has not been approved");
  if (!state.approvals.assets) blockers.push("Image and asset plan has not been approved");
  if (!state.approvals.matter) blockers.push("Title and author matter has not been approved");
  if (!state.approvals.platform) blockers.push("Platform output profile has not passed required checks");
  if (!state.approvals.quality) blockers.push("Text quality review has not been approved");

  state.platformChecks
    .filter((check) => check.severity === "blocker")
    .forEach((check) => blockers.push(`Platform blocker: ${check.title}`));

  state.qualityFindings
    .filter((finding) => finding.severity === "blocker")
    .forEach((finding) => blockers.push(`Quality blocker: ${finding.title}`));

  return blockers;
}

function renderProofGate() {
  const blockers = getBlockingDecisions();
  const blockingList = document.querySelector("#blockingList");
  const platformReadiness = document.querySelector("#platformReadiness");

  blockingList.innerHTML = blockers.length
    ? blockers.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
    : "<li>No blocking decisions remain for this prototype.</li>";

  const status = blockers.length ? "Blocked" : "Ready for internal proof";
  const selectedLabel = getProfileLabel(state.profile);
  platformReadiness.innerHTML = [selectedLabel, "KDP ebook", "KDP print", "IngramSpark ebook", "IngramSpark print"].map((platform, index) => `
    <div class="platform-row">
      <span>${platform}</span>
      <strong>${index === 0 ? status : "Not selected"}</strong>
    </div>
  `).join("");
}

function generateReport() {
  renderProofGate();
  const blockers = getBlockingDecisions();
  const title = document.querySelector("#bookTitle").value.trim() || "Untitled";
  const author = document.querySelector("#authorName").value.trim() || "Unknown author";

  const report = [
    "PressReady Proof Gate Report",
    "============================",
    "",
    `Title: ${title}`,
    `Author: ${author}`,
    `Source file: ${state.metrics?.fileName || "None"}`,
    `Source documents: ${state.sourceDocs.length || 0}`,
    `Words: ${state.metrics?.wordCount || 0}`,
    `Detected sections: ${state.bookMap.length}`,
    `Detected assets: ${state.assets.length}`,
    `Cover asset: ${state.cover?.fileName || "None"}`,
    `Selected output: ${getProfileLabel(state.profile)}`,
    `Book shape: ${getBookTypeLabel()}`,
    `Rules last reviewed: ${PLATFORM_RULES.lastReviewed}`,
    "",
    "Required outputs:",
    ...(state.requiredOutputs.length ? state.requiredOutputs.map((item) => `- ${item}`) : ["- None selected"]),
    "",
    "Source documents:",
    ...(state.sourceDocs.length ? state.sourceDocs.map((source, index) => `- ${index + 1}. ${source.fileName} (${source.status}, ${source.metrics?.wordCount || 0} words)`) : ["- None"]),
    "",
    "Blocking decisions:",
    ...(blockers.length ? blockers.map((item) => `- ${item}`) : ["- None"]),
    "",
    "Detected issues:",
    ...state.issues.map((issue) => `- ${issue.severity.toUpperCase()}: ${issue.title} - ${issue.detail}`),
    "",
    "Platform checks:",
    ...state.platformChecks.map((check) => `- ${check.severity.toUpperCase()}: ${check.title} - ${check.detail}`),
    "",
    "Quality checks:",
    ...state.qualityFindings.map((finding) => `- ${finding.severity.toUpperCase()}: ${finding.title} - ${finding.detail}`),
    "",
    "Export checks:",
    ...(state.exportChecks.length ? state.exportChecks.map((check) => `- ${check.severity.toUpperCase()}: ${check.title} - ${check.detail}`) : ["- Not run"]),
    "",
    "Approved production stages:",
    `- Cleanup: ${state.approvals.cleanup ? "Approved" : "Pending"}`,
    `- Structure: ${state.approvals.structure ? "Approved" : "Pending"}`,
    `- Assets: ${state.approvals.assets ? "Approved" : "Pending"}`,
    `- Front/back matter: ${state.approvals.matter ? "Approved" : "Pending"}`,
    `- Platform profile: ${state.approvals.platform ? "Approved" : "Pending"}`,
    `- Quality review: ${state.approvals.quality ? "Approved" : "Pending"}`,
    "",
    "Next production step:",
    blockers.length
      ? "Resolve the blockers before creating an upload proof."
      : "Generate an internal proof, then run platform-specific validation."
  ].join("\n");

  document.querySelector("#reportOutput").value = report;
  updateReadiness();
}

function getProfileLabel(profile) {
  const platform = profile.platform === "kdp" ? "KDP" : "IngramSpark";
  const formatLabels = {
    ebook: "Ebook",
    paperback: "Paperback",
    hardcover: "Hardback"
  };
  const format = formatLabels[profile.format] || profile.format;
  if (profile.format === "ebook") {
    return `${platform} ${format}`;
  }
  return `${platform} ${format}${profile.interior === "color" ? " with colour pages" : ""}`;
}

function downloadReport() {
  if (!document.querySelector("#reportOutput").value) {
    generateReport();
  }

  downloadFile("pressready-proof-gate-report.txt", document.querySelector("#reportOutput").value, "text/plain");
}

function downloadProof() {
  const blockers = getBlockingDecisions();
  if (blockers.length > 0) {
    generateReport();
    return;
  }

  const proof = buildInternalProofHtml();
  downloadFile("pressready-internal-proof.html", proof, "text/html");
}

function validateExport() {
  const checks = [];
  const blockers = getBlockingDecisions();

  if (blockers.length > 0) {
    checks.push(ruleCheck("Proof gate", `${blockers.length} blocker${blockers.length === 1 ? "" : "s"} remain before export.`, "blocker"));
  } else {
    checks.push(ruleCheck("Proof gate", "All prototype approval gates have passed.", "pass"));
  }

  if (state.profile.format === "ebook") {
    const epubFiles = buildEpubFiles();
    const missing = validateEpubFiles(epubFiles);
    const xmlErrors = validateEpubXml(epubFiles);
    if (missing.length > 0) {
      checks.push(ruleCheck("EPUB package", `Missing EPUB file entries: ${missing.join(", ")}.`, "blocker"));
    } else if (xmlErrors.length > 0) {
      checks.push(ruleCheck("EPUB XML", `EPUB XML problems found: ${xmlErrors.join("; ")}.`, "blocker"));
    } else {
      checks.push(ruleCheck("EPUB package", "Required EPUB container, package, navigation, content, and stylesheet files can be generated.", "pass"));
    }
    if (state.profile.platform === "ingram" && !state.cover) {
      checks.push(ruleCheck("Ebook cover", "IngramSpark ebook package testing needs a front cover JPG.", "blocker"));
    }
    checks.push(ruleCheck("External validation", "Final upload still requires EPUBCheck and platform preview before PressReady can claim upload-ready status.", "warning"));
  } else {
    checks.push(ruleCheck("Print layout source", "A print-layout HTML source can be generated with selected trim, margins, and bleed sizing.", "pass"));
    checks.push(...runPrintLayoutSelfChecks());
    checks.push(ruleCheck("Final print PDF", "Upload-ready print export still requires PDF rendering plus PDF preflight for fonts, page size, annotations, image resolution, and bleed.", "blocker"));
  }

  state.exportChecks = checks;
  renderExportStatus();
  updateReadiness();
}

function createSimpleCover() {
  generateTestCover();
  addGeneratedAsset("Cover concept", "A simple generated test cover was created inside the browser for draft review.");
  addChange("Cover concept created", "PressReady created a simple cover placeholder for this work.");
  renderAssets();
  renderExportStatus();
}

function createChapterDecoration() {
  const label = `chapter decoration ${state.assets.length + 1}`;
  state.assets.push({
    id: state.assets.length + 1,
    type: "decoration",
    label,
    status: "Generated in app",
    detail: "Simple decorative divider created for draft styling. Replace with final artwork before platform upload if needed."
  });
  addGeneratedAsset("Decoration", `${label} added to the asset plan.`);
  addChange("Chapter decoration added", `${label} is available for the draft proof.`);
  renderAssets();
  renderExportStatus();
  updateReadiness();
}

function prepareImageNotes() {
  if (state.assets.length === 0) {
    state.assets.push({
      id: 1,
      type: "image",
      label: "image review checklist",
      status: "Needs user confirmation",
      detail: "Confirm image ownership, captions, credits, print quality, and whether each image can be cropped."
    });
  }
  addChange("Image notes prepared", "PressReady added plain-English checks for image ownership, cropping and print quality.");
  renderAssets();
  updateReadiness();
}

function runPricingAdvisor() {
  const format = state.profile.format;
  const bookType = state.bookType;
  const isColour = state.profile.interior === "color";
  const words = state.metrics?.wordCount || 0;
  const pages = estimatePageCount();
  let range = "$4.99-$9.99";
  const reasons = [];

  if (["graphicNovel", "photoBook"].includes(bookType)) {
    range = format === "ebook" ? "$7.99-$14.99" : "$19.99-$39.99";
    reasons.push("Visual books usually need a higher price because image-led production and colour printing cost more.");
    reasons.push("The final price should compare page count, colour quality, binding and similar visual books before launch.");
  } else if (bookType === "cookbook") {
    range = format === "ebook" ? "$6.99-$12.99" : "$16.99-$29.99";
    reasons.push("Cookbooks often support a higher price when recipes, photography and layout feel useful and polished.");
    reasons.push("Pricing should later compare similar recipe count, photography level and format.");
  } else if (bookType === "largePrint") {
    range = "$13.99-$21.99";
    reasons.push("Large print editions usually cost more because the larger text increases page count.");
    reasons.push("Final pricing needs a fresh page count after large print layout.");
  } else if (format === "ebook") {
    range = bookType === "children" || bookType === "illustrated" ? "$5.99-$12.99" : "$3.99-$8.99";
    reasons.push("Ebooks usually need a lower entry price than print editions.");
    reasons.push("The recommendation should later be refreshed with live comparable titles before launch.");
  } else if (isColour) {
    range = pages > 160 ? "$18.99-$29.99" : "$14.99-$22.99";
    reasons.push("Colour print costs are materially higher, so the price needs room for production cost and royalty.");
    reasons.push("Illustrated books can support a higher price when the cover, images and paper choice feel premium.");
  } else {
    range = words > 70000 ? "$12.99-$18.99" : "$9.99-$15.99";
    reasons.push("Black-and-white paperbacks can usually sit closer to ordinary trade paperback pricing.");
    reasons.push("Shorter books may need stronger positioning if priced at the top of the range.");
  }

  if (state.profile.platform === "ingram") {
    reasons.push("IngramSpark pricing should leave enough room for wholesale discount and print cost.");
  } else {
    reasons.push("KDP pricing should be checked against marketplace minimums, print cost and royalty band before publication.");
  }

  state.priceAdvice = {
    range,
    launch: range.split("-")[0],
    reasons
  };

  document.querySelector("#pricingAdvice").innerHTML = `
    <span class="price-number">${escapeHtml(range)}</span>
    <p>Use this as a draft launch range. Production pricing should research comparable books live once the final page count and format are known.</p>
  `;
  document.querySelector("#pricingReasons").innerHTML = reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("");
  addChange("Price advice prepared", `Draft range suggested: ${range}.`);
  renderDashboard();
  renderNextSteps();
}

function preparePublishingGuide() {
  const platform = getProfileLabel(state.profile);
  document.querySelector("#publishingNowList").innerHTML = [
    `Prepare the current ${escapeHtml(platform)} file package.`,
    "Create the checklist and proof report.",
    "Keep local EPUB/PDF versions available for direct sharing."
  ].map((item) => `<li>${item}</li>`).join("");
  document.querySelector("#publishingLaterList").innerHTML = [
    "Open the publishing platform in your own account.",
    "Upload the PressReady package and run the platform preview.",
    "Approve publication only after the final platform preview looks right.",
    "A future connector can automate allowed account steps, but human publication approval remains the final gate."
  ].map((item) => `<li>${item}</li>`).join("");
  addChange("Publishing guide prepared", "Final upload steps were prepared for human approval.");
}

function downloadEpub() {
  const blockers = getBlockingDecisions();
  if (blockers.length > 0) {
    generateReport();
    return;
  }

  const files = buildEpubFiles();
  const missing = validateEpubFiles(files);
  const xmlErrors = validateEpubXml(files);
  if (missing.length || xmlErrors.length) {
    state.exportChecks = [
      ...missing.map((item) => ruleCheck("EPUB file missing", item, "blocker")),
      ...xmlErrors.map((item) => ruleCheck("EPUB XML", item, "blocker"))
    ];
    renderExportStatus();
    generateReport();
    return;
  }

  const zip = createStoredZip(files);
  const fileName = `${slugify(document.querySelector("#bookTitle").value || "pressready-book")}.epub`;
  downloadBlob(fileName, zip, "application/epub+zip");
  addGeneratedAsset("EPUB", `${fileName} generated. Run EPUBCheck and platform preview before platform upload.`);
  addChange("EPUB generated", fileName);
  renderExportStatus();
}

function downloadLocalPdf() {
  const proof = buildInternalProofHtml().replace(
    "Internal proof only - not an upload-ready file",
    "Local reader proof - open in a browser and print to PDF in this prototype"
  );
  const fileName = `${slugify(document.querySelector("#bookTitle").value || "pressready-book")}-local-pdf-source.html`;
  downloadFile(fileName, proof, "text/html");
  addGeneratedAsset("Local PDF source", `${fileName} generated. Use the browser print dialog to save it as PDF until the production PDF renderer is added.`);
  addChange("Local PDF source generated", fileName);
  renderExportStatus();
}

function downloadPrintLayout() {
  validateExport();

  if (state.profile.format === "ebook") {
    addGeneratedAsset("Print layout", "Skipped because the selected output is ebook.");
    renderExportStatus();
    return;
  }

  const decisionBlockers = getBlockingDecisions().filter((item) => !item.startsWith("Platform blocker: Final print PDF"));
  if (decisionBlockers.length > 0) {
    generateReport();
    return;
  }

  const html = buildPrintLayoutHtml();
  const fileName = `${slugify(document.querySelector("#bookTitle").value || "pressready-book")}-print-layout.html`;
  downloadFile(fileName, html, "text/html");
  addGeneratedAsset("Print layout HTML", `${fileName} generated. Convert to PDF and run preflight before upload.`);
  renderExportStatus();
}

function downloadManifest() {
  validateExport();
  const manifest = buildPackageManifest();
  const fileName = `${slugify(document.querySelector("#bookTitle").value || "pressready-book")}-manifest.json`;
  downloadFile(fileName, JSON.stringify(manifest, null, 2), "application/json");
  addGeneratedAsset("Manifest", `${fileName} generated for testing and audit.`);
  renderExportStatus();
}

function downloadTestPackage() {
  validateExport();
  generateReport();
  const titleSlug = slugify(document.querySelector("#bookTitle").value || "pressready-book");
  const files = [
    { path: "manifest.json", data: JSON.stringify(buildPackageManifest(), null, 2) },
    { path: "proof-gate-report.txt", data: document.querySelector("#reportOutput").value },
    { path: "internal-proof.html", data: buildInternalProofHtml() }
  ];

  if (state.profile.format === "ebook") {
    buildEpubFiles().forEach((file) => files.push({ path: `epub-source/${file.path}`, data: file.data }));
    files.push({ path: "README.txt", data: "This test package contains EPUB source entries. Use Download EPUB for the packaged .epub file, then run EPUBCheck and platform preview before upload." });
  } else {
    files.push({ path: `${titleSlug}-print-layout.html`, data: buildPrintLayoutHtml() });
    files.push({ path: "README.txt", data: "This test package contains print-layout HTML. Convert to PDF and run PDF preflight before upload." });
  }

  const zip = createStoredZip(files);
  downloadBlob(`${titleSlug}-pressready-test-package.zip`, zip, "application/zip");
  addGeneratedAsset("Test package", `${titleSlug}-pressready-test-package.zip generated.`);
  renderExportStatus();
}

function buildPackageManifest() {
  return {
    app: "PressReady",
    generatedAt: new Date().toISOString(),
    title: document.querySelector("#bookTitle").value.trim() || "Untitled",
    author: document.querySelector("#authorName").value.trim() || "Unknown author",
    imprint: document.querySelector("#imprintName").value.trim(),
    copyrightYear: document.querySelector("#copyrightYear").value.trim(),
    isbn: document.querySelector("#isbnValue").value.trim(),
    language: document.querySelector("#languageSelect").value,
    sourceFile: state.metrics?.fileName || null,
    sourceDocuments: state.sourceDocs.map((source, index) => ({
      order: index + 1,
      fileName: source.fileName,
      role: source.role,
      status: source.status,
      words: source.metrics?.wordCount || 0,
      warnings: source.warnings
    })),
    plainGoal: state.plainGoal,
    bookType: state.bookType,
    bookTypeLabel: getBookTypeLabel(),
    specialImageChecks: getSpecialImageCheckCards(),
    selectedFormats: Array.from(state.selectedFormats),
    profile: state.profile,
    metrics: state.metrics,
    cover: state.cover,
    requiredOutputs: state.requiredOutputs,
    approvals: state.approvals,
    detectedIssues: state.issues,
    platformChecks: state.platformChecks,
    qualityFindings: state.qualityFindings,
    exportChecks: state.exportChecks,
    generatedAssets: state.generatedAssets,
    changeLog: state.changeLog,
    priceAdvice: state.priceAdvice,
    finalUploadReady: false,
    finalUploadReadyReason: "This testing build still requires external EPUBCheck, platform preview, PDF rendering/preflight, and cover validation before final upload."
  };
}

function renderExportStatus() {
  const statusList = document.querySelector("#exportStatusList");
  const generatedAssetsList = document.querySelector("#generatedAssetsList");
  if (!statusList || !generatedAssetsList) return;

  statusList.innerHTML = state.exportChecks.length
    ? state.exportChecks.map((check) => `<li><strong>${escapeHtml(check.title)}:</strong> ${escapeHtml(check.detail)}</li>`).join("")
    : "<li>Run export validation after the proof gate.</li>";

  generatedAssetsList.innerHTML = state.generatedAssets.length
    ? state.generatedAssets.map((asset) => `
      <article class="platform-row">
        <span>${escapeHtml(asset.type)}</span>
        <strong>${escapeHtml(asset.detail)}</strong>
      </article>
    `).join("")
    : `<article class="platform-row"><span>No assets generated yet</span><strong>Pending</strong></article>`;
}

function addGeneratedAsset(type, detail) {
  state.generatedAssets.unshift({ type, detail });
  state.generatedAssets = state.generatedAssets.slice(0, 8);
  renderDashboard();
  renderNextSteps();
}

function buildEpubFiles() {
  const title = document.querySelector("#bookTitle").value.trim() || "Untitled";
  const author = document.querySelector("#authorName").value.trim() || "Unknown author";
  const language = document.querySelector("#languageSelect").value;
  const isbn = document.querySelector("#isbnValue").value.trim();
  const identifier = `urn:uuid:${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;
  const modified = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const content = buildEpubContentXhtml(title, author);
  const navItems = buildNavItems();

  return [
    { path: "mimetype", data: "application/epub+zip" },
    { path: "META-INF/container.xml", data: `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>` },
    { path: "EPUB/package.opf", data: `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id" xml:lang="${escapeXml(language)}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="book-id">${escapeXml(identifier)}</dc:identifier>
    ${isbn ? `<dc:identifier id="isbn">urn:isbn:${escapeXml(isbn.replace(/-/g, ""))}</dc:identifier>` : ""}
    <dc:title>${escapeXml(title)}</dc:title>
    <dc:creator>${escapeXml(author)}</dc:creator>
    <dc:language>${escapeXml(language)}</dc:language>
    <meta property="dcterms:modified">${modified}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="content" href="content.xhtml" media-type="application/xhtml+xml"/>
    <item id="style" href="styles/book.css" media-type="text/css"/>
  </manifest>
  <spine>
    <itemref idref="content"/>
  </spine>
</package>` },
    { path: "EPUB/nav.xhtml", data: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeXml(language)}" xml:lang="${escapeXml(language)}">
<head>
  <title>Table of Contents</title>
  <link rel="stylesheet" type="text/css" href="styles/book.css"/>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Table of Contents</h1>
    <ol>
      ${navItems.map((item) => `<li><a href="content.xhtml#${escapeXml(item.id)}">${escapeXml(item.title)}</a></li>`).join("\n      ")}
    </ol>
  </nav>
</body>
</html>` },
    { path: "EPUB/content.xhtml", data: content },
    { path: "EPUB/styles/book.css", data: `body { font-family: serif; line-height: 1.5; }
h1, h2 { page-break-after: avoid; }
p { margin: 0 0 1em; }
.title-page, .copyright-page, .dedication-page { text-align: center; margin-top: 25%; }
.scene-break { text-align: center; margin: 1.5em 0; }` }
  ];
}

function buildEpubContentXhtml(title, author) {
  const imprint = document.querySelector("#imprintName").value.trim();
  const year = document.querySelector("#copyrightYear").value.trim();
  const isbn = document.querySelector("#isbnValue").value.trim();
  const language = document.querySelector("#languageSelect").value;
  const dedication = document.querySelector("#dedicationText").value.trim();
  const bio = document.querySelector("#authorBio").value.trim();
  const paragraphs = getManuscriptParagraphs();
  const headingTitles = new Set(state.bookMap.map((item) => item.title.toLowerCase()));
  let sectionIndex = 1;

  const body = paragraphs.map((paragraph) => {
    const trimmed = paragraph.trim();
    if (!trimmed) return "";
    if (headingTitles.has(trimmed.toLowerCase())) {
      const id = `section-${sectionIndex}`;
      sectionIndex += 1;
      return `<h1 id="${id}">${escapeXml(trimmed)}</h1>`;
    }
    if (/^\*\s*\*\s*\*$/.test(trimmed)) {
      return `<p class="scene-break">* * *</p>`;
    }
    if (/^\[(image|figure|photo):?/i.test(trimmed)) {
      return `<p><strong>${escapeXml(trimmed)}</strong></p>`;
    }
    return `<p>${escapeXml(trimmed).replace(/\n/g, "<br/>")}</p>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${escapeXml(language)}" xml:lang="${escapeXml(language)}">
<head>
  <title>${escapeXml(title)}</title>
  <link rel="stylesheet" type="text/css" href="styles/book.css"/>
</head>
<body>
  <section class="title-page" id="title-page">
    <h1>${escapeXml(title)}</h1>
    <p>by ${escapeXml(author)}</p>
    ${imprint ? `<p>${escapeXml(imprint)}</p>` : ""}
  </section>
  <section class="copyright-page" id="copyright-page">
    <p>Copyright ${escapeXml(year)} ${escapeXml(author)}.</p>
    ${imprint ? `<p>Published by ${escapeXml(imprint)}.</p>` : ""}
    ${isbn ? `<p>ISBN: ${escapeXml(isbn)}</p>` : ""}
    <p>Rights language must be reviewed before final publication.</p>
  </section>
  ${dedication ? `<section class="dedication-page" id="dedication"><p>${escapeXml(dedication)}</p></section>` : ""}
  <section id="bodymatter">
    ${body}
  </section>
  ${bio ? `<section id="about-author"><h1>About the Author</h1><p>${escapeXml(bio)}</p></section>` : ""}
</body>
</html>`;
}

function buildNavItems() {
  const items = state.bookMap.length
    ? state.bookMap.map((item, index) => ({ id: `section-${index + 1}`, title: item.title }))
    : [{ id: "bodymatter", title: "Start" }];
  return [{ id: "title-page", title: "Title Page" }, ...items];
}

function validateEpubFiles(files) {
  const required = ["mimetype", "META-INF/container.xml", "EPUB/package.opf", "EPUB/nav.xhtml", "EPUB/content.xhtml", "EPUB/styles/book.css"];
  const names = new Set(files.map((file) => file.path));
  return required.filter((name) => !names.has(name));
}

function validateEpubXml(files) {
  const parser = new DOMParser();
  return files
    .filter((file) => file.path.endsWith(".xml") || file.path.endsWith(".opf") || file.path.endsWith(".xhtml"))
    .map((file) => {
      const doc = parser.parseFromString(file.data, "application/xml");
      const error = doc.querySelector("parsererror");
      return error ? `${file.path} is not well-formed XML` : null;
    })
    .filter(Boolean);
}

function runPrintLayoutSelfChecks() {
  const checks = [];
  const trim = PLATFORM_RULES.trims[state.profile.trim];
  const pageWidth = state.profile.bleed === "bleed" ? trim.width + 0.125 : trim.width;
  const pageHeight = state.profile.bleed === "bleed" ? trim.height + 0.25 : trim.height;
  const pageCount = estimatePageCount();

  checks.push(ruleCheck("Print page size", `Layout source will use ${formatNumber(pageWidth)} x ${formatNumber(pageHeight)} in.`, "pass"));
  checks.push(ruleCheck("Estimated pages", pageCount ? `${pageCount} estimated pages based on word count. Final count must be measured after PDF rendering.` : "Page count is not available yet.", pageCount ? "warning" : "blocker"));

  if (state.profile.bleed === "bleed" && state.assets.length === 0) {
    checks.push(ruleCheck("Bleed selection", "Bleed is selected but no image/figure references were detected. Confirm bleed is intentional.", "warning"));
  }

  return checks;
}

function buildPrintLayoutHtml() {
  const title = document.querySelector("#bookTitle").value.trim() || "Untitled";
  const author = document.querySelector("#authorName").value.trim() || "Unknown author";
  const isbn = document.querySelector("#isbnValue").value.trim();
  const language = document.querySelector("#languageSelect").value;
  const trim = PLATFORM_RULES.trims[state.profile.trim];
  const pageWidth = state.profile.bleed === "bleed" ? trim.width + 0.125 : trim.width;
  const pageHeight = state.profile.bleed === "bleed" ? trim.height + 0.25 : trim.height;
  const inside = state.profile.platform === "kdp" ? getKdpInsideMargin(estimatePageCount()) : 0.5;
  const outside = state.profile.bleed === "bleed" ? 0.375 : 0.25;
  const paragraphs = getManuscriptParagraphs();
  const headingTitles = new Set(state.bookMap.map((item) => item.title.toLowerCase()));
  const body = paragraphs.map((paragraph) => {
    const trimmed = paragraph.trim();
    if (!trimmed) return "";
    if (headingTitles.has(trimmed.toLowerCase())) return `<h1>${escapeHtml(trimmed)}</h1>`;
    return `<p>${escapeHtml(trimmed).replace(/\n/g, "<br>")}</p>`;
  }).join("\n");

  return `<!doctype html>
<html lang="${escapeHtml(language)}">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)} - Print Layout Source</title>
  <style>
    @page {
      size: ${pageWidth}in ${pageHeight}in;
      margin-top: 0.5in;
      margin-bottom: 0.5in;
      margin-left: ${inside}in;
      margin-right: ${outside}in;
    }
    body { font-family: Georgia, serif; font-size: 11pt; line-height: 1.45; color: #111; }
    h1 { page-break-before: always; text-align: center; margin: 30% 0 2rem; font-size: 18pt; }
    p { margin: 0 0 0.9em; orphans: 2; widows: 2; }
    .title-page { page-break-after: always; text-align: center; margin-top: 35%; }
    .copyright-page { page-break-after: always; font-size: 9pt; }
    .notice { font-family: Arial, sans-serif; border: 1px solid #a45f00; padding: 8px; color: #7a3d00; margin-bottom: 2rem; }
  </style>
</head>
<body>
  <div class="notice">Print layout source only. Convert to PDF and run PDF preflight before upload.</div>
  <section class="title-page"><h1>${escapeHtml(title)}</h1><p>by ${escapeHtml(author)}</p></section>
  <section class="copyright-page"><p>Copyright ${escapeHtml(document.querySelector("#copyrightYear").value.trim())} ${escapeHtml(author)}.</p>${isbn ? `<p>ISBN: ${escapeHtml(isbn)}</p>` : ""}</section>
  <main>${body}</main>
</body>
</html>`;
}

function getManuscriptParagraphs() {
  return (state.cleanedText || state.text).split(/\n\s*\n/g).filter((paragraph) => paragraph.trim());
}

function createStoredZip(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach((file) => {
    const nameBytes = encoder.encode(file.path);
    const dataBytes = typeof file.data === "string" ? encoder.encode(file.data) : file.data;
    const crc = crc32(dataBytes);
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(8, 0, true);
    localView.setUint32(14, crc, true);
    localView.setUint32(18, dataBytes.length, true);
    localView.setUint32(22, dataBytes.length, true);
    localView.setUint16(26, nameBytes.length, true);
    localHeader.set(nameBytes, 30);
    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint32(16, crc, true);
    centralView.setUint32(20, dataBytes.length, true);
    centralView.setUint32(24, dataBytes.length, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + dataBytes.length;
  });

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);

  return new Blob([...localParts, ...centralParts, end], { type: "application/epub+zip" });
}

function crc32(bytes) {
  let crc = -1;
  for (let index = 0; index < bytes.length; index += 1) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[index]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, tableIndex) => {
  let value = tableIndex;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function downloadBlob(fileName, blob, mimeType) {
  const typedBlob = blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
  const url = URL.createObjectURL(typedBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "pressready-book";
}

function buildInternalProofHtml() {
  const title = document.querySelector("#bookTitle").value.trim() || "Untitled";
  const author = document.querySelector("#authorName").value.trim() || "Unknown author";
  const imprint = document.querySelector("#imprintName").value.trim();
  const year = document.querySelector("#copyrightYear").value.trim();
  const dedication = document.querySelector("#dedicationText").value.trim();
  const bio = document.querySelector("#authorBio").value.trim();
  const body = (state.cleanedText || state.text).split(/\n\s*\n/g)
    .filter((paragraph) => paragraph.trim())
    .map((paragraph) => `<p>${escapeHtml(paragraph.trim()).replace(/\n/g, "<br>")}</p>`)
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)} - Internal Proof</title>
  <style>
    body { font-family: Georgia, serif; max-width: 720px; margin: 48px auto; line-height: 1.65; color: #1f2529; }
    .proof-label { font-family: Arial, sans-serif; color: #8b3f00; border: 1px solid #d6a96d; padding: 8px 10px; display: inline-block; margin-bottom: 40px; }
    h1, h2 { line-height: 1.2; }
    .title-page, .copyright, .dedication, .about-author { page-break-after: always; margin-bottom: 48px; }
    .copyright, .about-author { font-family: Arial, sans-serif; font-size: 14px; }
  </style>
</head>
<body>
  <div class="proof-label">Internal proof only - not an upload-ready file</div>
  <section class="title-page">
    <h1>${escapeHtml(title)}</h1>
    <p>by ${escapeHtml(author)}</p>
    ${imprint ? `<p>${escapeHtml(imprint)}</p>` : ""}
  </section>
  <section class="copyright">
    <p>Copyright ${escapeHtml(year)} ${escapeHtml(author)}.</p>
    ${imprint ? `<p>Published by ${escapeHtml(imprint)}.</p>` : ""}
    <p>Rights language must be reviewed by the author or publisher before final export.</p>
  </section>
  ${dedication ? `<section class="dedication"><p>${escapeHtml(dedication)}</p></section>` : ""}
  <section class="manuscript">${body}</section>
  ${bio ? `<section class="about-author"><h2>About the Author</h2><p>${escapeHtml(bio)}</p></section>` : ""}
</body>
</html>`;
}

function downloadFile(fileName, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function updateReadiness() {
  const blockers = getBlockingDecisions();
  const score = document.querySelector("#readinessScore");
  const note = document.querySelector("#readinessNote");

  renderProofGate();

  if (!state.file) {
    score.textContent = "Blocked";
    note.textContent = "Import a manuscript to begin.";
    return;
  }

  if (blockers.length > 0) {
    score.textContent = "Blocked";
    note.textContent = `${blockers.length} decision${blockers.length === 1 ? "" : "s"} must be resolved before files can be prepared.`;
    return;
  }

  score.textContent = "Proof ready";
  note.textContent = "This project is ready for a draft proof in this test build.";
}

function resetProject() {
  state.file = null;
  state.sourceDocs = [];
  state.plainGoal = "";
  state.bookType = "illustrated";
  state.selectedFormats = new Set(["paperback", "ebook", "localPdf", "localEpub"]);
  state.text = "";
  state.metrics = null;
  state.issues = [];
  state.sourceIssues = [];
  state.bookMap = [];
  state.cleanupActions = [];
  state.cleanedText = "";
  state.assets = [];
  state.sourceAssets = [];
  state.qualityFindings = [];
  state.platformChecks = [];
  state.requiredOutputs = [];
  state.exportChecks = [];
  state.generatedAssets = [];
  state.changeLog = [];
  state.chatMessages = [];
  state.chatPlan = null;
  state.priceAdvice = null;
  state.cover = null;
  state.profile = {
    platform: "kdp",
    format: "paperback",
    trim: "7x10",
    interior: "color",
    bleed: "bleed",
    ebookLayout: "reflowable"
  };
  state.approvals.cleanup = false;
  state.approvals.structure = false;
  state.approvals.assets = false;
  state.approvals.matter = false;
  state.approvals.platform = false;
  state.approvals.quality = false;

  document.querySelector("#fileInput").value = "";
  document.querySelector("#coverFileInput").value = "";
  document.querySelectorAll("input[type='text'], textarea").forEach((field) => {
    field.value = "";
  });
  document.querySelector("#bookTypeSelect").value = "illustrated";
  document.querySelector("#simplePlatformSelect").value = "kdp";
  document.querySelector("#simpleFormatSelect").value = "paperback";
  document.querySelector("#simpleImageSelect").value = "color";
  document.querySelector("#platformSelect").value = "kdp";
  document.querySelector("#formatSelect").value = "paperback";
  document.querySelector("#trimSelect").value = "7x10";
  document.querySelector("#interiorSelect").value = "color";
  document.querySelector("#bleedSelect").value = "bleed";
  document.querySelector("#ebookLayoutSelect").value = "reflowable";
  document.querySelectorAll(".format-choice").forEach((button) => {
    button.classList.toggle("is-selected", state.selectedFormats.has(button.dataset.formatChoice));
  });
  document.querySelector("#reportOutput").value = "";
  document.querySelector("#pricingAdvice").innerHTML = "";
  document.querySelector("#pricingReasons").innerHTML = "";

  updateProfileFromForm();
  renderMetadata();
  renderSourceDocs();
  renderChatMessages();
  renderIssues();
  renderCleanup();
  renderBookMap();
  renderAssets();
  renderPlatformRules();
  renderQualityFindings();
  renderCoverMetadata();
  renderExportStatus();
  renderFriendlyPlan();
  renderDashboard();
  renderNextSteps();
  updateReadiness();
  showPanel("home");
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function stripExtension(fileName) {
  return fileName.replace(/\.[^.]+$/, "");
}

resetProject();
